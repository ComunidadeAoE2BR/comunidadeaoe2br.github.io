// Builds passo a passo (todas grátis). Dark Age base: Liereyy e Hera; o resto: builds do servidor do Marcio_RTS.
// Cada passo: e = era (dark|feudal|castle|imperial), q = quem/quando, t = o que fazer, ic = ícone,
// d = aldeões que entram (+) ou saem (-) de cada recurso (comida|madeira|ouro|pedra), v = aldeões depois do passo.
// Mudou? Rode: python gerar_pdfs.py
window.BUILDS = [
 {
  "id": "base",
  "cat": "Comece aqui",
  "nome": "Dark Age base",
  "icone": "🌱",
  "pop": "20 pop",
  "resumo": "A base de quase todas as outras. Aprende essa primeiro.",
  "credito": "Liereyy (2026); clique e 2º bosque do Hera",
  "passos": [
   {
    "e": "dark",
    "q": "Início",
    "ic": "🏠",
    "t": "Os 3 aldeões fazem 2 casas (2 numa, 1 na outra) e depois vão pras ovelhas. O Scout explora em semicírculos.",
    "d": {
     "comida": 3
    },
    "v": 3
   },
   {
    "e": "dark",
    "q": "Aldeões 4 a 6",
    "ic": "🐑",
    "t": "Ovelhas embaixo do Town Center. Ficam 6 nas ovelhas.",
    "d": {
     "comida": 3
    },
    "v": 6
   },
   {
    "e": "dark",
    "q": "Aldeões 7 a 9",
    "ic": "🌲",
    "t": "Madeira. Lumber Camp num bosque seguro, atrás ou do lado da base (enquanto procura, corta árvore solta).",
    "d": {
     "madeira": 3
    },
    "v": 9
   },
   {
    "e": "dark",
    "q": "Aldeão 10",
    "ic": "🐗",
    "t": "Javali. Primeiro o da frente: atrai até o Town Center.",
    "d": {
     "comida": 1
    },
    "v": 10
   },
   {
    "e": "dark",
    "q": "Aldeão 11",
    "ic": "🏠",
    "t": "Casa onde o muro vai começar, protegendo as berries. Depois vai pras berries.",
    "d": {
     "comida": 1
    },
    "v": 11
   },
   {
    "e": "dark",
    "q": "Aldeões 12 a 14",
    "ic": "🍓",
    "t": "Mill nas berries: 3 ou 4 lá.",
    "d": {
     "comida": 3
    },
    "v": 14
   },
   {
    "e": "dark",
    "q": "2º javali",
    "ic": "🐗",
    "t": "Puxa o 2º javali quando o 1º tiver uns 150 a 170 de comida."
   },
   {
    "e": "dark",
    "q": "Aldeões 15 a 19",
    "ic": "🍖",
    "t": "Comida: caça e berries. Espalha pra comida não acabar toda de uma vez.",
    "d": {
     "comida": 5
    },
    "v": 19
   },
   {
    "e": "dark",
    "q": "Pop 20",
    "ic": "⏫",
    "t": "Loom e Feudal com 500 de comida."
   },
   {
    "e": "dark",
    "q": "Clicou",
    "ic": "🌲",
    "t": "5 aldeões das ovelhas (que estão acabando) vão pro 2º bosque de madeira. Já é rápido? 4.",
    "d": {
     "comida": -5,
     "madeira": 5
    }
   },
   {
    "e": "dark",
    "q": "Enquanto sobe",
    "ic": "🧭",
    "t": "Escolhe a abertura: Scouts, Archers, Man-at-Arms ou Fast Castle."
   }
  ],
  "dicas": [
   "Casa, Mill e Barracks podem virar parte do muro.",
   "No máximo 2 animais mortos ao mesmo tempo.",
   "Em uns 3 minutos a base tem que estar explorada."
  ]
 },
 {
  "id": "scouts",
  "cat": "Aberturas",
  "nome": "Scouts",
  "icone": "🐎",
  "pop": "20 pop",
  "resumo": "Cavalaria rápida na Feudal pra matar aldeão e ver o que ele faz.",
  "credito": "Hera (Dark Age e luta); Feudal do servidor do Marcio_RTS",
  "passos": [
   {
    "e": "dark",
    "q": "Início",
    "ic": "🏠",
    "t": "Os 3 aldeões fazem 2 casas (2 numa, 1 na outra) e depois vão pras ovelhas. O Scout explora em semicírculos.",
    "d": {
     "comida": 3
    },
    "v": 3
   },
   {
    "e": "dark",
    "q": "Aldeões 4 a 6",
    "ic": "🐑",
    "t": "Ovelhas embaixo do Town Center. Ficam 6 nas ovelhas.",
    "d": {
     "comida": 3
    },
    "v": 6
   },
   {
    "e": "dark",
    "q": "Aldeões 7 a 9",
    "ic": "🌲",
    "t": "Madeira. Lumber Camp num bosque seguro, atrás ou do lado da base (enquanto procura, corta árvore solta).",
    "d": {
     "madeira": 3
    },
    "v": 9
   },
   {
    "e": "dark",
    "q": "Aldeão 10",
    "ic": "🐗",
    "t": "Javali. Primeiro o da frente: atrai até o Town Center.",
    "d": {
     "comida": 1
    },
    "v": 10
   },
   {
    "e": "dark",
    "q": "Aldeão 11",
    "ic": "🏠",
    "t": "Casa onde o muro vai começar, protegendo as berries. Depois vai pras berries.",
    "d": {
     "comida": 1
    },
    "v": 11
   },
   {
    "e": "dark",
    "q": "Aldeões 12 a 14",
    "ic": "🍓",
    "t": "Mill nas berries: 3 ou 4 lá.",
    "d": {
     "comida": 3
    },
    "v": 14
   },
   {
    "e": "dark",
    "q": "2º javali",
    "ic": "🐗",
    "t": "Puxa o 2º javali quando o 1º tiver uns 150 a 170 de comida."
   },
   {
    "e": "dark",
    "q": "Aldeões 15 a 19",
    "ic": "🍖",
    "t": "Comida: caça e berries. Espalha pra comida não acabar toda de uma vez.",
    "d": {
     "comida": 5
    },
    "v": 19
   },
   {
    "e": "dark",
    "q": "Pop 20",
    "ic": "⏫",
    "t": "Loom e Feudal com 20 pop e 500 de comida. Dark Age limpa? Dá pra 19."
   },
   {
    "e": "dark",
    "q": "Clicou",
    "ic": "🌲",
    "t": "5 aldeões das ovelhas vão pro 2º bosque de madeira (4 se você já é rápido).",
    "d": {
     "comida": -5,
     "madeira": 5
    }
   },
   {
    "e": "dark",
    "q": "Ouro exposto?",
    "ic": "🔨",
    "t": "2 aldeões fazem casa e Barracks protegendo o ouro: a Barracks fica pronta junto com a Feudal.",
    "d": {
     "comida": -2,
     "obra": 2
    }
   },
   {
    "e": "feudal",
    "q": "Chegou",
    "ic": "🐎",
    "t": "Stable e Scouts sem parar. Double-Bit Axe e Horse Collar.",
    "d": {
     "obra": -2,
     "madeira": 2
    }
   },
   {
    "e": "feudal",
    "q": "Fazendas",
    "ic": "🌾",
    "t": "Uma fazenda a cada 60 de madeira."
   },
   {
    "e": "feudal",
    "q": "Com os Scouts",
    "ic": "⚔️",
    "t": "Poucos Scouts? Stand ground e formação box. Reforço fica dentro da Stable enquanto o jogo está parelho."
   },
   {
    "e": "feudal",
    "q": "Parou de dar dano?",
    "ic": "⏫",
    "t": "Os dois murados e o Scout não entra? Para e sobe pra Castle Age."
   }
  ],
  "dicas": [
   "Um Spearman em casa contra os Scouts dele (2 se você sai pra atacar e ele está de Scouts).",
   "Ele também foi de Scouts? Knights com 2 Stables (10 no ouro).",
   "Você está murado? Archers com a Archery Range escondida.",
   "Ele fez 2 Archery Ranges? Skirmishers."
  ]
 },
 {
  "id": "archers",
  "cat": "Aberturas",
  "nome": "Archers",
  "icone": "🏹",
  "pop": "21 pop",
  "resumo": "Archers na Feudal com uns 11 no ouro, protegido por muro.",
  "credito": "servidor do Marcio_RTS",
  "passos": [
   {
    "e": "dark",
    "q": "Início",
    "ic": "🏠",
    "t": "3 aldeões: 2 casas e ovelhas. O Scout puxa 2 cervos pro Town Center.",
    "d": {
     "comida": 3
    },
    "v": 3
   },
   {
    "e": "dark",
    "q": "Aldeões 4 a 6",
    "ic": "🐑",
    "t": "Ovelhas e cervos embaixo do Town Center.",
    "d": {
     "comida": 3
    },
    "v": 6
   },
   {
    "e": "dark",
    "q": "Aldeões 7 a 9",
    "ic": "🌲",
    "t": "Madeira, com o primeiro Lumber Camp.",
    "d": {
     "madeira": 3
    },
    "v": 9
   },
   {
    "e": "dark",
    "q": "Aldeão 10",
    "ic": "🐗",
    "t": "Javali.",
    "d": {
     "comida": 1
    },
    "v": 10
   },
   {
    "e": "dark",
    "q": "Aldeões 11 a 14",
    "ic": "🍓",
    "t": "Casa no muro e Mill nas berries.",
    "d": {
     "comida": 4
    },
    "v": 14
   },
   {
    "e": "dark",
    "q": "Aldeões 15 a 20",
    "ic": "🌲",
    "t": "Madeira. Os cervos dão comida a mais, então as fazendas podem atrasar.",
    "d": {
     "madeira": 6
    },
    "v": 20
   },
   {
    "e": "dark",
    "q": "Pop 21",
    "ic": "⏫",
    "t": "Loom e Feudal com 21 pop (tenta 22; se apertar, 21)."
   },
   {
    "e": "dark",
    "q": "Subindo (62%)",
    "ic": "🔨",
    "t": "2 aldeões fazem a Archery Range.",
    "d": {
     "madeira": -2,
     "obra": 2
    }
   },
   {
    "e": "feudal",
    "q": "Chegou",
    "ic": "🏹",
    "t": "Archers sem parar e Double-Bit Axe. Os 2 da Range vão pro ouro.",
    "d": {
     "obra": -2,
     "ouro": 2
    }
   },
   {
    "e": "feudal",
    "q": "Ouro",
    "ic": "🪙",
    "t": "Os próximos aldeões vão pro ouro até ter uns 11.",
    "d": {
     "ouro": 9
    }
   },
   {
    "e": "feudal",
    "q": "Defesa",
    "ic": "🧱",
    "t": "Muro pequeno perto do TC. Sem muro? Uns Spearman."
   },
   {
    "e": "feudal",
    "q": "6 a 8 fazendas",
    "ic": "🌾",
    "t": "Stable ou Blacksmith, e Fletching antes de subir pra Castle."
   }
  ],
  "dicas": [
   "Saiu com dano e está murado? Janela pra Crossbow e +2.",
   "Ele subiu antes e o seu exército está longe? Volta, solta TCs e Monastery."
  ]
 },
 {
  "id": "maa",
  "cat": "Aberturas",
  "nome": "Man-at-Arms",
  "icone": "⚔️",
  "pop": "20 pop",
  "resumo": "3 Militia que viram Man-at-Arms e vão atrasar as berries dele.",
  "credito": "Liereyy (2026)",
  "passos": [
   {
    "e": "dark",
    "q": "Início",
    "ic": "🏠",
    "t": "2 casas. O Scout explora o inimigo primeiro (prioridade nº 1); puxa de 0 a 3 cervos conforme der tempo.",
    "d": {
     "comida": 3
    },
    "v": 3
   },
   {
    "e": "dark",
    "q": "Aldeões 4 a 6",
    "ic": "🐑",
    "t": "Ovelhas embaixo do Town Center.",
    "d": {
     "comida": 3
    },
    "v": 6
   },
   {
    "e": "dark",
    "q": "Aldeões 7 a 9",
    "ic": "🌲",
    "t": "Madeira, com o primeiro Lumber Camp.",
    "d": {
     "madeira": 3
    },
    "v": 9
   },
   {
    "e": "dark",
    "q": "Aldeão 10",
    "ic": "🐗",
    "t": "Javali.",
    "d": {
     "comida": 1
    },
    "v": 10
   },
   {
    "e": "dark",
    "q": "Aldeão 11",
    "ic": "🍖",
    "t": "Comida.",
    "d": {
     "comida": 1
    },
    "v": 11
   },
   {
    "e": "dark",
    "q": "Aldeão 12",
    "ic": "🏠",
    "t": "Casa (de preferência no muro) e depois madeira: ficam 4 na madeira.",
    "d": {
     "madeira": 1
    },
    "v": 12
   },
   {
    "e": "dark",
    "q": "Aldeões 13 a 17",
    "ic": "🍓",
    "t": "Mill nas berries e comida.",
    "d": {
     "comida": 5
    },
    "v": 17
   },
   {
    "e": "dark",
    "q": "1 aldeão no ouro",
    "ic": "🪙",
    "t": "Um aldeão minera ouro longe, sem Mining Camp, só os 60 de ouro das 3 Militia.",
    "d": {
     "comida": -1,
     "ouro": 1
    }
   },
   {
    "e": "dark",
    "q": "Aldeões 18 e 19",
    "ic": "🔨",
    "t": "O 18º ou o 19º faz a Barracks.",
    "d": {
     "comida": 2
    },
    "v": 19
   },
   {
    "e": "dark",
    "q": "Pop 20",
    "ic": "⏫",
    "t": "Loom e Feudal com 20 pop."
   },
   {
    "e": "dark",
    "q": "Subindo",
    "ic": "⚔️",
    "t": "1 casa, 2 ou 3 aldeões da comida pra madeira e 3 Militia.",
    "d": {
     "comida": -3,
     "madeira": 3
    }
   },
   {
    "e": "feudal",
    "q": "Chegou (250 de comida)",
    "ic": "🔧",
    "t": "Upgrade de Man-at-Arms (100), aldeão (50) e Double-Bit Axe (100)."
   },
   {
    "e": "feudal",
    "q": "Ataque",
    "ic": "⚔️",
    "t": "Vai nas berries dele: são o ponto mais exposto."
   },
   {
    "e": "feudal",
    "q": "Depois",
    "ic": "🏹",
    "t": "Archery Range, subindo até uns 10 na madeira."
   }
  ],
  "dicas": [
   "Ele abriu Archers? Skirmishers. Abriu Scouts? Archers e uns Spearman.",
   "Não faz em mapa fechado nem contra quem se mura inteiro.",
   "Civ com bônus de madeira: 2 ou 3 na madeira bastam.",
   "Vai chegar muito depois dele (10:30 contra 9:00)? Melhor outra abertura."
  ]
 },
 {
  "id": "fc",
  "cat": "Castle e Boom",
  "nome": "Fast Castle (24 + 2)",
  "icone": "🏰",
  "pop": "24 pop",
  "resumo": "Pula a briga da Feudal e chega na Castle por volta de 14:00. Bom na Arena.",
  "credito": "Hera (2023 e 2024)",
  "passos": [
   {
    "e": "dark",
    "q": "Início",
    "ic": "🏠",
    "t": "3 aldeões: 2 casas e ovelhas. Na Arena, apaga as paliçadas do fundo.",
    "d": {
     "comida": 3
    },
    "v": 3
   },
   {
    "e": "dark",
    "q": "Aldeões 4 a 6",
    "ic": "🐑",
    "t": "Ovelhas.",
    "d": {
     "comida": 3
    },
    "v": 6
   },
   {
    "e": "dark",
    "q": "Aldeões 7 a 9",
    "ic": "🌲",
    "t": "Madeira (3, não 4) num bosque grosso. Enquanto procura, árvore solta.",
    "d": {
     "madeira": 3
    },
    "v": 9
   },
   {
    "e": "dark",
    "q": "Aldeão 10",
    "ic": "🐗",
    "t": "Javali. Depois casa e Mill.",
    "d": {
     "comida": 1
    },
    "v": 10
   },
   {
    "e": "dark",
    "q": "Aldeões 11 e 12",
    "ic": "🦌",
    "t": "Caça: 2º javali e cervos, um animal de cada vez.",
    "d": {
     "comida": 2
    },
    "v": 12
   },
   {
    "e": "dark",
    "q": "Aldeões 13 a 16",
    "ic": "🍓",
    "t": "Berries (5 ao todo). Casa com uns 18 pop.",
    "d": {
     "comida": 4
    },
    "v": 16
   },
   {
    "e": "dark",
    "q": "Aldeões 17 a 20",
    "ic": "🌲",
    "t": "Madeira, até 7 na madeira.",
    "d": {
     "madeira": 4
    },
    "v": 20
   },
   {
    "e": "dark",
    "q": "Aldeões 21 e 22",
    "ic": "🪙",
    "t": "Ouro. Super importante em toda Fast Castle.",
    "d": {
     "ouro": 2
    },
    "v": 22
   },
   {
    "e": "dark",
    "q": "Aldeão 23",
    "ic": "🌾",
    "t": "No fim do javali, 4 fazendas.",
    "d": {
     "comida": 1
    },
    "v": 23
   },
   {
    "e": "dark",
    "q": "Pop 24",
    "ic": "⏫",
    "t": "Feudal com 24 pop, sem Loom. Chega por volta de 10:30."
   },
   {
    "e": "feudal",
    "q": "+2 aldeões",
    "ic": "🔨",
    "t": "Market (2 aldeões) e Blacksmith (1).",
    "d": {
     "obra": 3,
     "comida": -1
    },
    "v": 25
   },
   {
    "e": "feudal",
    "q": "Clique da Castle",
    "ic": "⏫",
    "t": "Castle Age com 800 de comida e 200 de ouro.",
    "v": 26
   },
   {
    "e": "feudal",
    "q": "Subindo",
    "ic": "🔧",
    "t": "10 na madeira, Double-Bit Axe e Horse Collar. Fazendas com quem estava nas ovelhas. Os 2 do ouro ficam pra usar o Market.",
    "d": {
     "obra": -3,
     "madeira": 3
    }
   },
   {
    "e": "castle",
    "q": "Castle (~14:00)",
    "ic": "🏛️",
    "t": "2 Town Centers novos com os aldeões das berries: um na madeira, outro no ouro ou na pedra. Compra 100 de madeira e Bow Saw. Daí segue o Boom de 3 TCs."
   }
  ],
  "dicas": [
   "No máximo 2 animais mortos ao mesmo tempo.",
   "Market e Blacksmith longe da frente.",
   "Market desde 2024: comida ficou cara; compra madeira e faz mais fazenda.",
   "Civ com bônus de madeira: menos aldeões na madeira."
  ]
 },
 {
  "id": "boom",
  "cat": "Castle e Boom",
  "nome": "Boom de 3 TCs",
  "icone": "🏗️",
  "pop": "200 pop",
  "resumo": "Da Castle Age com 3 TCs até a Imperial, sem parar de fazer aldeão.",
  "credito": "servidor do Marcio_RTS",
  "passos": [
   {
    "e": "castle",
    "q": "Castle (14:00)",
    "ic": "🏛️",
    "t": "3 Town Centers, Double-Bit Axe e Horse Collar."
   },
   {
    "e": "castle",
    "q": "Eco",
    "ic": "🔧",
    "t": "Heavy Plow e Bow Saw."
   },
   {
    "e": "castle",
    "q": "Fazendas",
    "ic": "🌾",
    "t": "Fazenda sem parar. Ouro ou pedra pro 4º Town Center."
   },
   {
    "e": "castle",
    "q": "Carrinho",
    "ic": "🛒",
    "t": "Wheelbarrow e logo Hand Cart."
   },
   {
    "e": "castle",
    "q": "Antes do Imperial",
    "ic": "🏰",
    "t": "Pedra pra um Castle, upgrade de ouro, Monastery, University, Barracks e Stables prontos."
   },
   {
    "e": "castle",
    "q": "Clique do Imperial",
    "ic": "⏫",
    "t": "1000 de comida e 800 de ouro quando a University terminar, sem parar de fazer aldeão."
   },
   {
    "e": "imperial",
    "q": "Meta",
    "ic": "🎯",
    "t": "200 pop por volta de 31:30: uns 150 aldeões e 50 de army (tempo contra a IA)."
   }
  ],
  "dicas": [
   "Seguro em casa = eco. Inseguro = army.",
   "Exército de 3 unidades: uma de ouro, uma trash e uma de siege."
  ]
 },
 {
  "id": "defmaa",
  "cat": "Respostas",
  "nome": "Defender Man-at-Arms",
  "icone": "🛡️",
  "pop": "resposta",
  "resumo": "Quando ele vem de Militia na sua base.",
  "credito": "servidor do Marcio_RTS",
  "passos": [
   {
    "e": "dark",
    "q": "Como saber",
    "ic": "👁️",
    "t": "Ele minerou ouro cedo (você vê com o Scout) = vem Man-at-Arms. Explorar a base dele é obrigatório."
   },
   {
    "e": "dark",
    "q": "Resposta 1",
    "ic": "🏹",
    "t": "Viu ouro cedo? Faz Archery Range: defende melhor que Scout."
   },
   {
    "e": "feudal",
    "q": "Já está de Scouts?",
    "ic": "🧱",
    "t": "Palisade em volta dos aldeões da madeira e do ouro. Mill a 1 tile das berries, fechado com prédio."
   },
   {
    "e": "feudal",
    "q": "Prédios",
    "ic": "🏠",
    "t": "Barracks e Stable perto do Town Center."
   },
   {
    "e": "feudal",
    "q": "Briga",
    "ic": "🐎",
    "t": "4 ou 5 Scouts antes de brigar contra 3 Man-at-Arms. Com menos, espera."
   },
   {
    "e": "feudal",
    "q": "Segurou",
    "ic": "🎯",
    "t": "Ele seguiu de Archers? Skirmishers. Uns 12 na madeira e Blacksmith com Fletching e armadura."
   }
  ],
  "dicas": [
   "A prioridade é não tomar dano, não matar o Man-at-Arms."
  ]
 },
 {
  "id": "skirms",
  "cat": "Respostas",
  "nome": "Skirmishers + Spearman",
  "icone": "🎯",
  "pop": "19 pop",
  "resumo": "Rush sem ouro: Spearman na frente e Skirmishers. Também é a resposta contra Archers.",
  "credito": "Hera (2023)",
  "passos": [
   {
    "e": "dark",
    "q": "Aldeões 1 a 6",
    "ic": "🐑",
    "t": "2 casas com os 3 iniciais e ovelhas. Sem puxar cervo: o Scout acha onde atacar.",
    "d": {
     "comida": 6
    },
    "v": 6
   },
   {
    "e": "dark",
    "q": "Aldeões 7 e 8",
    "ic": "🌲",
    "t": "Madeira.",
    "d": {
     "madeira": 2
    },
    "v": 8
   },
   {
    "e": "dark",
    "q": "Aldeão 9",
    "ic": "🐗",
    "t": "Javali, depois casa e Mill.",
    "d": {
     "comida": 1
    },
    "v": 9
   },
   {
    "e": "dark",
    "q": "Aldeões 10 e 11",
    "ic": "🦌",
    "t": "Caça.",
    "d": {
     "comida": 2
    },
    "v": 11
   },
   {
    "e": "dark",
    "q": "Aldeões 12 e 13",
    "ic": "🍓",
    "t": "Berries.",
    "d": {
     "comida": 2
    },
    "v": 13
   },
   {
    "e": "dark",
    "q": "Aldeões 14 a 18",
    "ic": "🍖",
    "t": "Comida.",
    "d": {
     "comida": 5
    },
    "v": 18
   },
   {
    "e": "dark",
    "q": "Pop 19",
    "ic": "⏫",
    "t": "Loom e Feudal com 19 pop. Apertou? 20."
   },
   {
    "e": "dark",
    "q": "Subindo",
    "ic": "🔨",
    "t": "Madeira até 10. Barracks com 2 aldeões da comida (nunca os da madeira), depois a Archery Range.",
    "d": {
     "comida": -8,
     "madeira": 8
    }
   },
   {
    "e": "feudal",
    "q": "Chegou",
    "ic": "🛡️",
    "t": "Spearman pra frente na hora, pelo menos 2. Skirmishers assim que a Range ficar pronta."
   },
   {
    "e": "feudal",
    "q": "Em casa",
    "ic": "🌾",
    "t": "Horse Collar se couber. 14 a 16 fazendas. O rush é pra tirar aldeão do recurso dele."
   },
   {
    "e": "feudal",
    "q": "Depois",
    "ic": "🪙",
    "t": "6 ou 7 no ouro; madeira sobrando vira muro. Ele fez Scouts? Mais Spearman.",
    "d": {
     "ouro": 6
    }
   },
   {
    "e": "castle",
    "q": "Castle",
    "ic": "🏛️",
    "t": "Escolhe: Elite Skirmisher e Pikeman, Archers, Knights, ou 8 na pedra pra um Castle."
   }
  ],
  "dicas": [
   "Build do Hera de 2023 (contra a IA). O conceito vale; os tempos, confira no patch atual.",
   "Abriu de Scouts e ele foi de Archers? Deixa 3 Scouts incomodando e vai de Skirmishers (máximo uns 8).",
   "Fletching só contra Archers."
  ]
 },
 {
  "id": "drush",
  "cat": "Do Marcio",
  "nome": "Drush do Marcio",
  "icone": "🗡️",
  "pop": "27 pop",
  "resumo": "3 Militia na Dark Age e Feudal com 23 aldeões. Não perde o drush.",
  "credito": "Marcio_RTS",
  "passos": [
   {
    "e": "dark",
    "q": "Aldeões 1 a 4",
    "ic": "🐑",
    "t": "Ovelhas.",
    "d": {
     "comida": 4
    },
    "v": 4
   },
   {
    "e": "dark",
    "q": "Aldeões 5 e 6",
    "ic": "🌲",
    "t": "Madeira.",
    "d": {
     "madeira": 2
    },
    "v": 6
   },
   {
    "e": "dark",
    "q": "Aldeão 7",
    "ic": "🐑",
    "t": "Comida.",
    "d": {
     "comida": 1
    },
    "v": 7
   },
   {
    "e": "dark",
    "q": "Aldeão 8",
    "ic": "🔨",
    "t": "Começa a Barracks. Com ela em 30% e 25 de madeira no banco, faz a 1ª casa e volta pra terminar.",
    "d": {
     "obra": 1
    },
    "v": 8
   },
   {
    "e": "dark",
    "q": "Barracks pronta",
    "ic": "⚔️",
    "t": "3 Militia intercalando com aldeão (1 aldeão, 1 Militia), sem parar o Town Center."
   },
   {
    "e": "dark",
    "q": "O mesmo 8º",
    "ic": "🏠",
    "t": "Faz a 2ª e a 3ª casa, pega só 10 de ouro (pro Loom) e vai pra madeira: ficam 3 na madeira.",
    "d": {
     "obra": -1,
     "madeira": 1
    }
   },
   {
    "e": "dark",
    "q": "Aldeões 9 a 23",
    "ic": "🍖",
    "t": "Todo o resto na comida. 100 de madeira: Lumber Camp e completa 5 lá. Mais 100: Mill nas berries.",
    "d": {
     "comida": 13,
     "madeira": 2
    },
    "v": 23
   },
   {
    "e": "dark",
    "q": "Pop 27",
    "ic": "⏫",
    "t": "Feudal com 23 aldeões (pop 27 de 30)."
   }
  ],
  "dicas": [
   "Javali: no máximo 8. Passou? Tira de 2 em 2 pras galinhas, cada dupla na sua.",
   "Começou com vaca? 5 na vaca e 2 na madeira; tudo anda 1 aldeão (o 9º faz a Barracks).",
   "Use as 3 Militia pra pegar aldeão, quebrar casa e incomodar, e se mura em casa."
  ]
 },
 {
  "id": "scouts-marcio-galinha",
  "cat": "Do Marcio",
  "nome": "Scouts do Marcio (galinha)",
  "icone": "🐔",
  "pop": "19 pop",
  "resumo": "Scouts com 18 aldeões em mapa com galinha.",
  "credito": "Marcio_RTS",
  "passos": [
   {
    "e": "dark",
    "q": "Aldeões 1 a 5",
    "ic": "🐑",
    "t": "Ovelhas.",
    "d": {
     "comida": 5
    },
    "v": 5
   },
   {
    "e": "dark",
    "q": "Aldeões 6 a 8",
    "ic": "🐔",
    "t": "Galinha, já fazendo o Mill.",
    "d": {
     "comida": 3
    },
    "v": 8
   },
   {
    "e": "dark",
    "q": "Aldeões 9 a 11",
    "ic": "🌲",
    "t": "Madeira em volta do Town Center. O 9º faz uma casa pertinho, atrás da madeira, e volta a coletar.",
    "d": {
     "madeira": 3
    },
    "v": 11
   },
   {
    "e": "dark",
    "q": "100 de madeira",
    "ic": "🪓",
    "t": "Primeiro Lumber Camp."
   },
   {
    "e": "dark",
    "q": "Aldeões 12 a 18",
    "ic": "🍖",
    "t": "Até o pop 19, todo mundo na comida: caça e ovelha. Madeira completa 9 (8 num Lumber Camp + 1 no TC).",
    "d": {
     "comida": 1,
     "madeira": 6
    },
    "v": 18
   },
   {
    "e": "dark",
    "q": "Pop 19",
    "ic": "⏫",
    "t": "Loom e Feudal com 19 pop. Quem acabar a galinha volta pra ovelha."
   },
   {
    "e": "dark",
    "q": "Subindo (46%)",
    "ic": "🔨",
    "t": "2 aldeões de vida cheia da comida vão na direção do inimigo: um faz casa, o outro a Barracks.",
    "d": {
     "comida": -2,
     "obra": 2
    }
   },
   {
    "e": "feudal",
    "q": "Chegou",
    "ic": "🐎",
    "t": "Os 2 da frente levantam a Stable na hora. Double-Bit Axe na hora, sem esquecer."
   },
   {
    "e": "feudal",
    "q": "Eco",
    "ic": "🌾",
    "t": "Acumula madeira e faz o Horse Collar. Uma fazenda a cada 60 de madeira, até 14 fazendas."
   },
   {
    "e": "feudal",
    "q": "Depois",
    "ic": "🪙",
    "t": "5 no ouro e Wheelbarrow.",
    "d": {
     "obra": -2,
     "ouro": 5
    }
   }
  ],
  "dicas": [
   "Na galinha, quem termina volta pra ovelha."
  ]
 },
 {
  "id": "scouts-marcio-cervo",
  "cat": "Do Marcio",
  "nome": "Scouts do Marcio (cervo)",
  "icone": "🦌",
  "pop": "19 pop",
  "resumo": "Scouts com 18 aldeões em mapa com cervo.",
  "credito": "Marcio_RTS",
  "passos": [
   {
    "e": "dark",
    "q": "Aldeões 1 a 6",
    "ic": "🐑",
    "t": "Ovelhas.",
    "d": {
     "comida": 6
    },
    "v": 6
   },
   {
    "e": "dark",
    "q": "Aldeão 7",
    "ic": "🐗",
    "t": "Javali.",
    "d": {
     "comida": 1
    },
    "v": 7
   },
   {
    "e": "dark",
    "q": "Aldeões 8 a 10",
    "ic": "🌲",
    "t": "Madeira. O 8º já faz o Lumber Camp.",
    "d": {
     "madeira": 3
    },
    "v": 10
   },
   {
    "e": "dark",
    "q": "Aldeões 11 a 18",
    "ic": "🍖",
    "t": "Comida debaixo do Town Center. 100 de madeira: uma casa e depois o Mill nas berries, com 4 lá. Madeira completa 9.",
    "d": {
     "comida": 2,
     "madeira": 6
    },
    "v": 18
   },
   {
    "e": "dark",
    "q": "Pop 19",
    "ic": "⏫",
    "t": "Loom e Feudal com 19 pop."
   },
   {
    "e": "dark",
    "q": "Subindo (46%)",
    "ic": "🔨",
    "t": "2 aldeões de vida cheia da comida vão na direção do inimigo: um faz casa, o outro a Barracks.",
    "d": {
     "comida": -2,
     "obra": 2
    }
   },
   {
    "e": "feudal",
    "q": "Chegou",
    "ic": "🐎",
    "t": "Os 2 da frente levantam a Stable na hora. Double-Bit Axe na hora."
   },
   {
    "e": "feudal",
    "q": "Eco",
    "ic": "🌾",
    "t": "Horse Collar. Uma fazenda a cada 60 de madeira, até 14 fazendas."
   },
   {
    "e": "feudal",
    "q": "Depois",
    "ic": "🪙",
    "t": "5 no ouro e Wheelbarrow.",
    "d": {
     "obra": -2,
     "ouro": 5
    }
   }
  ],
  "dicas": [
   "Fica com 9 na madeira: 8 num Lumber Camp só e 1 em volta do Town Center."
  ]
 },
 {
  "id": "agua",
  "cat": "Mapas",
  "nome": "Mapa de água",
  "icone": "⛵",
  "pop": "Docks cedo",
  "resumo": "Ganha a água antes de pensar em terra.",
  "credito": "servidor do Marcio_RTS",
  "passos": [
   {
    "e": "dark",
    "q": "Dark Age",
    "ic": "🌱",
    "t": "Dark Age base, sem ganância no começo."
   },
   {
    "e": "dark",
    "q": "Docks",
    "ic": "⚓",
    "t": "1ª Dock cedo e a 2ª logo depois, fechando os buracos com prédio."
   },
   {
    "e": "dark",
    "q": "Barcos",
    "ic": "🐟",
    "t": "Fishing Ships sem parar das duas Docks."
   },
   {
    "e": "dark",
    "q": "Clique",
    "ic": "⏫",
    "t": "Loom e Feudal. Nenhuma melhoria de eco antes de clicar."
   },
   {
    "e": "dark",
    "q": "Clicou",
    "ic": "🔧",
    "t": "Gillnets assim que clicar, não antes."
   },
   {
    "e": "feudal",
    "q": "Na Feudal",
    "ic": "🚢",
    "t": "Ele de Hulk, você de Hulk. Ele foi de Fire Galley ou Galley? Você já está na frente: mais uma leva de Hulks."
   }
  ],
  "dicas": [
   "Não tenta ganhar água e terra ao mesmo tempo."
  ]
 },
 {
  "id": "khmer",
  "cat": "Civs",
  "nome": "Khmer: 2 Stables",
  "icone": "🐘",
  "pop": "22 pop",
  "resumo": "Khmer não precisa de Barracks pra fazer Stable. Arena.",
  "credito": "servidor do Marcio_RTS (bônus conferido no jogo)",
  "passos": [
   {
    "e": "dark",
    "q": "Dark Age",
    "ic": "🌱",
    "t": "Dark Age base, folgada, sem nada ganancioso."
   },
   {
    "e": "dark",
    "q": "Pop 22",
    "ic": "⏫",
    "t": "Loom e Feudal com 22 pop."
   },
   {
    "e": "dark",
    "q": "Subindo",
    "ic": "🔨",
    "t": "Os aldeões vão direto fazer as 2 Stables (sem Barracks)."
   },
   {
    "e": "feudal",
    "q": "Na Feudal",
    "ic": "🐎",
    "t": "Sem melhoria no começo: você quer número. A madeira sobe pra 8 a 10 depois."
   },
   {
    "e": "feudal",
    "q": "Ouro",
    "ic": "🪙",
    "t": "5 no ouro pra cada Stable (10 pras duas) e a melhoria de ouro cedo."
   },
   {
    "e": "castle",
    "q": "Castle",
    "ic": "🐘",
    "t": "Knights e elefantes."
   }
  ],
  "dicas": [
   "Bônus: nenhum prédio é exigido pra avançar de era nem pra liberar outros prédios."
  ]
 },
 {
  "id": "burgundians",
  "cat": "Civs",
  "nome": "Burgundians: Stable e Market",
  "icone": "🏰",
  "pop": "Arena",
  "resumo": "Melhorias de eco uma era antes: Double-Bit Axe e Horse Collar na Dark Age.",
  "credito": "servidor do Marcio_RTS (bônus conferido no jogo)",
  "passos": [
   {
    "e": "dark",
    "q": "Começo",
    "ic": "🍖",
    "t": "6 na comida (com o javali) e 2 na madeira.",
    "d": {
     "comida": 6,
     "madeira": 2
    },
    "v": 8
   },
   {
    "e": "dark",
    "q": "Ainda na Dark",
    "ic": "🔧",
    "t": "Double-Bit Axe. Casas fazendo o muro."
   },
   {
    "e": "dark",
    "q": "Comida",
    "ic": "🐔",
    "t": "Ovelhas debaixo do TC, galinhas e berries com Mill. Só 6 na madeira."
   },
   {
    "e": "dark",
    "q": "Ainda na Dark",
    "ic": "🌾",
    "t": "Horse Collar e fazendas debaixo do TC."
   },
   {
    "e": "dark",
    "q": "Clique",
    "ic": "⏫",
    "t": "Feudal. Subindo: 2 aldeões fazem a Stable e 2 o Market; os 2 seguintes vão pro ouro."
   },
   {
    "e": "feudal",
    "q": "Na Feudal",
    "ic": "🐎",
    "t": "Melhorias de madeira assim que der (a de comida espera). 1 Spearman, depois Scouts, e fazendas."
   },
   {
    "e": "feudal",
    "q": "Fecha",
    "ic": "⛪",
    "t": "Monastery."
   }
  ],
  "dicas": [
   "Bônus: melhorias de eco liberam uma era antes e custam 40% menos comida."
  ]
 },
 {
  "id": "lithuanians",
  "cat": "Civs",
  "nome": "Lithuanians: Scouts into Knights",
  "icone": "🐎",
  "pop": "20 pop",
  "resumo": "Relíquia dá ataque aos Knights. Castle com Monastery na hora.",
  "credito": "servidor do Marcio_RTS (bônus conferido no jogo)",
  "passos": [
   {
    "e": "dark",
    "q": "Dark Age",
    "ic": "🦌",
    "t": "Dark Age dos Scouts, lurando o cervo e com o TC sem parar até a Feudal."
   },
   {
    "e": "dark",
    "q": "Pop 20",
    "ic": "⏫",
    "t": "Loom e Feudal com 20 pop (21 se precisar)."
   },
   {
    "e": "dark",
    "q": "Subindo",
    "ic": "🔨",
    "t": "2 aldeões fazem Barracks, Stable, casa e muro."
   },
   {
    "e": "feudal",
    "q": "Na Feudal",
    "ic": "🐎",
    "t": "4 Scouts é um ótimo número."
   },
   {
    "e": "castle",
    "q": "Castle",
    "ic": "⛪",
    "t": "Knights sem parar, Monastery na hora e relíquia o quanto antes. Os próximos vão pro ouro até ter 11."
   },
   {
    "e": "castle",
    "q": "Sem briga?",
    "ic": "🏛️",
    "t": "TC extra com 2 aldeões. Com muita briga: fica com 1 TC, ganha a luta e depois faz boom."
   }
  ],
  "dicas": [
   "Bônus: cada relíquia no Monastery dá +1 de ataque aos Knights (até +4).",
   "Muro grande se o mapa deixa; na Arabia, muro pequeno."
  ]
 },
 {
  "id": "malay",
  "cat": "Civs",
  "nome": "Malay: Fast Feudal e elefantes",
  "icone": "🐘",
  "pop": "19 pop",
  "resumo": "Avançam de era 66% mais rápido: parar na Feudal compensa. Arena.",
  "credito": "servidor do Marcio_RTS (bônus conferido no jogo)",
  "passos": [
   {
    "e": "dark",
    "q": "Dark Age",
    "ic": "🌲",
    "t": "3 ou 4 na madeira, javali, 1ª casa na frente e o Mill perto das galinhas."
   },
   {
    "e": "dark",
    "q": "Pop 19",
    "ic": "⏫",
    "t": "Feudal com 19 aldeões, sem Loom. Não deu? 20."
   },
   {
    "e": "feudal",
    "q": "Chegou",
    "ic": "🔧",
    "t": "Double-Bit Axe, Horse Collar e mais aldeões antes de subir."
   },
   {
    "e": "feudal",
    "q": "Antes da Castle",
    "ic": "🔨",
    "t": "Market e Blacksmith, mais um aldeão e sobe."
   },
   {
    "e": "castle",
    "q": "Castle",
    "ic": "🏛️",
    "t": "Barracks, Stable, 2º e 3º TC e Monges pras relíquias."
   },
   {
    "e": "imperial",
    "q": "Imperial rápida",
    "ic": "🐘",
    "t": "Skirmishers na frente e elefantes escondidos atrás pra fechar o jogo."
   }
  ],
  "dicas": [
   "Bônus: avançam de era 66% mais rápido; Battle Elephant mais barato.",
   "Contra civ de cavalaria fraca, só Skirmisher faz sentido."
  ]
 },
 {
  "id": "italians",
  "cat": "Civs",
  "nome": "Italians: água",
  "icone": "⛵",
  "pop": "Docks cedo",
  "resumo": "Melhorias de Dock 25% mais baratas: ganha a água.",
  "credito": "servidor do Marcio_RTS (bônus conferido no jogo)",
  "passos": [
   {
    "e": "dark",
    "q": "Dark Age",
    "ic": "🐔",
    "t": "Mapa de água, com as galinhas mortas por aldeões diferentes pra não empurrar pra longe do TC."
   },
   {
    "e": "dark",
    "q": "Clique",
    "ic": "⏫",
    "t": "Feudal. Gillnets na hora, não antes."
   },
   {
    "e": "castle",
    "q": "Castle",
    "ic": "🚢",
    "t": "Todas as melhorias de Dock (25% mais baratas) e passa por cima na água."
   },
   {
    "e": "castle",
    "q": "Ganhou a água",
    "ic": "⛵",
    "t": "Transporte com 5 ou 6 aldeões, TC na outra margem e Condottieri contra pólvora."
   }
  ],
  "dicas": [
   "Bônus: avançar de era 15% mais barato; Fishing Ship 15%; tecnologia de Doca e University 25%."
  ]
 }
];
