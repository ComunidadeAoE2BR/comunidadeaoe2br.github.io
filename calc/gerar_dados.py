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

# ---------------------------------------------------------------------------------------------
# Bônus de custo e de velocidade de produção por civ, tirados do texto oficial de cada civ
# (help_string_id; inclui o bônus de time, que vale pro próprio jogador). Cada regra:
# (civ, quem, tipo, valores por era [Dark, Feudal, Castle, Imperial])
#   tipo "vel": prédio trabalha +x mais rápido (tempo ÷ (1+x));  tipo "f"/"w"/"g"/"s"/"all": custo −x
# "quem" usa classe de armadura do L0 (1 Infantry, 15 Archer, 8 Cavalry, 28 Cavalry Archer, 23 Gunpowder,
# 20 Siege, 30 Camel, 5 Elephant, 38 Skirmisher, 60 Warship, 16 Ship, 25 Monk), prédio ou nome.
ARM = {int(k): [a["Class"] for a in v.get("Armours", [])] for k, v in UN.items()}
def cl(*cs): return lambda uid, b: any(c in ARM.get(uid, []) for c in cs)
def pred(*bs): return lambda uid, b: b in bs
def nomes(*ns): return lambda uid, b: unidades[uid]["n"] in ns
NAO_MIL = {"Villager", "Trade Cart", "Trade Cog", "Fishing Ship", "Transport Ship", "Monk", "Missionary"}
militar = lambda uid, b: unidades[uid]["n"] not in NAO_MIL and b not in ("Market",)
arq_pe = lambda uid, b: 15 in ARM.get(uid, []) and not {8, 23, 28, 38} & set(ARM.get(uid, []))
SKIRM = ("Skirmisher", "Elite Skirmisher", "Imperial Skirmisher")
SPEAR = ("Spearman", "Pikeman", "Halberdier")
SCOUT = ("Scout Cavalry", "Light Cavalry", "Hussar", "Winged Hussar")
CAMEL = ("Camel Rider", "Heavy Camel Rider", "Imperial Camel Rider")
T4 = lambda x: [x, x, x, x]
REGRAS = [
  # velocidade de produção
  ("Aztecs", militar, "vel", T4(.15)),
  ("Britons", pred("Archery Range"), "vel", T4(.10)),
  ("Goths", pred("Barracks"), "vel", T4(.20)),
  ("Huns", pred("Stable"), "vel", T4(.20)),
  ("Celts", pred("Siege Workshop"), "vel", T4(.20)),
  ("Lithuanians", pred("Monastery"), "vel", T4(.20)),
  ("Bohemians", pred("Market"), "vel", T4(.80)),
  ("Magyars", cl(28), "vel", T4(.25)),
  ("Gurjaras", cl(30, 5), "vel", T4(.25)),
  ("Turks", cl(23), "vel", T4(.25)),
  ("Khitans", nomes(*SKIRM, *SPEAR, *SCOUT), "vel", T4(.15)),
  ("Persians", pred("Town Center", "Dock"), "vel", [.05, .10, .15, .20]),
  # custo
  ("Hindustanis", nomes("Villager"), "all", [.08, .13, .18, .23]),
  ("Berbers", pred("Stable"), "all", [0, 0, .15, .20]),
  ("Byzantines", nomes(*CAMEL, *SKIRM, *SPEAR), "all", T4(.25)),
  ("Goths", cl(1), "all", [.15, .20, .25, .30]),
  ("Huns", cl(28), "all", [0, 0, .10, .20]),
  ("Incas", militar, "f", [.15, .20, .25, .30]),
  ("Italians", cl(23), "all", T4(.20)),
  ("Italians", nomes("Fishing Ship"), "all", T4(.15)),
  ("Koreans", cl(15, 1), "w", T4(.50)),
  ("Koreans", cl(60), "w", T4(.20)),
  ("Magyars", nomes(*SCOUT), "all", T4(.15)),
  ("Malay", nomes("Battle Elephant", "Elite Battle Elephant"), "all", [0, 0, .25, .35]),
  ("Mayans", arq_pe, "all", [0, .10, .20, .30]),
  ("Portuguese", lambda uid, b: True, "g", T4(.20)),
  ("Romans", nomes("Scorpion", "Heavy Scorpion"), "g", T4(.50)),
  ("Slavs", pred("Siege Workshop"), "all", T4(.15)),
  ("Vikings", cl(60), "all", [0, .10, .15, .20]),
  ("Dravidians", cl(20), "w", T4(.33)),
  ("Wei", nomes("Traction Trebuchet", "Lou Chuan"), "all", T4(.25)),
]
mods = {}
for civ, lista in civs.items():
    for uid, e, b in lista:
        m = {}
        for c2, quem, tipo, vals in REGRAS:
            if c2 != civ or not quem(uid, b) or not any(vals): continue
            if tipo == "vel":
                m["tt"] = [round(x * (1 / (1 + v)), 4) for x, v in zip(m.get("tt", T4(1)), vals)]
            else:
                for k in (["f", "w", "g", "s"] if tipo == "all" else [tipo]):
                    if unidades[uid][k]: m[k] = [round(x * (1 - v), 4) for x, v in zip(m.get(k, T4(1)), vals)]
        if m: mods.setdefault(civ, {})[f"{uid}|{b}"] = m
print("bônus de custo/tempo:", {c: len(v) for c, v in mods.items()})

saida = {"melhorias": melhorias, "gratis": gratis, "mods": mods, "antes": antes, "unidades": unidades, "civs": civs, "taxas": TAXAS, "bonus": BONUS,
         "fonte_jogo": "aoe2techtree (update 185872)", "fonte_coleta": "AoE2 DE Tools (Survivalist), 08/12/2026"}
io.open(os.path.join(R, "dados.js"), "w", encoding="utf-8").write(
    "// gerado por calc/gerar_dados.py; não editar à mão\nwindow.CALC = " + json.dumps(saida, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(unidades), "unidades,", len(civs), "civs, prédios:", sorted(PREDIOS))
