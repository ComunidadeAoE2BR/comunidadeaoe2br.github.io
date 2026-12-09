# Tradução dos textos da Age of Empires Wiki (agente tradutor)

Repositório: `C:\aoe2br-site`. Você traduz um pacote de páginas para UM idioma e confere com o script do projeto.
Não rode `lote.py`, `traduzir.py` nem `coletar.py`; não faça commit; não mexa em nenhum arquivo fora de `fandom/<idioma>/`.

## Para cada página `<q>` do pacote (ex.: `civ/aztecs`, `unidade/1001`)
1. Leia `fandom/en/<q>.json`.
2. Pegue os nomes oficiais: `python fandom/nomes.py glossario <idioma> <q>` (JSON `"nome em inglês": "nome oficial"`).
   Dá pra passar várias páginas de uma vez no mesmo comando.
3. Grave `fandom/<idioma>/<q>.json` (UTF-8) com a tradução, seguindo as regras abaixo.
4. Ao terminar o pacote, rode `python fandom/conferir.py <idioma> fandom/<idioma>/<q1>.json fandom/<idioma>/<q2>.json ...`
   (PowerShell/Bash; use `$env:PYTHONIOENCODING="utf8"` ou `PYTHONIOENCODING=utf8` antes). Corrija cada ponto que ele
   apontar, editando o arquivo, e rode de novo até sair "N de N arquivos passaram".

## Regras (o conferidor reprova se alguma falhar)
1. Mesmo JSON, mesmas chaves, mesma ordem. `tipo`, `titulo` e `url` ficam IGUAIS ao inglês.
2. Cada lista com o MESMO número de itens; no `changelog`, a mesma quantidade de DLCs e de itens em cada uma.
   Um item em inglês = um item traduzido. Não junte, não divida, não pule, não resuma.
3. No `bonus`, os marcadores `#uu`, `#ut`, `#cb`, `#tb` ficam exatamente como estão.
4. Nome de civilização, unidade, prédio, tecnologia e era: o nome oficial do glossário. Plural e flexão gramatical
   são permitidos (Cavaleiros, Ställe), sinônimo não. Títulos de expansão/DLC/campanha (no campo `dlc` e no texto, ex.: "Knights of the Mediterranean",
   "The Last Chieftains") ficam em inglês, sem tradução entre parênteses; o conferidor não exige nome oficial dentro deles.
5. Eras sempre com o nome completo de cada uma ("Idade Feudal e Idade dos Castelos", nunca "Idades Feudal/dos Castelos").
   Números, porcentagens e "update 185872" ficam idênticos.
6. Texto corrido, natural, como num guia escrito por um jogador experiente naquele idioma. Tradução completa e fiel:
   não corte frases nem informação. Sem HTML, sem `{{ }}`, sem notas do tradutor, sem markdown.
7. Chinês: zh = simplificado (China continental), zh-tw = tradicional com vocabulário de Taiwan (não é conversão do
   simplificado). Sem espaço entre caracteres chineses.
8. Nomes de heróis, pessoas e lugares históricos: forma usual no idioma (Carlos Magno, Charlemagne, Karl der Große...).

## Resposta final
Só: lista das páginas gravadas e a última linha do conferidor ("N de N arquivos passaram"). Se alguma página não
passou depois de 3 tentativas, diga qual e por quê.

## Se o conferidor reclamar de algo que está certo
Se ele reprovar uma flexão ou forma correta do nome oficial (sufixo, caso gramatical, plural), NÃO distorça a frase
para passar: deixe a forma correta e informe na resposta final a página, o item e o motivo. O conferidor é ajustado
centralmente.

## Página que já existe no destino
Se `fandom/<idioma>/<q>.json` já existe (tradução anterior reprovada ou interrompida), NÃO traduza de novo:
rode o conferidor nela e corrija só o que ele apontar. Se o arquivo estiver incompleto ou não for JSON válido,
aí sim traduza a página inteira.
