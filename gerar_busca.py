"""Gera busca-indice.json, o índice leve da busca geral do topo (busca.js): unidades, civs, tecnologias únicas e builds.
Rode depois de mudar batalha/dados.js, builds.js ou fandom/en/civ: python gerar_busca.py"""
import io, json, pathlib
R = pathlib.Path(__file__).parent
def js(f):
    s = (R / f).read_text(encoding="utf-8"); s = s[s.index("=") + 1:].strip().rstrip(";").strip()
    return json.loads(s)
txt = (R / "batalha/dados.js").read_text(encoding="utf-8")
B = json.loads(txt[txt.index("{"):txt.rindex("}") + 1])
txt = (R / "builds.js").read_text(encoding="utf-8"); txt = txt[txt.index("window.BUILDS"):]
BU = json.loads(txt[txt.index("["):txt.rindex("]") + 1])
u, ja = {}, set()
for i, x in sorted({**B["unidades"], **B["outras"]}.items(), key=lambda k: int(k[0])):      # Donjon e Krepost repetem nome: fica o primeiro
    if x["n"] not in ja: ja.add(x["n"]); u[i] = [x["n"], x["b"]]
civs, tec = sorted(c for c in B["civs"] if c != "_"), {}
for c in civs:
    f = R / "fandom/en/civ" / (c.lower() + ".json")
    if not f.exists(): print("sem texto:", c); continue
    g = None
    for x in json.loads(f.read_text(encoding="utf-8")).get("bonus", []):
        if x.startswith("#"): g = x
        elif g == "#ut" and ":" in x: tec[x.split(":")[0].strip()] = c
out = {"u": u, "c": civs, "t": tec, "b": [[b["id"], b["nome"], b["icone"]] for b in BU]}
with io.open(R / "busca-indice.json", "w", encoding="utf-8", newline="\n") as f: json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
print(len(u), "unidades,", len(civs), "civs,", len(tec), "tecnologias únicas,", len(BU), "builds")
