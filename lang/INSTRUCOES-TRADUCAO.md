# Como traduzir o site AoE2 BR (pra quem traduz, pessoa ou agente)

Entrada: `lang/textos.json` (português do Brasil). Saída: `lang/<código>.json`, **com exatamente as mesmas chaves**.

- Chave que é um texto em português: o valor é a tradução desse texto.
- Chave que começa com `b.` (builds) ou `__` (título e descrição da página): o valor em pt está no próprio textos.json; traduza o valor.

## Regras
1. **Termos do jogo ficam em inglês**, como aparecem no AoE2: nomes de civilização (Franks, Khmer...), unidades (Scout Cavalry, Man-at-Arms, Skirmishers, Knights...), prédios (Town Center, Lumber Camp, Mill, Barracks, Stable, Archery Range, Market, Blacksmith, Dock, Castle, Monastery, University...), tecnologias (Loom, Double-Bit Axe, Horse Collar, Wheelbarrow, Hand Cart, Gillnets, Fletching...), eras (Dark Age, Feudal Age, Castle Age, Imperial Age), "Fast Castle", "Boom", "Random Map", "ranked", "1v1", "Arena", "Arabia", "pop", "TC".
2. Nomes próprios e marcas não mudam: AoE2 BR, Marcio_RTS, Hera, Liereyy, Discord, Twitch, YouTube, OBS, Steam, WhatsApp, aoe2companion, nicks de jogadores e tags de clã.
3. Marcadores `{n}`, `{h}`, `{a}` etc. e tags HTML (`<b>`, `</b>`) ficam iguais e no lugar certo da frase. Emojis ficam.
4. Tom: comunidade de jogo, informal e direto, curto (é site, botão e celular). Nada de tradução literal de gíria: "Cola no Discord" = "Join the Discord"; "pra" = "para".
5. "BR"/"Brasil" é o Brasil: o site é da comunidade brasileira e mostra o ranking do Brasil. "Topo BR" = líder do Brasil; "BRs no ranking" = brasileiros no ranking.
6. "V" e "D" (vitória/derrota) viram a letra curta do idioma (inglês "W" e "L"). "{n}º do Brasil" segue a forma de ordinal do idioma.
7. Preços do coach ("R$ 20", "R$ 50/h") ficam em reais; só traduza as palavras ("Tabela no Discord").
8. Fragmentos soltos (ex.: "Menu ⋮ →", ". Largura", ", altura", "ou") vêm de frases quebradas por negrito: traduza mantendo a pontuação nas pontas.

## Conferir
`python lang/montar.py <código>`: checa chaves, marcadores e tags e gera `lang/<código>.js`. Só está pronto quando disser "ok".
