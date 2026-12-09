"""Copia da instalação (precisa de pip install genieutils-py) do AoE2 DE os ícones das unidades e prédios usados na calculadora,
convertendo DDS -> webp 64px. O número do ícone vem do "Picture Index" das árvores da instalação
(resources/_common/dat/CivTechTrees), juntado pelo id numérico. Rodar: python calc/icones.py"""
import json, io, os, re, glob
from PIL import Image
G = "C:/Program Files (x86)/Steam/steamapps/common/AoE2DE"
DAT = G + "/resources/_common/dat/CivTechTrees"
ING = G + "/widgetui/textures/ingame"
R = os.path.dirname(os.path.abspath(__file__))
s = io.open(os.path.join(R, "dados.js"), encoding="utf-8").read()
C = json.loads(s[s.index("{"):s.rindex("}") + 1])
uids = {int(k) for k in C["unidades"]}
predios = {p for l in C["civs"].values() for _, _, p in l}
pic_u, pic_b, nome_b = {}, {}, {}
for f in glob.glob(DAT + "/*.json"):
    J = json.load(io.open(f, encoding="utf-8"))
    for chave, v in J.items():
        if not isinstance(v, list): continue
        for n in v:
            if not isinstance(n, dict) or "Picture Index" not in n: continue
            if n.get("Use Type") == "Unit": pic_u.setdefault(n["Node ID"], n["Picture Index"])
            if n.get("Use Type") == "Building": pic_b.setdefault(n["Name"], n["Picture Index"])
def arq(pasta, idx):
    a = glob.glob(f"{ING}/{pasta}/{idx:03d}_*.*")
    return a[0] if a else None
os.makedirs(os.path.join(R, "img", "u"), exist_ok=True); os.makedirs(os.path.join(R, "img", "b"), exist_ok=True)
def salvar(orig, dest):
    im = Image.open(orig).convert("RGBA").resize((64, 64), Image.LANCZOS); im.save(dest, "WEBP", quality=88)
# número do ícone de cada unidade: IconID no .dat do jogo (o "Picture Index" das árvores NÃO é o arquivo)
from genieutils.datfile import DatFile
dat = DatFile.parse(G + "/resources/_common/dat/empires2_x2_p1.dat")
def icone(u):
    for civ in dat.civs:
        x = civ.units[u] if u < len(civ.units) else None
        if x is not None and x.icon_id >= 0: return x.icon_id
falta = []
for u in sorted(uids):
    i = icone(u); a = arq("units", i) if i is not None else None
    if a: salvar(a, os.path.join(R, "img", "u", f"{u}.webp"))
    else: falta.append(C["unidades"][str(u)]["n"])
fb = []
for p in sorted(predios):
    a = arq("buildings", pic_b[p]) if p in pic_b else None
    slug = re.sub(r"\W+", "-", p.lower()).strip("-")
    if a: salvar(a, os.path.join(R, "img", "b", f"{slug}.webp"))
    else: fb.append(p)
print(len(uids) - len(falta), "unidades com ícone; sem:", falta)
print("prédios sem ícone:", fb)
# ícones de recurso (comida, madeira, ouro, pedra) e população
os.makedirs(os.path.join(R, "img", "r"), exist_ok=True)
for r in ["food", "wood", "gold", "stone"]:
    im = Image.open(f"{ING}/icons/resource_{r}_transparent.png").convert("RGBA"); im.thumbnail((48, 48)); im.save(os.path.join(R, "img", "r", r + ".webp"), "WEBP", quality=90)
im = Image.open(f"{ING}/icons/pop.png").convert("RGBA"); im.thumbnail((48, 48)); im.save(os.path.join(R, "img", "r", "pop.webp"), "WEBP", quality=90)
# ícones das melhorias de coleta: IconID da tech no .dat -> widgetui/textures/ingame/tech/NNN_*.DDS
os.makedirs(os.path.join(R, "img", "t"), exist_ok=True)
for tid in C["melhorias"]:
    i = dat.techs[int(tid)].icon_id
    a = arq("tech", i)
    print("tech", tid, C["melhorias"][tid]["en"], i, os.path.basename(a) if a else "SEM ÍCONE")
    if a: salvar(a, os.path.join(R, "img", "t", f"{tid}.webp"))
