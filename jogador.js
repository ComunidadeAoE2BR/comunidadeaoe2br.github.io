// Perfil do jogador (jogador.html?id=<profileId>): rating, partidas de hoje, histórico e replay de cada partida.
// Partidas e perfil: API do aoe2companion. Replay: link oficial do jogo (aoe.ms/replay -> api.ageofempires.com), baixa um .zip com o .aoe2record.
(() => {
  "use strict";
  const API = "https://data.aoe2companion.com/api";
  const raiz = document.getElementById("jg");
  const t = window.t || ((s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v && k in v ? v[k] : "")));
  const L = window.LOCALE || "pt-BR";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nf = (n) => Number(n).toLocaleString(L);
  const ID = +(new URLSearchParams(location.search).get("id") || 0);
  const linkJ = (id) => `jogador.html?id=${id}`;
  const replay = (m, pid) => `https://aoe.ms/replay/?gameId=${m}&profileId=${pid}`;
  const bandeira = (cc) => /^[a-z]{2}$/i.test(cc || "") ? `<img class="flag" src="https://flagcdn.com/w40/${cc.toLowerCase()}.png" alt="${esc(cc.toUpperCase())}" loading="lazy">` : "";
  const civIc = (p) => `<a href="civ.html?c=${esc(p.civ)}"><img class="jg-civ" src="img/civs/${esc(p.civ)}.webp" alt="" title="${esc(p.civName)}" loading="lazy" onerror="this.onerror=null;this.src='${esc(p.civImageUrl || "")}'"></a>`;
  const MODO = { rm_1v1: "1v1 ranqueada", rm_team: "Time ranqueada", qp_rm_1v1: "Partida rápida 1v1", qp_rm_team: "Partida rápida em time",
    ew_1v1: "Empire Wars 1v1", ew_team: "Empire Wars em time", qp_ew_1v1: "Partida rápida Empire Wars 1v1", qp_ew_team: "Partida rápida Empire Wars em time",
    unranked: "Sem ranking", rm_1v1_console: "1v1 ranqueada (console)", rm_team_console: "Time ranqueada (console)" };
  const modo = (m) => MODO[m.leaderboardId] ? t(MODO[m.leaderboardId]) : (m.leaderboardName || t("Partida personalizada"));
  const tipo = (m) => /1v1/.test(m.leaderboardId || "") ? "1v1" : /team/.test(m.leaderboardId || "") ? "time" : "outras";

  async function pegar(url) {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }
  // A aoe2companion recusa (429) quem pede muito em pouco tempo, e a página inicial pede bastante: espera e tenta de novo.
  async function insistir(url, esperas = [1500, 4000]) {
    for (let i = 0; ; i++) {
      try { return await pegar(url); }
      catch (e) { if (i >= esperas.length || e.message === "404") throw e; await new Promise((ok) => setTimeout(ok, esperas[i])); }
    }
  }
  // última foto do ranking (dados do próprio site): linhas [id, nome, clã, rating, posição BR, ...]
  let foto = null;
  const ultimaFoto = () => foto || (foto = pegar("dados/indice.json").then((ind) => pegar(`dados/snap/${ind[ind.length - 1]}.json`)).catch((e) => { foto = null; throw e; }));

  let perfil = null, partidas = [], pagina = 0, acabou = false, filtro = "todas", carregando = false;
  const eu = (m) => m.teams.flatMap((x) => x.players).find((p) => p.profileId === ID);
  const hoje = (d) => new Date(d).toDateString() === new Date().toDateString();
  const dur = (m) => m.finished ? Math.max(1, Math.round((new Date(m.finished) - new Date(m.started)) / 60000)) : null;
  function quando(d) {
    const x = new Date(d), h = x.toLocaleTimeString(L, { hour: "2-digit", minute: "2-digit" });
    if (hoje(d)) return t("hoje, {h}", { h });
    const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
    if (x.toDateString() === ontem.toDateString()) return t("ontem, {h}", { h });
    return x.toLocaleDateString(L, { day: "2-digit", month: "2-digit" }) + ", " + h;
  }

  // ---------------------------------------------------------------- topo: quem é e o rating
  function topo() {
    const p = perfil, lb = (id) => (p.leaderboards || []).find((x) => x.leaderboardId === id);
    const av = p.avatarhash ? `<img class="jg-av" src="https://avatars.akamai.steamstatic.com/${esc(p.avatarhash)}_full.jpg" alt="">` : `<span class="jg-av jg-av-ini">${esc(String(p.name).replace(/^[^|]*\|\s*/, "").slice(0, 2).toUpperCase())}</span>`;
    const caixa = (id, nome) => {
      const x = lb(id); if (!x) return "";
      const st = x.streak > 0 ? `<span class="up">${t("{n} vitórias seguidas", { n: x.streak })}</span>` : x.streak < 0 ? `<span class="dn">${t("{n} derrotas seguidas", { n: -x.streak })}</span>` : "";
      return `<div class="jg-rt"><span class="jg-rt-n">${esc(nome)}</span><b>${nf(x.rating)}</b><small>${t("máx. {m}", { m: nf(x.maxRating) })} · ${t("{v}V {d}D", { v: x.wins, d: x.losses })}${x.rank ? " · #" + nf(x.rank) : ""}</small>${st}</div>`;
    };
    return `<div class="jg-topo">${av}<div class="jg-nome"><p class="olho">${t("Perfil do jogador")}</p><h1>${bandeira(p.country)} ${esc(p.name)}</h1>
      ${p.clan ? `<span class="jg-cla">${t("Clã")} ${esc(p.clan)}</span>` : ""}
      <a class="jg-fora" href="https://www.aoe2companion.com/profile/${ID}" target="_blank" rel="noopener">${t("Ver no aoe2companion")} ↗</a></div>
      <div class="jg-rts">${caixa("rm_1v1", "1v1")}${caixa("rm_team", t("Time"))}</div></div>`;
  }

  // ---------------------------------------------------------------- hoje
  function blocoHoje() {
    const hj = partidas.filter((m) => hoje(m.started));
    if (!hj.length) {
      const ult = partidas[0];
      return `<div class="jg-hoje"><h2>${t("Hoje")}</h2><p class="nota">${t("Nenhuma partida hoje.")}${ult ? " " + t("A última foi {q}.", { q: quando(ult.started) }) : ""}</p></div>`;
    }
    let v = 0, d = 0; const saldo = {}; const contra = new Map(), junto = new Map();
    for (const m of hj) {
      const me = eu(m); if (!me) continue;
      if (me.won === true) v++; else if (me.won === false) d++;
      if (me.ratingDiff) saldo[m.leaderboardId] = (saldo[m.leaderboardId] || 0) + me.ratingDiff;
      for (const tm of m.teams) for (const p of tm.players) {
        if (p.profileId === ID) continue;
        (tm.teamId === me.team || p.team === me.team ? junto : contra).set(p.profileId, p.name);
      }
    }
    const nomes = (mp) => [...mp].slice(0, 12).map(([id, n]) => `<a href="${linkJ(id)}">${esc(n)}</a>`).join(", ") + (mp.size > 12 ? ` ${t("e mais {n}", { n: mp.size - 12 })}` : "");
    const sd = Object.entries(saldo).map(([lb, x]) => `<span class="${x >= 0 ? "up" : "dn"}">${x > 0 ? "+" : ""}${x} ${esc(MODO[lb] ? t(MODO[lb]) : lb)}</span>`).join(" · ");
    return `<div class="jg-hoje"><h2>${t("Hoje")}</h2>
      <div class="jg-hoje-n"><div><b>${hj.length}</b><span>${t("partidas")}</span></div><div><b class="up">${v}</b><span>${t("vitórias")}</span></div><div><b class="dn">${d}</b><span>${t("derrotas")}</span></div></div>
      ${sd ? `<p class="jg-saldo">${t("Pontos hoje:")} ${sd}</p>` : ""}
      ${contra.size ? `<p class="jg-quem"><b>${t("Jogou contra:")}</b> ${nomes(contra)}</p>` : ""}
      ${junto.size ? `<p class="jg-quem"><b>${t("Jogou junto com:")}</b> ${nomes(junto)}</p>` : ""}</div>`;
  }

  // ---------------------------------------------------------------- uma partida
  function cartao(m) {
    const me = eu(m), d = dur(m);
    const res = !m.finished ? ["vivo", t("Em andamento")] : me && me.won === true ? ["v", t("Vitória")] : me && me.won === false ? ["d", t("Derrota")] : ["x", "—"];
    const times = m.teams.map((tm) => `<div class="jg-time">${tm.players.map((p) => `<div class="jg-p ${p.profileId === ID ? "eu" : ""}">
        ${civIc(p)}<span class="jg-pn">${bandeira(p.country)} <a href="${linkJ(p.profileId)}">${esc(p.name)}</a><small>${esc(p.civName || "")}</small></span>
        <span class="jg-pr">${p.rating ? nf(p.rating) : ""}${p.ratingDiff ? ` <i class="${p.ratingDiff > 0 ? "up" : "dn"}">${p.ratingDiff > 0 ? "+" : ""}${p.ratingDiff}</i>` : ""}</span></div>`).join("")}</div>`).join(`<div class="jg-x">VS</div>`);
    return `<article class="jg-m r-${res[0]}">
      <div class="jg-m-topo">
        ${m.mapImageUrl ? `<img class="jg-mapa" src="${esc(m.mapImageUrl)}" alt="" loading="lazy">` : ""}
        <div class="jg-m-info"><span class="jg-res">${res[1]}</span><b>${esc(m.mapName || "")}</b>
          <small>${esc(modo(m))} · ${quando(m.started)}${d ? " · " + t("{n} min", { n: d }) : ""}</small></div>
        ${m.finished ? `<a class="btn btn-linha jg-rep" href="${replay(m.matchId, ID)}" download title="${t("Baixa o save game (.aoe2record) do servidor do jogo")}">⬇ ${t("Replay")}</a>` : ""}
      </div>
      <div class="jg-times">${times}</div></article>`;
  }

  function lista() {
    const vis = partidas.filter((m) => filtro === "todas" || tipo(m) === filtro);
    return `<div class="jg-filtro" role="tablist">${[["todas", t("Todas")], ["1v1", "1v1"], ["time", t("Time")], ["outras", t("Outras")]].map(([k, n]) => `<button type="button" class="per ${filtro === k ? "ativo" : ""}" data-f="${k}">${n}</button>`).join("")}</div>
      <div class="jg-lista">${vis.map(cartao).join("") || `<p class="nota">${t("Nenhuma partida desse tipo nas que já carregaram.")}</p>`}</div>
      ${acabou ? "" : `<div class="jg-mais"><button type="button" class="btn btn-linha" data-mais>${carregando ? t("Carregando…") : t("Carregar mais partidas")}</button></div>`}
      <p class="nota jg-obs">${t("O replay vem do servidor oficial do jogo, num .zip com o .aoe2record dentro: é só descompactar na pasta savegame. Replay muito antigo pode não estar mais lá.")}</p>`;
  }

  // ---------------------------------------------------------------- outras contas do mesmo jogador (smurfs)
  // Junta: as contas que a aoe2companion liga a este perfil (linkedProfiles), o grupo do site (dados/contas.json, o mesmo
  // que esconde smurf no ranking) e as correções à mão do config.js. Rating e posição BR vêm da última foto do ranking.
  let contas = null;
  const apelido = (n) => { const m = String(n || "").match(/\(([^()]+)\)\s*$/); return (m ? m[1] : n || "").trim(); };
  async function carregarContas() {
    const S = window.SITE || {}, sep = new Set((S.contas?.separadas || []).map(Number));
    if ((S.contas?.ocultar || []).map(Number).includes(ID)) return;   // conta escondida: o perfil dela não mostra as outras
    const c = new Map();
    for (const x of perfil.linkedProfiles || []) c.set(x.profileId, { id: x.profileId, nome: apelido(x.name), jogos: +x.games || 0 });
    // conta acertada à mão no config: vale só a lista de lá (o grupo automático pode trazer gente de fora)
    let mao = null;
    for (const [prin, outras] of Object.entries(S.contas?.principal || {})) {
      const ids = [Number(prin), ...outras.map(Number)];
      if (ids.includes(ID)) mao = ids;
    }
    if (mao) { c.clear(); mao.forEach((id) => c.set(id, { id })); }
    else try {
      const d = await pegar("dados/contas.json");
      const g = (d.grupos || []).find((x) => x.includes(ID));
      if (g && !sep.has(ID)) g.forEach((id) => { if (!c.has(id)) c.set(id, { id }); });
    } catch {}
    const lnk = new Map((perfil.linkedProfiles || []).map((x) => [x.profileId, x]));
    for (const x of c.values()) { const l = lnk.get(x.id); if (l) Object.assign(x, { nome: apelido(l.name), jogos: +l.games || 0 }); }
    c.delete(ID); sep.forEach((id) => c.delete(id)); (S.contas?.ocultar || []).forEach((id) => c.delete(Number(id)));
    if (c.size) {
      try {   // rating 1v1 e posição no Brasil: última foto do ranking (a cada 3 h)
        const f = await ultimaFoto();
        for (const r of f.p) { const x = c.get(r[0]); if (x) Object.assign(x, { nome: x.nome || r[1], rating: r[3], posBR: r[4] }); }
      } catch {}
      // conta sem nome ainda (veio só do grupo): pergunta à aoe2companion, poucas por vez
      const semNome = [...c.values()].filter((x) => !x.nome).slice(0, 14);
      await Promise.all(semNome.map(async (x) => {
        try { const d = await insistir(`${API}/profiles/${x.id}`, [2000]); x.nome = d.name; x.jogos = +d.games || 0;
          const r = (d.leaderboards || []).find((l) => l.leaderboardId === "rm_1v1"); if (r && !x.rating) x.rating = r.rating; } catch {}
      }));
    }
    // sem nome (a aoe2companion não respondeu): mostra pelo número, em vez de sumir com a conta
    contas = [...c.values()].map((x) => (x.nome ? x : { ...x, nome: `#${x.id}` })).sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.jogos || 0) - (a.jogos || 0));
    desenhar();
  }
  function blocoContas() {
    if (!contas || !contas.length) return "";
    return `<div class="jg-contas"><span class="jg-contas-t">${contas.length === 1 ? t("Outra conta deste jogador") : t("Outras contas deste jogador ({n})", { n: contas.length })}</span>
      <div class="jg-contas-l">${contas.map((x) => `<a class="jg-conta" href="${linkJ(x.id)}"><b>${esc(x.nome)}</b>${x.rating ? `<small>${nf(x.rating)}${x.posBR ? ` · ${t("#{n} no Brasil", { n: nf(x.posBR) })}` : ""}</small>` : x.jogos ? `<small>${t("{n} partidas", { n: nf(x.jogos) })}</small>` : ""}</a>`).join("")}</div></div>`;
  }

  function desenhar() {
    raiz.innerHTML = `${topo()}${blocoContas()}${blocoHoje()}<h2 class="jg-h2">${t("Partidas")}</h2>${lista()}`;
  }

  async function mais() {
    if (carregando || acabou) return;
    carregando = true;
    try {
      const d = await insistir(`${API}/matches?profile_ids=${ID}&page=${pagina + 1}`);
      pagina++;
      const novos = (d.matches || []).filter((m) => !partidas.some((x) => x.matchId === m.matchId));
      partidas.push(...novos);
      if (!d.matches || d.matches.length < (d.perPage || 20)) acabou = true;
    } catch { acabou = true; }
    carregando = false;
    desenhar();
  }

  raiz.addEventListener("click", (e) => {
    const f = e.target.closest("[data-f]"); if (f) { filtro = f.dataset.f; return desenhar(); }
    if (e.target.closest("[data-mais]")) mais();
  });

  async function iniciar() {
    if (!ID) { raiz.innerHTML = `<p class="nota">${t("Jogador não informado. Abra o perfil clicando no nome de alguém no ranking.")}</p>`; return; }
    try {
      try { perfil = await insistir(`${API}/profiles/${ID}`); }
      catch (e) {   // continua recusando: monta a ficha com a última foto do ranking, e as smurfs vêm do dados/contas.json
        const r = (await ultimaFoto()).p.find((x) => x[0] === ID); if (!r) throw e;
        perfil = { profileId: ID, name: r[1], country: "br", leaderboards: [], linkedProfiles: [] };
      }
      document.title = `${perfil.name} · AoE2 BR`;
    } catch {
      raiz.innerHTML = `<p class="nota">${t("Não deu pra carregar esse jogador agora. Tenta de novo daqui a pouco.")}</p>`; return;
    }
    carregarContas();
    await mais();
    // partidas de hoje costumam caber nas primeiras 20; se o dia foi longo, puxa mais uma página
    if (!acabou && partidas.length && hoje(partidas[partidas.length - 1].started)) await mais();
  }
  iniciar();
})();
