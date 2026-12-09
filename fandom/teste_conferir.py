"""Teste do conferidor: python fandom/teste_conferir.py"""
import os, sys, json, io, copy, subprocess, tempfile, shutil
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import nomes, conferir

falhas = []
def ok(cond, msg):
    if not cond: falhas.append(msg)

pt = nomes.oficiais("pt")
ok(pt.get("Knight") == "Cavaleiro" and pt.get("Cavalier") == "Fidalgo" and pt.get("Franks") == "Francos", "nomes pt: %r" % [pt.get(x) for x in ("Knight", "Cavalier", "Franks")])
ok(nomes.oficiais("zh").get("Knight") == "骑士", "nomes zh")
ok(nomes.oficiais("en").get("Throwing Axeman") == "Throwing Axeman", "nome com <br>")
ok(set(nomes.achados("Teutonic Knights beat Knights at the Castle.", nomes.oficiais("en"))) >= {"Teutonic Knight", "Knight", "Castle"}, "achados: longest-first")
ok("Knight" not in nomes.achados("knights are strong", nomes.oficiais("en")), "achados é sensível a maiúscula")

en = {"tipo": "unidade", "titulo": "Knight (Age of Empires II)", "url": "u", "visao": ["Cavaliers and Knights are strong units."],
      "historia": ["History text of medieval times and so on, long enough."], "trivia": ["Trivia item about the unit, long enough."],
      "changelog": [{"dlc": "The Age of Kings", "itens": ["Knights cost 60 food.", "Paladin costs 300 gold."]}]}
bom = copy.deepcopy(en)
bom["visao"] = ["Fidalgos e Cavaleiros são unidades fortes."]
bom["historia"] = ["Texto de história dos tempos medievais, bem longo."]
bom["trivia"] = ["Curiosidade sobre a unidade, bem longa."]
bom["changelog"][0]["itens"] = ["Cavaleiros custam 60 de comida.", "Paladino custa 300 de ouro."]
ok(conferir.confere(en, bom, "pt") == [], "bom reprovado: %r" % conferir.confere(en, bom, "pt"))

menos = copy.deepcopy(bom); menos["changelog"][0]["itens"].pop()
ok(conferir.confere(en, menos, "pt"), "changelog com item a menos passou")
troca = copy.deepcopy(bom); troca["visao"] = ["Cavaleiros e Cavaleiros são unidades fortes."]
p = conferir.confere(en, troca, "pt")
ok(any("Fidalgo" in x for x in p), "nome oficial trocado passou: %r" % p)
igual = copy.deepcopy(bom); igual["historia"] = en["historia"]
ok(conferir.confere(en, igual, "pt"), "texto igual ao inglês passou")
marca = copy.deepcopy(bom); marca["trivia"] = ["Curiosidade {{tt}} <b>x</b>"]
ok(conferir.confere(en, marca, "pt"), "marca {{ < passou")
chave = copy.deepcopy(bom); del chave["trivia"]
ok(conferir.confere(en, chave, "pt"), "chave faltando passou")
zh = copy.deepcopy(bom); zh["visao"] = ["重装骑士 和 骑士 是强大的单位。"]; zh["historia"] = ["中世纪的历史。"]; zh["trivia"] = ["关于该单位的趣闻。"]
zh["changelog"][0]["itens"] = ["骑士花费60食物。", "游侠花费300黄金。"]
ok(any("espaço" in x for x in conferir.confere(en, zh, "zh")), "zh com espaço passou")
zh["visao"] = ["重装骑士和骑士是强大的单位。"]
ok(conferir.confere(en, zh, "zh") == [], "zh bom reprovado: %r" % conferir.confere(en, zh, "zh"))

ok(nomes.por_extenso("Elite Throwing Axeman", pt) == "Lançador de Machado", "por_extenso Elite: %r" % nomes.por_extenso("Elite Throwing Axeman", pt))
ok(nomes.por_extenso("Ring Archer Armor", pt) is None and nomes.por_extenso("Knight", pt) == "Cavaleiro", "por_extenso")

ok(nomes.nome_texto("Elite Throwing Axeman", pt) == "Lançador de Machado de Elite", "nome_texto: %r" % nomes.nome_texto("Elite Throwing Axeman", pt))
ok(pt.get("Dark Age") == "Idade das Trevas", "era: %r" % pt.get("Dark Age"))

