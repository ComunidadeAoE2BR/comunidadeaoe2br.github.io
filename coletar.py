"""Tira uma foto do ranking BR 1v1 (aoe2companion) pra o site calcular quem subiu e quem caiu.

Grava dados/snap/AAAA-MM-DDTHH.json e atualiza dados/indice.json.
Fotos com mais de 35 dias ficam só uma por dia. Roda à mão ou pelo GitHub Actions.
"""
import json
import pathlib
import time
import urllib.request
from datetime import datetime, timedelta, timezone

API = "https://data.aoe2companion.com/api/leaderboards/rm_1v1?country=br&page={}"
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
            time.sleep(5 * (i + 1))


def coletar():
    jogadores = []
    for p in range(1, 60):
        d = pegar(API.format(p))
        jogadores += d["players"]
        if len(d["players"]) < d["perPage"]:
            break
        time.sleep(0.5)
    return jogadores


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


if __name__ == "__main__":
    main()
