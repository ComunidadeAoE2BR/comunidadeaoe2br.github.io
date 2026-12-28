// Tudo que o Marcio pode querer mudar sem mexer no resto do site.
window.SITE = {
  discord: "https://discord.gg/vmSQ2nBjBh",
  twitch: "https://twitch.tv/marcio_rts",
  youtube: "https://www.youtube.com/@marcio_rts",
  // WhatsApp do coach: só números, com 55 + DDD (ex.: "5511999999999"). Vazio = botão some.
  whatsapp: "5511980444059",   // número do coach (dono passou em 07/12/2026); aparece no botão do site
  whatsappMsg: "Oi Marcio! Vim pelo site da comunidade e quero saber dos planos de coach de AoE2.",
  meuPerfil: 26479408,      // conta principal: GAX | Marcio_RTS (dono, 28/12/2026)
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
      26479408: [26367434, 26400530, 230085, 25621898, 25259753, 25446559, 25812373, 10501577, 26179861, 21885925, 22114792],   // GAX | Marcio_RTS é a principal; as outras não aparecem no ranking (dono, 28/12/2026)
      6879043: [26418200, 8733173, 24062284, 17851958, 22111267, 13428181, 15748577],   // Ry4n é a principal; RapTor (rating maior) e as outras ligadas são smurf (dono, 09/12/2026)
    },
    separadas: [],
    // nunca aparecem na caixa "Outras contas" do perfil: contas antigas do dono (28/12/2026: nada das antigas no site)
    ocultar: [230085, 10501577, 21885925, 22114792, 26179861, 25259753, 25446559, 25812373, 25621898, 26367434],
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
    TMZ: "img/clas/tmz.png",
    bK: "img/clas/bk.png",           // The Brotherhood Kappa [bK]: ícone do servidor do clã no Discord          // sem servidor/logo achado: brasão com as letras, feito pro site
  },

  // Membros de um clã pela lista do próprio clã (contam mesmo com outra tag ou sem tag no jogo). [id, nick]
  // FeSG: lista do clã FS mandada pelo Marcio em 08/12/2026 (sem o exFs.NegoDrama).
  clasMembros: {
    // bK: servidor "The Brotherhood Kappa [bK]" (08/12/2026): cargo Membros (BK), moderação/Super e nick com [bK].
    // xanaína (SSx) e wapetry = Fs.Petry (FeSG) jogam muito no bK: contam nos dois clãs (dono, 09/12/2026).
    // Fora: The Dodge (é do GAX) e Paganini (é do PNLN), dono confirmou 09/12/2026.
    // Sem conta achada: JonasBadin, Pedro_win, noobaza, Carlos Vinicius, BoidaBlackFace, Guidao.
    bK: [
      [2522079, "[bK] milho"], [1006706, "[bK] Clark"], [4196517, "[bK] Filipe"], [1866529, "[bK] Filipe"],
      [347851, "[bK] _Feanor"], [277476, "[bK] pedrohames"], [553584, "[bK] martinhs"], [289216, "[bK] alphaStar"],
      [238641, "AnTiDeMoN"], [221879, "Old Time"], [1021651, "SapO_Faraday"], [1893799, "SupeR_Kawaki_3k"],
      [559189, "Klécius"], [2755172, "Galarra"], [718959, "Dudu"], [738999, "M070R"], [1330940, "Sparta"],
      [36778, "Kenshin"], [1959139, "xanaína"], [1692250, "Fs.Petry"]
    ],
    FeSG: [
      [2861438, "Fs.FASTTURTLE"], [1629889, "Fs.Alive"], [1612939, "Fs.General Enk"], [284552, "Fs.Jubileu"],
      [10952501, "Fs.Kawan"], [3095989, "Fs.Beringela"], [2609872, "Fs.Floripa"], [6008539, "Fs.guischmitt"],
      [22248711, "Fs.Blink"], [910031, "Fs.SaNgar"], [16993859, "Fs.MK"], [417910, "Fs.mano do age"],
      [1692250, "Fs.Petry"], [1636695, "Fs.ShaDoWn"], [2847988, "Fs.Reap3r"], [4218368, "Fs.Eduardo R."],
      [14450594, "Fs.JonyBravo"], [6170464, "Fs.TchachaBr"], [1596766, "Fs.ChuracoRS"], [1363742, "Fs.Marques"],
      [5765011, "Fs.Khronos_wR"], [10833849, "Fs.Carniça"], [12241418, "Fs.katega"], [1881852, "Fs.Nx Imperial"],
      [9509227, "Fs.Black_"], [811733, "Fs.Gobbo"], [2460005, "Fs.Costinha"], [2294644, "Fs.Nicolau Mendes"],
      [5281267, "Fs.vitorluzpoiato"], [6426073, "Fs.Seggaty"], [10975290, "Fs.TheVilly"], [6238615, "Fs.MaRcOs.BoMbEirO"],
      [2259036, "Fs.SlicKs"], [11493774, "Fs.Mtx"], [1521490, "Fs.Hitshangui"], [1297115, "Fs.7mendes"],
      [2178179, "Fs.Gutera"], [5301298, "Fs.zWilly"], [276889, "Fs.Aquiles"], [254049, "Fs.Andre_Lgc"],
      [3130252, "Fs.zanatta"], [2465080, "Fs.Pedrocxm"], [2869032, "Fs.Xefres"], [2324516, "Fs.Maju"],
      [6430587, "Fs.Khan"], [4839710, "Fs.JADSON"], [1346854, "Fs.Ebenato"], [9900750, "Fs.Caboclo"],
      [14332838, "Fs.Du"], [278650, "Fs.TomaHawk"], [620649, "Fs.PoeiraCósmica"], [8990857, "Fs.hiGhly_"],
      [6742585, "Fs.Ricfuria"], [4008113, "Fs.Jean"], [3393751, "Fs.Sirius"], [628948, "Fs.AgeOfTheKing"],
      [1868119, "Fs.Minduca"], [4466223, "Fs.Emmanuel"], [2853675, "Fs.Cavalo"], [5845487, "Fs.Powerstone"],
      [3369632, "Fs.Palada"], [5634777, "Fs.Glauco"], [454166, "Fs.Blinhão"], [9754717, "Fs.Motta"],
      [220940, "Fs.Avozinho"], [4967114, "Fs.Ô FOKA"], [222736, "Fs.MortelentaBr"], [14853534, "Fs.DEDE"],
      [4166548, "Fs.DrCovid"], [2060448, "Fs.Rair"], [5419774, "Fs.dWuino"]
    ],
  },

  // Clãs fixos: aparecem sempre na lista, mesmo sem 3 ativos no ranked 1v1 (jogam mais em time/lobby).
  // membros: [id da aoe2companion, nick]. Pedido do Marcio em 08/12/2026.
  clasFixos: {
    CSAJU: { cidade: "Aracaju", membros: [[11864852, "aragas'"], [2276762, "Floki"], [2283579, "dUdUPitBuLL"], [6879043, "Ry4n"], [24920575, "digitallimao"]] },  // Ry4n e digitallimao: sem tag no jogo, dono confirmou 08/12
  },

  // Streamers BR de AoE2 (lista do #cena-br do Discord). [nome, canal da Twitch, canal do YouTube]
  // YouTube: @handle ou id UC... (tirado das redes que o próprio streamer liga na Twitch, 09/12/2026).
  // Quem faz live no YouTube aparece por dados/lives-yt.json (coletar_lives_yt.py, a cada ~10 min).
  // Fora a pedido do Marcio (07/12/2026): anikilatv (usa programa de terceiros). Não colocar de volta.
  streamers: [
    ["Marcio_RTS", "marcio_rts", "@marcio_rts"], ["AnTiDeMoN", "antidemon_aoe"], ["BruH", "bruh_aoe", "UC0ohO1gLZWjX1DUG6oTSGZw"],
    ["Dogao", "dogaoaoe", "@dogaoAoE"], ["F1Re", "f1reaoe", "@F1ReAoE"], ["Faraday", "faradayaoe"], ["FeAge", "feage_", "@feageaoe"],
    ["Gabi", "gabiaoe_", "@GabiAoe"], ["GoKu", "gokuaoe", "@GoKuAoE"], ["Kenshin", "kenshin_aoe"], ["Martinhs", "martinhsbr"],
    ["Miguel", "miguelaoe"], ["OnLeKe", "onleke", "UCSMuxphGJZImj2J5OnOelUQ"], ["Paganini", "paganini_aoe2", "@PaganiniAOE2"], ["RiuT", "riut_aoe", "@RiuTAoC"],
    ["St4rk", "st4rk_", "UCoX5HqFM4qEGJYfj0TEOIpg"], ["The Dodge", "thedodge_aoe", "@thedodge_aoe"], ["GeneralEnk", "generalenktv", "@GeneralEnk"], ["Blink", "blinkaoe", "@blinkaoe"],
    ["Pituh", "pituhaoe"], ["RodrigoOBOMM", "rodrigoobomm"], ["Jubileu", "jubileuaoe", "@jubileuaoe"], ["Seggaty", "seggaty", "@seggaty"],
    ["GomesBRT", "gomesbrt", "@Gomesbrt"], ["ggui", "ggui___"], ["Nicolau Mendes", "nicolaumendes"],
    ["SS_Acheroniano", "ss_acheroniano", "@Acheroniano"], ["Pertubado", "pertubadoaoe"], ["ograndetv", "ograndetv"], ["Onimaru", "teamonimaru", "@OnimaruEsports"],
    // entraram em 26/12/2026 (pedido do dono: todos os brasileiros que fazem live de AoE2)
    ["Tomahawk", "tomahawk_aoe", "@Tomahawkaoe"], ["Forkxx", "forkxx", "@Forkxx"], ["Ry4n", "ry4naoe"], ["Alive", "aliveaoe"],
    ["ocaduww", "ocaduww"], ["Piccolo Sayajin", "piccolo_sayajin"], ["Brazil Biquini", "brazilbiquini"]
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
