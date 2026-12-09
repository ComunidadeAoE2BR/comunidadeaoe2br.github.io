# Páginas de civ e unidade com conteúdo da Fandom: plano de execução

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** páginas `civ.html` e `unidade.html` (mais índices) no site AoE2 BR, com o texto da Fandom nos 8 idiomas e os números dos dados do jogo.

**Architecture:** scripts Python em `fandom/` coletam e extraem a Fandom (EN) pra JSON por página; o co-capitão traduz os JSON;
um conferidor valida cada idioma; páginas estáticas em JS leem `fandom/<idioma>/<tipo>/<slug>.json` e `batalha/dados.js`.

**Tech Stack:** Python 3.12 (stdlib + `urllib`), JS puro, HTML/CSS do site (`pro.css`, `i18n.js`), `tools/cocapitao.ps1` do wikillm.

**Spec:** `docs/superpowers/specs/2026-12-09-fandom-civs-unidades-design.md`

## Global Constraints
- API da Fandom: `https://ageofempires.fandom.com/api.php`, 1 pedido a cada 2 s, header `User-Agent: AoE2BR-site/1.0 (comunidadeaoe2br.github.io)`; cache em `fandom/_cache/` (no `.gitignore`).
- Idiomas: `pt en es de fr tr zh zh-tw` (os do `i18n.js`); fonte é `en`.
- Seções: `visao` (intro + Overview), `bonus` (Civilization bonuses + Team bonus + Unique unit/techs, só civ), `historia` (History), `changelog` (lista por DLC: `[{dlc, itens[]}]`), `trivia` (lista).
- Nomes de civ/unidade/tech no texto traduzido = nome oficial do jogo naquele idioma (`batalha/_cache` locales, chave LanguageNameId+10000).
- Números de custo/stats na página vêm de `window.BATALHA`, nunca do texto da Fandom.
- Sem imagens da Fandom. Rodapé de cada página: `Texto adaptado da Age of Empires Wiki (Fandom), CC BY-SA` + link pra página original (traduzido via `t()`).
- Tradução pelo co-capitão, nunca pelo Claude em lote. Precisa terminar antes de 2027-01-07.
- Publicar só com o ok do dono depois da amostra (Franks + Knight).

## Review Focus
- Unidade sem página na Fandom ou com título diferente (ex.: `Knight (Age of Empires II)` vs `Elite Steppe Lancer`): vai pra `fandom/revisar.json`, página do site mostra só os números, sem quebrar.
- Civ/unidade sem tradução ainda num idioma: página cai pro `en` com aviso pequeno "texto em inglês", nunca fica vazia.
- `?c=` / `?u=` inválido ou ausente: mostra o índice, sem erro de JS.
- Tradução que perdeu itens (changelog com menos linhas) ou trocou nome oficial: o conferidor reprova o arquivo e ele não é publicado.
- Wikitext com template estranho (tabela, `{{tt}}`, refs `[1]`): texto limpo sem marcas `[1]`, `{{`, `}}`.

---

### Task 1: Coleta e extração (EN)

**Files:** Create `fandom/coletar.py`, `fandom/extrair.py`, `fandom/titulos.json`, `fandom/teste_extrair.py`; Modify `.gitignore`.

**Interfaces:**
- Produces: `fandom/en/civ/<slug>.json` e `fandom/en/unidade/<id>.json` = `{"titulo": str, "url": str, "visao": [str], "bonus": [str], "historia": [str], "changelog": [{"dlc": str, "itens": [str]}], "trivia": [str]}` (listas de parágrafos/itens). `slug` da civ = chave de `BATALHA.civs`; `id` da unidade = chave de `BATALHA.unidades`.
- `extrair.secoes(html: str, tipo: str) -> dict` no formato acima.

