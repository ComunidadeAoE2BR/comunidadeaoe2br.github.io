// Tudo que o Marcio pode querer mudar sem mexer no resto do site.
window.SITE = {
  discord: "https://discord.gg/vmSQ2nBjBh",
  twitch: "https://twitch.tv/marcio_rts",
  youtube: "https://www.youtube.com/@marcio_rts",
  // WhatsApp do coach: só números, com 55 + DDD (ex.: "5511999999999"). Vazio = botão some.
  whatsapp: "5511980444059",   // número do coach (dono passou em 07/12/2026); aparece no botão do site
  whatsappMsg: "Oi Marcio! Vim pelo site da comunidade e quero saber dos planos de coach de AoE2.",
  meuPerfil: 26479408,      // conta AoE2 do Marcio_RTS
  meuClan: "GAX",

  atualizarRankingMin: 5,   // ranking ao vivo
  atualizarJogandoMin: 2,   // brasileiros em partida
  atualizarLivesMin: 3,     // streamers

  // Clã ativo: pelo menos este número de brasileiros que jogaram ranked 1v1 nos últimos N dias.
  claMinAtivos: 3,
  claDiasAtivo: 14,
  // Brasão de verdade de um clã: põe a imagem em img/clas/ e liga aqui. Ex.: "GAX": "img/clas/gax.png"
  // logo oficial do clã (chave = tag do clã como vem do jogo). Clã sem logo aqui ganha um brasão desenhado.
  // Pra pôr mais uma: salvar a logo quadrada em img/clas/ e acrescentar a linha.
  // Smurfs: o site junta as contas do mesmo jogador (dados/contas.json, vem do linkedProfiles da aoe2companion)
  // e mostra só a de maior rating. Aqui dá pra corrigir à mão:
  //   principal: { idDaPrincipal: [ids das outras contas] }  -> força qual conta fica (mesmo com rating menor)
  //   separadas: [ids]                                        -> contas que nunca devem ser escondidas
  contas: {
    principal: {
      26479408: [26367434, 26400530, 230085, 25621898],   // GAX | Marcio_RTS; ficam de fora Voren (antiga), Prof. Marcio (série), a conta antiga de 2050 (com o grupo dela) e a | NBP | (dono confirmou 07/12)
    },
    separadas: [],
  },
  brasoes: {
    GAX: "img/clas/gax.png",
    RAIZ: "img/clas/raizada.png",
    FeSG: "img/clas/fesg.png",        // FellowSheep Gaming (ícone do servidor do clã no Discord)
    VkA: "img/clas/vka.png",
    DRKT: "img/clas/drkt.png",        // Dark Knight Templarios
    Onima: "img/clas/onimaru.png",    // Onimaru Brasil
    SSx: "img/clas/ssx.png",          // servidor "SS - Só Soco"
    PNLIN: "img/clas/pnlin.png",      // clã do Paganini: logo do Paganini's Coaching
    LCDR: "img/clas/lcdr.png",        // clã do Pitu (pedido do dono): logo do PituhAoe
    GGBrT: "img/clas/ggbrt.png",      // GG Brothers AOE 2: usa a arte oficial do jogo (dono confirmou)
    TMZ: "img/clas/tmz.png",          // sem servidor/logo achado: brasão com as letras, feito pro site
  },

  // Clãs fixos: aparecem sempre na lista, mesmo sem 3 ativos no ranked 1v1 (jogam mais em time/lobby).
  // membros: [id da aoe2companion, nick]. Pedido do Marcio em 08/12/2026.
  clasFixos: {
    CSAJU: { cidade: "Aracaju", membros: [[11864852, "aragas'"], [2276762, "Floki"], [2283579, "dUdUPitBuLL"], [6879043, "Ry4n"], [24920575, "digitallimao"]] },  // Ry4n e digitallimao: sem tag no jogo, dono confirmou 08/12
  },

  // Streamers BR de AoE2 (lista do #cena-br do Discord). [nome, canal da Twitch]
  // Fora a pedido do Marcio (07/12/2026): anikilatv (usa programa de terceiros). Não colocar de volta.
  streamers: [
    ["Marcio_RTS", "marcio_rts"], ["AnTiDeMoN", "antidemon_aoe"], ["BruH", "bruh_aoe"],
    ["Dogao", "dogaoaoe"], ["F1Re", "f1reaoe"], ["Faraday", "faradayaoe"], ["FeAge", "feage_"],
    ["Gabi", "gabiaoe_"], ["GoKu", "gokuaoe"], ["Kenshin", "kenshin_aoe"], ["Martinhs", "martinhsbr"],
    ["Miguel", "miguelaoe"], ["OnLeKe", "onleke"], ["Paganini", "paganini_aoe2"], ["RiuT", "riut_aoe"],
    ["St4rk", "st4rk_"], ["The Dodge", "thedodge_aoe"], ["GeneralEnk", "generalenktv"], ["Blink", "blinkaoe"],
    ["Pituh", "pituhaoe"], ["RodrigoOBOMM", "rodrigoobomm"], ["Jubileu", "jubileuaoe"], ["Seggaty", "seggaty"],
    ["GomesBRT", "gomesbrt"], ["ggui", "ggui___"], ["Nicolau Mendes", "nicolaumendes"],
    ["SS_Acheroniano", "ss_acheroniano"], ["Pertubado", "pertubadoaoe"], ["ograndetv", "ograndetv"], ["Onimaru", "teamonimaru"]
  ],

  coach: {
    canal: "coach-do-marcio",
    precos: [
      { nome: "Aula experimental", valor: "R$ 20" },
      { nome: "Aula avulsa", valor: "R$ 50/h" },
      { nome: "Planos de 5 h e 10 h", valor: "Tabela no Discord" },
      { nome: "Mensal", valor: "Tabela no Discord" }
    ]
  }
};
