"""Gera batalha/dados.js (simulador de batalha).
- Stats das unidades, melhorias e o que cada civ tem: dados do jogo (aoe2techtree, update 185872),
  lidos com C:/wikillm/tools/aoe2data.py. Junta pelo id numérico, nunca pelo nome.
- Efeito de cada melhoria: o texto oficial da melhoria (strings do jogo), escrito à mão em MELH abaixo.
- Qual melhoria vale pra qual unidade: a cláusula "Upgrades: ..." da descrição oficial da unidade.
- Bônus de combate das civs: o texto oficial de cada civ, à mão em REGRAS (só o que dá pra simular).
- Desconto de custo das civs: reaproveita calc/dados.js (mesmas regras da calculadora de aldeões).
Ressalva: o aoe2techtree guarda um bloco de stats por unidade, o da primeira era dela. O que muda ao passar
de era (Scout Cavalry, Camel Scout, Serjeant, Eagle Scout) está em ERA, e os efeitos especiais (Konnik que
segue a pé, atropelamento, carga, flechas extras...) em ESP: os dois conferidos em 18/12/2026 no arquivo do
jogo instalado (empires2_x2_p1.dat, lido com genieutils-py); o que não fica lá vem da ficha da unidade na
Age of Empires Wiki (marcado com "wiki").
Rodar: python batalha/gerar_dados.py
"""
import sys, json, io, os, re
sys.path.insert(0, "C:/wikillm/tools")
import aoe2data as d

R = os.path.dirname(os.path.abspath(__file__))
TREES = "C:/wikillm/raw/data/aoe2techtree/trees"
D = d.load_data_json()
UN = D["data"]["Unit"]
# mudanças do patch que veio depois da cópia em raw/ (conferidas no aoe2techtree.net e no .dat em 19/12/2026)
for i, hp in (("873", 220), ("875", 270)): UN[i]["HP"] = hp; UN[i]["Cost"] = {"Food": 70, "Gold": 80}
UN["2569"]["Speed"] = 1.45
for a in UN["2550"]["Attacks"]:
    if a["Class"] in (8, 30): a["Amount"] = 2

# ---- melhorias (id da tech -> efeito). Texto oficial em comentário.
MELH = {
    67: {"n": "Forging", "atkm": 1},             # Infantry, Cavalry and Hulk-line +1 attack
    68: {"n": "Iron Casting", "atkm": 1},
    75: {"n": "Blast Furnace", "atkm": 2},
    74: {"n": "Scale Mail Armor", "am": 1, "ap": 1},   # Infantry +1 melee/+1 pierce armor
    76: {"n": "Chain Mail Armor", "am": 1, "ap": 1},
    77: {"n": "Plate Mail Armor", "am": 1, "ap": 2},
    81: {"n": "Scale Barding Armor", "am": 1, "ap": 1},
    82: {"n": "Chain Barding Armor", "am": 1, "ap": 1},
    80: {"n": "Plate Barding Armor", "am": 1, "ap": 2},
    211: {"n": "Padded Archer Armor", "am": 1, "ap": 1},
    212: {"n": "Leather Archer Armor", "am": 1, "ap": 1},
    219: {"n": "Ring Archer Armor", "am": 1, "ap": 2},
    199: {"n": "Fletching", "atkp": 1, "rng": 1},  # +1 attack, +1 range
    200: {"n": "Bodkin Arrow", "atkp": 1, "rng": 1},
    201: {"n": "Bracer", "atkp": 1, "rng": 1},
    47: {"n": "Chemistry", "atkp": 1},           # Foot Archers, Skirmishers, Mounted Archers +1 attack
    435: {"n": "Bloodlines", "hp": 20},          # Mounted Units +20 HP
    39: {"n": "Husbandry", "vel": 0.10},         # Mounted Units move +10% faster
    215: {"n": "Squires", "vel": 0.10},          # Infantry moves +10% faster
    437: {"n": "Thumb Ring", "acc": 100, "cad": 1 / .85 - 1,          # no .dat: recarga x0,85; Cavalry Archer, War Wagon e Mounted Crossbowman x0,9; Chu Ko Nu x0,8; Guecha não muda
          "cadDe": {**{i: 1 / .9 - 1 for i in (39, 474, 827, 829, 2700, 2701)}, 73: .25, 559: .25, 185: 0, 2562: 0, 2564: 0, 771: 0, 773: 0}},  # Archery Units attack +15% faster; 100% accuracy
    436: {"n": "Parthian Tactics", "am": 1, "ap": 2, "vs": [[27, 2]]},  # +1/+2 armor; +2 vs Spearman-line
    875: {"n": "Gambesons", "ap": 1},            # Militia-line ... +1 pierce armor
    213: {"n": "Wheelbarrow", "vel": .10}, 249: {"n": "Hand Cart", "vel": .11},      # só aldeão
    22: {"n": "Loom", "hp": 15, "am": 1, "ap": 2},
    1452: {"n": "Cranequins", "rng": 1, "vs": [[1, 2]]},      # Mounted Crossbowman, Imperial
    377: {"n": "Siege Engineers", "rng": 1},     # Ranged Siege Weapons +1 range
}

def classes(u):
    return {a["Class"] for a in u.get("Armours", [])}

