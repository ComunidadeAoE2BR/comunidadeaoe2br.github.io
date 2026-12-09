"""Extrai as seções de uma página da Age of Empires Wiki (Fandom, HTML do action=parse) em texto limpo.
Saída (tipo civ):     {"tipo","titulo","url","visao","bonus","historia","changelog","trivia"}
Saída (tipo unidade): igual, sem "bonus".
- visao: parágrafos da introdução + Overview (civ) ou + Tactics (unidade).
- bonus: itens de Characteristics, cada subgrupo aberto por um marcador fixo (não se traduz):
  "#uu" unidade única, "#ut" techs únicas, "#cb" bônus da civ, "#tb" bônus de time.
- changelog: [{"dlc": nome da DLC, "itens": [...]}], na ordem da página.
- historia: parágrafos e citações de History; trivia: itens de Trivia.
Rodar sozinho: python fandom/extrair.py  (regrava fandom/en/ a partir do cache e de titulos.json)
"""
import html.parser, re, os, io, json, urllib.parse

AQUI = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(AQUI, "_cache")
BASE = "https://ageofempires.fandom.com/wiki/"


def arquivo_cache(titulo):
    return os.path.join(CACHE, titulo.replace(" ", "_").replace("/", "_") + ".json")


def url_de(titulo):
    return BASE + urllib.parse.quote(titulo.replace(" ", "_"), safe="()_:,'")


def limpa(s):
    s = s.replace(" ", " ").replace("​", "").replace("�", "")
    s = re.sub(r"\[\d+\]|\[note \d+\]|\[citation needed\]", "", s)
    s = re.sub(r"(?<=\S)\*(?=[\s:,.)]|$)", "", s)          # marca de nota "Companies:*"
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"\s+([,.;:)!?])", r"\1", s).replace("( ", "(")
    return s.strip()


def sem_galeria(s):
    """Tira o que aponta pra galeria/imagens da Fandom, que a página não mostra; o resto da frase fica.
    "(a render of the Knight is seen in the gallery below)" sai inteiro; "etc. as depicted in gallery" perde a
    referência; "imitating graphic art such as this and this" (links pra imagens) sai até o ponto."""
    s = re.sub(r",?\s*(?:as )?(?:depicted|shown|seen|pictured) (?:in|on) (?:the )?gallery(?: below| above)?", "", s, flags=re.I)
    s = re.sub(r"\s*\([^()]*\b(?:gallery|render|pictured|screenshot)\b[^()]*\)", "", s, flags=re.I)
    s = re.sub(r",[^,.]*\bsuch as this(?: and this)?(?=\.)", "", s, flags=re.I)
    frases = re.split(r"(?<=[.!?])\s+", s)
    frases = [f for f in frases if not re.search(r"\bgaller(?:y|ies)\b|\bpictured\b", f, re.I)]
    return limpa(" ".join(frases))


# subárvores que não viram texto
def _pula(tag, a):
    cl = set((a.get("class") or "").split())
    if tag == "annotation": return True                    # LaTeX da fórmula ({displaystyle ...})
    if tag in ("aside", "style", "script", "figure", "sup", "noscript", "svg"):
        return tag != "sup" or "reference" in cl
    if a.get("id") == "toc" or a.get("typeof", "").startswith("mw:File"):
        return True
    if cl & {"mw-editsection", "toc", "hatnote", "dablink", "navbox", "gallery", "wikia-gallery", "tabber",
             "wds-tabber", "reference", "references", "mw-references-wrap", "thumb", "noprint", "mw-empty-elt"}:
        return True
    if tag == "table":
        return not _citacao(a)
    return False


def _citacao(a):
    s = (a.get("style") or "").replace(" ", "")
    return "margin:0auto1em" in s and a.get("cellpadding") == "0"


