"""Teste do extrator: python fandom/teste_extrair.py (precisa do cache de Franks e Knight: coletar.py --so franks,38)."""
import os, sys, json, io
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import extrair

def html(titulo):
    return json.load(io.open(extrair.arquivo_cache(titulo), encoding="utf-8"))["parse"]["text"]["*"]

def textos(d):
    for k, v in d.items():
        if k in ("titulo", "url", "tipo"): continue
        for x in v:
            if isinstance(x, dict):
                yield x["dlc"]; yield from x["itens"]
            else:
                yield x

falhas = []
def ok(cond, msg):
    if not cond: falhas.append(msg)

f = extrair.secoes(html("Franks"), "civ", "Franks")
k = extrair.secoes(html("Knight (Age of Empires II)"), "unidade", "Knight (Age of Empires II)")
ok(f["tipo"] == "civ" and k["tipo"] == "unidade", "tipo")
ok(len(f["visao"]) >= 3, "Franks visao curta: %d" % len(f["visao"]))
ok(any("straightforward cavalry civilization" in p for p in f["visao"]), "Franks: Overview fora da visao")
ok(len(f["changelog"]) >= 5, "Franks changelog: %d DLCs" % len(f["changelog"]))
ok(all(c["itens"] for c in f["changelog"]), "DLC sem itens")
ok(f["changelog"][0]["dlc"] == "The Age of Kings", "1a DLC: %r" % f["changelog"][0]["dlc"])
ok(f["historia"] and "Clovis" in " ".join(f["historia"]), "Franks historia vazia/sem Clovis")
ok(f["trivia"] and "Fleur-de-lis" in f["trivia"][0], "Franks trivia")
ok(f["bonus"][:1] == ["#uu"] and "#cb" in f["bonus"] and "#tb" in f["bonus"], "Franks bonus marcadores: %r" % f["bonus"][:3])
ok(any(b.startswith("Farm upgrades are free") for b in f["bonus"]), "Franks bonus sem Farm upgrades")
ok("bonus" not in k, "Knight tem bonus")
ok(len(k["visao"]) >= 3 and any("Tactics" not in p and "Camel Rider" in p for p in k["visao"]), "Knight visao sem Tactics")
ok(not any("DefinitiveOriginal" in p or "In-game description" in p for p in k["visao"]), "Knight: lixo do tabber")
ok(len(k["changelog"]) >= 3, "Knight changelog")
for d, nome in ((f, "Franks"), (k, "Knight")):
    for t in textos(d):
        for marca in ("[1]", "{{", "}}", "<", " ", "​", "�", "[edit]", "Description"):
            ok(marca not in t, "%s: %r em %r" % (nome, marca, t[:80]))
        ok(t == t.strip() and t, "%s: texto vazio/espaços %r" % (nome, t[:40]))
# nada que aponte pra galeria/imagens da Fandom (a página não mostra)
import re
for d, nome in ((f, "Franks"), (k, "Knight")):
    for t in textos(d):
        ok(not re.search(r"galler|render|such as this|pictured", t, re.I), "%s: cita galeria/imagem: %r" % (nome, t[:120]))
ok(any("polearms" in t for t in k["trivia"]), "Knight: tirou a curiosidade inteira em vez da frase")
ok(any("Carolingian cross" in t for t in f["trivia"]), "Franks: tirou a curiosidade inteira")
ok(f["url"] == "https://ageofempires.fandom.com/wiki/Franks", f["url"])

if falhas:
    print("FALHOU:"); [print(" -", x) for x in falhas]; sys.exit(1)
print("PASS")