# unidades sem descrição oficial nos dados: melhorias à mão
MEL_MAO = {
    1759: [199, 200, 201, 211, 212, 219, 47, 39, 435, 437, 436], 1761: [199, 200, 201, 211, 212, 219, 47, 39, 435, 437, 436],  # Ratha à distância
    1252: [67, 68, 75, 74, 76, 77, 215], 1253: [67, 68, 75, 74, 76, 77, 215],                    # Konnik a pé: infantaria
}
# onde a descrição oficial não bate com o efeito da tecnologia no arquivo do jogo (.dat, conferido em 18/12/2026)
SEM_CHEMISTRY = {36, 1709, 1704, 1706, 1904, 1907, 1001, 1003}
MEL_MAIS = {873: [436], 875: [436], 1010: [436], 1012: [436], 2700: [436, 1452], 2701: [436, 1452], 83: [22, 213, 249], 8: [437], 530: [437],
            827: [435, 436], 829: [435, 436], 1013: [67, 68, 75, 215], 1015: [67, 68, 75, 215],
            2569: [39, 435, 436], 2571: [39, 435, 436], 2566: [81, 82, 80, 39, 435], 2568: [81, 82, 80, 39, 435], 1793: [875]}
def melhorias_da(uid, u):
    if uid in MEL_MAO: return MEL_MAO[uid]
    return [m for m in melhorias_texto(uid, u) if not (m == 47 and uid in SEM_CHEMISTRY)] + MEL_MAIS.get(uid, [])
def melhorias_texto(uid, u):
    """Lê 'Upgrades: attack, armor (Blacksmith); speed, HP, to Cavalier (Stable); ...' da descrição oficial."""
    txt = re.sub(r"\s+", " ", d.description("Unit", uid) or "")
    m = re.search(r"Upgrades?: (.*?)(?:‹|$)", txt)
    if not m: return []
    cl = classes(u); rng = u.get("Range", 0) > 0
    # quem decide a melhoria é a classe, não o alcance: Throwing Axeman, Mameluke e Steppe Lancer batem de longe
    # com ataque corpo a corpo (Forging) e usam a armadura da classe deles (infantaria ou cavalaria)
    corpo = not any(a["Class"] == 3 and a["Amount"] > 0 for a in u["Attacks"])
    armadura = [211, 212, 219] if 15 in cl else [81, 82, 80] if cl & {8, 30, 5} else [74, 76, 77] if 1 in cl else []
    out = []
    for parte in m.group(1).split(";"):
        mm = re.match(r"\s*(.*?)\s*\(([^)]+)\)", parte)
        if not mm: continue
        itens = [x.strip().lower() for x in mm.group(1).split(",")]; pred = mm.group(2).strip()
        for it in itens:
            if pred == "Blacksmith":
                if it == "attack": out += [67, 68, 75] if corpo else [199, 200, 201]
                elif it in ("armor", "armour", "pierce armor"): out += armadura
                elif it == "range": pass                      # vem junto do ataque (Fletching etc.)
            elif pred == "University":
                if it == "attack" and rng: out += [47]
                elif it == "range": out += [377]              # Siege Engineers
            elif pred in ("Stable", "Archery Range", "Castle", "Barracks"):
                if it == "hp": out += [435]
                elif it == "speed": out += [39] if cl & {8, 30, 5, 28} else [215]
                elif it == "accuracy" and pred == "Archery Range": out += [437]
                elif it in ("armor", "attack and armor", "attack, armor") and pred == "Archery Range" and 28 in cl: out += [436]
                elif it == "pierce armor" and pred == "Barracks": out += [875]
    return sorted(set(out), key=out.index)

# ---- bônus de combate das civs: (civ, quem, tipo, valores por era [Dark, Feudal, Castle, Imperial])
# quem: classe de armadura (int), "pe_arq" arqueiro a pé, lista de ids, ou função
# tipos: hp% hp+ am ap atk vs:<classe> cad(+% mais rápido) vel rng bd(+% dano bônus) rbd(-% dano bônus recebido) regen(HP/min) dobra_atk dobra_arm
HUSZAR = {"f": [0, 80], "g": [0, 0]}
LINHA = {
    "militia": [74, 75, 77, 473, 567], "spear": [93, 358, 359, 1786, 1787, 1788], "knight": [38, 283, 569],
    "scout": [448, 546, 441, 1707], "camel_rider": [329, 330, 207], "steppe": [1370, 1372],
    "battle_ele": [1132, 1134], "elephant_archer": [873, 875], "skirm": [7, 6, 1155], "archer": [4, 24, 492],
    "cav_arch": [39, 474], "condottiero": [882],
}
def pe_arq(uid, u):
    cl = classes(u); return 15 in cl and not cl & {28, 38, 23}
def montado(uid, u): return bool(classes(u) & {8, 30})
def cav(uid, u): return 8 in classes(u) and not classes(u) & {15, 20, 28}
def inf(uid, u): return 1 in classes(u)
def soldado(uid, u): return True
def ids(*nomes):
    s = set(); [s.update(LINHA[n]) for n in nomes]; return lambda uid, u: uid in s
def so(*n): return lambda uid, u: uid in n
def cls(c): return lambda uid, u: c in classes(u)
def ou(*fs): return lambda uid, u: any(f(uid, u) for f in fs)
def quartel(uid, u): return u.get("_pred") == "Barracks"
def campo_arq(uid, u): return u.get("_pred") == "Archery Range"