class _P(html.parser.HTMLParser):
    VAZIAS = {"br", "img", "hr", "input", "meta", "link", "wbr", "source", "col"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.blocos = []        # (tipo, texto, h2, h3)
        self.pilha = []         # tags abertas: (tag, pula, papel)
        self.pulando = 0
        self.buf = None; self.papel = None
        self.h2 = ""; self.h3 = ""; self.hbuf = None; self.hid = None
        self.li = 0

    def _emite(self):
        if self.buf is not None:
            t = limpa("".join(self.buf))
            if t: self.blocos.append((self.papel, t, self.h2, self.h3))
        self.buf = None; self.papel = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in self.VAZIAS:
            if tag == "br" and self.buf is not None and not self.pulando: self.buf.append(" ")
            return
        pula = self.pulando > 0 or _pula(tag, a)
        papel = None
        if not pula:
            if tag in ("h2", "h3"):
                self._emite(); self.hbuf = []; self.hid = None; papel = tag
            elif tag == "span" and "mw-headline" in (a.get("class") or "") and self.hbuf is not None:
                self.hid = a.get("id")
            elif tag == "p" and self.li == 0:
                self._emite(); self.buf = []; self.papel = "p"
            elif tag in ("li", "dd"):
                self._emite(); self.buf = []; self.papel = "li"; self.li += 1; papel = "li"
            elif tag in ("ul", "ol", "dl") and self.li:
                self._emite()                          # item pai sai antes dos filhos
            elif tag == "td" and (a.get("style") or "").replace(" ", "").startswith("padding:.5em1em"):
                self._emite(); self.buf = []; self.papel = "citacao"; papel = "td"
            elif tag == "td" and a.get("colspan") == "3":
                pula = True                            # "—Description"
        self.pilha.append((tag, pula, papel))
        if pula: self.pulando += 1

    def handle_endtag(self, tag):
        if tag in self.VAZIAS: return
        # fecha até achar a tag (HTML da Fandom é bem formado; isso só protege)
        while self.pilha:
            t, pula, papel = self.pilha.pop()
            if pula: self.pulando -= 1
            if papel in ("h2", "h3") and self.hbuf is not None:
                txt = limpa("".join(self.hbuf))
                if papel == "h2": self.h2 = self.hid or txt.replace(" ", "_"); self.h3 = ""
                else: self.h3 = txt
                self.hbuf = None
            elif papel == "li":
                self._emite(); self.li -= 1
            elif papel == "td":
                self._emite()
            elif t == "p" and not pula and self.papel == "p":
                self._emite()
            if t == tag: break

    def handle_data(self, d):
        if self.pulando: return
        if self.hbuf is not None: self.hbuf.append(d)
        elif self.buf is not None: self.buf.append(d)


GRUPO = {"Unique_unit": "#uu", "Unique_units": "#uu", "Unique_technologies": "#ut", "Unique_technology": "#ut",
         "Civilization_bonuses": "#cb", "Civilization_bonus": "#cb", "Team_bonus": "#tb", "Team_bonuses": "#tb"}


def secoes(html_txt, tipo, titulo=""):
    p = _P(); p.feed(html_txt); p.close(); p._emite()
    d = {"tipo": tipo, "titulo": titulo, "url": url_de(titulo) if titulo else "",
         "visao": [], "bonus": [], "historia": [], "changelog": [], "trivia": []}
    extra = "Overview" if tipo == "civ" else "Tactics"
    grupo = None
    for papel, txt, h2, h3 in p.blocos:
        if h2 == "":
            if papel == "p": d["visao"].append(txt)
        elif h2 == extra:
            if papel in ("p", "li"): d["visao"].append(txt)
        elif tipo == "civ" and h2 in ("Characteristics",) and h3:
            g = GRUPO.get(h3.replace(" ", "_"))
            if not g or papel not in ("p", "li"): continue
            if g != grupo: d["bonus"].append(g); grupo = g
            d["bonus"].append(txt)
        elif h2 == "Changelog" and h3:
            if papel not in ("p", "li"): continue
            if not d["changelog"] or d["changelog"][-1]["dlc"] != h3:
                d["changelog"].append({"dlc": h3, "itens": []})
            d["changelog"][-1]["itens"].append(txt)
        elif h2 == "History":
            if papel in ("p", "citacao", "li"): d["historia"].append(txt)
        elif h2 == "Trivia":
            if papel in ("li", "p"): d["trivia"].append(txt)
    for k in ("visao", "historia", "trivia"):
        d[k] = [x for x in map(sem_galeria, d[k]) if x]
    for c in d["changelog"]:
        c["itens"] = [x for x in map(sem_galeria, c["itens"]) if x]
    if tipo != "civ": del d["bonus"]
    return d


def extrai_tudo():
    """Regrava fandom/en/ a partir do cache. Várias unidades na mesma página da Fandom (Knight/Elite..., redirecionadas):
    só uma vira arquivo (a de nome igual ao título, senão a de id menor) e as outras vão pra fandom/alias.json
    {"unidade/<id>": "unidade/<id da página>"}, que a página segue."""
    tit = json.load(io.open(os.path.join(AQUI, "titulos.json"), encoding="utf-8"))
    s = io.open(os.path.join(AQUI, "..", "batalha", "dados.js"), encoding="utf-8").read()
    nomes_u = {k: u["n"] for k, u in json.loads(s[s.index("{"):s.rindex("}") + 1])["unidades"].items()}
    n, alias = 0, {}
    for tipo, mapa in (("civ", tit["civ"]), ("unidade", tit["unidade"])):
        os.makedirs(os.path.join(AQUI, "en", tipo), exist_ok=True)
        por_titulo = {}
        for chave, titulo in mapa.items():
            if titulo: por_titulo.setdefault(titulo, []).append(chave)
        for titulo, chaves in por_titulo.items():
            base = titulo.replace(" (Age of Empires II)", "")
            chaves.sort(key=lambda c: (nomes_u.get(c) != base, int(c) if c.isdigit() else 0, c))
            chave = chaves[0]
            for outra in chaves[1:]:
                alias["%s/%s" % (tipo, outra)] = "%s/%s" % (tipo, chave)
                velho = os.path.join(AQUI, "en", tipo, outra + ".json")
                if os.path.exists(velho): os.remove(velho)
            arq = arquivo_cache(titulo)
            if not os.path.exists(arq): continue
            h = json.load(io.open(arq, encoding="utf-8"))["parse"]["text"]["*"]
            d = secoes(h, tipo, titulo)
            with io.open(os.path.join(AQUI, "en", tipo, chave + ".json"), "w", encoding="utf-8", newline="\n") as f:
                json.dump(d, f, ensure_ascii=False, indent=1)
            n += 1
    with io.open(os.path.join(AQUI, "alias.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(dict(sorted(alias.items())), f, ensure_ascii=False, indent=1)
    return n


if __name__ == "__main__":
    print(extrai_tudo(), "páginas extraídas")
