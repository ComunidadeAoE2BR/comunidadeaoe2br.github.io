"""Gera calc/dados.js (calculadora de aldeões).
- Unidades, custo, tempo de treino, prédio e era: dados do jogo (aoe2techtree, update 185872),
  lidos com C:/wikillm/tools/aoe2data.py. Junta pelo id numérico, nunca pelo nome.
- Taxas de coleta e bônus de coleta das civs: AoE2 DE Tools (Survivalist),
  https://aoe2-de-tools.herokuapp.com/villagers-required/ (consultado em 08/12/2026).
  Economia não existe nos dados do jogo: esses números vivem ou morrem nessa fonte.
Rodar: python calc/gerar_dados.py
"""
import sys, json, io, os, re
sys.path.insert(0, "C:/wikillm/tools")
import aoe2data as d

R = os.path.dirname(os.path.abspath(__file__))
TREES = "C:/wikillm/raw/data/aoe2techtree/trees"
D = d.load_data_json()
UN = D["data"]["Unit"]

# prédios que treinam unidade de exército/eco (o resto não interessa aqui)
PREDIOS = {}
unidades = {}
civs = {}
for f in sorted(os.listdir(TREES)):
    t = json.load(io.open(os.path.join(TREES, f), encoding="utf-8"))
    nome_civ = f[:-5].capitalize()
    lista = []
    for n in t["units_techs"]:
        if not n["id"].startswith("Unit_") or n["node_status"] == "NotAvailable": continue
        uid = n["node_id"]
        u = UN.get(str(uid))
        if not u or not u.get("Cost") or not u.get("TrainTime"): continue
        nome = d.display_name("Unit", uid)
        bnome = d.display_name("Building", n["building_id"]) or ""
        if not nome: continue
        c = u["Cost"]
        if uid not in unidades:
            unidades[uid] = {"n": nome, "tt": u["TrainTime"],
                             "f": c.get("Food", 0), "w": c.get("Wood", 0), "g": c.get("Gold", 0), "s": c.get("Stone", 0)}
        PREDIOS[bnome] = 1
        if uid not in [x[0] for x in lista]: lista.append([uid, n.get("age_id") or 1, bnome])
    civs[nome_civ] = lista

# taxas por segundo, por nível (fonte: AoE2 DE Tools)
TAXAS = {
  "food": {"farmer": 0.3383, "farm heavy plow": 0.35333, "wheelbarrow": 0.38383, "wheelbarrow heavy plow": 0.386, "hand cart": 0.4,
           "shepherd": 0.33, "hunter": 0.41, "forager": 0.31},
  "wood": {"lumberjack": 0.39, "double-bit axe": 0.47, "bow saw": 0.56, "two-man saw": 0.62},
  "gold": {"gold miner": 0.38, "gold mining": 0.44, "gold shaft mining": 0.5},
  "stone": {"stone miner": 0.36, "stone mining": 0.41, "stone shaft mining": 0.48},
}
# Pesca ficou de fora da v1 (o bônus dos Japanese muda por era).
# bônus de coleta por civ (mesma fonte). Número < 1 = +%; número >= 1 = taxa fixa por minuto.
BONUS = {
  "Armenians": {"double-bit axe": .04, "bow saw": .04, "two-man saw": .04, "gold mining": .04, "gold shaft mining": .04, "stone mining": .04, "stone shaft mining": .04},
  "Aztecs": {"farmer": 22.46, "farm heavy plow": 22.98, "wheelbarrow": 23.9, "wheelbarrow heavy plow": 24.0, "hand cart": 24.0},
  "Slavs": {"farmer": 23.34, "farm heavy plow": 24.38, "wheelbarrow": 26.45, "wheelbarrow heavy plow": 26.68, "hand cart": 27.6},
  "Berbers": {"farmer": 20.88, "farm heavy plow": 21.61, "wheelbarrow": 23.13, "wheelbarrow heavy plow": 23.64, "hand cart": 24.0},
  "Mayans": {"farmer": 19.5, "farm heavy plow": 20.04, "wheelbarrow": 21.59, "wheelbarrow heavy plow": 22.06, "hand cart": 24.12},
  "Khmer": {"farmer": 21.48, "farm heavy plow": 22.11, "wheelbarrow": 23.56, "wheelbarrow heavy plow": 23.77, "hand cart": 24.0},
  "Mongols": {"hunter": .4}, "Britons": {"shepherd": .25}, "Franks": {"forager": .15}, "Mapuche": {"forager": .25},
  "Celts": {"lumberjack": .15, "double-bit axe": .15, "bow saw": .15, "two-man saw": .15},
  "Koreans": {"stone miner": .2, "stone mining": .2, "stone shaft mining": .2},
  "Turks": {"gold miner": .25, "gold mining": .25, "gold shaft mining": .25},
  "Malians": {"gold miner": .1, "gold mining": .1, "gold shaft mining": .1},
  "Romans": {k: .05 for k in ["farmer", "farm heavy plow", "wheelbarrow", "wheelbarrow heavy plow", "hand cart", "hunter", "shepherd", "forager",
             "lumberjack", "double-bit axe", "bow saw", "two-man saw", "gold miner", "gold mining", "gold shaft mining", "stone miner", "stone mining", "stone shaft mining"]},
  "Danes": {k: .05 for k in ["farmer", "farm heavy plow", "wheelbarrow", "wheelbarrow heavy plow", "hand cart", "hunter", "shepherd", "forager"]},
}
# Melhorias de coleta: id, era e quais civs têm vêm dos dados do jogo; o nome oficial em cada idioma
# vem dos arquivos de texto da instalação (resources/<idioma>/strings), pelo LanguageNameId.
GAME = "C:/Program Files (x86)/Steam/steamapps/common/AoE2DE/resources"
IDIOMAS = {"pt": "br", "en": "en", "es": "es", "de": "de", "fr": "fr", "tr": "tr", "zh": "zh", "zh-tw": "tw"}
textos = {}
for site, pasta in IDIOMAS.items():
    tb = {}
    for linha in io.open(f"{GAME}/{pasta}/strings/key-value/key-value-strings-utf8.txt", encoding="utf-8"):
        m = re.match(r'^(\d+)\s+"(.*)"', linha)
        if m: tb[int(m.group(1))] = m.group(2)
    textos[site] = tb
