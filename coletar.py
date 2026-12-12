"""Tira uma foto do ranking BR 1v1 (aoe2companion) pra o site calcular quem subiu e quem caiu.

Grava dados/snap/AAAA-MM-DDTHH.json e atualiza dados/indice.json.
Fotos com mais de 35 dias ficam só uma por dia. Roda à mão ou pelo GitHub Actions.

Também grava dados/contas.json: grupos de contas do mesmo jogador (smurfs), tirados do campo
linkedProfiles da aoe2companion. O site mostra só a conta de maior rating de cada grupo.
Cada perfil é reconsultado a cada 7 dias, no máximo MAX_PERFIS por rodada (a API dá 429 se correr).
"""
import json
import re
import sys
import pathlib
import time
import urllib.request
from datetime import datetime, timedelta, timezone

API = "https://data.aoe2companion.com/api/leaderboards/rm_1v1?country=br&page={}"
MUNDO = "https://data.aoe2companion.com/api/leaderboards/rm_1v1?page={}"
PERFIL = "https://data.aoe2companion.com/api/profiles/{}"
MAX_PERFIS = 700
FOTO_PADRAO = "fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb"   # o "?" da Steam
UA = {"User-Agent": "marcio-rts-site/1.0"}
AQUI = pathlib.Path(__file__).resolve().parent
SNAP = AQUI / "dados" / "snap"


def pegar(url, tentativas=3):
    for i in range(tentativas):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return json.load(r)
        except Exception:
            if i == tentativas - 1:
                raise
            time.sleep(30 if "429" in str(sys.exc_info()[1]) else 5 * (i + 1))


def coletar():
    jogadores = []
    for p in range(1, 60):
        d = pegar(API.format(p))
        jogadores += d["players"]
        if len(d["players"]) < d["perPage"]:
            break
        time.sleep(0.5)
    return jogadores


def contas(ids):
    """Atualiza dados/contas.json com os grupos de contas ligadas (mesmo jogador)."""
    arq = AQUI / "dados" / "contas.json"
    try:
        cache = json.loads(arq.read_text(encoding="utf-8")).get("perfis", {})
    except Exception:
        cache = {}
    # fotos da Steam (avatarhash) num arquivo à parte: o site lê todas de uma vez em vez de pedir uma por uma
    # (pedir foto por foto fazia a aoe2companion recusar, 429). "" = sem foto ou foto padrão da Steam.
    arq_fotos = AQUI / "dados" / "fotos.json"
    try:
        fotos = json.loads(arq_fotos.read_text(encoding="utf-8"))
    except Exception:
        fotos = {}
    hoje = datetime.now(timezone.utc)
    velho = (hoje - timedelta(days=7)).strftime("%Y-%m-%d")
    fila = [i for i in ids if str(i) not in cache] + [i for i in ids if str(i) in cache and cache[str(i)]["t"] < velho]
    na_fila = set(fila)
    fila += [i for i in ids if str(i) not in fotos and i not in na_fila]   # perfis consultados antes das fotos (12/12/2026)
    feitos = 0
    for i in fila[:MAX_PERFIS]:
        try:
            d = pegar(PERFIL.format(i))
        except Exception as e:
            print(f"perfil {i}: {e}")
            break                                   # API reclamando: continua na próxima rodada
        cache[str(i)] = {"t": hoje.strftime("%Y-%m-%d"), "l": [x["profileId"] for x in d.get("linkedProfiles") or []]}
        a = d.get("avatarhash") or ""
        fotos[str(i)] = "" if a == FOTO_PADRAO else a
        feitos += 1
        time.sleep(0.7)
    # junta os grupos (union-find)
    pai = {}
    def raiz(x):
        pai.setdefault(x, x)
        while pai[x] != x:
            pai[x] = pai[pai[x]]
            x = pai[x]
        return x
    for i, v in cache.items():
        for j in v["l"]:
            pai[raiz(int(i))] = raiz(int(j))
    grupos = {}
    for x in list(pai):
        grupos.setdefault(raiz(x), []).append(x)
    lista = sorted(sorted(g) for g in grupos.values() if len(g) > 1)
    arq.write_text(json.dumps({"t": hoje.isoformat(timespec="seconds"), "grupos": lista, "perfis": cache},
                              separators=(",", ":")), encoding="utf-8")
    arq_fotos.write_text(json.dumps(fotos, separators=(",", ":")), encoding="utf-8")
    print(f"contas: {feitos} perfis consultados, {len(fila) - feitos} na fila, {len(lista)} grupos")


TIME = "https://data.aoe2companion.com/api/leaderboards/rm_team?country=br&page={}"
TAG = re.compile(r"^\s*[\[(]\s*([^\])]{1,8}?)\s*[\])]|^\s*([A-Za-z0-9]{2,6})\s*\|")


