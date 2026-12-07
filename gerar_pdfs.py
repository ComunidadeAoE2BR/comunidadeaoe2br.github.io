"""Gera pdf/<id>.pdf de cada build de builds.js (1 página A4, tema Selo Real), com o Edge escondido.

    python gerar_pdfs.py            # todas
    python gerar_pdfs.py scouts     # só uma

builds.js precisa ter JSON puro depois de "window.BUILDS =" (chaves entre aspas, sem comentário dentro).
"""
import html
import json
import pathlib
import subprocess
import sys
import tempfile

AQUI = pathlib.Path(__file__).resolve().parent
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
ERA = {"dark": ("Dark Age", "#6b6256"), "feudal": ("Feudal Age", "#3f7a3a"), "castle": ("Castle Age", "#2f5f9a")}


def ler_builds():
    txt = (AQUI / "builds.js").read_text(encoding="utf-8")
    ini = txt.index("window.BUILDS =") + len("window.BUILDS =")
    return json.loads(txt[ini:txt.rindex(";")])


def pagina(b):
    e = html.escape
    passos, era_ant, n = [], None, 0
    for era, quem, oque in b["passos"]:
        if era != era_ant:
            nome, cor = ERA[era]
            passos.append(f'<li class="era" style="--c:{cor}"><span>{nome}</span></li>')
            era_ant = era
        n += 1
        passos.append(f'<li class="passo" style="--c:{ERA[era][1]}"><b class="n">{n}</b>'
                      f'<b class="q">{e(quem)}</b><div>{e(oque)}</div></li>')
    dicas = "".join(f"<li>{e(d)}</li>" for d in b.get("dicas", []))
    base = AQUI.as_uri()
    return f"""<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><style>
@font-face {{ font-family: Cinzel; src: url("{base}/fonts/Cinzel-ExtraBold.ttf"); font-weight: 800; }}
@font-face {{ font-family: Cinzel; src: url("{base}/fonts/Cinzel-SemiBold.ttf"); font-weight: 600; }}
@page {{ size: A4; margin: 0; }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; font: 12.5pt/1.4 Georgia, serif; color: #2b2116; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
.folha {{ width: 210mm; height: 297mm; padding: 11mm 13mm; position: relative; overflow: hidden;
  background: radial-gradient(ellipse at center, #f6eedc 30%, #e2d0a8); border: 3mm solid #0c0b0a; }}
.folha::before {{ content: ""; position: absolute; inset: 3mm; border: 1.2mm solid #8c6e36; outline: .4mm solid #dfbe7a; outline-offset: -2.4mm; pointer-events: none; }}
header {{ display: flex; align-items: center; gap: 5mm; padding-bottom: 3mm; border-bottom: .6mm solid #8c6e36; }}
header img {{ width: 22mm; }}
.tit {{ flex: 1; }}
.tit small {{ font: 600 8.5pt Cinzel, serif; letter-spacing: 1.5pt; color: #8c6e36; }}
h1 {{ margin: 0; font: 800 25pt/1.05 Cinzel, serif; color: #6e1a2e; }}
.pop {{ font: 800 15pt Cinzel, serif; color: #0c0b0a; background: linear-gradient(#f0dfba, #b4904e); padding: 2mm 5mm; border-radius: 3mm; border: .5mm solid #8c6e36; }}
.resumo {{ margin: 3mm 0 2mm; font-style: italic; }}
ol {{ list-style: none; margin: 0; padding: 0; }}
.era {{ margin: 3mm 0 1.2mm; }}
.era span {{ font: 800 10pt Cinzel, serif; color: #fff; background: var(--c); padding: .8mm 3mm; border-radius: 1.5mm; letter-spacing: .5pt; }}
.passo {{ display: flex; gap: 3mm; align-items: flex-start; padding: 1.3mm 0; border-bottom: .3mm dashed rgba(140,110,54,.55); }}
.passo .n {{ flex: none; width: 8mm; height: 8mm; border-radius: 50%; display: grid; place-items: center; font: 800 11pt Cinzel, serif;
  color: #fff; background: var(--c); border: .5mm solid #dfbe7a; }}
.passo .q {{ flex: none; width: 42mm; color: #6e1a2e; font-family: Cinzel, serif; font-weight: 800; font-size: 10.5pt; padding-top: 1mm; }}
.dicas {{ margin: 3.5mm 0 0; padding: 2.5mm 4mm 2.5mm 9mm; background: rgba(158,42,68,.09); border-left: 1.2mm solid #9e2a44; }}
.dicas h3 {{ margin: 0 0 1mm -5mm; font: 800 10.5pt Cinzel, serif; color: #6e1a2e; }}
.dicas li {{ margin: .6mm 0; }}
footer {{ position: absolute; left: 13mm; right: 13mm; bottom: 9mm; display: flex; justify-content: space-between; font-size: 9pt; color: #5a4a35;
  border-top: .4mm solid #8c6e36; padding-top: 2mm; }}
footer b {{ font-family: Cinzel, serif; color: #6e1a2e; }}
</style></head><body><div class="folha">
<header><img src="{base}/img/selo.png"><div class="tit"><small>AOE2 BR · BUILD ORDER · 1V1 ARABIA</small><h1>{b['icone']} {e(b['nome'])}</h1></div><span class="pop">{e(b['pop'])}</span></header>
<p class="resumo">{e(b['resumo'])}</p>
<ol>{''.join(passos)}</ol>
{f'<div class="dicas"><h3>Dicas</h3><ul>{dicas}</ul></div>' if dicas else ''}
<footer><span>Referência: <b>{e(b['credito'])}</b></span><span>Mais builds: <b>discord.gg/vmSQ2nBjBh</b> · por <b>MARCIO_RTS</b></span></footer>
</div></body></html>"""


def main():
    so = set(sys.argv[1:])
    (AQUI / "pdf").mkdir(exist_ok=True)
    for b in ler_builds():
        if so and b["id"] not in so:
            continue
        with tempfile.TemporaryDirectory() as tmp:
            h = pathlib.Path(tmp) / f"{b['id']}.html"
            h.write_text(pagina(b), encoding="utf-8")
            saida = AQUI / "pdf" / f"{b['id']}.pdf"
            subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--allow-file-access-from-files",
                            f"--print-to-pdf={saida}", h.as_uri()], check=True, capture_output=True, timeout=120)
        print("ok", saida.name, saida.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
