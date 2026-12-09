"""Confere a tradução dos JSON da Fandom contra o original em inglês.
Uso: python fandom/conferir.py <idioma> [arquivos...]   (sem arquivos: todos de fandom/<idioma>/)
Sai 0 só se todos passarem. Regras, por arquivo:
- mesmas chaves; tipo/titulo/url iguais ao en; mesmo nº de itens em cada lista e em cada DLC do changelog;
- marcadores do bonus (#uu #ut #cb #tb) no mesmo lugar;
- cada nome do jogo (civ, unidade, prédio, tech) que aparece num item em inglês aparece no item traduzido
  com o nome oficial daquele idioma (strings do jogo; aceita plural/flexão no fim da palavra);
- sem {{ }} < nem caractere quebrado; item longo idêntico ao inglês = não traduzido;
- zh/zh-tw: sem espaço entre caracteres chineses; zh-tw não pode ser cópia do zh.
Grava fandom/disponivel.json: aprovado entra, reprovado sai (a página só mostra o que está lá).
"""
import os, sys, io, json, re, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nomes

AQUI = nomes.AQUI
FIXAS = ("tipo", "titulo", "url")
CJK = r"[㐀-鿿豈-﫿]"


def _acha(oficial, texto, zh):
    """Procura o nome oficial no texto (sem caixa); devolve o texto com o achado apagado, ou None."""
    i = texto.casefold().find(oficial.casefold())
    if i >= 0: return texto[:i] + "\0" * len(oficial) + texto[i + len(oficial):]
    if zh: return None
    # flexão: cada palavra com o fim livre (Aldeão -> Aldeões, Château -> Châteaux, Şövalye -> Şövalyeler)
    partes = [re.escape(w[:max(4, len(w) - 2)] if len(w) > 4 else w) for w in re.split(r"[\s-]+", oficial) if w]
    m = re.search(r"\w*[\s-]+".join(partes), texto, re.I)
    if m: return texto[:m.start()] + "\0" * (m.end() - m.start()) + texto[m.end():]
    return None


def _item(en, tr, idioma, onde, tab_en, tab):
    p = []
    zh = idioma.startswith("zh")
    if not isinstance(tr, str) or not tr.strip():
        return ["%s: item vazio" % onde]
    for marca in ("{{", "}}", "<", "�", "???"):
        if marca in tr: p.append("%s: tem %r" % (onde, marca))
    if idioma != "en" and len(en) > 25 and tr.strip() == en.strip():
        p.append("%s: igual ao inglês (não traduzido)" % onde)
    if zh and re.search(CJK + r" +" + CJK, tr):
        p.append("%s: espaço entre caracteres chineses" % onde)
    resto = tr
    esperados = set()
    for n in nomes.achados(en, tab_en):
        of = nomes.por_extenso(n, tab)
        if of: esperados.add(of)
    for of in sorted(esperados, key=len, reverse=True):
        r = _acha(of, resto, zh)
        if r is None: p.append("%s: falta o nome oficial %r" % (onde, of))
        else: resto = r
    return p


def confere(en, tr, idioma):
    p = []
    tab_en, tab = nomes.oficiais("en"), nomes.oficiais(idioma)
    if set(en) != set(tr):
        return ["chaves diferentes: faltam %s, sobram %s" % (sorted(set(en) - set(tr)), sorted(set(tr) - set(en)))]
    for k in FIXAS:
        if en.get(k) != tr.get(k): p.append("%s mudou (tem que ficar igual ao en)" % k)
    for k, v in en.items():
        if k in FIXAS: continue
        w = tr[k]
        if not isinstance(w, list) or len(w) != len(v):
            p.append("%s: %s itens, en tem %d" % (k, len(w) if isinstance(w, list) else "?", len(v))); continue
        for i, (a, b) in enumerate(zip(v, w)):
            onde = "%s[%d]" % (k, i)
            if k == "changelog":
                if not isinstance(b, dict) or set(b) != {"dlc", "itens"}:
                    p.append("%s: formato errado" % onde); continue
                if len(b["itens"]) != len(a["itens"]):
                    p.append("%s (%s): %d itens, en tem %d" % (onde, a["dlc"], len(b["itens"]), len(a["itens"]))); continue
                for j, (x, y) in enumerate(zip(a["itens"], b["itens"])):
                    p += _item(x, y, idioma, "%s.itens[%d]" % (onde, j), tab_en, tab)
            elif k == "bonus" and a.startswith("#"):
                if b != a: p.append("%s: marcador %r virou %r" % (onde, a, b))
            else:
                p += _item(a, b, idioma, onde, tab_en, tab)
    return p


def _textos(d):
    for k, v in d.items():
        if k in FIXAS: continue
        for x in v:
            if isinstance(x, dict): yield from x["itens"]
            else: yield x


def _disponivel():
    """fandom/disponivel.json: {idioma: ["civ/franks", ...]} só com o que passou. A página só busca o que está aqui."""
    a = os.path.join(AQUI, "disponivel.json")
    return json.load(io.open(a, encoding="utf-8")) if os.path.exists(a) else {}


def main(argv):
    if not argv: print(__doc__); return 2
    idioma, arqs = argv[0], argv[1:]
    if idioma not in nomes.IDIOMAS: print("idioma?", idioma); return 2
    if not arqs: arqs = sorted(glob.glob(os.path.join(AQUI, idioma, "*", "*.json")))
    if not arqs: print("nenhum arquivo em fandom/%s/" % idioma); return 1
    ruins = 0
    disp = _disponivel()
    lista = set(disp.get(idioma, []))
    for a in arqs:
        a = os.path.abspath(a)
        tipo, nome = os.path.basename(os.path.dirname(a)), os.path.basename(a)
        rel = "%s/%s/%s" % (idioma, tipo, nome)
        try:
            tr = json.load(io.open(a, encoding="utf-8"))
            en = json.load(io.open(os.path.join(AQUI, "en", tipo, nome), encoding="utf-8"))
        except Exception as e:
            print("REPROVADO", rel, "-", e); ruins += 1; lista.discard(tipo + "/" + nome[:-5]); continue
        p = confere(en, tr, idioma)
        if idioma == "zh-tw":
            z = os.path.join(AQUI, "zh", tipo, nome)
            if os.path.exists(z):
                zt = list(_textos(json.load(io.open(z, encoding="utf-8"))))
                tw = list(_textos(tr))
                iguais = sum(1 for x, y in zip(zt, tw) if x == y and len(x) > 10)
                if tw and iguais > len(tw) / 2: p.append("zh-tw igual ao zh em %d de %d itens" % (iguais, len(tw)))
        if p:
            ruins += 1; lista.discard(tipo + "/" + nome[:-5])
            print("REPROVADO", rel)
            for x in p: print("   -", x)
        else:
            print("ok", rel); lista.add(tipo + "/" + nome[:-5])
    disp[idioma] = sorted(lista)
    with io.open(os.path.join(AQUI, "disponivel.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(dict(sorted(disp.items())), f, ensure_ascii=False, indent=1)
    print("%d de %d arquivos passaram" % (len(arqs) - ruins, len(arqs)))
    return 1 if ruins else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
