"""Gera batalha/dados.js (simulador de batalha).
- Stats das unidades, melhorias e o que cada civ tem: dados do jogo (aoe2techtree, update 185872),
  lidos com C:/wikillm/tools/aoe2data.py. Junta pelo id numérico, nunca pelo nome.
- Efeito de cada melhoria: o texto oficial da melhoria (strings do jogo), escrito à mão em MELH abaixo.
- Qual melhoria vale pra qual unidade: a cláusula "Upgrades: ..." da descrição oficial da unidade.
- Bônus de combate das civs: o texto oficial de cada civ, à mão em REGRAS (só o que dá pra simular).
- Desconto de custo das civs: reaproveita calc/dados.js (mesmas regras da calculadora de aldeões).
Ressalva: o jogo guarda um bloco de stats por unidade, o da primeira era dela (Scout Cavalry ganha
+2 de ataque na Feudal e isso não está nos dados).
Rodar: python batalha/gerar_dados.py
"""
import sys, json, io, os, re
sys.path.insert(0, "C:/wikillm/tools")
import aoe2data as d

R = os.path.dirname(os.path.abspath(__file__))
TREES = "C:/wikillm/raw/data/aoe2techtree/trees"
D = d.load_data_json()
UN = D["data"]["Unit"]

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
    437: {"n": "Thumb Ring", "acc": 100, "cad": 0.15},  # Archery Units attack +15% faster; 100% accuracy
    436: {"n": "Parthian Tactics", "am": 1, "ap": 2, "vs": [[27, 2]]},  # +1/+2 armor; +2 vs Spearman-line
    875: {"n": "Gambesons", "ap": 1},            # Militia-line ... +1 pierce armor
}

def classes(u):
    return {a["Class"] for a in u.get("Armours", [])}

def melhorias_da(uid, u):
    """Lê 'Upgrades: attack, armor (Blacksmith); speed, HP, to Cavalier (Stable); ...' da descrição oficial."""
    txt = re.sub(r"\s+", " ", d.description("Unit", uid) or "")
    m = re.search(r"Upgrades?: (.*?)(?:‹|$)", txt)
    if not m: return []
    cl = classes(u); rng = u.get("Range", 0) > 0; gun = 23 in cl
    out = []
    for parte in m.group(1).split(";"):
        mm = re.match(r"\s*(.*?)\s*\(([^)]+)\)", parte)
        if not mm: continue
        itens = [x.strip().lower() for x in mm.group(1).split(",")]; pred = mm.group(2).strip()
        for it in itens:
            if pred == "Blacksmith":
                if it == "attack": out += [199, 200, 201] if rng and not gun else [67, 68, 75]
                elif it in ("armor", "armour"):
                    if rng: out += [211, 212, 219]
                    elif cl & {8, 30, 5}: out += [81, 82, 80]
                    elif 1 in cl: out += [74, 76, 77]
                elif it == "range": pass                      # vem junto do ataque (Fletching etc.)
                elif it in ("pierce armor",):
                    out += [211, 212, 219] if rng else ([81, 82, 80] if cl & {8, 30, 5} else [74, 76, 77])
            elif pred == "University":
                if it == "attack" and rng: out += [47]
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
LINHA = {
    "militia": [74, 75, 77, 473, 567], "spear": [93, 358, 359, 1786, 1787, 1788], "knight": [38, 283, 569],
    "scout": [448, 546, 441, 1707], "camel_rider": [329, 330, 207], "steppe": [1370, 1372],
    "battle_ele": [1132, 1134], "elephant_archer": [873, 875], "skirm": [7, 6, 1155], "archer": [4, 24, 492],
    "cav_arch": [39, 474], "condottiero": [882],
}
def pe_arq(uid, u):
    cl = classes(u); return 15 in cl and not cl & {28, 38, 23}
def montado(uid, u): return bool(classes(u) & {8, 30})
def cav(uid, u): return 8 in classes(u) and u.get("Range", 0) == 0
def inf(uid, u): return 1 in classes(u)
def soldado(uid, u): return True
def ids(*nomes):
    s = set(); [s.update(LINHA[n]) for n in nomes]; return lambda uid, u: uid in s
def cls(c): return lambda uid, u: c in classes(u)
def ou(*fs): return lambda uid, u: any(f(uid, u) for f in fs)
def quartel(uid, u): return u.get("_pred") == "Barracks"
def campo_arq(uid, u): return u.get("_pred") == "Archery Range"

