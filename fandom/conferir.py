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
import functools, os, sys, io, json, re, glob, unicodedata, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nomes

AQUI = nomes.AQUI
FIXAS = ("tipo", "titulo", "url")
CJK = r"[㐀-鿿豈-﫿]"


def _dobra(s):
    """Minúscula sem acento, um caractere por caractere (as posições batem com o texto original): Ställe -> stalle."""
    return "".join(unicodedata.normalize("NFD", c.lower())[0] if c.lower() else c for c in s)


def _apaga(texto, a, b):
    return texto[:a] + "\0" * (b - a) + texto[b:]


def _acha(oficial, texto, zh):
    """Procura o nome oficial no texto; devolve o texto com o achado apagado, ou None.
    Aceita: caixa e acento diferentes; flexão no fim de cada palavra (Aldeão -> Aldeões, Stall -> Ställe,
    Franken -> fränkischen); em chinês, nome de civ sem o sufixo 人/國/国/族 (蜀國 -> 蜀, 法蘭克人 -> 法蘭克)."""
    t, o = _dobra(texto), _dobra(oficial)
    i = t.find(o)
    if i >= 0: return _apaga(texto, i, i + len(o))
    if zh:
        if len(o) >= 2 and o[-1] in "人國国族":
            i = t.find(o[:-1])
            if i >= 0: return _apaga(texto, i, i + len(o) - 1)
        return None
    # radical: palavra longa perde até 3 letras (sufixo -lar/-ler do turco), curta até 2, nunca menos de 4
    partes = [re.escape(w[:max(4, len(w) - (3 if len(w) >= 7 else 2))] if len(w) > 4
                        else w[:-1] if len(w) >= 3 and w[-1] in "lr" else w)       # Azul -> Azuis, Mar -> Mares
              for w in re.split(r"[\s-]+", o) if w]
    m = re.search(r"\w*[\s-]+".join(partes), t)
    if m: return _apaga(texto, m.start(), m.end())
    # turco: composto com possessivo no fim (Harp Fili -> Harp Filleri, Bombardıman Topu -> Bombardıman Topları)
    ws = [w for w in re.split(r"[\s-]+", o) if w]
    if len(ws) >= 2 and re.search(r"s?[ıiuü]$", ws[-1]):
        raiz = re.sub(r"s?[ıiuü]$", "", ws[-1])
        if len(raiz) >= 3:
            m = re.search(r"\w*[\s-]+".join(partes[:-1] + [re.escape(raiz)]), t)
            if m: return _apaga(texto, m.start(), m.end())
    return None


# títulos de expansão/DLC/campanha: nome de unidade dentro deles não é exigido (o título pode ficar em inglês)
TITULOS = re.compile(r"Knights of the Mediterranean|The Last Chieftains|The Last Khans|The African Kingdoms|"
                     r"The Conquerors|The Age of Kings|The Forgotten|Rise of the Rajas|Lords of the West|"
                     r"Dawn of the Dukes|Dynasties of India|Return of Rome|The Mountain Royals|"
                     r"Victors and Vanquished|The Three Kingdoms|The Viking Sagas|Battle for Greece|"
                     r"Chronicles: [A-Z][\w ]+|Definitive Edition|HD Edition|"
                     r"House of [A-Z]\w+|House [A-Z]\w+|Royal House|"
                     r"Architecture style|Chariot Archers?|Chariots?|Sogdian Cataphracts?|Gate of the Sun|[Ff]ast[- ]Castle|Castle[- ]drop|Post-Imperial Age|Age [Oo]f Chivalry(?:: Hegemony)?|"
                     r"Age of Mythology|Age of Empires(?: I{1,3}| IV| Online)?(?=\W)")   # estilo visual; unidades do AoE1   # House = dinastia, não a construção


@functools.lru_cache(None)
def _civs_en():
    import json as _j
    D = _j.load(io.open(nomes.DATA, encoding="utf-8"))
    return frozenset(D["civs"])


