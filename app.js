(() => {
  "use strict";
  const S = window.SITE;
  const API = "https://data.aoe2companion.com/api";
  const EU = S.meuPerfil;
  const $ = (q) => document.querySelector(q);
  const $$ = (q) => [...document.querySelectorAll(q)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hora = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const nf = (n) => Number(n).toLocaleString("pt-BR");
  const perfil = (id) => `https://www.aoe2companion.com/profile/${id}`;
  const visivel = () => document.visibilityState === "visible";

  async function pegar(url) {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }

  // ---------- links fixos ----------
  $$(".js-discord").forEach((a) => (a.href = S.discord));
  $$(".js-twitch").forEach((a) => (a.href = S.twitch));
  $$(".js-youtube").forEach((a) => (a.href = S.youtube));

  // ---------- animações: contador e blocos que aparecem ----------
  function conta(el, alvo) {
    const de = Number(el.dataset.v || 0);
    el.dataset.v = alvo;
    if (de === alvo) { el.textContent = nf(alvo); return; }
    const t0 = performance.now(), dur = 900;
    const passo = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = nf(Math.round(de + (alvo - de) * e));
      if (k < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }
  const obs = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visivel"); obs.unobserve(e.target); }
  }), { threshold: 0.05 }) : null;
  $$("main .bloco").forEach((b) => { if (obs) { b.classList.add("revela"); obs.observe(b); } });

  function quando(iso) {
    if (!iso) return "";
    const min = Math.floor((Date.now() - new Date(iso)) / 60000);
    if (min < 60) return `${Math.max(min, 0)} min`;
    const dias = Math.floor(min / 1440);
    if (dias <= 0) return "hoje";
    if (dias === 1) return "ontem";
    if (dias < 30) return `${dias} dias`;
    const m = Math.floor(dias / 30);
    return m === 1 ? "1 mês" : `${m} meses`;
  }
  function bandeira(cc) {
    if (!/^[a-z]{2}$/i.test(cc || "")) return "🏳️";
    return String.fromCodePoint(...cc.toUpperCase().split("").map((c) => 0x1f1a5 + c.charCodeAt(0)));
  }

  // ======================================================================
  // RANKING
  // ======================================================================
  let br = [], mundo = [], mundoPag = 0, mundoTotal = Infinity;
  let aba = "br", mostrar = 100, periodo = 24;
  const fotos = {};
  let indice = null;

  async function carregarBR() {
    const todos = [];
    for (let p = 1; p <= 40; p++) {
      const d = await pegar(`${API}/leaderboards/rm_1v1?country=br&page=${p}`);
      todos.push(...d.players);
      if (d.players.length < d.perPage) break;
    }
    br = todos;
  }
  async function carregarMundo(pag) {
    const d = await pegar(`${API}/leaderboards/rm_1v1?page=${pag}`);
    mundoTotal = d.total;
    return d.players;
  }
  async function recarregarMundo() {
    const n = Math.max(mundoPag, 1), novo = [];
    for (let p = 1; p <= n; p++) novo.push(...(await carregarMundo(p)));
    mundo = novo; mundoPag = n;
  }

  // fotos do ranking (dados/snap), tiradas a cada 3 h pela coleta
  async function foto(horas) {
    if (fotos[horas] !== undefined) return fotos[horas];
    fotos[horas] = null;
    try {
      if (!indice) indice = await pegar("dados/indice.json");
      const alvo = Date.now() - horas * 3600000;
      const folga = (horas <= 24 ? 8 : horas <= 168 ? 24 : 48) * 3600000;
      let melhor = null, dist = Infinity;
      for (const nome of indice) {
        const d = Math.abs(Date.parse(nome + ":00:00Z") - alvo);
        if (d < dist) { dist = d; melhor = nome; }
      }
      if (!melhor || dist > folga) return null;
      const d = await pegar(`dados/snap/${melhor}.json`);
      fotos[horas] = { t: d.t, mapa: new Map(d.p.map((x) => [x[0], [x[3], x[4]]])) };
    } catch { fotos[horas] = null; }
    return fotos[horas];
  }
  function variacao(p, f) {
    if (!f) return { pos: null, elo: null };
    const v = f.mapa.get(p.profileId);
    if (!v) return { pos: "novo", elo: null };
    return { pos: v[1] - p.rankCountry, elo: p.rating - v[0] };
  }
  function htmlVar(v, tipo) {
    if (v === null || v === undefined) return '<span class="var n">–</span>';
    if (v === "novo") return '<span class="var novo">novo</span>';
    if (v === 0) return '<span class="var n">=</span>';
    const s = v > 0;
    return `<span class="var ${s ? "s" : "c"}">${s ? "▲" : "▼"}${tipo === "elo" ? (s ? "+" : "") + v : Math.abs(v)}</span>`;
  }

  function linha(p, pos, f, i) {
    const cls = pos === 1 ? "ouro" : pos === 2 ? "prata" : pos === 3 ? "bronze" : "";
    const v = aba === "br" ? variacao(p, f) : { pos: null, elo: null };
    const streak = p.streak >= 3 ? `<span class="streak-v" title="vitórias seguidas">🔥${p.streak}</span>` : p.streak <= -3 ? `<span class="streak-d" title="derrotas seguidas">❄️${-p.streak}</span>` : "";
    const cla = p.clan ? `<span class="tag-cla" data-cla="${esc(p.clan.trim())}">${esc(p.clan)}</span>` : "";
    const flag = aba === "mundo" ? bandeira(p.country) + " " : "";
    return `<tr class="${p.profileId === EU ? "eu" : ""}" style="animation-delay:${Math.min(i, 30) * 18}ms">
      <td class="pos ${cls}">${pos}</td>
      <td class="col-var">${htmlVar(v.pos)}</td>
      <td>${flag}<a href="${perfil(p.profileId)}" target="_blank" rel="noopener">${esc(p.name)}</a> ${streak}</td>
      <td>${cla}</td>
      <td class="rating">${p.rating}</td>
      <td class="col-var hide-sm">${htmlVar(v.elo, "elo")}</td>
      <td class="hide-sm">${p.wins} / ${p.losses}</td>
      <td class="hide-sm">${quando(p.lastMatchTime)}</td></tr>`;
  }

  async function desenharRanking() {
    const f = aba === "br" ? await foto(periodo) : null;
    const busca = $("#busca").value.trim().toLowerCase();
    let lista = aba === "br" ? br.map((p) => [p, p.rankCountry]) : mundo.map((p) => [p, p.rank]);
    if (busca) lista = lista.filter(([p]) => p.name.toLowerCase().includes(busca) || (p.clan || "").toLowerCase().includes(busca));
    const corte = lista.slice(0, mostrar);
    $("#tab-rank tbody").innerHTML = corte.length
      ? corte.map(([p, pos], i) => linha(p, pos, f, i)).join("")
      : `<tr><td colspan="8">Ninguém encontrado${aba === "mundo" && busca ? " no que já foi carregado. Clica em “Mostrar mais”." : "."}</td></tr>`;
    $$("#tab-rank .col-var").forEach((c) => (c.style.display = aba === "br" ? "" : "none"));
    $("#mais-rank").hidden = !(lista.length > mostrar || (aba === "mundo" && !busca && mundo.length < mundoTotal));
  }

  async function podio() {
    const top = br.slice(0, 3);
    const ordem = [top[1], top[0], top[2]].filter(Boolean);
    const avatares = await Promise.all(ordem.map(async (p) => {
      try { const d = await pegar(`${API}/profiles/${p.profileId}`); return d.avatarhash ? `https://avatars.akamai.steamstatic.com/${d.avatarhash}_full.jpg` : ""; }
      catch { return ""; }
    }));
    $("#podio").innerHTML = ordem.map((p, i) => {
      const lugar = p.rankCountry;
      const img = avatares[i] ? `<img src="${esc(avatares[i])}" alt="" loading="lazy">` : `<span class="ini">${esc(p.name.slice(0, 2))}</span>`;
      return `<div class="degrau p${lugar}"><a href="${perfil(p.profileId)}" target="_blank" rel="noopener">
        ${lugar === 1 ? '<span class="coroa">👑</span>' : ""}${img}
        <span class="nome">${esc(p.name)}</span><span class="r">${p.rating}</span><br><span class="lugar">${lugar}º do Brasil</span></a></div>`;
    }).join("");
  }

  async function hojeETicker() {
    const f = await foto(24);
    const cards = $("#hoje-cards"), itens = [];
    const top = br.slice(0, 200).map((p) => ({ p, v: variacao(p, f) })).filter((x) => typeof x.v.pos === "number");
    if (f && top.length) {
      const alta = [...top].sort((a, b) => b.v.pos - a.v.pos)[0];
      const queda = [...top].sort((a, b) => a.v.pos - b.v.pos)[0];
      const ganhou = [...top].sort((a, b) => b.v.elo - a.v.elo)[0];
      const perdeu = [...top].sort((a, b) => a.v.elo - b.v.elo)[0];
      const card = (cls, tit, grande, x, det) => `<div class="card-hoje ${cls}"><div class="tit">${tit}</div><span class="grande">${grande}</span>
        <span class="quem">${esc(x.p.name)}</span><span class="det">${det}</span></div>`;
      cards.innerHTML =
        card("alta", "Maior alta", `▲${alta.v.pos}`, alta, `#${alta.p.rankCountry + alta.v.pos} → #${alta.p.rankCountry}`) +
        card("queda", "Maior queda", `▼${-queda.v.pos}`, queda, `#${queda.p.rankCountry + queda.v.pos} → #${queda.p.rankCountry}`) +
        card("alta", "Mais ELO ganho", `+${ganhou.v.elo}`, ganhou, `${ganhou.p.rating - ganhou.v.elo} → ${ganhou.p.rating}`) +
        card("queda", "Mais ELO perdido", `${perdeu.v.elo}`, perdeu, `${perdeu.p.rating - perdeu.v.elo} → ${perdeu.p.rating}`);
      $("#hoje-nota").textContent = `Top 200 do Brasil, comparado com a coleta de ${new Date(f.t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}.`;
      top.filter((x) => Math.abs(x.v.pos) >= 5).sort((a, b) => Math.abs(b.v.pos) - Math.abs(a.v.pos)).slice(0, 12).forEach((x) => {
        itens.push(x.v.pos > 0
          ? `<span class="sobe-txt">▲ ${esc(x.p.name)} subiu ${x.v.pos} posições, agora #${x.p.rankCountry}</span>`
          : `<span class="cai-txt">▼ ${esc(x.p.name)} caiu ${-x.v.pos} posições, agora #${x.p.rankCountry}</span>`);
      });
    } else {
      cards.innerHTML = '<div class="vazio">As setas de quem subiu e quem caiu aparecem 24 horas depois da primeira coleta. O ranking abaixo já está ao vivo.</div>';
      $("#hoje-nota").textContent = "O site tira uma foto do ranking a cada 3 horas pra comparar.";
    }
    br.slice(0, 300).filter((p) => p.streak >= 5).sort((a, b) => b.streak - a.streak).slice(0, 8)
      .forEach((p) => itens.push(`<span>🔥 ${esc(p.name)} (#${p.rankCountry}) está com ${p.streak} vitórias seguidas</span>`));
    const l = br[0];
    if (l) itens.unshift(`<span>👑 ${esc(l.name)} lidera o Brasil com ${l.rating}</span>`);
    $("#ticker").innerHTML = itens.join("") || "<span>Ranking BR ao vivo</span>";
  }

  async function atualizarRanking() {
    try {
      await Promise.all([carregarBR(), recarregarMundo()]);
      const l = br[0];
      $("#st-lider").textContent = l ? l.name : "–";
      conta($("#st-rating"), l ? l.rating : 0);
      conta($("#st-total"), br.length);
      const eu = br.find((p) => p.profileId === EU);
      if (eu) {
        let m = "";
        try { const d = await pegar(`${API}/leaderboards/rm_1v1?search=${encodeURIComponent(eu.name)}`); const x = d.players.find((p) => p.profileId === EU); if (x) m = ` · #${nf(x.rank)} no mundo`; } catch {}
        $("#eu-rank").innerHTML = `⚔️ <b>MARCIO_RTS</b> agora: <b>#${eu.rankCountry}</b> no Brasil · <b>${eu.rating}</b> de rating${m}`;
      }
      $("#rank-hora").textContent = `Ao vivo · atualizado às ${hora()} · de ${S.atualizarRankingMin} em ${S.atualizarRankingMin} min`;
      await desenharRanking();
      desenharClas();
      hojeETicker();
      if (!$("#podio").children.length) podio();
    } catch (e) {
      $("#rank-hora").innerHTML = `<span class="erro">Não consegui carregar o ranking agora (${esc(e.message)}). Tento de novo em ${S.atualizarRankingMin} min.</span>`;
    }
  }

  $$("#ranking .aba").forEach((b) => b.addEventListener("click", () => {
    $$("#ranking .aba").forEach((x) => x.classList.remove("ativa"));
    b.classList.add("ativa"); aba = b.dataset.rank; mostrar = 100;
    $(".periodos").style.visibility = aba === "br" ? "" : "hidden";
    desenharRanking();
  }));
  $$(".per").forEach((b) => b.addEventListener("click", () => {
    $$(".per").forEach((x) => x.classList.remove("ativo"));
    b.classList.add("ativo"); periodo = Number(b.dataset.per);
    desenharRanking();
  }));
  $("#busca").addEventListener("input", () => { mostrar = 100; desenharRanking(); });
  $("#mais-rank").addEventListener("click", async () => {
    mostrar += 100;
    if (aba === "mundo" && mundo.length < mostrar && mundo.length < mundoTotal) {
      mundoPag++;
      try { mundo.push(...(await carregarMundo(mundoPag))); } catch { mundoPag--; }
    }
    desenharRanking();
  });
  $("#tab-rank").addEventListener("click", (ev) => {
    const t = ev.target.closest(".tag-cla");
    if (t) { abrirCla(t.dataset.cla); $("#clas").scrollIntoView(); }
  });

  // ======================================================================
  // JOGANDO AGORA
  // ======================================================================
  let partidas = [], modo = "1v1", mostrarP = 12;
  const modoDe = (m) => /1v1/.test(m.leaderboardId || "") ? "1v1" : /team/.test(m.leaderboardId || "") ? "team" : "outros";

  async function atualizarJogando() {
    if (!visivel() && partidas.length) return;
    try {
      const todas = await pegar(`${API}/ongoing-matches`);
      partidas = todas.filter((m) => !m.finished && m.players.some((p) => p.country === "br"))
        .map((m) => ({ ...m, melhorBR: Math.max(...m.players.filter((p) => p.country === "br").map((p) => p.rating || 0)) }))
        .sort((a, b) => b.melhorBR - a.melhorBR);
      const nBR = partidas.reduce((s, m) => s + m.players.filter((p) => p.country === "br").length, 0);
      conta($("#st-jogando"), nBR);
      $("#jogando-hora").textContent = `${nBR} brasileiros em ${partidas.length} partidas · atualizado às ${hora()}, de ${S.atualizarJogandoMin} em ${S.atualizarJogandoMin} min`;
      desenharJogando();
    } catch {
      $("#jogando-hora").innerHTML = '<span class="erro">Não consegui ver as partidas agora.</span>';
    }
  }
  function htmlJog(p) {
    const civ = p.civImageUrl ? `<img src="${esc(p.civImageUrl)}" alt="${esc(p.civName)}" title="${esc(p.civName)}" loading="lazy">` : "";
    return `<div class="jog ${p.country === "br" ? "br" : ""}">${civ}<span class="n">${bandeira(p.country)} <a href="${perfil(p.profileId)}" target="_blank" rel="noopener">${esc(p.name)}</a></span><span class="rt">${p.rating ?? ""}</span></div>`;
  }
  function desenharJogando() {
    const lista = partidas.filter((m) => modoDe(m) === modo);
    $("#partidas").innerHTML = lista.length ? lista.slice(0, mostrarP).map((m, i) => {
      const times = {};
      m.players.forEach((p) => (times[p.team ?? p.slot] ||= []).push(p));
      const blocos = Object.values(times).map((t) => `<div class="time">${t.map(htmlJog).join("")}</div>`).join('<div class="vs">VS</div>');
      return `<div class="partida" style="animation-delay:${i * 40}ms">
        <div class="cab"><span><b>${esc(m.mapName || "Mapa")}</b> · ${esc(m.leaderboardName || m.gameModeName || "")}</span><span>há ${quando(m.started)}</span></div>
        ${blocos}
        <a class="ver" href="https://www.aoe2companion.com/matches/${m.matchId}" target="_blank" rel="noopener">👁 Ver a partida</a></div>`;
    }).join("") : '<div class="vazio">Nenhum brasileiro nesse modo agora.</div>';
    $("#mais-partidas").hidden = lista.length <= mostrarP;
  }
  $$("#jogando .aba").forEach((b) => b.addEventListener("click", () => {
    $$("#jogando .aba").forEach((x) => x.classList.remove("ativa"));
    b.classList.add("ativa"); modo = b.dataset.modo; mostrarP = 12; desenharJogando();
  }));
  $("#mais-partidas").addEventListener("click", () => { mostrarP += 12; desenharJogando(); });

  // ======================================================================
  // STREAMERS AO VIVO
  // ======================================================================
  const DEC = "https://decapi.me/twitch";
  const AV_KEY = "avatares-twitch-v1";
  let avatar = {};
  try { avatar = JSON.parse(localStorage.getItem(AV_KEY) || "{}"); } catch {}
  async function texto(url) { const r = await fetch(url, { cache: "no-store" }); return (await r.text()).trim(); }
  async function emLotes(itens, n, fn) {
    const out = []; let i = 0;
    await Promise.all(Array.from({ length: n }, async () => { while (i < itens.length) { const k = i++; out[k] = await fn(itens[k]); } }));
    return out;
  }
  async function atualizarLives() {
    if (!visivel() && $("#lista-lives").children.length) return;
    const res = await emLotes(S.streamers, 6, async ([nome, c]) => {
      try {
        const up = await texto(`${DEC}/uptime/${c}`);
        const on = !!up && !/offline|not found|error|invalid/i.test(up);
        if (!avatar[c]) { const a = await texto(`${DEC}/avatar/${c}`).catch(() => ""); if (/^https:\/\//.test(a)) avatar[c] = a; }
        let titulo = "", jogo = "";
        if (on) [titulo, jogo] = await Promise.all([texto(`${DEC}/title/${c}`), texto(`${DEC}/game/${c}`)]);
        return { nome, c, on, titulo, jogo };
      } catch { return { nome, c, on: false }; }
    });
    try { localStorage.setItem(AV_KEY, JSON.stringify(avatar)); } catch {}
    const aoe = (r) => /age of empires ii/i.test(r.jogo || "") ? 1 : 0;
    const vivos = res.filter((r) => r.on).sort((a, b) => ((b.c === "marcio_rts") - (a.c === "marcio_rts")) || (aoe(b) - aoe(a)));
    const off = res.filter((r) => !r.on);
    const img = (c) => esc(avatar[c] || "img/selo.png");
    $("#lives-hora").innerHTML = `${vivos.length ? `<i class="ponto"></i> ${vivos.length} ao vivo agora` : "Ninguém da lista ao vivo agora"} · conferido às ${hora()}, de ${S.atualizarLivesMin} em ${S.atualizarLivesMin} min`;
    $("#lista-lives").innerHTML = vivos.length ? vivos.map((r, i) => `
      <a class="live" style="animation-delay:${i * 60}ms" href="https://twitch.tv/${r.c}" target="_blank" rel="noopener">
        <img src="${img(r.c)}" alt="" loading="lazy">
        <div><span class="canal">${esc(r.nome)}<span class="badge-on">AO VIVO</span></span>
        <span class="titulo">${esc(r.jogo)} · ${esc(r.titulo)}</span></div></a>`).join("")
      : '<div class="vazio">Ninguém ao vivo agora. Entra no Discord pra ser avisado quando alguém abrir live.</div>';
    $("#off-resumo").textContent = `Offline agora (${off.length})`;
    $("#lista-off").innerHTML = off.map((r) => `<a href="https://twitch.tv/${r.c}" target="_blank" rel="noopener"><img src="${img(r.c)}" alt="" loading="lazy">${esc(r.nome)}</a>`).join("");
  }

  // ======================================================================
  // CLÃS ATIVOS
  // ======================================================================
  let clas = [], claAberto = null, mostrarClas = 24;
  function desenharClas() {
    const limite = Date.now() - S.claDiasAtivo * 86400000;
    const grupos = new Map();
    for (const p of br) {
      const nome = (p.clan || "").trim();
      if (!nome) continue;
      if (!grupos.has(nome)) grupos.set(nome, { todos: 0, ativos: [] });
      const g = grupos.get(nome); g.todos++;
      if (new Date(p.lastMatchTime) >= limite) g.ativos.push(p);
    }
    clas = [...grupos.entries()].filter(([, g]) => g.ativos.length >= S.claMinAtivos)
      .map(([nome, g]) => {
        const m = g.ativos.sort((a, b) => b.rating - a.rating);
        return { nome, membros: m, todos: g.todos, melhor: m[0], media: Math.round(m.reduce((s, x) => s + x.rating, 0) / m.length) };
      })
      .sort((a, b) => b.membros.length - a.membros.length || b.media - a.media);
    const max = clas[0] ? clas[0].membros.length : 1;
    $("#clas-nota").textContent = `${clas.length} clãs com ${S.claMinAtivos} ou mais brasileiros que jogaram ranked 1v1 nos últimos ${S.claDiasAtivo} dias, do maior pro menor. Clica pra ver os membros.`;
    $("#lista-clas").innerHTML = clas.slice(0, mostrarClas).map((c, i) => `
      <button class="cla ${c.nome === S.meuClan ? "meu" : ""} ${c.nome === claAberto ? "ativo" : ""}" data-cla="${esc(c.nome)}" style="animation-delay:${Math.min(i, 20) * 30}ms">
        <span class="pos-cla">${i + 1}</span>
        <span class="nome">${esc(c.nome)}${c.nome === S.meuClan ? " ⚔️" : ""}</span>
        <span class="info">${c.membros.length} ativos · média ${c.media}</span>
        <span class="info">⭐ ${esc(c.melhor.name)} (${c.melhor.rating})</span>
        <span class="barra-cla"><i style="width:${Math.round((c.membros.length / max) * 100)}%"></i></span>
      </button>`).join("") + (clas.length > mostrarClas ? `<button class="btn btn-linha" id="mais-clas" type="button">Ver os ${clas.length} clãs</button>` : "");
    const mais = $("#mais-clas");
    if (mais) mais.onclick = () => { mostrarClas = 999; desenharClas(); };
    if (claAberto) abrirCla(claAberto, true);
  }
  function abrirCla(nome, silencioso) {
    claAberto = nome;
    const c = clas.find((x) => x.nome === nome);
    const box = $("#detalhe-cla");
    $$(".cla").forEach((b) => b.classList.toggle("ativo", b.dataset.cla === nome));
    box.hidden = false;
    if (!c) { box.innerHTML = `<p>O clã <b>${esc(nome)}</b> não tem ${S.claMinAtivos} brasileiros ativos nos últimos ${S.claDiasAtivo} dias.</p>`; return; }
    box.innerHTML = `<h3>${esc(c.nome)} · ${c.membros.length} ativos de ${c.todos} no ranking · média ${c.media}</h3>
      <div class="tabela-wrap"><table class="tabela"><thead><tr><th>BR</th><th>Jogador</th><th>Rating</th><th class="hide-sm">Pico</th><th class="hide-sm">V / D</th><th class="hide-sm">Última</th></tr></thead><tbody>
      ${c.membros.map((p, i) => `<tr class="${p.profileId === EU ? "eu" : ""}" style="animation-delay:${Math.min(i, 30) * 18}ms"><td class="pos">${p.rankCountry}</td>
        <td><a href="${perfil(p.profileId)}" target="_blank" rel="noopener">${esc(p.name)}</a></td>
        <td class="rating">${p.rating}</td><td class="hide-sm">${p.maxRating ?? ""}</td>
        <td class="hide-sm">${p.wins} / ${p.losses}</td><td class="hide-sm">${quando(p.lastMatchTime)}</td></tr>`).join("")}
      </tbody></table></div>`;
    if (!silencioso) box.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  $("#lista-clas").addEventListener("click", (ev) => { const b = ev.target.closest(".cla"); if (b) abrirCla(b.dataset.cla); });

  // ======================================================================
  // BUILDS (cada uma abre o PDF)
  // ======================================================================
  const COR = { dark: "var(--dark)", feudal: "var(--feudal)", castle: "var(--castle)" };
  $("#lista-builds").innerHTML = window.BUILDS.map((b, i) => `
    <a class="carta" href="pdf/${b.id}.pdf" target="_blank" rel="noopener" style="animation-delay:${i * 60}ms">
      <span class="ic">${b.icone}</span>
      <h3>${esc(b.nome)}</h3>
      <span class="pop">${esc(b.pop)}</span>
      <p>${esc(b.resumo)}</p>
      <span class="eras">${[...new Set(b.passos.map((p) => p[0]))].map((e) => `<i style="background:${COR[e]}"></i>`).join("")}</span>
      <span class="abrir">📄 Abrir o passo a passo (PDF)</span>
      <span class="ref">Referência: ${esc(b.credito)}</span>
    </a>`).join("");

  // ======================================================================
  // PATCH
  // ======================================================================
  async function carregarPatch() {
    const lista = $("#lista-patch");
    try {
      const posts = await pegar("https://www.ageofempires.com/wp-json/wp/v2/posts?search=" + encodeURIComponent("Age of Empires II") + "&per_page=40&_fields=date,title,link");
      const tmp = document.createElement("textarea");
      const limpa = (h) => { tmp.innerHTML = h; return tmp.value; };
      const aoe2 = posts.map((p) => ({ data: p.date, titulo: limpa(p.title.rendered), link: p.link }))
        .filter((p) => /Age of Empires II(?!I)/.test(p.titulo) && /update|patch|hotfix/i.test(p.titulo)).slice(0, 8);
      if (!aoe2.length) throw new Error("vazio");
      lista.innerHTML = aoe2.map((p) => {
        const novo = Date.now() - new Date(p.data) < 21 * 86400000 ? '<span class="novo">NOVO</span>' : "";
        return `<li><span class="data">${new Date(p.data).toLocaleDateString("pt-BR")}</span><a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.titulo)}</a>${novo}</li>`;
      }).join("");
    } catch {
      lista.innerHTML = '<li>Não consegui ler as notas agora. <a href="https://www.ageofempires.com/news/" target="_blank" rel="noopener">Abrir as notícias oficiais</a>.</li>';
    }
  }

  // ======================================================================
  // COACH (janela) e WhatsApp
  // ======================================================================
  $("#precos").innerHTML = S.coach.precos.map((p) => `<div class="preco"><b>${esc(p.nome)}</b><span>${esc(p.valor)}</span></div>`).join("");
  $("#coach-canal").textContent = "#" + S.coach.canal;
  const zap = String(S.whatsapp || "").replace(/\D/g, "");
  if (zap) { const b = $("#btn-zap"); b.href = `https://wa.me/${zap}?text=${encodeURIComponent(S.whatsappMsg)}`; b.hidden = false; }
  const janela = $("#janela-coach");
  const abrir = () => { janela.hidden = false; janela.querySelector(".fechar").focus(); };
  const fechar = () => { janela.hidden = true; };
  $("#abrir-coach").addEventListener("click", abrir);
  janela.addEventListener("click", (e) => { if (e.target === janela || e.target.closest(".fechar")) fechar(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
  if (location.hash === "#coach") abrir();

  // ======================================================================
  // APP (PWA)
  // ======================================================================
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
  let pedido = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); pedido = e; $("#btn-instalar").hidden = false; });
  $("#btn-instalar").addEventListener("click", async () => { if (!pedido) return; pedido.prompt(); await pedido.userChoice; pedido = null; $("#btn-instalar").hidden = true; });

  // ---------- liga tudo ----------
  atualizarRanking();
  atualizarJogando();
  atualizarLives();
  carregarPatch();
  setInterval(atualizarRanking, S.atualizarRankingMin * 60000);
  setInterval(atualizarJogando, S.atualizarJogandoMin * 60000);
  setInterval(atualizarLives, S.atualizarLivesMin * 60000);
  document.addEventListener("visibilitychange", () => { if (visivel()) { atualizarJogando(); atualizarLives(); } });
})();