def clas(um):
    """dados/clas.json: membros dos clãs no ranked 1v1 E no ranked de time (muita gente de clã joga mais em time).
    Clã = campo de clã do jogo; se vazio, a tag no nome ("[bK] milho", "GAX | Six Seven"), que vira o nome do clã
    da maioria de quem usa a mesma tag (PNLN -> PNLIN). Mesma regra do site (app.js, desenharClas)."""
    time_ = []
    for p in range(1, 80):
        try:
            d = pegar(TIME.format(p))
        except Exception as e:
            print(f"time pág. {p}: {e}"); break
        time_ += d["players"]
        if len(d["players"]) < d["perPage"]:
            break
        time.sleep(0.5)
    tag = lambda n: (lambda m: (m.group(1) or m.group(2)).strip() if m else "")(TAG.match(n or ""))
    votos = {}
    for x in um + time_:
        t, c = tag(x["name"]), (x.get("clan") or "").strip()
        if t and c:
            votos.setdefault(t, {}); votos[t][c] = votos[t].get(c, 0) + 1
    def apelido(t):
        v = votos.get(t)
        if not v:
            return t
        c, n = max(v.items(), key=lambda kv: kv[1])
        return c if n >= 2 and n / sum(v.values()) >= 0.75 else t
    cfg = (AQUI / "config.js").read_text(encoding="utf-8")
    bloco = cfg[cfg.index("clasMembros:"):cfg.index("clasFixos:")] if "clasFixos:" in cfg else ""
    da_lista = {}                                   # listas de membros do config (id -> clã): entra no arquivo mesmo sem clã no jogo
    for nome, corpo in re.findall(r"^\s{4}(\w+): \[(.*?)^\s{4}\]", bloco, re.M | re.S):
        for i in re.findall(r"\[(\d+),", corpo):
            da_lista[int(i)] = nome
    m = {}
    for qual, lista in (("u", um), ("t", time_)):
        for x in lista:
            c = (x.get("clan") or "").strip() or apelido(tag(x["name"])) or da_lista.get(x["profileId"])   # o site soma as listas do config
            if not c:
                continue
            e = m.setdefault(x["profileId"], {"n": x["name"], "c": c, "u": ["", 0], "t": ["", 0]})
            if qual == "u":
                e["c"], e["n"] = c, x["name"]            # o 1v1 vale mais se os dois divergirem
            e[qual] = [(x.get("lastMatchTime") or "")[:10], x["rating"]]
    # [id, nome, clã, último 1v1, rating 1v1, último time, rating time]
    linhas = [[i, e["n"], e["c"], *e["u"], *e["t"]] for i, e in m.items()]
    (AQUI / "dados" / "clas.json").write_text(json.dumps({"t": datetime.now(timezone.utc).isoformat(timespec="seconds"), "m": linhas},
                                                        ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"clãs: {len(time_)} no ranking de time, {len(linhas)} jogadores com clã, {len({l[2] for l in linhas})} clãs")


def main():
    agora = datetime.now(timezone.utc)
    jogadores = coletar()
    # [profileId, nome, clã, rating, posição BR, posição mundo, vitórias, derrotas]
    linhas = [[p["profileId"], p["name"], p.get("clan") or "", p["rating"], p["rankCountry"], p["rank"], p["wins"], p["losses"]]
              for p in jogadores]
    SNAP.mkdir(parents=True, exist_ok=True)
    nome = agora.strftime("%Y-%m-%dT%H")
    (SNAP / f"{nome}.json").write_text(json.dumps({"t": agora.isoformat(timespec="seconds"), "p": linhas},
                                                  ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # poda: mais de 35 dias, só a primeira foto de cada dia
    limite = (agora - timedelta(days=35)).strftime("%Y-%m-%d")
    vistos = set()
    for f in sorted(SNAP.glob("*.json")):
        dia = f.stem[:10]
        if dia < limite:
            if dia in vistos:
                f.unlink()
            vistos.add(dia)

    indice = sorted(f.stem for f in SNAP.glob("*.json"))
    (AQUI / "dados" / "indice.json").write_text(json.dumps(indice), encoding="utf-8")
    print(f"{len(linhas)} brasileiros, foto {nome}, {len(indice)} fotos no índice")

    mundo = []
    for p in (1, 2):                                 # top 200 do mundo, pra aba Mundial
        try:
            mundo += [x["profileId"] for x in pegar(MUNDO.format(p))["players"]]
        except Exception:
            pass
    contas(mundo + [x[0] for x in linhas])
    try:
        clas(jogadores)
    except Exception as e:
        print("clãs:", e)


if __name__ == "__main__":
    main()
