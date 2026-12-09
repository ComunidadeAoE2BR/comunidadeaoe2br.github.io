"""Nomes oficiais do jogo (civs, unidades, prédios, techs) em cada idioma do site.
Fonte: aoe2techtree (data.json + locales em batalha/_cache/). Chave do texto: LanguageNameId + 9000 (unidade e prédio)
ou + 10000 (tech); civ = texto entre 10200 e 10400 cujo inglês é o nome da civ.
oficiais(idioma) -> {nome_en: nome_no_idioma}
achados(texto_en, tabela) -> nomes EN presentes no texto (o mais longo primeiro, sensível a maiúscula, palavra inteira)
Rodar: python fandom/nomes.py  -> grava fandom/nomes-<idioma>.json (tabela pro co-capitão e pras páginas)
"""
import os, io, json, re, functools, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
DATA = "C:/wikillm/raw/data/aoe2techtree/data.json"
LOC = os.path.join(AQUI, "..", "batalha", "_cache")
IDIOMAS = ["pt", "en", "es", "de", "fr", "tr", "zh", "zh-tw"]
COD = {"pt": "br", "en": "en", "es": "es", "de": "de", "fr": "fr", "tr": "tr", "zh": "zh", "zh-tw": "tw"}


def _limpa(nome, lang):
    nome = re.sub(r"-\s*<br>\s*(?=[a-zà-ÿ])", "", nome)
    nome = re.sub(r"-\s*<br>\s*", "-", nome)
    if lang == "de":
        nome = re.sub(r"(?<!\bder)(?<!\bdie)(?<!\bdas)(?<!\bdes)(?<!\bdem)(?<!\bden)(?<!\bvon)(?<!\bmit)"
                      r"\s*<br>\s*(?=[a-zäöüß])(?!für\b|f\.|(?:der|die|das|des|dem|den|von|mit|und|zu)\b)", "", nome)   # "der<br>weißen" fica separado
    nome = re.sub(r"\s*<br>\s*", "" if lang.startswith("zh") else " ", nome)
    nome = re.sub(r"<[^>]+>", "", nome)
    nome = re.sub(r"\s+", "" if lang.startswith("zh") else " ", nome).strip()
    if lang in ("br", "pt"):                       # "Os gurjares" -> "Gurjares" (artigo não faz parte do nome)
        nome = re.sub(r"^(?:Os|As|O|A) (\w)", lambda m: m.group(1).upper(), nome)
    return nome


@functools.lru_cache(None)
def _ids():
    D = json.load(io.open(DATA, encoding="utf-8"))
    civs = set(D["civs"])
    out = []                                    # (chave do texto, tipo)
    en = json.load(io.open(os.path.join(LOC, "en.json"), encoding="utf-8"))
    for k, v in en.items():
        if 10200 <= int(k) < 10400 and v in civs: out.append((k, "civ"))
    out += [(k, "era") for k in D["age_names"]["base"]]                 # Dark Age ... Imperial Age
    for tipo, soma in (("Unit", 9000), ("Building", 9000), ("Tech", 10000)):
        for x in D["data"][tipo].values():
            if x.get("LanguageNameId"): out.append((str(x["LanguageNameId"] + soma), tipo))
    return out


@functools.lru_cache(None)
def oficiais(idioma):
    en = json.load(io.open(os.path.join(LOC, "en.json"), encoding="utf-8"))
    st = json.load(io.open(os.path.join(LOC, COD[idioma] + ".json"), encoding="utf-8"))
    t, abrev = {}, []
    for k, _tipo in _ids():
        a, b = en.get(k), st.get(k)
        if not a or not b: continue
        a, b = _limpa(a, "en"), _limpa(b, idioma)
        if len(a) < 3 or a in t: continue
        m = re.match(r"^(E|H)\. (.+)$", a)           # o próprio inglês do botão vem abreviado: "H. Mounted Crossbowman"
        if m: abrev.append((m.group(1), m.group(2), b))
        else: t[a] = b
    # "Elite X" / "Heavy X" por extenso, no padrão do idioma (tirado de Skirmisher e Camel Rider)
    padrao = {"E": ("Elite ", "Skirmisher", "Elite Skirmisher"), "H": ("Heavy ", "Camel Rider", "Heavy Camel Rider")}
    for letra, base, b in abrev:
        pre, x, y = padrao[letra]
        nome = pre + base
        if nome in t: continue
        if base in t and t.get(x) and t.get(y) and t[x] in t[y]:
            t[nome] = t[y].replace(t[x], t[base], 1)
        else:
            t[nome] = b
    # unidades cujo LanguageNameId não segue a regra (Ratha): acha pelo texto em inglês
    for nome in _unidades_simulador():
        if nome in t: continue
        k = next((k for k, v in en.items() if 14000 <= int(k) < 15000 and _limpa(v, "en") == nome), None)
        if k and st.get(k): t[nome] = _limpa(st[k], idioma)
    # techs que o aoe2techtree não traz (únicas, regionais: Zealotry, Supplies...): textos do jogo instalado, 7000-7999
    jen, jst = _jogo("en"), _jogo(COD[idioma])
    for k, a in jen.items():
        if not (7000 <= k < 8000) or not jst.get(k): continue
        a, b = _limpa(a, "en"), _limpa(jst[k], idioma)
        if len(a) < 4 or a in t or a.startswith("Enable ") or "." in a or "(" in a: continue
        if a in ("Ally", "Enemy", "Neutral", "Free Cartography", "Town Center Spawn", "Vietnamese Vision") \
                or a.startswith(("Resources last", "Technology Placeholder")): continue   # textos internos, não nomes
        t[a] = b
    return t


