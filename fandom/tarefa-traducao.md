# Tarefa do co-capitão: traduzir textos da Age of Empires Wiki para o site AoE2 BR

Idioma de destino: **{IDIOMA_NOME}** (código `{IDIOMA}`).

Entrada (só leitura): os arquivos JSON em `{PASTA}/en/` (subpastas `civ/` e `unidade/`).
Saída: para cada arquivo `{PASTA}/en/<tipo>/<x>.json`, grave `{PASTA}/{IDIOMA}/<tipo>/<x>.json`, em UTF-8, sem BOM.

## Regras (o conferidor reprova o arquivo se alguma falhar)
1. Mesmo JSON, mesmas chaves, mesma ordem. `tipo`, `titulo` e `url` ficam **iguais** ao inglês (não traduza).
2. Cada lista tem **o mesmo número de itens** do inglês; no `changelog`, a mesma quantidade de DLCs e de itens em cada uma.
   Um item em inglês = um item traduzido. Não junte, não divida, não pule, não resuma.
3. No `bonus`, os marcadores `#uu`, `#ut`, `#cb`, `#tb` ficam exatamente como estão.
4. Nomes de civilização, unidade, prédio e tecnologia: use **o nome oficial do jogo** em {IDIOMA_NOME}, da tabela
   `{PASTA}/glossario-{IDIOMA}.json` (`"nome em inglês": "nome oficial"`). Plural e flexão gramatical são permitidos
   (ex.: "Cavaleiros"), mas a palavra tem que ser a do jogo, não um sinônimo. Nomes de DLC (`dlc`) podem ficar
   como o título oficial da DLC.
5. Números, porcentagens e números de update ("update 185872") ficam idênticos.
6. Texto corrido, natural, como num guia de jogo escrito por um jogador experiente naquele idioma. Sem HTML, sem
   `{{ }}`, sem notas do tradutor, sem markdown.
7. Chinês (zh = simplificado, zh-tw = tradicional de Taiwan): sem espaço entre caracteres chineses; zh-tw é escrito
   em tradicional, com vocabulário de Taiwan, não é cópia do simplificado.
8. Não mexa em nenhum outro arquivo.

Quando terminar, responda só com a lista dos arquivos gravados.