# flexão com trema (de) e nome de civ chinês sem o sufixo 人/國
ok(conferir._acha("Stall", "Rittertum: Ställe arbeiten 40% schneller.", False) is not None, "de: Ställe não aceito")
ok(conferir._acha("Franken", "die fränkischen Dorfbewohner", False) is not None, "de: fränkischen não aceito")
ok(conferir._acha("Elite-Axtwerfer", "Die Elite-Verbesserung für Axtwerfer", False) is None, "de: Elite-Axtwerfer frouxo demais")
ok(conferir._acha("蜀國", "蜀、魏、吳有黑光騎", True) is not None, "zh-tw: 蜀 não aceito")
ok(conferir._acha("法蘭克人", "法蘭克騎兵", True) is not None, "zh-tw: 法蘭克 não aceito")
ok(conferir._acha("骑士", "游侠", True) is None, "zh: achou nome que não está")

ok(conferir._acha("Franklar", "Frank uygarlık simgesi", False) is not None, "tr: Frank (adjetivo de Franklar) não aceito")
ok(conferir._acha("İmparatorluk Çağı", "Kale Çağı'nda 15%/25% daha ucuz", False) is None, "tr: Kale Çağı passou por İmparatorluk Çağı")

# toda unidade do simulador tem nome em todos os idiomas, sem abreviação do botão do jogo
B = json.loads((lambda s: s[s.index("{"):s.rindex("}") + 1])(io.open(os.path.join(AQUI, "..", "batalha", "dados.js"), encoding="utf-8").read()))
for lg in nomes.IDIOMAS:
    t = nomes.oficiais(lg)
    sem = [u["n"] for u in B["unidades"].values() if u["n"] not in t]
    ok(not sem, "%s sem nome: %r" % (lg, sem))
ok(pt.get("Heavy Mounted Crossbowman", "").startswith("Besteiro Montado") and not pt.get("Heavy Mounted Crossbowman", "").endswith("."), "pt HMC: %r" % pt.get("Heavy Mounted Crossbowman"))
ok(pt.get("Elite Composite Bowman") == "Arqueiro de Arco Composto de Elite", "pt ECB: %r" % pt.get("Elite Composite Bowman"))

# CLI: cópia do en em en passa (sai 0)
r = subprocess.run([sys.executable, os.path.join(AQUI, "conferir.py"), "en"], capture_output=True, text=True, encoding="utf-8")
ok(r.returncode == 0, "conferir.py en saiu %d: %s" % (r.returncode, r.stdout[-300:]))
disp = json.load(io.open(os.path.join(AQUI, "disponivel.json"), encoding="utf-8"))
ok("civ/franks" in disp.get("en", []) and "unidade/38" in disp.get("en", []), "disponivel.json sem o en: %r" % disp.get("en"))

# nome dentro de título de DLC não é exigido
_tab_en = nomes.oficiais("en"); _tab = nomes.oficiais("pt")
ok(not conferir._item("Added in Knights of the Mediterranean.", "Adicionado em Knights of the Mediterranean.", "pt", "x", _tab_en, _tab), "titulo DLC")
ok(conferir._item("Knights are strong.", "Os guerreiros são fortes.", "pt", "x", _tab_en, _tab), "titulo DLC")

# turco: plural de composto com possessivo; House = dinastia
ok(conferir._acha("Harp Fili", "Harp Filleri güçlüdür", False) is not None, "tr Harp Filleri")
ok(conferir._acha("Bombardıman Topu", "Bombardıman Topları atar", False) is not None, "tr Topları")
ok(conferir._acha("Harp Fili", "Harp gemisi", False) is None, "tr Harp gemisi negativo")
ok(not conferir._item("Ruled by the House of Bagratuni.", "Bagratuni Hanedanı tarafından yönetildi.", "tr", "x", _tab_en, nomes.oficiais("tr")), "House of X")

ok(not conferir._item("+1/+2 range in the Castle/Imperial Age", "in der Ritterzeit/Imperialzeit +1/+2 Reichweite", "de", "x", _tab_en, nomes.oficiais("de")), "Castle/Imperial Age")

if falhas:
    print("FALHOU:"); [print(" -", x) for x in falhas]; sys.exit(1)
print("PASS")