JOGO = "C:/Program Files (x86)/Steam/steamapps/common/AoE2DE/resources/%s/strings/key-value/key-value-strings-utf8.txt"


@functools.lru_cache(None)
def _jogo(cod):
    """Textos do jogo instalado (só leitura; não vai pro repositório). Sem o jogo: {} (fica só o aoe2techtree)."""
    a = JOGO % cod
    if not os.path.exists(a): return {}
    out = {}
    for linha in io.open(a, encoding="utf-8-sig"):
        m = re.match(r'^(\d+)\s+"(.*)"\s*$', linha)
        if m: out[int(m.group(1))] = m.group(2)
    return out


@functools.lru_cache(None)
def _unidades_simulador():
    s = io.open(os.path.join(AQUI, "..", "batalha", "dados.js"), encoding="utf-8").read()
    return [u["n"] for u in json.loads(s[s.index("{"):s.rindex("}") + 1])["unidades"].values()]


def por_extenso(nome_en, tabela):
    """Nome oficial pra usar no texto corrido. O jogo abrevia alguns ("Lançador de M. de Elite"): aí vale o nome
    da unidade base ("Elite Throwing Axeman" -> "Lançador de Machado"); sem base, None (não se cobra)."""
    of = tabela.get(nome_en)
    if not of or "." not in of: return of
    if nome_en.startswith("Elite ") and nome_en[6:] in tabela and "." not in tabela[nome_en[6:]]:
        return tabela[nome_en[6:]]
    return None


def nome_texto(nome_en, tabela):
    """Nome pra mostrar (página e glossário do co-capitão): o oficial, mas sem a abreviação do botão do jogo.
    "Elite Throwing Axeman" em pt: "Lançador de M. de Elite" -> "Lançador de Machado de Elite" (o "de Elite"
    sai do par Skirmisher/Elite Skirmisher do mesmo idioma)."""
    of = tabela.get(nome_en)
    if not of or "." not in of: return of
    base = por_extenso(nome_en, tabela)
    a, b = tabela.get("Skirmisher"), tabela.get("Elite Skirmisher")
    if base and nome_en.startswith("Elite ") and a and b and a in b:
        return b.replace(a, base, 1)
    return of


def _padrao(tabela):
    var = {}
    for n in tabela:
        var[n] = n
        if n.endswith("man"): var[n[:-3] + "men"] = n          # Throwing Axemen
        if n.endswith("y") and not n.endswith("ey"): var[n[:-1] + "ies"] = n   # Light Cavalries
    formas = sorted(var, key=len, reverse=True)
    return var, re.compile(r"(?<!\w)(?<![Nn]on-)(" + "|".join(re.escape(n) for n in formas) + r")(?:s|es)?(?![\w-])")


_cache_pad = {}
def achados(texto, tabela):
    """Nomes EN no texto, na ordem; o mais longo ganha (Teutonic Knight não conta Knight). Aceita plural."""
    p = _cache_pad.get(id(tabela))
    if p is None: p = _cache_pad[id(tabela)] = _padrao(tabela)
    var, rx = p
    return [var[m.group(1)] for m in rx.finditer(texto)]


def glossario(textos_en, idioma):
    """{nome EN: nome oficial por extenso} dos nomes que aparecem nos textos (o mesmo que o conferidor cobra)."""
    te, tab = oficiais("en"), oficiais(idioma)
    g = {}
    for t in textos_en:
        for n in achados(t, te):
            of = nome_texto(n, tab)
            if of: g[n] = of
    return dict(sorted(g.items()))


if __name__ == "__main__" and sys.argv[1:2] == ["glossario"]:
    # python fandom/nomes.py glossario <idioma> civ/franks unidade/38 ...  -> glossário (JSON) só desses arquivos
    lg, quais = sys.argv[2], sys.argv[3:]
    textos = []
    for q in quais:
        d = json.load(io.open(os.path.join(AQUI, "en", q + ".json"), encoding="utf-8"))
        for k, v in d.items():
            if k in ("tipo", "titulo", "url"): continue
            for x in v: textos += x["itens"] if isinstance(x, dict) else [x]
    sys.stdout.reconfigure(encoding="utf-8")
    print(json.dumps(glossario(textos, lg), ensure_ascii=False, indent=0))
elif __name__ == "__main__":
    for lg in IDIOMAS:
        with io.open(os.path.join(AQUI, "nomes-%s.json" % lg), "w", encoding="utf-8", newline="\n") as f:
            t = oficiais(lg)
            json.dump({k: nome_texto(k, t) for k in sorted(t)}, f, ensure_ascii=False, indent=0)
    print("ok", {lg: len(oficiais(lg)) for lg in IDIOMAS})