REGRAS = [
    ("Celts", cls(20), "cad", [.25, .25, .25, .25]),
    ("Chinese", so(1901, 1903), "vel", [0, 0, .05, .10]),
    ("Danes", so(2703, 2704), "vel", [.1, .1, .1, .1]),
    ("Japanese", ids("cav_arch"), "vs:15", [2, 2, 2, 2]), ("Japanese", ids("cav_arch"), "vs:38", [-2, -2, -2, -2]),
    ("Jurchens", so(1901, 1903), "cad", [0, .25, .25, .25]), ("Jurchens", so(1904, 1907, 1911), "amigo", [.5, .5, .5, .5]),
    ("Khmer", so(279, 542), "rng", [1, 1, 1, 1]),
    ("Muisca", so(2550, 2552, 2554, 2588), "am", [0, 1, 2, 3]),
    ("Shu", ou(cls(20), so(440)), "vel", [0, 0, .10, .15]),
    ("Varangians", so(2703, 2704), "cad", [.25, .25, .25, .25]), ("Varangians", montado, "bloodlines", [10, 10, 10, 10]),
    ("Wei", so(1944, 1946, 1952), "hp%", [0, 0, .2, .3]),
    ("Wu", so(1944, 1946, 1974), "atk", [0, 0, 0, 2]),
    ("Bengalis", cav, "vs:38", [2, 2, 2, 2]),
    ("Bengalis", cls(5), "rbd", [.25, .25, .25, .25]),
    ("Berbers", so(83), "vel", [.05, .10, .10, .10]), ("Bohemians", so(83), "hp", [0, 0, 15, 15]),
    ("Incas", so(83), "atk", [0, 0, 2, 4]), ("Incas", so(83), "am", [0, 0, 2, 3]), ("Incas", so(83), "ap", [0, 0, 2, 4]),
    ("Bohemians", ids("spear"), "bd", [.25, .25, .25, .25]),
    ("Britons", pe_arq, "rng", [0, 0, 1, 2]),
    ("Burgundians", cls(23), "todo%", [.25, .25, .25, .25]),
    ("Burgundians", so(1699), "hp", [0, 0, 15, 20]), ("Burgundians", so(1699), "atk", [0, 0, 3, 6]),          # Flemish Militia cresce com a era
    *[("Burgundians", so(1699), "vs:%d" % c, [0, 0, 1, 2]) for c in (8, 16, 30)],
    ("Burmese", inf, "atk", [0, 1, 2, 3]),
    ("Burmese", ids("battle_ele"), "am", [1, 1, 1, 1]), ("Burmese", ids("battle_ele"), "ap", [1, 1, 1, 1]),
    ("Celts", inf, "vel", [.05, .10, .15, .20]),
    ("Cumans", montado, "vel", [0, .05, .10, .15]),
    ("Dravidians", ids("skirm", "elephant_archer"), "cad", [.25, .25, .25, .25]),
    ("Ethiopians", pe_arq, "cad", [.18, .18, .18, .18]),
    ("Franks", montado, "hp%", [0, .2, .2, .2]),
    ("Georgians", montado, "regen", [0, 2, 8, 14]),
    ("Gurjaras", montado, "bd", [0, .2, .332, .399]),
    ("Hindustanis", ids("camel_rider"), "cad", [.2, .2, .2, .2]),
    ("Hindustanis", cls(23), "am", [1, 1, 1, 1]), ("Hindustanis", cls(23), "ap", [1, 1, 1, 1]),
    ("Italians", ou(pe_arq, ids("condottiero")), "am", [1, 1, 1, 1]), ("Italians", ou(pe_arq, ids("condottiero")), "ap", [1, 1, 1, 1]),
    ("Japanese", inf, "cad", [0, .33, .33, .33]),
    ("Jurchens", montado, "cad", [0, .25, .25, .25]),
    ("Khitans", soldado, "dobra_atkm", [1, 1, 1, 1]),
    ("Khitans", inf, "vs:15", [2, 2, 2, 2]),
    ("Khmer", ids("battle_ele"), "vel", [.1, .1, .1, .1]),
    ("Lithuanians", ids("spear", "skirm"), "vel", [.1, .1, .1, .1]),
    ("Malians", quartel, "ap", [0, 1, 2, 3]),
    ("Mapuche", ou(inf, ids("skirm"), cls(38)), "hp", [0, 5, 10, 15]),
    ("Mongols", ou(ids("cav_arch"), so(11, 561)), "cad", [.25, .25, .25, .25]),
    ("Mongols", ids("scout", "steppe"), "hp%", [0, 0, .2, .3]),
    ("Muisca", campo_arq, "am", [0, 1, 2, 3]),
    ("Persians", ou(ids("knight"), so(1813)), "vs:15", [2, 2, 2, 2]),
    ("Poles", ids("scout"), "vs:15", [1, 1, 1, 1]),
    ("Romans", inf, "dobra_arm", [1, 1, 1, 1]),
    ("Saracens", cls(30), "hp%", [.25, .25, .25, .25]),
    ("Sicilians", soldado, "rbd", [.4, .4, .4, .4]),
    ("Spanish", lambda i, u: cls(23)(i, u) and i not in (771, 773), "cad", [.18, .18, .18, .18]),
    ("Teutons", ou(inf, montado), "am", [0, 0, 1, 2]),
    ("Turks", cls(23), "hp%", [.25, .25, .25, .25]),
    ("Turks", ids("scout"), "ap", [1, 1, 1, 1]),
    ("Varangians", ids("knight"), "vs:1", [1, 1, 1, 1]),
    ("Vietnamese", ou(pe_arq, ids("skirm")), "hp%", [.2, .2, .2, .2]),
    ("Vikings", inf, "hp%", [0, .2, .2, .2]),
    ("Wei", cav, "vs:20", [2, 2, 2, 2]),
    ("Wu", inf, "regen", [0, 10, 15, 30]),
]
# ---- tecnologias únicas que mudam a luta: (civ, nome no jogo, quem, tipo, valor). Conferidas no .dat em 19/12/2026;
# as que o jogo calcula por dentro (marcadas "wiki") têm o número da Age of Empires Wiki. Era e id: árvore da civ.
def cav_toda(uid, u): return bool(classes(u) & {8, 30, 5}) and not classes(u) & {28, 20} or uid in LINHA["scout"]
def area(r, pct, forma="volta", cai=0, amigo=0): return {"r": r, "pct": pct, "forma": forma, "cai": cai, "amigo": amigo}
TRAMPLE = {"area": {"r": .5, "pct": 0, "forma": "volta", "cai": 0, "amigo": 0, "fixo": 5}}
CHAMPI, ELES = (2550, 2552, 2554, 2588), ids("battle_ele", "elephant_archer")
def infcav(uid, u): return inf(uid, u) or cav_toda(uid, u)
UNICAS = [
    ("Armenians", "Fereters", lambda i, u: inf(i, u) and i not in LINHA["spear"], "hp", 30),
    ("Aztecs", "Atlatl", ids("skirm"), "atk", 1), ("Aztecs", "Atlatl", ids("skirm"), "rng", 1),
    ("Aztecs", "Garland Wars", inf, "atk", 4),
    ("Bengalis", "Paiks", ou(cls(5), so(1759, 1761, 1738, 1740)), "cad", .2),
    ("Berbers", "Maghrebi Camels", cls(30), "regen", 15),
    ("Bohemians", "Wagenburg Tactics", cls(23), "vel", .1),
    ("Britons", "Yeomen", ou(pe_arq, ids("skirm")), "rng", 1),
    ("Bulgarians", "Stirrups", cav_toda, "cad", 1 / 3), ("Bulgarians", "Bagains", ids("militia"), "am", 5),
    ("Burmese", "Manipur Cavalry", cav_toda, "vs:15", 4), ("Burmese", "Howdah", ids("battle_ele"), "am", 1), ("Burmese", "Howdah", ids("battle_ele"), "ap", 1),
    ("Byzantines", "Logistica", so(40, 553, 2703, 2704), "esp", TRAMPLE),
    ("Celts", "Furor Celtica", cls(20), "hp%", .4),
    ("Chinese", "Rocketry", so(279, 542, 1904, 1907), "todo%", .25),
    ("Danes", "Hamask", inf, "esp", {"furia": .1}),                                                  # wiki
    ("Danes", "Northmen's Fury", so(280, 550, 588), "rng", 1),
    ("Dravidians", "Medical Corps", cls(5), "regen", 30), ("Dravidians", "Wootz Steel", infcav, "esp", {"ignora": 4}),
    ("Ethiopians", "Royal Heirs", ou(so(1016, 1018), cls(30)), "esp", {"reduz": 3}),
    ("Ethiopians", "Torsion Engines", so(280, 550, 588, 36), "area+", .45), ("Ethiopians", "Torsion Engines", so(279, 542), "larg", .4),
    ("Franks", "Ordonnance Companies", so(2700, 2701), "custo", {"g": [.6, 0]}),
    ("Gurjaras", "Kshatriyas", lambda i, u: i != 83, "custo", {"f": [.75, 0]}),
    ("Gurjaras", "Frontier Guards", ids("camel_rider", "elephant_archer"), "am", 4), ("Gurjaras", "Frontier Guards", so(1755), "am", 4),
    ("Hindustanis", "Shatagni", so(5), "rng", 2),
    ("Incas", "Andean Sling", so(185), "atk", 1), ("Incas", "Fabric Shields", so(879, 881, 185, *CHAMPI), "am", 1), ("Incas", "Fabric Shields", so(879, 881, 185, *CHAMPI), "ap", 1),
    ("Italians", "Pirotechnia", so(5), "esp", {"passa": {"pct": .15}}), ("Italians", "Pirotechnia", so(5), "acc", 90),
    ("Jurchens", "Thunderclap Bombs", so(1904, 1907), "esp", {"estoura": {"r": 1, "atk": [[4, 15], [20, 10]]}, "eco": {"r": 1.25, "atk": [[4, 4]], "t": 2, "n": 1}}),      # eco: wiki
    ("Jurchens", "Thunderclap Bombs", so(1911), "esp", {"estoura": {"r": .75, "atk": [[4, 15], [20, 10]]}, "eco": {"r": .65, "atk": [[4, 4]], "t": 1.5, "n": 3}}),
    ("Khitans", "Lamellar Armor", ou(inf, ids("skirm")), "esp", {"reflete": .25}),
    ("Khitans", "Ordo Cavalry", cav_toda, "esp", {"ordo": .05}),                                     # wiki: 5% da vida em 2 s a cada ataque
    ("Khmer", "Tusk Swords", ids("battle_ele"), "atk", 3),
    ("Khmer", "Double Crossbow", so(279), "esp", {"extra": {"n": 1, "atk": [[11, 1], [5, 4], [3, 5], [1, 1]], "passa": {"pct": .5}}}),
    ("Khmer", "Double Crossbow", so(542), "esp", {"extra": {"n": 1, "atk": [[11, 4], [5, 6], [3, 6], [17, 1], [1, 2]], "passa": {"pct": .5}}}),
    ("Khmer", "Double Crossbow", so(1120, 1122), "esp", {"extra": {"n": 1, "atk": [[11, 1], [5, 3], [3, 6]], "passa": {"pct": .5, "alvo": 1}}}),
    ("Koreans", "Shinkichon", so(1904, 1907), "rng", 1), ("Koreans", "Shinkichon", so(1904, 1907), "extra+", 6), ("Koreans", "Shinkichon", so(1904, 1907), "rel+", -.35),
    ("Lithuanians", "Tower Shields", ids("spear", "skirm"), "ap", 2),
    ("Magyars", "Recurve Bow", cls(28), "atk", 1), ("Magyars", "Recurve Bow", cls(28), "rng", 1),
    ("Magyars", "Corvinian Army", so(869, 871), "custo", HUSZAR),
    ("Malay", "Forced Levy", ids("militia"), "custo", {"f": [1, 20], "g": [0, 0]}),
    ("Malians", "Farimba", cav_toda, "atk", 5),
    ("Mapuche", "Malon", ou(ids("skirm"), so(185, 2569, 2571)), "esp", {"passa": {"pct": .3}}),
    ("Mapuche", "Butalmapu", so(2566, 2568, 2569, 2571), "custo", {k: [.85, 0] for k in "fwgs"}),
    ("Mayans", "Hul'che Javelineers", ids("skirm"), "esp", {"extra": {"n": 1, "atk": [[3, 1]]}}), ("Mayans", "Holcans", so(751, 753, 752), "hp", 40),
    ("Mongols", "Drill", cls(20), "vel", .5),
    ("Muisca", "Herbalism", ou(ids("archer"), so(*CHAMPI)), "vel", .15), ("Muisca", "Huaracas", so(185), "rng", 1),
    ("Persians", "Kamandaran", ids("archer"), "custo", {"w": [0, 50], "g": [0, 0]}),
    ("Poles", "Lechitic Legacy", ids("scout"), "esp", {"area": area(.5, .33)}), ("Poles", "Szlachta Privileges", ids("knight"), "custo", {"g": [.4, 0]}),
    ("Romans", "Ballistas", so(279, 542), "cad", 1 / 3),
    ("Romans", "Comitatenses", ou(ids("militia", "knight"), so(1793, 1790, 1792)), "esp", {"carga": {"mais": 5, "t": 20}}),
    ("Saracens", "Counterweights", so(280, 550, 588), "todo%", .15),
    ("Saxons", "Shield Wall", inf, "esp", {"parede": [15, 3, 7]}),                                    # wiki: +1/+1 a cada 15, até 3, em 7 tiles
    ("Shu", "Coiled Serpent Array", ou(ids("spear"), so(1959, 1961)), "esp", {"cobra": [.15, 30, 15]}),    # wiki: até +15% de vida com 30 iguais em 15 tiles
    ("Shu", "Bolt Magazine", ids("archer"), "esp", {"extra": {"n": 2, "atk": [[3, 3]]}}), ("Shu", "Bolt Magazine", ids("archer"), "rel+", .7),
    ("Shu", "Bolt Magazine", so(1962), "extra+", 3), ("Shu", "Bolt Magazine", so(1962), "rel+", .75),
    ("Sicilians", "Hauberk", ids("knight"), "am", 1), ("Sicilians", "Hauberk", ids("knight"), "ap", 2),
    ("Slavs", "Druzhina", inf, "esp", TRAMPLE),
    ("Tatars", "Silk Armor", ou(ids("scout", "steppe"), cls(28)), "am", 1), ("Tatars", "Silk Armor", ou(ids("scout", "steppe"), cls(28)), "ap", 1),
    ("Spanish", "Supremacy", so(83), "hp", 40), ("Spanish", "Supremacy", so(83), "atk", 6), ("Spanish", "Supremacy", so(83), "am", 2), ("Spanish", "Supremacy", so(83), "ap", 2),
    ("Teutons", "Ironclad", cls(20), "am", 4),
    ("Tupi", "Caciques", so(185, *CHAMPI), "cad", .25),
    ("Tupi", "Curare", ids("archer"), "esp", {"veneno": [5, 15]}), ("Tupi", "Curare", so(2579, 2581), "esp", {"veneno": [2, 15]}),       # wiki
    ("Turks", "Sipahi", cls(28), "hp", 20), ("Turks", "Artillery", so(36), "rng", 2),
    ("Varangians", "Vendel Legacy", ids("knight"), "esp", TRAMPLE),
    ("Varangians", "Gothikon", so(2703, 2704), "esp", {"carga": {"n": 2, "alc": 3, "t": 30}}),        # wiki: 2 machados, alcance 3
    ("Vietnamese", "Chatras", ids("battle_ele"), "hp", 100),
    ("Vikings", "Chieftains", inf, "vs:8", 5), ("Vikings", "Chieftains", inf, "vs:30", 4), ("Vikings", "Bogsveigar", ids("archer"), "atk", 1),
    ("Wei", "Ming-Kuang Armor", montado, "am", 4),
]
FORA = ("Hit and run, elevação, conversão de monge, fogo no chão do Mounted "
        "Trebuchet e a troca de modo da Ratha, do War Chariot e do Jian Swordsman não entram.")