TECH = D["data"]["Tech"]
MEL = ["Double-Bit Axe", "Bow Saw", "Two-Man Saw", "Horse Collar", "Heavy Plow", "Crop Rotation",
       "Wheelbarrow", "Hand Cart", "Gold Mining", "Gold Shaft Mining", "Stone Mining", "Stone Shaft Mining"]
melhorias = {}
for nome in MEL:
    kind, tid = d.resolve(nome)
    lid = TECH[str(tid)]["LanguageNameId"]
    melhorias[tid] = {"en": nome, "e": d.modal_age(nome), "civs": sorted(c.capitalize() if c.isupper() else c for c in d.availability(nome)),
                      "nm": {k: textos[k].get(lid, nome) for k in IDIOMAS}}
# Bônus econômico das civs, lido do texto oficial de cada civ (help_string_id em locales/en/strings.json):
# - "X free": melhoria de coleta grátis (sai sozinha quando a era chega)
# - "Economic upgrades available one age earlier": melhorias uma era antes (Burgundians)
STR = json.load(io.open("C:/wikillm/raw/data/aoe2techtree/locales/en/strings.json", encoding="utf-8"))
PREDIO_TECHS = {"Mill technologies": ["Horse Collar", "Heavy Plow", "Crop Rotation"],
                "Mining Camp technologies": ["Gold Mining", "Gold Shaft Mining", "Stone Mining", "Stone Shaft Mining"],
                "Lumber Camp technologies": ["Double-Bit Axe", "Bow Saw", "Two-Man Saw"]}
por_nome = {v["en"]: k for k, v in melhorias.items()}
gratis, antes = {}, {}
for civ, v in D["civs"].items():
    txt = re.sub(r"<[^>]+>", "", STR.get(str(v["help_string_id"]), ""))
    for linha in re.split(r"\n|•", txt):
        linha = linha.strip()
        if re.search(r"\bfree\b", linha):
            ids = [por_nome[n] for k, ns in PREDIO_TECHS.items() if k in linha for n in ns]
            ids += [por_nome[n] for n in por_nome if re.search(r"\b" + re.escape(n) + r"\b", linha)]
            if ids: gratis[civ] = sorted(set(gratis.get(civ, []) + ids))
        if "Economic upgrades available one age earlier" in linha: antes[civ] = 1
print("grátis:", {c: [melhorias[i]["en"] for i in ids] for c, ids in gratis.items()}, "uma era antes:", antes)
saida = {"melhorias": melhorias, "gratis": gratis, "antes": antes, "unidades": unidades, "civs": civs, "taxas": TAXAS, "bonus": BONUS,
         "fonte_jogo": "aoe2techtree (update 185872)", "fonte_coleta": "AoE2 DE Tools (Survivalist), 08/12/2026"}
io.open(os.path.join(R, "dados.js"), "w", encoding="utf-8").write(
    "// gerado por calc/gerar_dados.py; não editar à mão\nwindow.CALC = " + json.dumps(saida, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(unidades), "unidades,", len(civs), "civs, prédios:", sorted(PREDIOS))
