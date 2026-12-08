"""Tira uma foto do ranking BR 1v1 (aoe2companion) pra o site calcular quem subiu e quem caiu.

Grava dados/snap/AAAA-MM-DDTHH.json e atualiza dados/indice.json.
Fotos com mais de 35 dias ficam só uma por dia. Roda à mão ou pelo GitHub Actions.

Também grava dados/contas.json: grupos de contas do mesmo jogador (smurfs), tirados do campo
linkedProfiles da aoe2companion. O site mostra só a conta de maior rating de cada grupo.
Cada perfil é reconsultado a cada 7 dias, no máximo MAX_PERFIS por rodada (a API dá 429 se correr).
"""
import json
import sys
import pathlib
import time
import urllib.request
from datetime import datetime, timedelta, timezone

API = "https://data.aoe2companion.com/api/leaderboards/rm_1v1?country=br&page={}"
MUNDO = "https://data.aoe2companion.com/api/leaderboards/rm_1v1?page={}"
PERFIL = "https://data.aoe2companion.com/api/profiles/{}"
MAX_PERFIS = 700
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
    hoje = datetime.now(timezone.utc)
    velho = (hoje - timedelta(days=7)).strftime("%Y-%m-%d")
    fila = [i for i in ids if str(i) not in cache] + [i for i in ids if str(i) in cache and cache[str(i)]["t"] < velho]
    feitos = 0
    for i in fila[:MAX_PERFIS]:
        try:
            d = pegar(PERFIL.format(i))
        except Exception as e:
            print(f"perfil {i}: {e}")
            break                                   # API reclamando: continua na próxima rodada
        cache[str(i)] = {"t": hoje.strftime("%Y-%m-%d"), "l": [x["profileId"] for x in d.get("linkedProfiles") or []]}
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
    print(f"contas: {feitos} perfis consultados, {len(fila) - feitos} na fila, {len(lista)} grupos")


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


if __name__ == "__main__":
    main()