# ---- o que muda sozinho ao passar de era (tech "Auto upgrade Scout", Castle Age e "Upgrade Eagle in Age3" no .dat)
SERJ = [3, {"hp": 25, "atk": [[4, 3]], "arm": [[4, 2], [3, 1]]}]
ERA = {448: [2, {"vel": .35, "atk": [[4, 2]]}], 1755: [2, {"vel": .25, "atk": [[4, 3], [8, 4], [16, 2], [30, 2]]}],
       1658: SERJ, 1660: SERJ, 751: [3, {"atk": [[4, 3], [8, 2], [16, 1], [30, 1]]}]}

# ---- efeitos especiais por unidade (motor.js explica cada um)
def esp(ids_, **k):
    for i in ids_: ESP.setdefault(i, {}).update(k)
ESP = {}
# tiro errado (do .dat): dispersão diferente do padrão 0,33, e quem dá dano cheio em quem o tiro errado acerta (smart_mode 2)
DISP = {**{i: .5 for i in (5, 1126, 1128, 1952, 2569, 2571)}, **{i: .75 for i in (46, 557, 771, 773, 866, 868, 1007, 1009)},
        **{i: .1 for i in (1704, 1706)}, 1001: .6, 1003: .6, 1911: .3}
CHEIO = {1001, 1003, 1126, 1128, 1968, 1970}
esp([1225, 1254], pe=1252); esp([1227, 1255], pe=1253)                       # caiu do cavalo: segue a pé em 3 s (wiki)
esp([1800, 1802], ignora=3); esp([1234, 1236], ignora=4)                     # ignora armadura, menos de siege
esp([73], extra={"n": 2, "atk": [[3, 3]]}); esp([559], extra={"n": 4, "atk": [[3, 3]]})          # Chu Ko Nu
esp([1231], extra={"n": 2, "atk": [[3, 3]]}); esp([1233, 1260], extra={"n": 3, "atk": [[3, 3]]})  # Kipchak
esp([1704, 1706], extra={"n": 5, "atk": [[11, 3], [3, 3], [17, 3]]})         # Hussite Wagon
esp([1001], extra={"n": 4}, leque=1); esp([1003], extra={"n": 5}, leque=1)   # Organ Gun: balas iguais, espalhadas
esp([1962], extra={"n": 4}, passa={"pct": .5, "alvo": 1})                    # War Chariot no modo de 5 tiros
esp([1968, 1970], extra={"n": 2}, rng=-4)                                    # Fire Archer contra unidade
esp([1904], extra={"n": 7}, ignora=4, area=area(1, 1, cai=1, amigo=1)); esp([1907], extra={"n": 9}, ignora=4, area=area(1.25, 1, cai=1, amigo=1))
for i, r in ((280, 1), (550, 1.25), (588, 1.5), (36, .5), (1709, .7)): esp([i], area=area(r, 1, cai=1, amigo=1))
esp([1923], area=area(.5, 1, amigo=1)); esp([1911], area=area(.65, 1, amigo=.5))
esp([279, 542], passa={"pct": .5}); esp([1120, 1122], passa={"pct": .5, "alvo": 1}); esp([1741, 1743], passa={"pct": 1})
esp([1132, 1134], area=area(.4, .25)); esp([239, 558], area=area(.5, .5))
esp([1747, 1749], area=area(1, .5, "linha")); esp([2582, 2584], area=area(1, 1, "cone"))
esp([440], explode=1, area=area(.5, 1)); esp([1263], explode=2, area=area(2, 1, cai=1))          # 2 = explode também ao morrer
esp([1655], carga={"mais": 20, "t": 40}); esp([1657], carga={"mais": 25, "t": 40})
esp([1735], carga={"mais": 12, "t": 24, "area": area(.75, .5)}); esp([1737], carga={"mais": 15, "t": 20, "area": area(.75, .5)})
esp([291, 560], carga={"mais": 1, "t": 30})
esp([1901], carga={"n": 3, "atk": [[3, 3]], "alc": 4, "t": 30, "puro": 1}); esp([1903], carga={"n": 3, "atk": [[3, 3]], "alc": 5, "t": 30, "puro": 1})
esp([2705], carga={"n": 1, "atk": [[3, 6], [15, 3]], "alc": 6, "t": 15}); esp([2706], carga={"n": 1, "atk": [[3, 7], [15, 4]], "alc": 6, "t": 12})
esp([1952], carga={"tiros": 5, "atk": [[3, 1], [27, 4], [1, 1]], "t": 30})
esp([2569], carga={"mais": 2, "t": 30, "lento": 1}); esp([2571], carga={"mais": 3, "t": 30, "lento": 1})
esp([1959, 1961], lento=1)                                                   # -15% de velocidade por 10 s (wiki)
esp([1751], escudo=[5, .25]); esp([1753], escudo=[7, .35]); esp([1908], bloqueia=40); esp([1910], bloqueia=30)
esp([725, 726], abate={"atk": 1, "hp": 0}); esp([1949, 1951], abate={"atk": 1, "hp": 10})        # até 4 abates (wiki)
esp([1701, 1703], rasga=1); esp([1920, 1922], sangra=9); esp([2566, 2568], ferido=.15)           # wiki
esp([2586, 2587], embala=.2); esp([1803, 1805], bando=[38, 283, 569, 1803, 1805]); esp([2562, 2564], vinga=1)  # wiki
esp([1790], aura={"r": 10, "ids": [74, 75, 77, 473, 567, 1793], "vel": .10, "cad": .167})           # Centurion e heróis: .dat
esp([1792], aura={"r": 12, "ids": [74, 75, 77, 473, 567, 1793], "vel": .15, "cad": .167})
esp([1954], aura={"r": 10, "cad": .087}); esp([1978], aura={"r": 10, "vel": .15}); esp([1966], aura={"r": 10, "cura": 45})
esp([692, 694], regen=40)                                                    # wiki

