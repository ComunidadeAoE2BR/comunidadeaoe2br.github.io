# Próximo passo do site (07/12/2026)

- No ar: https://comunidadeaoe2br.github.io (organização ComunidadeAoE2BR, repo comunidadeaoe2br.github.io; remote "antigo" = marciorts/marciorts.github.io, que só redireciona).
- Push: só pelo terminal do dono (run_in_terminal, `git -C C:\aoe2br-site push`); Bash/PowerShell do Claude não têm login.
- Coleta: Actions "Coletar ranking BR" a cada 3 h; o commit do robô republica o Pages sozinho (testado 08/12 01h UTC).
- Overlay: versão aprovada copiada de C:\wikillm\extras\overlay (07/12, commit 7c8981b). Mudou lá? Copiar de novo.
- Short de divulgação (Mangudai): C:\wikillm\extras\shorts\work\site-mangudai (montar.py), esperando aprovação do dono.
- Falta: post de lançamento no Discord (texto pronto, só com ok dele).
- AnikilaTV nunca volta pra lista de streamers.
- 08/12: visual "estilo Reel" no ar (reel.css + reel.js por cima do style.css; objetos SVG próprios em img/obj/). Apagar os 2 arquivos e o link no index volta o visual antigo. Cache do app: aoe2br-v2.

## Visual pro + idiomas + calculadora de aldeões (08/12/2026, publicado na main 46336a2)
- aldeoes.html + calc/ (gerar_dados.py lê L0 + texto oficial das civs: grátis, era antes, bônus de custo/tempo; icones.py tira ícones do jogo). Cache do app: aoe2br-v14. Trabalho segue na branch visual-pro; publicar = ff da main + push no terminal c2.
- Visual: pro.css (substitui style.css + reel.css, que ficam no repo). Tema escuro/claro em <html data-tema>, botão ☾/☀.
- Idiomas: i18n.js + lang/<código>.js (pt, en, es, de, fr, tr, zh, zh-tw). A frase em pt é a chave; o que faltar aparece em pt.
  Mudou texto? `python lang/extrair.py` (gera lang/textos.json), traduzir as chaves novas em lang/<código>.json
  (regras em lang/INSTRUCOES-TRADUCAO.md) e `python lang/montar.py` (confere e gera os .js).
- Builds sem conta de aldeões (dicas por etapa) mostram trilha das eras + barra de progresso.

## Clãs (08/12/2026)
- Membros = ranked 1v1 + ranked de time (dados/clas.json, feito pelo coletar.py a cada 3 h). Clã = campo de clã do jogo ou, se vazio, a tag no nome ([bK], "GAX |").
- Brasão de verdade: config.js brasoes + img/clas/. Sem logo = escudo com as letras.

## Simulador de batalha (09/12/2026)
- batalha.html + batalha/ (gerar_dados.py → dados.js, motor.js, batalha.js). Modelo A (Arena, replay animado) escolhido; ?modelo=b ainda existe (Duelo, sem animação).
- Dados mudaram (patch novo)? `python batalha/gerar_dados.py`. Textos novos? lang/extrair.py + traduzir + lang/montar.py.
