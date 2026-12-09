"""Lote completo (Task 4): coleta tudo da Fandom e traduz pelo co-capitão em lotes, até cada idioma passar no conferidor.
Pode parar e rodar de novo: retoma de onde parou.
- Pendente = arquivo de fandom/en/ sem tradução, com tradução reprovada, ou cujo inglês mudou desde a tradução
  (hash do en guardado em fandom/_cache/estado-<idioma>.json).
- Lotes de N páginas por chamada ao co-capitão; reprovados voltam pra correção (até 2 vezes por lote).
Uso: python fandom/lote.py [--coletar] [--lote 20] pt,es,de
     (--coletar: roda coletar.py antes e marca fandom/_cache/coleta.ok; sem ele, espera essa marca existir)
Rodar desacoplado da sessão (sobrevive se o Claude fechar):
  Start-Process python -ArgumentList '-u','fandom/lote.py','pt,es,de' -WindowStyle Hidden -RedirectStandardOutput fandom/lote-a.log -RedirectStandardError fandom/lote-a.err
"""
import os, sys, io, json, glob, hashlib, time, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nomes, conferir, traduzir

AQUI = nomes.AQUI
OK = os.path.join(AQUI, "_cache", "coleta.ok")


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def hash_en(q):
    return hashlib.sha1(open(os.path.join(AQUI, "en", q + ".json"), "rb").read()).hexdigest()[:12]


def estado(lg):
    a = os.path.join(AQUI, "_cache", "estado-%s.json" % lg)
    return json.load(io.open(a, encoding="utf-8")) if os.path.exists(a) else {}


def grava_estado(lg, e):
    a = os.path.join(AQUI, "_cache", "estado-%s.json" % lg)
    with io.open(a + ".tmp", "w", encoding="utf-8") as f: json.dump(e, f, indent=0)
    os.replace(a + ".tmp", a)


def todos():
    return [os.path.relpath(a, os.path.join(AQUI, "en")).replace("\\", "/")[:-5]
            for a in sorted(glob.glob(os.path.join(AQUI, "en", "*", "*.json")))]


def pendentes(lg):
    e, ruins = estado(lg), set(traduzir.reprovados(lg))
    out = []
    for q in todos():
        if not os.path.exists(os.path.join(AQUI, lg, q + ".json")) or q in ruins or e.get(q) != hash_en(q):
            out.append(q)
    return out


def _vivo(pid):
    r = subprocess.run(["tasklist", "/FI", "PID eq %s" % pid], capture_output=True, text=True)
    return str(pid) in r.stdout


def um_idioma(lg, tam):
    """Um processo por idioma: trava em fandom/_cache/lote-<idioma>.lock (com o PID; trava de processo morto é ignorada)."""
    trava = os.path.join(AQUI, "_cache", "lote-%s.lock" % lg)
    if os.path.exists(trava):
        pid = open(trava).read().strip()
        if pid and pid != str(os.getpid()) and _vivo(pid):
            log(lg, "já tem outro processo nesse idioma (PID %s): pulo" % pid); return 0
    open(trava, "w").write(str(os.getpid()))
    try:
        return _um_idioma(lg, tam)
    finally:
        try: os.remove(trava)
        except OSError: pass


def _um_idioma(lg, tam):
    rodada = 0
    while True:
        pend = pendentes(lg)
        log(lg, "pendentes:", len(pend))
        if not pend: return 0
        rodada += 1
        if rodada > 3 + len(todos()) // tam * 2:
            log(lg, "PAROU: não convergiu; sobram", pend[:10]); return 1
        lote = pend[:tam]
        hashes = {q: hash_en(q) for q in lote}
        log(lg, "traduzindo", len(lote), lote[0], "...", lote[-1])
        traduzir.main([lg] + lote)
        for i in range(2):
            ruins = set(traduzir.reprovados(lg)) & set(lote)
            if not ruins: break
            log(lg, "corrigindo", len(ruins), "(vez %d)" % (i + 1))
            traduzir.main(["--corrigir", lg])
        e = estado(lg)
        for q in lote:
            if os.path.exists(os.path.join(AQUI, lg, q + ".json")): e[q] = hashes[q]
        grava_estado(lg, e)
        conferir.main([lg])                       # atualiza disponivel.json do idioma inteiro


def pacotes(lg, max_chars):
    """Pendentes do idioma em pacotes de até max_chars de inglês (pra dividir entre tradutores)."""
    out, atual, n = [], [], 0
    for q in pendentes(lg):
        t = os.path.getsize(os.path.join(AQUI, "en", q + ".json"))
        if atual and n + t > max_chars: out.append(atual); atual, n = [], 0
        atual.append(q); n += t
    if atual: out.append(atual)
    return out


def marcar(lg):
    """Registra no estado o hash do en de cada tradução que passa no conferidor; atualiza disponivel.json."""
    e, ruins, n = estado(lg), set(traduzir.reprovados(lg)), 0
    for q in todos():
        if os.path.exists(os.path.join(AQUI, lg, q + ".json")) and q not in ruins and e.get(q) != hash_en(q):
            e[q] = hash_en(q); n += 1
    grava_estado(lg, e)
    conferir.main([lg])
    return n


def main(argv):
    if argv[:1] == ["--pacotes"]:          # python fandom/lote.py --pacotes pt 150000
        print(json.dumps(pacotes(argv[1], int(argv[2]))))
        return 0
    if argv[:1] == ["--marcar"]:           # python fandom/lote.py --marcar pt   (depois que outro tradutor gravou)
        for lg in argv[1].split(","): log(lg, "marcados", marcar(lg), "| pendentes", len(pendentes(lg)))
        return 0
    tam = 20
    if "--lote" in argv:
        i = argv.index("--lote"); tam = int(argv[i + 1]); del argv[i:i + 2]
    if "--coletar" in argv:
        argv.remove("--coletar")
        log("coletando (1 página a cada 2 s)")
        r = subprocess.run([sys.executable, "-u", os.path.join(AQUI, "coletar.py")])
        if r.returncode: log("coleta falhou"); return 1
        open(OK, "w").write(time.strftime("%Y-%m-%d %H:%M"))
    while not os.path.exists(OK):
        log("esperando a coleta terminar"); time.sleep(60)
    res = {lg: um_idioma(lg, tam) for lg in argv[0].split(",")}
    log("FIM", res)
    return 1 if any(res.values()) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