# ---- unidades e o que cada civ tem
EXCLUI_CL = {16, 25, 17}            # navios, monges, aríetes
unidades, civs = {}, {}
onde = {}                            # prédio de cada uma nas civs: vale o da maioria (Monk sai da Fortified Church só em uma)
outras = {}                          # navios, monges, aríetes, Trebuchet, comércio: só na wiki (unidade.html), fora do simulador
def ficha(uid, u, nome, pred, mel=True):
    c = u["Cost"]
    x = {
        "n": nome, "b": pred, "hp": u["HP"], "rel": u["ReloadTime"], "del": u.get("AttackDelaySeconds", 0),
        "rng": u.get("Range", 0), "minr": u.get("MinRange", 0), "vel": u["Speed"], "acc": u.get("AccuracyPercent", 100),
        "atk": [[a["Class"], a["Amount"]] for a in u["Attacks"] if a["Amount"]],
        "arm": [[a["Class"], a["Amount"]] for a in u["Armours"]],
        "area": u.get("BlastWidth", 0) > 0,
        "f": c.get("Food", 0), "w": c.get("Wood", 0), "g": c.get("Gold", 0), "s": c.get("Stone", 0),
        "mel": melhorias_da(uid, u) if mel else [], "trem": u.get("TrainTime", 0), "vis": u.get("LineOfSight", 0),
    }
    if uid in DISP: x["disp"] = DISP[uid]
    if uid in CHEIO: x["cheio"] = 1
    if uid in ESP: x["esp"] = ESP[uid]
    if uid in ERA: x["era"] = ERA[uid]
    return x
