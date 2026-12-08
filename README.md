# AoE2 BR · Comunidade brasileira de Age of Empires II

Site da comunidade feito pelo **Marcio_RTS**: ranking BR e mundial ao vivo, brasileiros jogando agora,
streamers BR ao vivo, clãs ativos, builds passo a passo em PDF e notas de atualização. Instala como app
(celular e computador).

- Site estático (HTML, CSS e JS puro), sem build. Abre com qualquer servidor: `python -m http.server`.
- Ranking, partidas e perfis: [aoe2companion](https://www.aoe2companion.com) (API pública).
- Lives: Twitch via [DecAPI](https://decapi.me). Notas: ageofempires.com.
- `coletar.py` tira uma foto do ranking BR a cada 3 horas (GitHub Actions, `.github/workflows/coleta.yml`)
  pra o site mostrar quem subiu e quem caiu em 24 h, 7 dias e 30 dias.
- `gerar_pdfs.py` gera os PDFs das builds a partir de `builds.js` (precisa do Edge; roda no PC).
- O que muda sem mexer em código: `config.js` (links, streamers, coach, WhatsApp, regras dos clãs).

Site de fã. Age of Empires é marca da Microsoft; este site não tem ligação oficial com ela.

## Smurfs (uma conta por jogador)

`coletar.py` grava `dados/contas.json` com os grupos de contas do mesmo jogador, tirados do campo
`linkedProfiles` da aoe2companion (cada perfil é reconsultado a cada 7 dias, até 700 por rodada).
O site mostra só a conta de maior rating de cada grupo e renumera as posições.
Correções à mão em `config.js` → `contas`: `principal` força qual conta fica; `separadas` nunca esconde.

## Logos dos clãs

Logo oficial em `img/clas/` (quadrada, 256 px) + uma linha em `config.js` → `brasoes` (chave = tag do clã).
Clã sem logo ganha um brasão desenhado a partir do nome.
