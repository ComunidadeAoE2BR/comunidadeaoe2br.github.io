# Páginas de civ e de unidade com o conteúdo da Fandom (design)

Data: 2026-12-09. Pedido do dono: usar a Age of Empires Wiki (Fandom) como **base de conteúdo** do site (não só como link),
mantendo a interface atual, e cada idioma com o texto no seu idioma.

## Decisões do dono
- Entram todas as partes: visão geral e bônus, história, changelog por DLC, curiosidades (trivia).
- Civs e unidades de uma vez (56 civs + ~200 unidades).
- Tradução em lote pelo co-capitão (ChatGPT Pro via `tools/cocapitao.ps1` no wikillm), não pelo Claude (volume ~2,3 milhões
  de caracteres x 7 idiomas). O Pro vai até ~07/01/2027: a tradução tem que fechar antes.

## Como funciona
1. **Coleta** (`fandom/coletar.py`): API MediaWiki da Fandom (`action=parse`, `prop=text|sections`), uma página a cada 2 s,
   User-Agent próprio; cache em `fandom/_cache/` (fora do git). Lista de civs e unidades = as do nosso `batalha/dados.js`,
   com o título da Fandom de cada uma (ex.: `Knight (Age of Empires II)`); as que não acharem vão pra uma lista de revisão.
2. **Extração**: cada página vira `fandom/en/<tipo>/<slug>.json` com as seções separadas (visão geral, bônus, história,
   changelog por DLC, trivia) em texto limpo com listas preservadas. Sem imagens da Fandom (arte do jogo): ícones nossos.
3. **Tradução**: o co-capitão traduz em lotes pra pt, es, de, fr, tr, zh, zh-tw, gravando `fandom/<idioma>/...` com as mesmas
   chaves. Regras: nome de unidade, tech e civ = nome oficial do jogo naquele idioma (tirado do `strings.json` do jogo, como
   nas melhorias do simulador), números intactos. Eu confiro tudo por script (mesmas chaves, mesmo nº de itens, nomes oficiais)
   e leio amostras antes de publicar.
4. **Páginas**: `civ.html?c=<slug>` e `unidade.html?u=<slug>`, no visual atual (cabeçalho, cartões, tema, idioma). Números
   (custo, stats, era, quem tem) vêm dos dados do jogo que o site já usa; a Fandom dá o texto. Se a Fandom contradiz os dados
   do jogo num número, valem os dados do jogo. Índices: `civs.html` e `unidades.html`; links a partir do simulador e do ranking.
5. **Licença**: o texto da Fandom é CC BY-SA. Cada página leva no rodapé "Texto adaptado da Age of Empires Wiki (Fandom),
   CC BY-SA" com link pra página original: é exigência da licença, não é "referência". Os textos adaptados ficam sob CC BY-SA.

## Ordem
1. Coleta + extração + página de Franks e Knight nos 8 idiomas, de ponta a ponta -> mostrar ao dono.
2. Com o ok, coleta completa e tradução em lote; publicar quando tudo passar na conferência.

## Fora
- Campanhas, falas, nomes de IA, galeria. Outras Fandoms (es/fr) não entram: estrutura diferente, vira mistura.