for f in sorted(os.listdir(TREES)):
    t = json.load(io.open(os.path.join(TREES, f), encoding="utf-8"))
    civ = f[:-5].capitalize()
    lst, tec, lout = [], {}, []
    for n in t["units_techs"]:
        if n["node_status"] == "NotAvailable": continue
        if n["id"].startswith("Tech_") and n["node_id"] in MELH:
            tec[n["node_id"]] = n["age_id"] or 1
        if not n["id"].startswith("Unit_"): continue
        uid = n["node_id"]; u = UN.get(str(uid))
        if uid == 331: u = dict(UN["42"], Cost=u["Cost"], TrainTime=u["TrainTime"], Speed=u["Speed"])     # Trebuchet: números dele montado, velocidade desmontado
        fora = u and u.get("HP") and (not u.get("Attacks") or classes(u) & EXCLUI_CL or u.get("Range", 0) > 12 or uid in (118, 13, 331))
        if fora and uid != 118 and d.display_name("Unit", uid):
            nome = "Trebuchet" if uid == 331 else d.display_name("Unit", uid)
            if uid not in outras:
                outras[uid] = ficha(uid, dict(u, Attacks=u.get("Attacks") or []), nome, d.display_name("Building", n["building_id"]) or "", False)
            lout.append([uid, n.get("age_id") or 1])
            onde.setdefault(uid, []).append(d.display_name("Building", n["building_id"]) or "")
        if not u or not u.get("Attacks") or not u.get("HP"): continue
        cl = classes(u)
        if cl & EXCLUI_CL or u.get("Range", 0) > 12 or uid in (118, 13): continue   # trebuchet etc.
        nome = d.display_name("Unit", uid)
        if not nome: continue
        pred = d.display_name("Building", n["building_id"]) or ""
        if uid not in unidades:
            u2 = dict(u, _pred=pred)
            unidades[uid] = dict(ficha(uid, u, nome, pred), _u=u2)
        if uid not in [x[0] for x in lst]: lst.append([uid, n.get("age_id") or 1])
    civs[civ] = {"u": lst, "t": tec, "o": lout}