def _item(en, tr, idioma, onde, tab_en, tab):
    p = []
    zh = idioma.startswith("zh")
    if not isinstance(tr, str) or not tr.strip():
        return ["%s: item vazio" % onde]
    for marca in ("{{", "}}", "�", "???"):
        if marca in tr: p.append("%s: tem %r" % (onde, marca))
    if re.search(r"<[a-zA-Z/!]", tr): p.append("%s: tem marcação HTML" % onde)
    if idioma != "en" and len(en) > 25 and tr.strip() == en.strip():
        p.append("%s: igual ao inglês (não traduzido)" % onde)
    if zh and re.search(CJK + r" +" + CJK, tr):
        p.append("%s: espaço entre caracteres chineses" % onde)
    resto = tr
    esperados = set()
    # "Castle/Imperial Age": eras abreviadas com barra (não é o prédio); cada idioma escreve de um jeito, não exijo
    en = re.sub(r"\b(?:Dark|Feudal|Castle|Imperial)(?:(?:/|,\s*|\s+(?:and|or|to)\s+)(?:the\s+)?(?:Dark|Feudal|Castle|Imperial))+ Ages?\b",
                " ", en)                                    # "Castle and Imperial Ages", "Feudal, Castle or Imperial Age"
    en = re.sub(r"\((?:Dark|Feudal|Castle|Imperial)(?: Age)?\)", " ", en)   # "(Castle)" entre parênteses = era
    # "5% (Feudal)/10% Castle/15% Imperial Age": era encostada numa barra
    if re.search(r"\bAges?\b", en):
        en = re.sub(r"\(?\b(?:Dark|Feudal|Castle|Imperial)\b\)?(?=\s*/)|(?<=/)\s*(?:[\d.]+%\s*)?\(?\b(?:Dark|Feudal|Castle|Imperial)\b\)?",
                    " ", en)
    en = en.replace("Elephants Archer", "Elephant Archer")   # erro de digitação do wiki
    livre = onde.startswith(("historia", "trivia"))   # texto histórico: "Chinese" adjetivo não exige o nome da civ
    for n in nomes.achados(TITULOS.sub(" ", en), tab_en):
        if livre and n in _civs_en(): continue
        if livre and n[:1].isupper() and re.search(r"(?<!\w)" + re.escape(n[:1].lower() + n[1:]), en): continue   # 'boyars' = classe social, não a unidade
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
    # vários idiomas rodam em paralelo: relê e grava só a linha deste idioma, com trava
    trava = os.path.join(AQUI, "disponivel.lock")
    for _ in range(600):
        try: fd = os.open(trava, os.O_CREAT | os.O_EXCL); break
        except FileExistsError: time.sleep(0.1)
    else: fd = None                                    # trava esquecida há 60 s: segue
    try:
        # aplica só o que ESTA rodada decidiu (outros processos do mesmo idioma podem ter gravado no meio)
        decididos = {os.path.basename(os.path.dirname(os.path.abspath(a))) + "/" + os.path.basename(a)[:-5] for a in arqs}
        disp = _disponivel()
        atual = {q for q in set(disp.get(idioma, [])) - decididos
                 if os.path.exists(os.path.join(AQUI, idioma, q + ".json"))}   # arquivo apagado sai da lista
        disp[idioma] = sorted(atual | (lista & decididos))
        tmp = os.path.join(AQUI, "disponivel.json.tmp")
        with io.open(tmp, "w", encoding="utf-8", newline="\n") as f:
            json.dump(dict(sorted(disp.items())), f, ensure_ascii=False, indent=1)
        os.replace(tmp, os.path.join(AQUI, "disponivel.json"))
    finally:
        if fd is not None: os.close(fd)
        try: os.remove(trava)
        except OSError: pass
    print("%d de %d arquivos passaram" % (len(arqs) - ruins, len(arqs)))
    return 1 if ruins else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