REGRAS = [
    ("Bengalis", cav, "vs:38", [2, 2, 2, 2]),
    ("Bengalis", cls(5), "rbd", [.25, .25, .25, .25]),
    ("Bohemians", ids("spear"), "bd", [.25, .25, .25, .25]),
    ("Britons", pe_arq, "rng", [0, 0, 1, 2]),
    ("Burgundians", cls(23), "atk%", [.25, .25, .25, .25]),
    ("Burmese", inf, "atk", [0, 1, 2, 3]),
    ("Burmese", ids("battle_ele"), "am", [1, 1, 1, 1]), ("Burmese", ids("battle_ele"), "ap", [1, 1, 1, 1]),
    ("Celts", inf, "vel", [.05, .10, .15, .20]),
    ("Cumans", montado, "vel", [0, .05, .10, .15]),
    ("Dravidians", ids("skirm", "elephant_archer"), "cad", [.25, .25, .25, .25]),
    ("Ethiopians", pe_arq, "cad", [.18, .18, .18, .18]),
    ("Franks", montado, "hp%", [0, .2, .2, .2]),
    ("Georgians", montado, "regen", [0, 2, 8, 14]),
    ("Gurjaras", montado, "bd", [0, .2, .3, .4]),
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
    ("Mongols", ids("cav_arch"), "cad", [.25, .25, .25, .25]),
    ("Mongols", ids("scout", "steppe"), "hp%", [0, 0, .2, .3]),
    ("Muisca", campo_arq, "am", [0, 1, 2, 3]),
    ("Persians", ids("knight"), "vs:15", [2, 2, 2, 2]),
    ("Poles", ids("scout"), "vs:15", [1, 1, 1, 1]),
    ("Romans", inf, "dobra_arm", [1, 1, 1, 1]),
    ("Saracens", cls(30), "hp%", [.25, .25, .25, .25]),
    ("Sicilians", soldado, "rbd", [.4, .4, .4, .4]),
    ("Spanish", cls(23), "cad", [.18, .18, .18, .18]),
    ("Teutons", ou(inf, montado), "am", [0, 0, 1, 2]),
    ("Turks", cls(23), "hp%", [.25, .25, .25, .25]),
    ("Turks", ids("scout"), "ap", [1, 1, 1, 1]),
    ("Varangians", ids("knight"), "vs:1", [1, 1, 1, 1]),
    ("Vietnamese", ou(pe_arq, ids("skirm")), "hp%", [.2, .2, .2, .2]),
    ("Vikings", inf, "hp%", [0, .2, .2, .2]),
    ("Wei", cav, "vs:20", [2, 2, 2, 2]),
    ("Wu", inf, "regen", [0, 10, 15, 30]),
]
FORA = ("Atropelamento (trample), dano em área, carga, elevação, Shield Wall, regeneração em combate dos "
        "Khitans, conversão de monge e tecnologias únicas não entram.")

# ---- unidades e o que cada civ tem
EXCLUI_CL = {16, 25, 17}            # navios, monges, aríetes
unidades, civs = {}, {}
for f in sorted(os.listdir(TREES)):
    t = json.load(io.open(os.path.join(TREES, f), encoding="utf-8"))
    civ = f[:-5].capitalize()
    lst, tec = [], {}
    for n in t["units_techs"]:
        if n["node_status"] == "NotAvailable": continue
        if n["id"].startswith("Tech_") and n["node_id"] in MELH:
            tec[n["node_id"]] = n["age_id"] or 1
        if not n["id"].startswith("Unit_"): continue
        uid = n["node_id"]; u = UN.get(str(uid))
        if not u or not u.get("Attacks") or not u.get("HP"): continue
        cl = classes(u)
        if cl & EXCLUI_CL or u.get("Range", 0) > 12 or uid in (118, 13): continue   # trebuchet etc.
        nome = d.display_name("Unit", uid)
        if not nome: continue
        pred = d.display_name("Building", n["building_id"]) or ""
        if uid not in unidades:
            u2 = dict(u, _pred=pred)
            c = u["Cost"]
            unidades[uid] = {
                "n": nome, "b": pred, "hp": u["HP"], "rel": u["ReloadTime"], "del": u.get("AttackDelaySeconds", 0),
                "rng": u.get("Range", 0), "minr": u.get("MinRange", 0), "vel": u["Speed"], "acc": u.get("AccuracyPercent", 100),
                "atk": [[a["Class"], a["Amount"]] for a in u["Attacks"] if a["Amount"]],
                "arm": [[a["Class"], a["Amount"]] for a in u["Armours"]],
                "area": u.get("BlastWidth", 0) > 0,
                "f": c.get("Food", 0), "w": c.get("Wood", 0), "g": c.get("Gold", 0), "s": c.get("Stone", 0),
                "mel": melhorias_da(uid, u),
                "_u": u2,
            }
        if uid not in [x[0] for x in lst]: lst.append([uid, n.get("age_id") or 1])
    civs[civ] = {"u": lst, "t": tec}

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
    for tid, m in MELH.items():
        nome = st.get(str(TECH[str(tid)]["LanguageNameId"] + 10000))
        if nome:
            nome = re.sub(r"-\s*<br>\s*(?=[a-zà-ÿ])", "", nome)            # "Daumen-<br>ring" = "Daumenring"
            nome = re.sub(r"-\s*<br>\s*", "-", nome)                      # "Alto-<br>Forno" = "Alto-Forno"
            if lang == "de":
                nome = re.sub(r"\s*<br>\s*(?=[a-zäöüß])(?!für\b|f\.)", "", nome)       # "Schmelz<br>ofen" = "Schmelzofen"
            nome = re.sub(r"\s*<br>\s*", "" if lang.startswith("zh") else " ", nome)
            m.setdefault("nl", {})[lang] = re.sub(r"\s+", "" if lang.startswith("zh") else " ", nome).strip()
for tid, m in MELH.items():
    assert m.get("nl", {}).get("en"), ("sem nome em inglês", tid)

saida = {"unidades": unidades, "civs": civs, "melh": MELH, "bonus": bonus, "custo": custo, "fora": FORA,
         "fonte": "Dados do jogo: aoe2techtree (update 185872)."}
io.open(os.path.join(R, "dados.js"), "w", encoding="utf-8").write(
    "// gerado por batalha/gerar_dados.py, não editar à mão\nwindow.BATALHA = " + json.dumps(saida, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(unidades), "unidades,", len(civs), "civs,", sum(len(v) for v in bonus.values()), "bônus por unidade,",
      sum(len(v) for v in custo.values()), "descontos")
for uid in (38, 4, 93, 7, 39, 448, 74):
    x = unidades.get(uid); print(uid, x and x["n"], x and [MELH[i]["n"] for i in x["mel"]])
