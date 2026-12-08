"""Confere e monta lang/<código>.js a partir de lang/<código>.json (tradução de lang/textos.json).
    python lang/montar.py en es ...      (sem argumento: todos os .json da pasta, menos textos.json)
Checa: mesmas chaves, mesmos {marcadores}, mesmas tags HTML. Problema = lista e não monta aquele idioma.
"""
import json, re, io, os, sys

R = os.path.dirname(os.path.abspath(__file__))
base = json.load(io.open(os.path.join(R, "textos.json"), encoding="utf-8"))
cods = sys.argv[1:] or sorted(f[:-5] for f in os.listdir(R) if f.endswith(".json") and f != "textos.json")
marc = lambda s: sorted(re.findall(r"\{\w+\}", s))
tags = lambda s: sorted(re.findall(r"</?\w+", s))
ok = True
for c in cods:
    tr = json.load(io.open(os.path.join(R, c + ".json"), encoding="utf-8"))
    prob = []
    falta = [k for k in base if k not in tr]
    if falta: prob.append(f"faltam {len(falta)}: {falta[:5]}")
    sobra = [k for k in tr if k not in base]
    for k in sobra: tr.pop(k)
    for k, pt in base.items():
        v = tr.get(k)
        if v is None: continue
        if not isinstance(v, str) or not v.strip(): prob.append(f"vazio: {k[:50]}"); continue
        if marc(v) != marc(pt): prob.append(f"marcador: {k[:50]} -> {v[:60]}")
        if tags(v) != tags(pt): prob.append(f"tag: {k[:50]} -> {v[:60]}")
    if prob:
        ok = False; print(c, "PROBLEMAS:"); [print("  ", p) for p in prob[:30]]; continue
    # só guarda o que muda (o igual ao pt já aparece sozinho)
    out = {k: v for k, v in tr.items() if v != (base[k] if k.startswith(("b.", "__")) else k)}
    io.open(os.path.join(R, c + ".js"), "w", encoding="utf-8").write(
        "// gerado por lang/montar.py a partir de " + c + ".json; não editar aqui\nwindow.I18N = " + json.dumps(out, ensure_ascii=False, indent=0) + ";\n")
    print(c, "ok,", len(out), "traduções")
sys.exit(0 if ok else 1)
