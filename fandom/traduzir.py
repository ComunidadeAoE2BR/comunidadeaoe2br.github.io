"""Manda o co-capitão (Codex, tools/cocapitao.ps1 do wikillm) traduzir os JSON de fandom/en/ e traz o resultado.
O co-capitão só escreve dentro de C:/wikillm, então o pacote vai pra C:/wikillm/.claude/cocapitao/fandom-trad/
(en/ + glossario-<idioma>.json + tarefa), e o que ele gravar volta pra fandom/<idioma>/ e passa no conferidor.
Uso: python fandom/traduzir.py pt,es,de [civ/franks unidade/38 ...]   (sem lista: tudo de fandom/en/)
     python fandom/traduzir.py --corrigir pt,es   (só os reprovados: manda a tradução atual + os problemas)
Cada idioma tem a sua pasta (fandom-trad-<idioma>), então dá pra rodar dois processos ao mesmo tempo.
"""
import os, sys, io, json, glob, shutil, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nomes, conferir

AQUI = nomes.AQUI
WIKI = "C:/wikillm"
REL = ".claude/cocapitao/fandom-trad-{lg}"
NOME = {"pt": "português do Brasil", "es": "espanhol (da América Latina e Espanha, neutro)", "de": "alemão",
        "fr": "francês", "tr": "turco", "zh": "chinês simplificado", "zh-tw": "chinês tradicional (Taiwan)"}


def reprovados(lg):
    """{"civ/franks": [problemas]} dos arquivos de fandom/<lg>/ que não passam."""
    out = {}
    for a in sorted(glob.glob(os.path.join(AQUI, lg, "*", "*.json"))):
        q = os.path.relpath(a, os.path.join(AQUI, lg)).replace("\\", "/")[:-5]
        en = json.load(io.open(os.path.join(AQUI, "en", q + ".json"), encoding="utf-8"))
        try: p = conferir.confere(en, json.load(io.open(a, encoding="utf-8")), lg)
        except Exception as e: p = [str(e)]
        if p: out[q] = p
    return out


def main(argv):
    corrigir = argv[:1] == ["--corrigir"]
    if corrigir: argv = argv[1:]
    idiomas = argv[0].split(",")
    quais = argv[1:] or [os.path.relpath(a, os.path.join(AQUI, "en")).replace("\\", "/")[:-5]
                         for a in sorted(glob.glob(os.path.join(AQUI, "en", "*", "*.json")))]
    modelo = io.open(os.path.join(AQUI, "tarefa-traducao.md"), encoding="utf-8").read()
    res = {}
    for lg in idiomas:
        rel = REL.format(lg=lg); PALCO = os.path.join(WIKI, rel)
        probs = reprovados(lg) if corrigir else {}
        if corrigir:
            quais = sorted(probs)
            if not quais: print("==", lg, "nada reprovado"); res[lg] = 0; continue
        if os.path.isdir(PALCO): shutil.rmtree(PALCO)
        textos = []
        for q in quais:
            os.makedirs(os.path.join(PALCO, "en", os.path.dirname(q)), exist_ok=True)
            shutil.copy(os.path.join(AQUI, "en", q + ".json"), os.path.join(PALCO, "en", q + ".json"))
            textos += list(conferir._textos(json.load(io.open(os.path.join(AQUI, "en", q + ".json"), encoding="utf-8"))))
        with io.open(os.path.join(PALCO, "glossario-%s.json" % lg), "w", encoding="utf-8", newline="\n") as f:
            json.dump(nomes.glossario(textos, lg), f, ensure_ascii=False, indent=1)
        tarefa = modelo.replace("{IDIOMA_NOME}", NOME[lg]).replace("{IDIOMA}", lg).replace("{PASTA}", rel)
        if corrigir:
            for q in quais:
                os.makedirs(os.path.join(PALCO, lg, os.path.dirname(q)), exist_ok=True)
                shutil.copy(os.path.join(AQUI, lg, q + ".json"), os.path.join(PALCO, lg, q + ".json"))
            tarefa += ("\n## Correção\nOs arquivos em `%s/%s/` já estão traduzidos, mas o conferidor reprovou os pontos abaixo. "
                       "Corrija **só esses pontos**, editando o arquivo no lugar (o resto fica como está). "
                       "\"historia: 1 itens, en tem 2\" = separe de novo nos mesmos parágrafos do inglês; "
                       "\"falta o nome oficial X\" = use exatamente X (ou uma flexão dele) naquele item.\n" % (rel, lg) +
                       "".join("\n- `%s.json`:\n" % q + "".join("  - %s\n" % x for x in probs[q]) for q in quais))
        arq_t = os.path.join(PALCO, "tarefa.txt")
        io.open(arq_t, "w", encoding="utf-8", newline="\n").write(tarefa)
        print("== co-capitão:", lg, len(quais), "arquivos", "(correção)" if corrigir else "", flush=True)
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
        if trazidos: shutil.rmtree(PALCO)
    print("RESUMO", res)
    return 1 if any(res.values()) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
