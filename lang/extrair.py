"""Junta todos os textos em português do site em lang/textos.json (o que precisa de tradução).
Rode depois de mudar texto no index.html, no app.js, no config.js (preços do coach) ou no builds.js:
    python lang/extrair.py
Depois, cada lang/<código>.js precisa da tradução das chaves novas (as que faltarem aparecem em português).
"""
import json, re, io, os
from html.parser import HTMLParser

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ler = lambda f: io.open(os.path.join(R, f), encoding="utf-8").read()
textos = {}

class P(HTMLParser):
    pula = 0
    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"): self.pula += 1
        for a, v in attrs:
            if a in ("placeholder", "aria-label", "title", "alt") and v and re.search(r"[A-Za-zÀ-ú]{3}", v):
                textos[v.strip()] = "html"
    def handle_endtag(self, tag):
        if tag in ("script", "style"): self.pula -= 1
    def handle_data(self, d):
        k = d.strip()
        if not self.pula and k and re.search(r"[A-Za-zÀ-ú]{2}", k): textos[k] = "html"

html = ler("index.html")
corpo = html[html.index("<body"):]
P().feed(corpo)
m = re.search(r"<title>(.*?)</title>", html); textos["__titulo"] = m.group(1)
pg = ler("aldeoes.html"); P().feed(pg[pg.index("<body"):])
m = re.search(r"<title>(.*?)</title>", pg); textos["__titulo_aldeoes"] = m.group(1)
m = re.search(r'name="description" content="(.*?)"', pg); textos["__descricao_aldeoes"] = m.group(1)
m = re.search(r'name="description" content="(.*?)"', html); textos["__descricao"] = m.group(1)
pg = ler("batalha.html"); P().feed(pg[pg.index("<body"):])
m = re.search(r"<title>(.*?)</title>", pg); textos["__titulo_batalha"] = m.group(1)
m = re.search(r'name="description" content="(.*?)"', pg); textos["__descricao_batalha"] = m.group(1)
pg = ler("jogador.html"); P().feed(pg[pg.index("<body"):])
m = re.search(r"<title>(.*?)</title>", pg); textos["__titulo_jogador"] = m.group(1)
m = re.search(r'name="description" content="(.*?)"', pg); textos["__descricao_jogador"] = m.group(1)

for nome in ("civ", "unidade", "civs", "unidades"):
    pg = ler(nome + ".html"); P().feed(pg[pg.index("<body"):])
    m = re.search(r"<title>(.*?)</title>", pg); textos["__titulo_" + nome] = m.group(1)
    m = re.search(r'name="description" content="(.*?)"', pg); textos["__descricao_" + nome] = m.group(1)

app = ler("app.js") + ler("reel.js") + ler("busca.js") + ler("i18n.js") + ler("calc/calc.js") + ler("batalha/batalha.js") + ler("jogador.js") + ler("wiki.js")
for m in re.finditer(r'\bt\(\s*"((?:[^"\\]|\\.)*)"', app): textos[json.loads('"' + m.group(1) + '"')] = "app"
textos["Todas"] = "app"
jg = ler("jogador.js"); jg = jg[jg.index("const MODO"):jg.index("const modo")]
for m in re.finditer(r':\s*"([^"]+)"', jg): textos[m.group(1)] = "app"
cfg = ler("config.js")
for m in re.finditer(r'(?:nome|valor): "([^"]+)"', cfg[cfg.index("coach:"):]): textos[m.group(1)] = "coach"

b = ler("builds.js"); B = json.loads(b[b.index("["):b.rindex("]") + 1])
for x in B:
    p = "b." + x["id"] + "."
    for f in ("cat", "nome", "pop", "resumo", "credito"):
        if x.get(f): textos[p + f] = x[f]
    for i, s in enumerate(x["passos"]):
        textos[p + "p%d.q" % i] = s["q"]; textos[p + "p%d.t" % i] = s["t"]
    for i, d in enumerate(x.get("dicas") or []): textos[p + "d%d" % i] = d

# chave = texto em pt; nas builds a chave é "b.<id>..." e o valor é o texto em pt
saida = {k: (v if k.startswith("b.") else k) for k, v in textos.items()}
for k in [k for k in textos if k.startswith("__")]: saida[k] = textos[k]
io.open(os.path.join(R, "lang", "textos.json"), "w", encoding="utf-8").write(json.dumps(saida, ensure_ascii=False, indent=1))
print(len(saida), "textos;", sum(1 for k in saida if k.startswith("b.")), "das builds")