- [ ] Teste `teste_extrair.py`: com o HTML de Franks e Knight salvos no cache, `secoes(...)` tem `visao` não vazia, `changelog` com ≥ 5 DLCs pra Franks, nenhum texto contendo `[1]`, `{{` ou `<`; Knight tem `tipo` unidade sem `bonus`.
- [ ] `coletar.py [--so franks,38]`: monta títulos (civ = nome; unidade = `Nome (Age of Empires II)`, cai pra `Nome`), grava `titulos.json`, baixa no ritmo do Global Constraints, não-achados em `revisar.json`.
- [ ] Rodar `python fandom/coletar.py --so franks,38` e `python fandom/teste_extrair.py` → PASS. Commit.

### Task 2: Conferidor + tradução da amostra pelo co-capitão

**Files:** Create `fandom/conferir.py`, `fandom/nomes.py`, `fandom/tarefa-traducao.md`.

**Interfaces:**
- `nomes.oficiais(idioma) -> dict[str_en, str_idioma]` (civs, unidades, techs, dos locales do jogo).
- `conferir.py <idioma> [arquivos]` → sai 0 se para cada arquivo: mesmas chaves e mesmo nº de itens que o `en`, todo nome EN presente no original aparece como nome oficial no traduzido (zh: sem espaço extra), sem `{{`/`<`. Lista o problema por arquivo.

- [ ] Teste: `conferir.py` reprova um JSON de propósito com um item de changelog a menos e com "Cavaleiro" no lugar do nome oficial; aprova a cópia do `en` em `en`.
- [ ] `tarefa-traducao.md`: instrução ao co-capitão (traduzir os JSON da pasta `en` pro idioma X mantendo chaves e ordem, nomes oficiais da tabela `fandom/nomes-<idioma>.json` gerada por `nomes.py`).
- [ ] Rodar `tools\cocapitao.ps1 -Escrever` (no wikillm, apontando a pasta do site) pra Franks e Knight nos 7 idiomas; `conferir.py` todos → 0. Ler eu mesmo trechos em pt e es. Commit.

### Task 3: Páginas civ/unidade e índices

**Files:** Create `civ.html`, `unidade.html`, `civs.html`, `unidades.html` (cópias da casca de `jogador.html`), `wiki.js`; Modify `pro.css` (bloco `/* fandom */`), `lang/extrair.py` (+ os 4 html e `wiki.js`), `sw.js` (CASCA + versão), menu do cabeçalho em todas as páginas ("Civs").

**Interfaces:**
- Consumes: JSON da Task 1/2, `window.BATALHA`, `t()`.
- `wiki.js` lê `?c=`/`?u=`; busca `fandom/<LANG>/<tipo>/<x>.json`, se 404 busca `en` e mostra aviso.

- [ ] Civ: cabeçalho com ícone (`img/civs/<slug>.webp`), visão, bônus, unidades da civ (de `BATALHA`, link pra `unidade.html`), história, changelog (acordeão por DLC), curiosidades, rodapé da licença.
- [ ] Unidade: ícone, custo/HP/ataque/armadura/alcance de `BATALHA`, quais civs têm, texto da Fandom, botão "Testar no simulador" (`batalha.html`), rodapé.
- [ ] Ligar: ícone de civ no ranking/simulador → `civ.html?c=`.
- [ ] Traduzir os textos de interface novos (Claude, poucos) nos 7 idiomas, `lang/montar.py` → ok.
- [ ] Verificar no preview local: Franks e Knight em pt, es, zh; `?u=999999` e sem parâmetro mostram o índice; console sem erro. Mostrar print ao dono. Commit.

### Task 4: Lote completo

- [ ] `coletar.py` sem `--so`; revisar `revisar.json` (corrigir títulos em `titulos.json`).
- [ ] Co-capitão traduz em lotes de ~20 páginas por idioma; `conferir.py` após cada lote; reprovados voltam pro co-capitão.
- [ ] Quando os 8 idiomas passarem: cache do `sw.js` +1, ok do dono, publicar pelo terminal c3 (fluxo de sempre). Registrar no `NEXT.md` do site.