for uid, x in outras.items(): x["b"] = max(onde[uid], key=onde[uid].count)

# formas que não se treinam (Konnik a pé): fora de "unidades" pra não virar item nas listas do site
formas = {uid: ficha(uid, UN[str(uid)], nome, "") for uid, nome in ((1252, "Konnik"), (1253, "Elite Konnik"))}
assert not set(ESP) - set(unidades), set(ESP) - set(unidades)

# "Sem civ": todas as unidades comuns (sem as únicas, classe 19) na era mais cedo em que aparecem, e todas as melhorias
gen_u, gen_t = {}, {}
for civ, v in civs.items():
    for uid, e in v["u"]:
        if 19 in {a[0] for a in unidades[uid]["arm"]}: continue
        gen_u[uid] = min(e, gen_u.get(uid, 9))
    for tid, e in v["t"].items():
        gen_t[tid] = min(e, gen_t.get(tid, 9))
civs["_"] = {"u": sorted(([k, e] for k, e in gen_u.items()), key=lambda x: (x[1], x[0])), "t": gen_t}

bonus = {}
for civ in civs:
    if civ == "_": continue
    for c2, quem, tipo, vals in REGRAS:
        if c2 != civ: continue
        for uid, x in unidades.items():
            if any(uid == y[0] for y in civs[civ]["u"]) and quem(uid, x["_u"]):
                bonus.setdefault(civ, {}).setdefault(str(uid), []).append([tipo, vals])
