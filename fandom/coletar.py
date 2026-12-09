"""Baixa da Age of Empires Wiki (Fandom) as páginas das civs e unidades do simulador e extrai pra fandom/en/.
- Lista = civs e unidades de batalha/dados.js (slug da civ = chave em minúsculas; unidade = id do jogo).
- Título: "Nome (Age of Empires II)", senão "Nome". Título já gravado em titulos.json (corrigido à mão) vale primeiro.
- Uma requisição a cada 2 s, User-Agent próprio; resposta crua em fandom/_cache/ (fora do git).
- O que não achar vai pra fandom/revisar.json.
Rodar: python fandom/coletar.py [--so franks,38]
"""
import sys, os, io, json, time, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import extrair

AQUI = extrair.AQUI
API = "https://ageofempires.fandom.com/api.php"
UA = "AoE2BR-site/1.0 (comunidadeaoe2br.github.io)"
_ultimo = [0.0]


def batalha():
    s = io.open(os.path.join(AQUI, "..", "batalha", "dados.js"), encoding="utf-8").read()
    return json.loads(s[s.index("{"):s.rindex("}") + 1])


def baixa(titulo):
    """Devolve o JSON do parse (do cache ou da API) ou None se a página não existe / não é do AoE2."""
    arq = extrair.arquivo_cache(titulo)
    if os.path.exists(arq):
        j = json.load(io.open(arq, encoding="utf-8"))
    else:
        espera = 2 - (time.time() - _ultimo[0])
        if espera > 0: time.sleep(espera)
        q = urllib.parse.urlencode({"action": "parse", "page": titulo, "prop": "text|sections", "format": "json", "redirects": 1})
        req = urllib.request.Request(API + "?" + q, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=60) as r:
            j = json.load(r)
        _ultimo[0] = time.time()
        with io.open(arq, "w", encoding="utf-8") as f: json.dump(j, f, ensure_ascii=False)   # "não existe" também fica no cache
    if "error" in j: return None
    h = j["parse"]["text"]["*"]
    secs = {x["line"] for x in j["parse"].get("sections", [])}
    if "Age of Empires II" not in h[:60000] or not secs & {"Changelog", "History", "Trivia", "Overview", "Tactics"}:
        return None                                   # desambiguação ou página de outro jogo
    return j


def acha(nome, salvo):
    tentar = [nome + " (Age of Empires II)", nome]
    if nome.startswith("Elite "):            # a elite não tem página própria: usa a da unidade base
        tentar += [nome[6:] + " (Age of Empires II)", nome[6:]]
    for t in ([salvo] if salvo else []) + tentar:
        j = baixa(t)
        if j:
            real = j["parse"]["title"]
            if real != t:       # redirecionou: guarda também com o nome final
                arq = extrair.arquivo_cache(real)
                if not os.path.exists(arq):
                    with io.open(arq, "w", encoding="utf-8") as f: json.dump(j, f, ensure_ascii=False)
            return real
    return None


def main(argv):
    so = None
    if "--so" in argv: so = set(argv[argv.index("--so") + 1].split(","))
    B = batalha()
    arq_t = os.path.join(AQUI, "titulos.json")
    tit = json.load(io.open(arq_t, encoding="utf-8")) if os.path.exists(arq_t) else {"civ": {}, "unidade": {}}
    arq_r = os.path.join(AQUI, "revisar.json")
    rev = json.load(io.open(arq_r, encoding="utf-8")) if os.path.exists(arq_r) else {"civ": {}, "unidade": {}}
    itens = [("civ", c.lower(), c) for c in B["civs"] if c != "_"] + \
            [("unidade", uid, u["n"]) for uid, u in B["unidades"].items()]
    for tipo, chave, nome in itens:
        if so is not None and chave not in so: continue
        t = acha(nome, tit[tipo].get(chave))
        if t:
            tit[tipo][chave] = t; rev[tipo].pop(chave, None)
        else:
            rev[tipo][chave] = nome; print("não achei:", tipo, chave, nome)
    for arq, d in ((arq_t, tit), (arq_r, rev)):
        for k in d: d[k] = dict(sorted(d[k].items(), key=lambda x: (len(x[0]), x[0])))
        with io.open(arq, "w", encoding="utf-8", newline="\n") as f: json.dump(d, f, ensure_ascii=False, indent=1)
    print(extrair.extrai_tudo(), "páginas extraídas em fandom/en/")


if __name__ == "__main__":
    main(sys.argv[1:])
