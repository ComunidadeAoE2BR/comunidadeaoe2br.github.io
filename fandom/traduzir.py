"""Manda o co-capitão (Codex, tools/cocapitao.ps1 do wikillm) traduzir os JSON de fandom/en/ e traz o resultado.
O co-capitão só escreve dentro de C:/wikillm, então o pacote vai pra C:/wikillm/.claude/cocapitao/fandom-trad/
(en/ + glossario-<idioma>.json + tarefa), e o que ele gravar volta pra fandom/<idioma>/ e passa no conferidor.
Uso: python fandom/traduzir.py pt,es,de [civ/franks unidade/38 ...]   (sem lista: tudo de fandom/en/)
"""
import os, sys, io, json, glob, shutil, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nomes, conferir

AQUI = nomes.AQUI
WIKI = "C:/wikillm"
REL = ".claude/cocapitao/fandom-trad"
PALCO = os.path.join(WIKI, REL)
NOME = {"pt": "português do Brasil", "es": "espanhol (da América Latina e Espanha, neutro)", "de": "alemão",
        "fr": "francês", "tr": "turco", "zh": "chinês simplificado", "zh-tw": "chinês tradicional (Taiwan)"}


def main(argv):
    idiomas = argv[0].split(",")
    quais = argv[1:] or [os.path.relpath(a, os.path.join(AQUI, "en")).replace("\\", "/")[:-5]
                         for a in sorted(glob.glob(os.path.join(AQUI, "en", "*", "*.json")))]
    modelo = io.open(os.path.join(AQUI, "tarefa-traducao.md"), encoding="utf-8").read()
    res = {}
    for lg in idiomas:
        if os.path.isdir(PALCO): shutil.rmtree(PALCO)
        textos = []
        for q in quais:
            os.makedirs(os.path.join(PALCO, "en", os.path.dirname(q)), exist_ok=True)
            shutil.copy(os.path.join(AQUI, "en", q + ".json"), os.path.join(PALCO, "en", q + ".json"))
            textos += list(conferir._textos(json.load(io.open(os.path.join(AQUI, "en", q + ".json"), encoding="utf-8"))))
        with io.open(os.path.join(PALCO, "glossario-%s.json" % lg), "w", encoding="utf-8", newline="\n") as f:
            json.dump(nomes.glossario(textos, lg), f, ensure_ascii=False, indent=1)
        tarefa = modelo.replace("{IDIOMA_NOME}", NOME[lg]).replace("{IDIOMA}", lg).replace("{PASTA}", REL)
        arq_t = os.path.join(PALCO, "tarefa.txt")
        io.open(arq_t, "w", encoding="utf-8", newline="\n").write(tarefa)
        print("== co-capitão:", lg, len(quais), "arquivos", flush=True)
        r = subprocess.run(["powershell", "-ExecutionPolicy", "Bypass", "-File", os.path.join(WIKI, "tools", "cocapitao.ps1"),
                            "-Nome", "fandom-" + lg, "-TarefaArquivo", arq_t, "-Escrever"], capture_output=True, text=True)
        print(r.stdout.strip(), r.stderr.strip()[-500:], flush=True)
        trazidos = []
        for q in quais:
            src = os.path.join(PALCO, lg, q + ".json")
            if os.path.exists(src):
                dst = os.path.join(AQUI, lg, q + ".json")
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.copy(src, dst); trazidos.append(dst)
        print("trazidos:", len(trazidos), "de", len(quais), flush=True)
        res[lg] = conferir.main([lg] + trazidos) if trazidos else 1
    if os.path.isdir(PALCO): shutil.rmtree(PALCO)
    print("RESUMO", res)
    return 1 if any(res.values()) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