ut, arvore = {}, {}
for f in os.listdir(TREES):
    for n in json.load(io.open(os.path.join(TREES, f), encoding="utf-8"))["units_techs"]:
        if n.get("node_type") == "UniqueTech": arvore[(f[:-5].capitalize(), n["name"])] = (n["node_id"], n["age_id"])
for civ, nome, quem, tipo, v in UNICAS:
    tid, e = arvore[(civ, nome)]
    x = ut.setdefault(tid, {"n": nome, "c": civ, "e": e, "q": {}})
    alvo = [uid for uid, y in unidades.items() if any(uid == z[0] for z in civs[civ]["u"]) and quem(uid, y["_u"])]
    assert alvo, (civ, nome, tipo)
    for uid in alvo: x["q"].setdefault(str(uid), []).append([tipo, v])
# relíquias dos Lithuanians: não vêm sozinhas, então entram desligadas (pd) e a pessoa liga
ut[702] = {"n": "4 Relics", "c": "Lithuanians", "e": 3, "pd": 1, "q": {str(i): [["atk", 4]] for i in (38, 283, 569, 1234, 1236)}}
for x in unidades.values(): x.pop("_u")
faltam = {c for c, *_ in REGRAS} - set(civs)
assert not faltam, faltam

# custo com desconto da civ: mesmas regras da calculadora
s = io.open(os.path.join(R, "..", "calc", "dados.js"), encoding="utf-8").read()
C = json.loads(s[s.index("{"):s.rindex("}") + 1])
custo = {}
for civ, m in C["mods"].items():
    for k, v in m.items():
        uid = k.split("|")[0]
        r = {x: v[x] for x in ("f", "w", "g", "s") if x in v}
        if r and int(uid) in unidades: custo.setdefault(civ, {})[uid] = r

# nome oficial de cada melhoria nos idiomas do site (strings do jogo, mesma fonte: aoe2techtree/data/locales).
# A chave do nome é LanguageNameId + 10000. Baixa uma vez pra batalha/_cache/ (fora do git).
import urllib.request
LOC = {"pt": "br", "en": "en", "es": "es", "de": "de", "fr": "fr", "tr": "tr", "zh": "zh", "zh-tw": "tw"}
os.makedirs(os.path.join(R, "_cache"), exist_ok=True)
TECH = d.load_data_json()["data"]["Tech"]
for lang, cod in LOC.items():
    arq = os.path.join(R, "_cache", cod + ".json")
    if not os.path.exists(arq):
        urllib.request.urlretrieve(f"https://raw.githubusercontent.com/SiegeEngineers/aoe2techtree/master/data/locales/{cod}/strings.json", arq)
    st = json.load(io.open(arq, encoding="utf-8"))
    for tid, m in [*MELH.items(), *((k, v) for k, v in ut.items() if k != 702)]:
        nome = st.get(str(TECH[str(tid)]["LanguageNameId"] + 10000))
        if nome:
            nome = re.sub(r"-\s*<br>\s*(?=[a-zà-ÿ])", "", nome)            # "Daumen-<br>ring" = "Daumenring"
            nome = re.sub(r"-\s*<br>\s*", "-", nome)                      # "Alto-<br>Forno" = "Alto-Forno"
            if lang == "de":
                nome = re.sub(r"\s*<br>\s*(?=[a-zäöüß])(?!für\b|f\.)", "", nome)       # "Schmelz<br>ofen" = "Schmelzofen"
            nome = re.sub(r"\s*<br>\s*", "" if lang.startswith("zh") else " ", nome)
            m.setdefault("nl", {})[lang] = re.sub(r"\s+", "" if lang.startswith("zh") else " ", nome).strip()
for tid, m in [*MELH.items(), *((k, v) for k, v in ut.items() if k != 702)]:
    assert m.get("nl", {}).get("en"), ("sem nome em inglês", tid)

saida = {"unidades": unidades, "formas": formas, "outras": outras, "civs": civs, "melh": MELH, "ut": ut, "bonus": bonus, "custo": custo, "fora": FORA,
         "fonte": "Dados do jogo: aoe2techtree (update 185872)."}
io.open(os.path.join(R, "dados.js"), "w", encoding="utf-8").write(
    "// gerado por batalha/gerar_dados.py, não editar à mão\nwindow.BATALHA = " + json.dumps(saida, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(unidades), "unidades,", len(civs), "civs,", sum(len(v) for v in bonus.values()), "bônus por unidade,",
      sum(len(v) for v in custo.values()), "descontos")
for uid in (38, 4, 93, 7, 39, 448, 74):
    x = unidades.get(uid); print(uid, x and x["n"], x and [MELH[i]["n"] for i in x["mel"]])
