(() => {
  "use strict";
  // ---------- parâmetros (?nome=valor na URL) ----------
  const P = new URLSearchParams(location.search);
  // contas acompanhadas: GAX | Marcio_RTS (26479408) e Prof. Marcio (26400530); mostra a que estiver jogando
  const CONTAS = String(P.get("id") || "26479408,26400530").split(",").map(Number).filter(Boolean);
  let EU = CONTAS[0];
  const CARTAO_S = P.get("cartao") ?? "15";               // segundos do cartão grande; "sempre" ou "0"
  const BARRA = P.get("barra") || "topo";                 // topo | relogio | direita | nao
  const ENTRE = P.get("entre") || "esconder";             // entre partidas: esconder | ultima
  const DEMO = P.get("demo") === "1";
  const ICONE = P.get("icone") || "unidade";               // unidade (retrato da unidade única) | brasao                     // mostra a última partida como se fosse agora
  const INTERVALO = 12000;                                // checa a API a cada 12 s
  if (P.get("fundo")) { document.body.classList.add("com-fundo"); document.body.style.backgroundImage = `url("${P.get("fundo")}")`; }
  if (BARRA === "direita") document.body.classList.add("barra-direita");
  if (BARRA === "relogio") document.body.classList.add("barra-relogio");   // compacta, no vão do HUD à direita do relógio (só X1)
  if (P.get("anim") === "nao") document.body.classList.add("sem-anim");
  if (P.get("borda") === "nova") document.body.classList.add("borda-nova");   // anel do medalhão do co-capitão   // print/teste: tudo parado
  // tema visual: ?tema=pergaminho | pedra | estandarte | madeira | wololo (sem nada = Selo Real)
  const TEMA = (P.get("tema") || "").toLowerCase().replace(/[^a-z]/g, "");
  if (TEMA) document.body.classList.add(`tema-${TEMA}`);

  const API = "https://data.aoe2companion.com/api";
  const $ = (q) => document.querySelector(q);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // bandeira na proporção certa (h40 = 40 px de altura, largura do país); sem país no perfil = bandeira da ONU (pedido do dono)
  const bandeira = (cc) => {
    const c = /^[a-z]{2}$/i.test(cc || "") ? cc.toLowerCase() : "un";
    return `<img class="flag${c === "un" ? " sem-pais" : ""}" src="https://flagcdn.com/h40/${c}.png" alt="${c === "un" ? "país não informado" : esc(cc)}">`;
  };
  const FILAS = { rm_1v1: "RANQUEADA 1V1", ew_1v1: "EMPIRE WARS 1V1", rm_team: "RANQUEADA TG", ew_team: "EMPIRE WARS TG", unranked: "PARTIDA SEM RANKING" };

  async function pegar(url) {
    const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    return r.json();
  }

  // nome sem a tag do clã ("GAX | Marcio_RTS" -> "Marcio_RTS")
  function separarCla(nome, cla) {
    const m = String(nome).match(/^\s*\[?([^\]|]{1,8})\]?\s*\|\s*(.+)$/);
    if (m) return { nome: m[2].trim(), cla: cla || m[1].trim() };
    return { nome, cla: cla || "" };
  }

  async function dadosJogador(p, fila) {
    let lb = null;
    try {
      const d = await pegar(`${API}/leaderboards/${fila}?profile_id=${p.profileId}`);
      lb = (d.players || [])[0] || null;
    } catch (e) { /* fica sem ranking */ }
    const n = separarCla(p.name, lb && lb.clan);
    return {
      id: p.profileId, nome: n.nome, cla: n.cla,
      pais: p.country || (lb && lb.country) || "",
      civ: p.civName || p.civ, civKey: String(p.civ || "").toLowerCase().replace(/[^a-z_]/g, ""), civImg: p.civImageUrl, cor: p.colorHex || "#888888",
      rating: (lb && lb.rating) || p.rating || null,
      rank: lb && lb.rank, rankPais: lb && lb.rankCountry,
      v: lb && lb.wins, d: lb && lb.losses, seq: lb && lb.streak,
      diff: p.ratingDiff, venceu: p.won,
    };
  }

  async function confronto(eu, ele, idAtual) {
    try {
      const d = await pegar(`${API}/matches?profile_ids=${eu}&with_profile_ids=${ele}&count=100`);
      let v = 0, dd = 0;
      for (const m of d.matches || []) {
        if (m.matchId === idAtual || !m.finished) continue;
        const me = m.teams.flatMap((t) => t.players).find((x) => x.profileId === eu);
        if (!me || me.won == null) continue;
        me.won ? v++ : dd++;
      }
      return { v, d: dd };
    } catch (e) { return null; }
  }

  // ---------- desenho ----------
  // retrato da unidade única da civ (img/unidades/<civ>.jpg); se faltar, volta pro brasão
  function imgCiv(j, cls) {
    const uu = ICONE !== "brasao" && j.civKey;
    const src = uu ? `img/unidades/${j.civKey}.jpg` : j.civImg;
    return `<img class="${cls}${uu ? " uu" : ""}" src="${esc(src)}" data-alt="${esc(j.civImg)}" alt=""
      onerror="this.onerror=null;this.classList.remove('uu');this.src=this.dataset.alt">`;
  }
  // medalhão: arte original do jogo (retrato da unidade única + escudo da civ) num anel de ouro
  function medalhao(j, tam, soBrasao = ICONE === "brasao") {
    const k = j.civKey;
    const alt = esc(j.civImg);
    const miolo = soBrasao || !k
      ? `<img class="med-foto med-so-escudo" src="${k ? `img/escudos/${k}.png` : alt}" data-alt="${alt}" alt="" onerror="this.onerror=null;this.src=this.dataset.alt">`
      : `<img class="med-foto" src="img/unidades/${k}.jpg" data-alt="${alt}" alt="" onerror="this.onerror=null;this.classList.add('med-so-escudo');this.src=this.dataset.alt">`;
    const selo = soBrasao || !k ? "" :
      `<img class="med-escudo" src="img/escudos/${k}.png" data-alt="${alt}" alt="" onerror="this.onerror=null;this.src=this.dataset.alt">`;
    return `<div class="med ${tam}"><div class="med-anel"></div><div class="med-miolo">${miolo}</div><div class="med-luz"></div>${selo}</div>`;
  }
  const nanquim = (j) => j.civKey ? `<img class="nanquim" src="img/nanquim/${j.civKey}.png" alt="" onerror="this.remove()">` : "";
  // cor do jogador no jogo (azul, vermelho...) pros temas que usam
  function corVars(j) {
    const h = /^#[0-9a-f]{6}$/i.test(j.cor) ? j.cor : "#888888";
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    return `--cor:${h};--cor-a:rgba(${r},${g},${b},.38);--cor-b:rgba(${r},${g},${b},.12)`;
  }

  function htmlLado(j) {
    const vd = j.v != null
      ? `<span class="v">${j.v}V</span> · <span class="d">${j.d}D</span> · ${Math.round((100 * j.v) / Math.max(1, j.v + j.d))}%`
      : "sem partidas no ranking";
    const seq = j.seq > 1 ? `<span class="seq v">▲ ${j.seq} seguidas</span>` : j.seq < -1 ? `<span class="seq d">▼ ${-j.seq} seguidas</span>` : "";
    const ranks = [
      j.rankPais ? `<span>${bandeira(j.pais)} <b>#${j.rankPais}</b></span>` : bandeira(j.pais),
      j.rank ? `<span>Mundo <b>#${j.rank.toLocaleString("pt-BR")}</b></span>` : "",
    ].join("");
    const diff = j.diff != null ? `<small>${j.diff > 0 ? "+" : ""}${j.diff}</small>` : "<small>ELO</small>";
    return `
      ${nanquim(j)}<div class="civ">${medalhao(j, "m-grande")}<span>${esc(j.civ)}</span></div>
      <div>
        ${j.cla ? `<span class="cla">${esc(j.cla)}</span>` : ""}
        <div class="nome">${esc(j.nome)}</div>
        <div class="linha-rank">${ranks}</div>
        <div class="rating">${j.rating ?? "—"}${diff}</div>
        <div class="vd">${vd}${seq}</div>
      </div>`;
  }

  function htmlBarra(j) {
    const rank = j.rankPais ? `${bandeira(j.pais)} #${j.rankPais}` : bandeira(j.pais);
    return `${medalhao(j, "m-mini", true)}
      <div class="b-txt">
        <div class="b-nome">${j.cla ? `<span style="color:var(--ouro)">${esc(j.cla)}</span> ` : ""}${esc(j.nome)}</div>
        <div class="b-info"><b>${j.rating ?? "—"}</b> · ${rank}${j.rank ? ` · Mundo #${j.rank.toLocaleString("pt-BR")}` : ""}</div>
      </div>`;
  }

  // aba de bônus da civ (texto oficial pt-BR do jogo, dados/civ-bonus.js); ?bonus=nao desliga
  const BONUS = P.get("bonus") !== "nao" && window.CIV_BONUS ? window.CIV_BONUS : null;
  function htmlBonus(j) {
    const b = BONUS && BONUS[j.civKey];
    if (!b) return "";
    const lista = (t, xs) => xs.length ? `<h4>${t}</h4><ul>${xs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
    return `<div class="bn-topo"><img src="img/escudos/${esc(j.civKey)}.png" alt="" onerror="this.remove()"><div><b>${esc(b.nome)}</b><small>${esc(b.tipo)}</small></div></div>
      <div class="bn-cols"><div>${lista("Economia", b.eco)}</div><div>${lista("Militar", b.mil)}</div></div><span class="bn-brilho"></span>`;
  }
  // as duas abas com a mesma altura, alinhadas embaixo (pedido do dono, 08/12)
  function igualarAbas() {
    const a = $("#bonus-eu"), b = $("#bonus-ele");
    a.style.minHeight = b.style.minHeight = "";
    const h = Math.max(a.offsetHeight, b.offsetHeight);
    if (h) a.style.minHeight = b.style.minHeight = h + "px";
  }
  function abas(mostra) {
    ["#bonus-eu", "#bonus-ele"].forEach((q) => {
      const a = $(q);
      if (mostra && a.innerHTML.trim()) { a.classList.remove("escondido"); a.classList.add("entra"); }
      else { a.classList.remove("entra"); a.classList.add("escondido"); }
    });
  }

  // brasas de ouro subindo dentro do cartão (só roda com o cartão na tela; ?brasas=nao desliga)
  const brasas = (() => {
    const cv = $("#brasas"), ctx = cv.getContext("2d");
    let ps = [], rodando = false, ultimo = 0;
    const nova = (w, h, comeco) => ({ x: Math.random() * w, y: comeco ? Math.random() * h : h + 10,
      r: 0.8 + Math.random() * 2.2, v: 12 + Math.random() * 30, osc: Math.random() * 6.28, vida: 0.4 + Math.random() * 0.6 });
    function quadro(t) {
      if (!rodando) return;
      const dt = Math.min(0.05, (t - (ultimo || t)) / 1000); ultimo = t;
      const w = cv.width, h = cv.height;
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        p.y -= p.v * dt; p.osc += dt * 1.6; p.x += Math.sin(p.osc) * 0.3;
        if (p.y < -10) Object.assign(p, nova(w, h, false));
        const a = p.vida * Math.min(1, p.y / (h * 0.35));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `rgba(255,236,190,${a})`); g.addColorStop(0.35, `rgba(223,170,90,${a * 0.6})`); g.addColorStop(1, "rgba(158,42,68,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.283); ctx.fill();
      }
      if (P.get("anim") !== "nao") requestAnimationFrame(quadro);
    }
    return {
      ligar() {
        if (P.get("brasas") === "nao") return;
        const c = $("#cartao"); cv.width = c.clientWidth; cv.height = c.clientHeight;
        ps = Array.from({ length: 34 }, () => nova(cv.width, cv.height, true));
        if (P.get("anim") === "nao") { rodando = true; quadro(0); rodando = false; return; }  // um quadro parado
        if (!rodando) { rodando = true; ultimo = 0; requestAnimationFrame(quadro); }
      },
      desligar() { rodando = false; ctx.clearRect(0, 0, cv.width, cv.height); },
    };
  })();

  let atual = null;         // matchId mostrado
  let timerCartao = null;

  // ---------- TG: uma linha por jogador ----------
  const media = (time) => {
    const r = time.map((j) => j.rating).filter(Boolean);
    return r.length ? Math.round(r.reduce((a, b) => a + b, 0) / r.length) : null;
  };

  function htmlLinhaTG(j) {
    const ranks = [
      j.rankPais ? `${bandeira(j.pais)} <b>#${j.rankPais}</b>` : bandeira(j.pais),
      j.rank ? `Mundo <b>#${j.rank.toLocaleString("pt-BR")}</b>` : "",
    ].filter(Boolean).join(" · ");
    const diff = j.diff != null ? `<small class="${j.diff > 0 ? "v" : "d"}">${j.diff > 0 ? "+" : ""}${j.diff}</small>` : "";
    return `<div class="tg-linha${j.id === EU ? " eu" : ""}" style="${corVars(j)}">
      ${medalhao(j, "m-tg")}
      <div class="tg-txt">
        <div class="tg-nome">${j.cla ? `<span class="cla">${esc(j.cla)}</span> ` : ""}${esc(j.nome)}</div>
        <div class="tg-info">${esc(j.civ)}${ranks ? " · " + ranks : ""}</div>
      </div>
      <div class="tg-rating">${j.rating ?? "—"}${diff}</div>
    </div>`;
  }

  function htmlBarraTG(j) {
    return `<div class="bt-linha${j.id === EU ? " eu" : ""}" style="${corVars(j)}">${imgCiv(j, "bt-civ")}
      <span class="bt-nome">${esc(j.nome)}</span><b>${j.rating ?? "—"}</b>${bandeira(j.pais)}</div>`;
  }

  // som da abertura (pedido do dono, 08/12): "vuush" quando o cartão entra, música da civ dele baixinha enquanto o
  // cartão está na tela (som/civ/<civ>.ogg, se existir), "vuush" quando sai. ?som=nao desliga; ?vol=0.5 muda o volume geral.
  const som = (() => {
    const LIGADO = P.get("som") !== "nao" && P.get("anim") !== "nao";
    const VOL = Math.min(1, Math.max(0, Number(P.get("vol") || 1)));
    let musica = null, fade = null;
    const tocar = (arq, v) => { if (!LIGADO) return null; const a = new Audio(arq); a.volume = v * VOL; a.play().catch(() => {}); return a; };
    function rampa(a, alvo, ms, fim) {
      clearInterval(fade); if (!a) return;
      const ini = a.volume, t0 = performance.now();
      fade = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); a.volume = ini + (alvo - ini) * k;
        if (k >= 1) { clearInterval(fade); if (fim) fim(); } }, 50);
    }
    return {
      entrar(civKey) {
        tocar("som/vuush-entra.ogg", 0.55);
        if (!LIGADO || !civKey) return;
        musica = new Audio(`som/civ/${civKey}.ogg`); musica.volume = 0; musica.loop = false;
        musica.addEventListener("canplay", () => { musica.play().then(() => rampa(musica, 0.22 * VOL, 1500)).catch(() => {}); }, { once: true });
        musica.addEventListener("error", () => { musica = null; }, { once: true });   // civ sem música: só o vuush
      },
      sair() {
        tocar("som/vuush-sai.ogg", 0.5);
        const a = musica; musica = null; if (a) rampa(a, 0, 1200, () => a.pause());
      },
      parar() { const a = musica; musica = null; if (a) rampa(a, 0, 600, () => a.pause()); },
    };
  })();

  function mostrar(m, meu, deles, h2h, aoVivo) {
    const mapa = m.mapName || "";
    const tg = meu.length > 1 || deles.length > 1;
    const eu = meu.find((j) => j.id === EU) || meu[0];
    document.body.classList.toggle("tg", tg);
    $("#cartao").classList.toggle("ultima", !aoVivo);
    $("#c-status").textContent = aoVivo ? "AO VIVO" : (eu.venceu ? "ÚLTIMA PARTIDA · VITÓRIA" : eu.venceu === false ? "ÚLTIMA PARTIDA · DERROTA" : "ÚLTIMA PARTIDA");
    $("#c-fila").textContent = tg ? `${FILAS[m.leaderboardId] || "PARTIDA"} · ${meu.length}V${deles.length}` : (FILAS[m.leaderboardId] || "PARTIDA");
    $("#c-mapa").textContent = mapa;
    $("#c-mapa-img").src = m.mapImageUrl || "";
    $("#b-mapa").textContent = mapa;
    // centro da barra = minimapa do mapa da partida (pedido do dono); ?centro=selo volta a logo
    $("#b-mapa-img").src = P.get("centro") !== "selo" && m.mapImageUrl ? m.mapImageUrl : "img/selo.png";
    if (tg) {
      ["#c-eu", "#c-ele", "#b-eu", "#b-ele"].forEach((q) => ($(q).style.cssText = ""));
      $("#c-eu").innerHTML = `<div class="tg-media">Média <b>${media(meu) ?? "—"}</b></div>` + meu.map(htmlLinhaTG).join("");
      $("#c-ele").innerHTML = `<div class="tg-media">Média <b>${media(deles) ?? "—"}</b></div>` + deles.map(htmlLinhaTG).join("");
      $("#c-h2h").innerHTML = "";
      $("#b-eu").innerHTML = meu.map(htmlBarraTG).join("");
      $("#b-ele").innerHTML = deles.map(htmlBarraTG).join("");
      $("#b-h2h").textContent = `${meu.length}v${deles.length}`;
    } else {
      const ele = deles[0];
      $("#c-eu").innerHTML = htmlLado(eu);
      $("#c-eu").style.cssText = corVars(eu); $("#c-ele").style.cssText = corVars(ele);
      $("#b-eu").style.cssText = corVars(eu); $("#b-ele").style.cssText = corVars(ele);
      $("#c-ele").innerHTML = htmlLado(ele);
      $("#c-h2h").innerHTML = h2h && h2h.v + h2h.d > 0
        ? `Confronto direto<b>${h2h.v} × ${h2h.d}</b>`
        : h2h ? "Primeiro confronto" : "";
      $("#b-eu").innerHTML = htmlBarra(eu);
      $("#b-ele").innerHTML = htmlBarra(ele);
      $("#b-h2h").textContent = h2h && h2h.v + h2h.d > 0 ? `${h2h.v}×${h2h.d}` : "";
    }
    $("#bonus-eu").innerHTML = tg ? "" : htmlBonus(eu);
    $("#bonus-ele").innerHTML = tg ? "" : htmlBonus(deles[0]);
    igualarAbas(); document.fonts.ready.then(igualarAbas);

    clearTimeout(timerCartao);
    const c = $("#cartao");
    c.classList.remove("entrando"); void c.offsetWidth; if (P.get("anim") !== "nao") c.classList.add("entrando");
    c.classList.remove("escondido");
    brasas.ligar();
    abas(false); void $("#bonus-eu").offsetWidth; abas(true);
    $("#barra").classList.add("escondido");
    const comSom = aoVivo && CARTAO_S !== "0";
    if (comSom) som.entrar(eu.civKey);
    if (CARTAO_S !== "sempre") {
      timerCartao = setTimeout(() => {
        if (comSom) som.sair();
        $("#cartao").classList.remove("entrando"); $("#cartao").classList.add("escondido"); brasas.desligar(); abas(false);
        if (BARRA !== "nao") $("#barra").classList.remove("escondido");
      }, Number(CARTAO_S) * 1000);
    }
  }

  function esconder() {
    clearTimeout(timerCartao); clearTimeout(tReserva); pendente = null; brasas.desligar(); som.parar();
    $("#cartao").classList.remove("entrando"); $("#cartao").classList.add("escondido"); abas(false);
    $("#barra").classList.add("escondido");
  }

  // cartão grande só quando o JOGO começa (não na tela de carregamento): o vigia_inicio.py vê o replay começar a
  // crescer e avisa a página pelo OBS (evento "partida-comecou"); o cartão entra ?espera=2 segundos depois.
  // Sem o aviso do vigia, usa a hora de início da API: medido em 8 a 10/12/2026, ela vem uns 30 s depois de o replay
  // ser criado, com o jogo já rodando. Espera só até início + 8 s (antes eram 25 s fixos: o cartão atrasava).
  const ESPERA = Number(P.get("espera") ?? 2) * 1000;
  let pendente = null, tReserva = null, tRapido = null, inicioJogo = 0, primeira = true;
  window.addEventListener("partida-comecou", () => {
    inicioJogo = Date.now();
    if (pendente) { const f = pendente; pendente = null; clearTimeout(tReserva); setTimeout(f, ESPERA); return; }
    // o jogo começa antes de a API saber da partida: pergunta a cada 3 s por até 1 min, em vez de 12 s
    clearInterval(tRapido); const antes = atual;
    tRapido = setInterval(() => { if (atual !== antes || Date.now() - inicioJogo > 60000) clearInterval(tRapido); else checar(); }, 3000);
  });
  function agendar(f, started) {
    clearTimeout(tReserva); pendente = null;
    if (Date.now() - inicioJogo < 60000) { setTimeout(f, Math.max(0, inicioJogo + ESPERA - Date.now())); return; }
    const falta = Date.parse(started) + 8000 - Date.now();
    pendente = f; tReserva = setTimeout(() => { if (pendente) { pendente = null; f(); } }, Math.min(25000, Math.max(0, falta) || 0));
  }

  let checando = false;    // uma consulta por vez (a rápida e a normal podem cair juntas)
  async function checar() {
    if (checando) return;
    checando = true;
    try { await consultar(); } catch (e) { /* tenta de novo na próxima */ } finally { checando = false; }
  }
  async function consultar() {
    let m;
    try {
      // última partida de cada conta; a que está em andamento ganha, senão a mais recente
      const ultimas = await Promise.all(CONTAS.map((id) =>
        pegar(`${API}/matches?profile_ids=${id}&count=1`).then((d) => ((d.matches || [])[0] ? { id, m: d.matches[0] } : null)).catch(() => null)));
      const ok = ultimas.filter(Boolean);
      if (!ok.length) return;
      ok.sort((a, b) => (!a.m.finished - !b.m.finished) * -1 || new Date(b.m.started) - new Date(a.m.started));
      EU = ok[0].id; m = ok[0].m;
    } catch (e) { return; }                          // API fora: mantém o que está na tela
    if (!m) return;
    const eraPrimeira = primeira; primeira = false;
    // X1 ou TG: precisa ter exatamente 2 times (FFA não aparece)
    const aoVivo = !m.finished;
    const meuTime = m.teams.find((t) => t.players.some((p) => p.profileId === EU));
    const outro = m.teams.find((t) => t !== meuTime);
    const valida = m.teams.length === 2 && meuTime && outro && outro.players.length > 0;
    const mostrarEsta = valida && (aoVivo || DEMO || ENTRE === "ultima");
    if (!mostrarEsta) { if (atual !== null) { esconder(); atual = null; } return; }
    const chave = `${m.matchId}:${aoVivo}`;
    if (chave === atual) return;                     // nada mudou
    const tg = meuTime.players.length + outro.players.length > 2;
    // partida sem ranking: mostra o rating da fila ranqueada equivalente
    let fila = m.leaderboardId || "";
    if (!/^(rm|ew)_/.test(fila)) fila = tg ? "rm_team" : "rm_1v1";
    const ordenar = (ps) => [...ps].sort((a, b) => (a.profileId === EU ? -1 : b.profileId === EU ? 1 : a.slot - b.slot));
    const [meu, deles, h2h] = await Promise.all([
      Promise.all(ordenar(meuTime.players).map((p) => dadosJogador(p, fila))),
      Promise.all(ordenar(outro.players).map((p) => dadosJogador(p, fila))),
      tg ? null : confronto(EU, outro.players[0].profileId, m.matchId),
    ]);
    atual = chave;
    const vai = () => { if (atual === chave) mostrar(m, meu, deles, h2h, aoVivo); };
    // partida que começou com a página já aberta: espera o jogo começar; página aberta no meio da partida: mostra já
    if (aoVivo && !eraPrimeira && !DEMO) agendar(vai, m.started); else vai();
  }

  checar();
  setInterval(checar, INTERVALO);
})();
