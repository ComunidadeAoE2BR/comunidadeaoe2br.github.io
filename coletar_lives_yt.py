"""Confere quem da lista de streamers está ao vivo no YouTube e grava dados/lives-yt.json.

O navegador não consegue perguntar isso ao YouTube (CORS), então o GitHub Actions roda este
script a cada ~10 min. Lê os canais do config.js (3º item de cada streamer: @handle ou id UC...)
e abre https://www.youtube.com/<canal>/live: se a página traz "isLiveNow":true, está ao vivo.
Live agendada (ainda não começou) não conta.

Só regrava o arquivo quando muda quem está ao vivo, ou quando a última conferência tem mais de
50 min (o site ignora o arquivo se ele tiver mais de 90 min: robô parado não deixa ninguém
"ao vivo" pra sempre). Assim o repositório não ganha um commit a cada 10 min.
"""
import json
import pathlib
import re
import time
import urllib.request
from datetime import datetime, timezone

AQUI = pathlib.Path(__file__).resolve().parent
SAIDA = AQUI / "dados" / "lives-yt.json"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "Accept-Language": "pt-BR,pt;q=0.9"}


def canais():
    src = (AQUI / "config.js").read_text(encoding="utf-8")
    bloco = src[src.index("streamers: ["):]
    bloco = bloco[:bloco.index("]\n")]
    return re.findall(r'\["[^"]+",\s*"([^"]+)",\s*"([^"]+)"\]', bloco)


def url_canal(yt):
    return f"https://www.youtube.com/{yt}" if yt.startswith("@") else f"https://www.youtube.com/channel/{yt}"


def conferir(yt):
    req = urllib.request.Request(url_canal(yt) + "/live", headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        h = r.read().decode("utf-8", "ignore")
    if '"isLiveNow":true' not in h:
        return None
    vid = re.search(r'<link rel="canonical" href="https://www\.youtube\.com/watch\?v=([\w-]{11})"', h)
    tit = re.search(r'<meta name="title" content="([^"]*)"', h) or re.search(r'<meta property="og:title" content="([^"]*)"', h)
    if not vid:
        return None
    import html as H
    return {"video": vid.group(1), "titulo": H.unescape(tit.group(1)) if tit else ""}


def main():
    vivos, erros = {}, 0
    for twitch, yt in canais():
        try:
            r = conferir(yt)
            if r:
                vivos[twitch] = r
        except Exception as e:  # um canal fora do ar não derruba os outros
            erros += 1
            print("erro", yt, e)
        time.sleep(1)
    agora = datetime.now(timezone.utc)
    antes = {}
    if SAIDA.exists():
        try:
            antes = json.loads(SAIDA.read_text(encoding="utf-8"))
        except Exception:
            antes = {}
    idade = 1e9
    if antes.get("conferido"):
        idade = (agora - datetime.fromisoformat(antes["conferido"])).total_seconds() / 60
    mudou = {k: v["video"] for k, v in vivos.items()} != {k: v["video"] for k, v in (antes.get("vivos") or {}).items()}
    print(f"ao vivo no YouTube: {sorted(vivos)} · erros {erros} · mudou {mudou} · último {idade:.0f} min")
    if mudou or idade > 50:
        SAIDA.parent.mkdir(exist_ok=True)
        SAIDA.write_text(json.dumps({"conferido": agora.isoformat(timespec="seconds"), "vivos": vivos},
                                    ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
