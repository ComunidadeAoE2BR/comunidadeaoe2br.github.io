(() => {
  "use strict";
  const S = window.SITE;
  const API = "https://data.aoe2companion.com/api";
  const $ = (q) => document.querySelector(q);
  const $$ = (q) => [...document.querySelectorAll(q)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hora = () => new Date().toLocaleTimeString(window.LOCALE || "pt-BR", { hour: "2-digit", minute: "2-digit" });
  const nf = (n) => Number(n).toLocaleString(window.LOCALE || "pt-BR");
  const perfil = (id) => `jogador.html?id=${id}`;   // perfil do jogador dentro do site (partidas e replays)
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
    if (min < 60) return t("{n} min", { n: Math.max(min, 0) });
    const dias = Math.floor(min / 1440);
    if (dias <= 0) return t("hoje");
    if (dias === 1) return t("ontem");
    if (dias < 30) return t("{n} dias", { n: dias });
    const m = Math.floor(dias / 30);
    return m === 1 ? t("1 mês") : t("{n} meses", { n: m });
  }
  function bandeira(cc) {
    const c = String(cc || "").toLowerCase();
    if (!/^[a-z]{2}$/.test(c)) return '<span class="flag flag-x" title="${t("sem país")}">🏳</span>';
    return `<img class="flag${c === "br" ? " flag-br" : ""}" src="https://flagcdn.com/w40/${c}.png" alt="${c.toUpperCase()}" title="${c.toUpperCase()}" loading="lazy">`;
  }

  // ---------- foto de cada jogador (a da Steam; sem foto = iniciais na cor do nome) ----------
  const AVP = "avatares-steam-v1", PADRAO = "fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb";
  let avs = {};
  try { avs = JSON.parse(localStorage.getItem(AVP) || "{}"); } catch {}
  const CORES_AV = ["#6e1a2e", "#2f5f9a", "#3f7a3a", "#5b2a6e", "#8c6e36", "#b4561f", "#1f6f6a"];
  function avatar(id, nome) {
    const h = avs[id] && avs[id].h;
    if (h && h !== PADRAO) return `<img class="av" data-pid="${id}" src="https://avatars.akamai.steamstatic.com/${h}_medium.jpg" alt="" loading="lazy">`;
    const ini = esc((String(nome).replace(/^[^|]*\|\s*/, "").replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2) || "?").toUpperCase());
    return `<span class="av av-ini" data-pid="${id}" style="background:${CORES_AV[hashNome(String(nome)) % CORES_AV.length]}">${ini}</span>`;
  }
  // fotos que a coleta (a cada 3 h) já guardou em dados/fotos.json: uma leitura só, sem pedir foto por foto
  let fotosEm = 0;
  async function carregarFotosColeta() {
    if (Date.now() - fotosEm < 3600000) return;
    fotosEm = Date.now();
    try { const f = await pegar("dados/fotos.json"); for (const [id, h] of Object.entries(f)) avs[id] = { h, t: Date.now() }; } catch {}
  }
  let fila = false, avPausa = 0;   // avPausa: depois de uma recusa, nenhuma foto nova por 5 min
  async function carregarAvatares() {
    if (fila) return; fila = true;
    await carregarFotosColeta();
    $$(".av-ini[data-pid]").forEach((el) => { const id = +el.dataset.pid; if (avs[id] && avs[id].h && avs[id].h !== PADRAO) { const nome = el.closest("tr,.jog")?.querySelector("a")?.textContent || ""; el.outerHTML = avatar(id, nome); } });
    if (Date.now() < avPausa) { fila = false; return; }
    const agora = Date.now();
    const ids = [...new Set($$(".av[data-pid]").map((e) => +e.dataset.pid))].filter((id) => !avs[id] || agora - avs[id].t > 3 * 86400000);
    // a aoe2companion recusa (429, às vezes sem CORS, e aí o fetch só falha) quando pede foto demais: para a fila na 1ª falha e tenta de novo daqui a 30 min
    let recusou = false;
    await emLotes(ids.slice(0, 60), 3, async (id) => {
      if (recusou) return;
      try { const d = await pegar(`${API}/profiles/${id}`); avs[id] = { h: d.avatarhash || "", t: Date.now() }; }
      catch { recusou = true; avPausa = Date.now() + 5 * 60000; avs[id] = { h: (avs[id] && avs[id].h) || "", t: Date.now() - 3 * 86400000 + 30 * 60000 }; return; }
      $$(`.av[data-pid="${id}"]`).forEach((el) => { const nome = el.closest("tr,.jog")?.querySelector("a")?.textContent || ""; el.outerHTML = avatar(id, nome); });
    });
    try { localStorage.setItem(AVP, JSON.stringify(avs)); } catch {}
    fila = false;
  }

  // ======================================================================
  // RANKING
  // ======================================================================
  let br = [], mundo = [], mundoPag = 0, mundoTotal = Infinity;
  let aba = "br", mostrar = 50, periodo = 24;
  const fotos = {};
  let indice = null;

  // Antes (até 11/12/2026) as ~17 páginas vinham uma depois da outra e a tabela só aparecia no fim: 6 s ou mais.
  // Agora: a última lista guardada no aparelho aparece na hora, o top 100 entra assim que a 1ª página chega
  // e o resto vem em paralelo.
  const GUARDA_BR = "ranking-br-v1";
  const numerar = (todos) => { const l = semSmurf(todos); l.forEach((p, i) => { p.rankOriginal = p.rankCountry; p.rankCountry = i + 1; }); return l; };
  function brGuardado() {
    try {
      const g = JSON.parse(localStorage.getItem(GUARDA_BR) || "null");
      if (g && Date.now() - g.t < 12 * 3600000 && g.l.length) return g;
    } catch {}
    return null;
  }
  function guardarBR() {
    const campos = ["profileId", "name", "clan", "country", "rating", "rankCountry", "rankOriginal", "wins", "losses", "streak", "lastMatchTime"];
    try { localStorage.setItem(GUARDA_BR, JSON.stringify({ t: Date.now(), l: br.map((p) => Object.fromEntries(campos.map((c) => [c, p[c]]))) })); } catch {}
  }
  async function carregarBR(aoTop) {
    const url = (p) => `${API}/leaderboards/rm_1v1?country=br&page=${p}`;
    const [d] = await Promise.all([pegar(url(1)), carregarContas()]);
    const paginas = Math.min(40, Math.ceil((d.total || 0) / (d.perPage || 100)));
    if (aoTop && paginas > 1) { br = numerar(d.players.slice()); aoTop(); }
    const resto = await emLotes(Array.from({ length: Math.max(0, paginas - 1) }, (_, i) => i + 2), 6, async (p) => (await pegar(url(p))).players);
    const todos = [...d.players, ...resto.flat()];
    await ligarNovas(todos);
    br = numerar(todos);
    guardarBR();
  }

  // ---------- smurfs: uma conta por jogador ----------
  // grupos de contas do mesmo jogador (coleta a cada 3 h) + correções à mão do config.js
  // a lista é baixada de novo a cada atualização do ranking (página aberta por horas no celular ficava com a
  // lista velha e mostrava a smurf nova); se o download falhar, segue com a última que deu certo
  let grupoDe = null;                       // profileId -> id do grupo
  let fixa = new Map();                     // id do grupo -> id da principal escolhida à mão
  let contasEm = 0, conhecidos = new Set();
  const extras = new Map();                 // conta que o robô ainda não consultou -> contas ligadas (consulta na hora)
  function aplicarExtras() {
    for (const [id, ligadas] of extras) {
      if (!ligadas.length) continue;
      const ids = [id, ...ligadas];
      const gs = new Set(ids.map((x) => grupoDe.get(x)).filter(Boolean));
      const g = [...gs].find((x) => x.startsWith("m")) || [...gs][0] || "x" + id;
      for (const [x, gg] of grupoDe) if (gs.has(gg)) grupoDe.set(x, g);
      ids.forEach((x) => grupoDe.set(x, g));
    }
  }
  // contas do ranking que o robô ainda não conhece (entraram depois da última coleta): pergunta à aoe2companion
  async function ligarNovas(lista) {
    const faltam = lista.filter((p) => !conhecidos.has(p.profileId) && !extras.has(p.profileId)).slice(0, 20);
    if (!faltam.length || Date.now() < avPausa) return;
    await emLotes(faltam, 4, async (p) => {
      if (Date.now() < avPausa) return;
      try { const d = await pegar(`${API}/profiles/${p.profileId}`); extras.set(p.profileId, (d.linkedProfiles || []).map((x) => x.profileId)); }
      catch { avPausa = Date.now() + 5 * 60000; }   // recusou: para tudo que pede perfil por 5 min
    });
    aplicarExtras();
  }
  async function carregarContas() {
    if (grupoDe && Date.now() - contasEm < 60000) return;
    let d;
    try { d = await pegar("dados/contas.json"); } catch { if (!grupoDe) grupoDe = new Map(); return; }
    contasEm = Date.now();
    const novo = new Map(), sep = new Set((S.contas?.separadas || []).map(Number));
    d.grupos.forEach((g, k) => g.forEach((id) => { if (!sep.has(id)) novo.set(id, "g" + k); }));
    grupoDe = novo; fixa = new Map();
    conhecidos = new Set(Object.keys(d.perfis || {}).map(Number));
    aplicarExtras();
    // conta principal escolhida à mão: junta os grupos de todas as contas listadas num só
    for (const [prin, outras] of Object.entries(S.contas?.principal || {})) {
      const ids = [Number(prin), ...outras.map(Number)], g = "m" + prin;
      const velhos = new Set(ids.map((id) => grupoDe.get(id)).filter(Boolean));
      for (const [id, gg] of grupoDe) if (velhos.has(gg)) grupoDe.set(id, g);
      ids.forEach((id) => grupoDe.set(id, g));
      fixa.set(g, Number(prin));
    }
  }
  // fica a principal do grupo (a escolhida à mão, senão a de maior rating); a lista vem em ordem de posição
  function semSmurf(lista, id = (p) => p.profileId, nota = (p) => p.rating) {
    if (!grupoDe || !grupoDe.size) return lista;
    const melhor = new Map();
    for (const p of lista) {
      const g = grupoDe.get(id(p)); if (!g) continue;
      const atual = melhor.get(g);
      if (fixa.has(g)) { if (id(p) === fixa.get(g)) melhor.set(g, p); }
      else if (!atual || nota(p) > nota(atual)) melhor.set(g, p);
    }
    return lista.filter((p) => { const g = grupoDe.get(id(p)); return !g || melhor.get(g) === p; });
  }
  async function carregarMundo(pag) {
    const d = await pegar(`${API}/leaderboards/rm_1v1?page=${pag}`);
    mundoTotal = d.total;
    return d.players;
  }
  async function recarregarMundo() {
    const n = Math.max(mundoPag, 1), novo = [];
    for (let p = 1; p <= n; p++) novo.push(...(await carregarMundo(p)));
    await carregarContas();
    mundo = semSmurf(novo); mundoPag = n;
    mundo.forEach((p, i) => { p.rankOriginal = p.rank; p.rank = i + 1; });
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
      await carregarContas();
      const linhas = semSmurf(d.p.slice().sort((a, b) => a[4] - b[4]), (x) => x[0], (x) => x[3]);
      fotos[horas] = { t: d.t, mapa: new Map(linhas.map((x, i) => [x[0], [x[3], i + 1]])) };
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
    if (v === 0) return '<span class="var n">–</span>';
    const s = v > 0;
    return `<span class="var ${s ? "s" : "c"}" title="${tipo === "elo" ? t("rating no período") : t("posições no período")}">${s ? "+" : "−"}${Math.abs(v)}</span>`;
  }

  function linha(p, pos, f, i) {
    const cls = pos === 1 ? "ouro" : pos === 2 ? "prata" : pos === 3 ? "bronze" : "";
    const v = aba === "br" ? variacao(p, f) : { pos: null, elo: null };
    const streak = p.streak >= 3 ? `<span class="streak-v" title="${t("{n} vitórias seguidas", { n: p.streak })}">${p.streak}${t("V")}</span>` : p.streak <= -3 ? `<span class="streak-d" title="${t("{n} derrotas seguidas", { n: -p.streak })}">${-p.streak}${t("D")}</span>` : "";
    const cla = p.clan ? `<span class="tag-cla" data-cla="${esc(p.clan.trim())}">${esc(p.clan)}</span>` : "";
    const flag = aba === "mundo" ? bandeira(p.country) + " " : "";
    return `<tr style="animation-delay:${Math.min(i, 30) * 18}ms">
      <td class="pos ${cls}">${pos}</td>
      <td class="col-var">${htmlVar(v.pos)}</td>
      <td class="jogador">${avatar(p.profileId, p.name)}${flag}<a href="${perfil(p.profileId)}">${esc(p.name)}</a> ${streak}</td>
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
      : `<tr><td colspan="8">${aba === "mundo" && busca ? t("Não achei ninguém por aqui. No Mundial, carrega mais jogadores e tenta de novo.") : t("Não achei ninguém por aqui.")}</td></tr>`;
    $$("#tab-rank .col-var").forEach((c) => (c.style.display = aba === "br" ? "" : "none"));
    $("#mais-rank").hidden = !(lista.length > mostrar || (aba === "mundo" && !busca && mundo.length < mundoTotal));
    carregarAvatares();
    if (podioDe !== aba) podio();
  }

  // pódio acompanha a aba: top 3 do Brasil ou do mundo (foto da Steam guardada pra não buscar de novo)
  let podioDe = "", fotoPodio = {};
  async function podio() {
    const qual = aba, base = qual === "mundo" ? mundo : br;
    if (!base.length) return;
    podioDe = qual;
    const top = base.slice(0, 3);
    const ordem = [top[1], top[0], top[2]].filter(Boolean);
    const avatares = await Promise.all(ordem.map(async (p) => {
      if (p.profileId in fotoPodio) return fotoPodio[p.profileId];
      try { const d = await pegar(`${API}/profiles/${p.profileId}`); return (fotoPodio[p.profileId] = d.avatarhash ? `https://avatars.akamai.steamstatic.com/${d.avatarhash}_full.jpg` : ""); }
      catch { return ""; }
    }));
    if (aba !== qual) return;   // trocou de aba enquanto buscava as fotos
    $("#podio").innerHTML = ordem.map((p, i) => {
      const lugar = qual === "mundo" ? p.rank : p.rankCountry;
      const img = avatares[i] ? `<img src="${esc(avatares[i])}" alt="" loading="lazy">` : `<span class="ini">${esc(p.name.slice(0, 2))}</span>`;
      return `<div class="degrau p${lugar}"><a href="${perfil(p.profileId)}">
        ${lugar === 1 ? '<span class="coroa">👑</span>' : ""}${img}
        <span class="nome">${qual === "mundo" ? bandeira(p.country) + " " : ""}${esc(p.name)}</span><span class="r">${p.rating}</span><br><span class="lugar">${qual === "mundo" ? t("{n}º do mundo", { n: lugar }) : t("{n}º do Brasil", { n: lugar })}</span></a></div>`;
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
        <span class="quem">${esc(x.p.name)}</span><span class="det">${det.split(" → ").map((d) => `<b>${d}</b>`).join("→")}</span></div>`;
      cards.innerHTML =
        card("alta", t("Subiu mais posições"), `+${alta.v.pos}`, alta, `#${alta.p.rankCountry + alta.v.pos} → #${alta.p.rankCountry}`) +
        card("queda", t("Caiu mais posições"), `−${-queda.v.pos}`, queda, `#${queda.p.rankCountry + queda.v.pos} → #${queda.p.rankCountry}`) +
        card("alta", t("Ganhou mais rating"), `+${ganhou.v.elo}`, ganhou, `${ganhou.p.rating - ganhou.v.elo} → ${ganhou.p.rating}`) +
        card("queda", t("Perdeu mais rating"), `${perdeu.v.elo}`, perdeu, `${perdeu.p.rating - perdeu.v.elo} → ${perdeu.p.rating}`);
      $("#hoje-nota").textContent = t("Top 200 do Brasil, comparado com a coleta de {d}.", { d: new Date(f.t).toLocaleString(window.LOCALE || "pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) });
      top.filter((x) => Math.abs(x.v.pos) >= 5).sort((a, b) => Math.abs(b.v.pos) - Math.abs(a.v.pos)).slice(0, 12).forEach((x) => {
        itens.push(x.v.pos > 0
          ? chipGiro("u", `+${x.v.pos}`, x.p, t("subiu {n} posições", { n: x.v.pos }))
          : chipGiro("d", `−${-x.v.pos}`, x.p, t("caiu {n} posições", { n: -x.v.pos })));
      });
    } else {
      cards.innerHTML = `<div class="vazio">${t("O sobe e desce aparece 24 h depois da primeira coleta. Enquanto isso, o ranking abaixo já está ao vivo, atualizando a cada 5 min.")}</div>`;
      $("#hoje-nota").textContent = t("O site tira uma foto do ranking a cada 3 horas pra comparar.");
    }
    br.slice(0, 300).filter((p) => p.streak >= 5).sort((a, b) => b.streak - a.streak).slice(0, 8)
      .forEach((p) => itens.push(chipGiro("s", `${p.streak}${t("V")}`, p, t("{n} vitórias seguidas", { n: p.streak }))));
    const l = br[0];
    if (l) itens.unshift(chipGiro("f", `1º · ${l.rating}`, l, t("lidera o Brasil com {n}", { n: l.rating })));
    const fita = itens.join("") || '<span class="gchip">Ranking BR ao vivo</span>';
    // duas cópias: a rolagem automática volta pro começo sem pulo (reel.js)
    $("#ticker").innerHTML = fita + `<span class="giro-copia" aria-hidden="true">${fita}</span>`;
  }

  // cartão do giro do ranking (opção B escolhida pelo dono em 08/12)
  function chipGiro(tipo, selo, p, titulo) {
    return `<span class="gchip" title="${esc(p.name)} ${titulo}"><b class="gbd ${tipo}">${selo}</b>${esc(p.name)}<i>#${p.rankCountry}</i></span>`;
  }

  function mostrarTopo(total) {
    const l = br[0];
    $("#st-lider").textContent = l ? l.name : "–";
    conta($("#st-rating"), l ? l.rating : 0);
    if (total) conta($("#st-total"), total);
  }
  let primeira = true;
  async function atualizarRanking() {
    // 1ª vez: o que já está guardado no aparelho aparece antes de tudo
    if (primeira) {
      primeira = false;
      const g = brGuardado();
      if (g) {
        br = g.l; mostrarTopo(br.length); desenharRanking(); hojeETicker();
        $("#rank-hora").textContent = t("Atualizando…");
      }
    }
    try {
      const cedo = () => { if (br.length && !$("#tab-rank tbody tr td.pos")) { mostrarTopo(); desenharRanking(); $("#rank-hora").textContent = t("Atualizando…"); } };
      await Promise.all([carregarBR(cedo), recarregarMundo()]);
      mostrarTopo(br.length);
      $("#rank-hora").textContent = t("Ao vivo · atualizado às {h} · nova olhada a cada {n} min", { h: hora(), n: S.atualizarRankingMin });
      await desenharRanking();
      await carregarClasDados();
      desenharClas();
      hojeETicker();
      if (!$("#podio").children.length) podio();
    } catch (e) {
      $("#rank-hora").innerHTML = `<span class="erro">${t("Não consegui carregar o ranking agora ({e}). Tento de novo em {n} min.", { e: esc(e.message), n: S.atualizarRankingMin })}</span>`;
    }
  }

  $$("#ranking .aba").forEach((b) => b.addEventListener("click", () => {
    $$("#ranking .aba").forEach((x) => x.classList.remove("ativa"));
    b.classList.add("ativa"); aba = b.dataset.rank; mostrar = 50;
    $(".periodos").style.visibility = aba === "br" ? "" : "hidden";
    desenharRanking();
  }));
  $$(".per").forEach((b) => b.addEventListener("click", () => {
    $$(".per").forEach((x) => x.classList.remove("ativo"));
    b.classList.add("ativo"); periodo = Number(b.dataset.per);
    desenharRanking();
  }));
  $("#busca").addEventListener("input", () => { mostrar = 50; desenharRanking(); });
  $("#mais-rank").addEventListener("click", async () => {
    mostrar += 50;
    if (aba === "mundo" && mundo.length < mostrar && mundo.length < mundoTotal) {
      mundoPag++;
      try {
        mundo = semSmurf([...mundo, ...(await carregarMundo(mundoPag))]);
        mundo.forEach((p, i) => { p.rankOriginal ??= p.rank; p.rank = i + 1; });
      } catch { mundoPag--; }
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
      $("#jogando-hora").textContent = t("{b} brasileiros em {p} partidas · atualizado às {h}, a cada {n} min", { b: nBR, p: partidas.length, h: hora(), n: S.atualizarJogandoMin });
      desenharJogando();
    } catch {
      $("#jogando-hora").innerHTML = `<span class="erro">${t("Não consegui ver as partidas agora.")}</span>`;
    }
  }
  function htmlJog(p) {
    const civ = p.civImageUrl ? `<a class="jog-civ" href="civ.html?c=${esc(p.civ)}"><img src="${esc(p.civImageUrl)}" alt="${esc(p.civName)}" title="${esc(p.civName)}" loading="lazy"></a>` : "";
    const foto = p.avatarHash && p.avatarHash !== PADRAO ? `<img class="av" src="https://avatars.akamai.steamstatic.com/${esc(p.avatarHash)}_medium.jpg" alt="" loading="lazy">` : avatar(p.profileId, p.name).replace(' data-pid="' + p.profileId + '"', "");
    return `<div class="jog ${p.country === "br" ? "br" : ""}">${civ}${foto}<span class="n">${bandeira(p.country)} <a href="${perfil(p.profileId)}">${esc(p.name)}</a></span><span class="rt">${p.rating ?? ""}</span></div>`;
  }
  function desenharJogando() {
    const lista = partidas.filter((m) => modoDe(m) === modo);
    $("#partidas").innerHTML = lista.length ? lista.slice(0, mostrarP).map((m, i) => {
      const times = {};
      m.players.forEach((p) => (times[p.team ?? p.slot] ||= []).push(p));
      const blocos = Object.values(times).map((t) => `<div class="time">${t.map(htmlJog).join("")}</div>`).join('<div class="vs">VS</div>');
      return `<div class="partida" style="animation-delay:${i * 40}ms">
        <div class="cab"><span><b>${esc(m.mapName || t("Mapa"))}</b> · ${esc(m.leaderboardName || m.gameModeName || "")}</span><span>${Math.floor((Date.now() - new Date(m.started)) / 60000) < 1 ? t("começou agora") : t("há {t}", { t: quando(m.started) })}</span></div>
        ${blocos}
        <a class="ver" href="https://www.aoe2companion.com/matches/${m.matchId}" target="_blank" rel="noopener">👁 ${t("Ver a partida")}</a></div>`;
    }).join("") : '<div class="vazio">Nenhum BR nesse modo agora. Bora conferir outra aba.</div>';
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
  let avTw = {};
  try { avTw = JSON.parse(localStorage.getItem(AV_KEY) || "{}"); } catch {}
  async function texto(url) { const r = await fetch(url, { cache: "no-store" }); return (await r.text()).trim(); }
  async function emLotes(itens, n, fn) {
    const out = []; let i = 0;
    await Promise.all(Array.from({ length: n }, async () => { while (i < itens.length) { const k = i++; out[k] = await fn(itens[k]); } }));
    return out;
  }
  // YouTube: o navegador não consegue perguntar ao YouTube, então o GitHub Actions confere a cada
  // ~10 min e grava dados/lives-yt.json (coletar_lives_yt.py). Arquivo com mais de 90 min = ignorado.
  async function livesYT() {
    try {
      const r = await fetch(`dados/lives-yt.json?t=${Date.now()}`, { cache: "no-store" });
      if (!r.ok) return {};
      const j = await r.json();
      if (Date.now() - new Date(j.conferido).getTime() > 90 * 60000) return {};
      return j.vivos || {};
    } catch { return {}; }
  }
  const ytCanal = (yt) => yt.startsWith("@") ? `https://www.youtube.com/${yt}` : `https://www.youtube.com/channel/${yt}`;
  const ICO_TW = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4.3 2 3 5.4v13.7h4.7V22h2.6l2.6-2.9h3.8L22 14V2H4.3Zm15.9 11.1-3 3h-4.7l-2.6 2.6v-2.6H6V3.8h14.2v9.3ZM17.2 7h-1.8v5.2h1.8V7Zm-4.8 0h-1.8v5.2h1.8V7Z"/></svg>`;
  const ICO_YT = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg>`;
  // Lives: o último resultado fica guardado no aparelho e aparece na hora; quem está ao vivo entra assim que é
  // conferido (a decapi leva uns 4 s por canal no navegador, e a lista inteira passava de 30 s).
  const GUARDA_LIVES = "lives-v1";
  let livesPrimeira = true;
  async function atualizarLives() {
    if (!visivel() && $("#lista-lives").children.length) return;
    if (livesPrimeira) {
      livesPrimeira = false;
      try { const g = JSON.parse(localStorage.getItem(GUARDA_LIVES) || "null"); if (g && Date.now() - g.t < 30 * 60000) desenharLives(g.res, true); } catch {}
    }
    const ytVivos = livesYT();
    const parcial = [];
    const res = await emLotes(S.streamers, 8, async ([nome, c, yt]) => {
      try {
        const up = await texto(`${DEC}/uptime/${c}`);
        const on = !!up && !/offline|not found|error|invalid/i.test(up);
        if (!avTw[c]) { const a = await texto(`${DEC}/avatar/${c}`).catch(() => ""); if (/^https:\/\//.test(a)) avTw[c] = a; }
        let titulo = "", jogo = "";
        if (on) {
          [titulo, jogo] = await Promise.all([texto(`${DEC}/title/${c}`), texto(`${DEC}/game/${c}`)]);
          parcial.push({ nome, c, yt, on, titulo, jogo });
          if (!$("#lista-lives .live")) desenharLives(parcial, true);   // o 1º ao vivo já aparece
        }
        return { nome, c, yt, on, titulo, jogo };
      } catch { return { nome, c, yt, on: false }; }
    });
    const ytv = await ytVivos;
    res.forEach((r) => { r.ytLive = ytv[r.c] || null; r.vivo = r.on || !!r.ytLive; });
    try { localStorage.setItem(AV_KEY, JSON.stringify(avTw)); localStorage.setItem(GUARDA_LIVES, JSON.stringify({ t: Date.now(), res })); } catch {}
    desenharLives(res);
  }
  function desenharLives(res, provisorio) {
    res.forEach((r) => { if (r.vivo === undefined) r.vivo = !!r.on; });
    const aoe = (r) => /age of empires ii|age of empires 2|aoe ?2/i.test(`${r.jogo || ""} ${r.ytLive?.titulo || ""}`) ? 1 : 0;
    const vivos = res.filter((r) => r.vivo).sort((a, b) => ((b.c === "marcio_rts") - (a.c === "marcio_rts")) || (aoe(b) - aoe(a)));
    const off = res.filter((r) => !r.vivo);
    const img = (c) => esc(avTw[c] || "img/selo.png");
    const btTw = (r, ao) => `<a class="pl pl-tw${ao ? " ao" : ""}" href="https://twitch.tv/${r.c}" target="_blank" rel="noopener" title="${t("Abrir na Twitch")}">${ICO_TW}<span>Twitch</span></a>`;
    const btYt = (r, ao) => `<a class="pl pl-yt${ao ? " ao" : ""}" href="${ao ? `https://www.youtube.com/watch?v=${r.ytLive.video}` : ytCanal(r.yt)}" target="_blank" rel="noopener" title="${t("Abrir no YouTube")}">${ICO_YT}<span>YouTube</span></a>`;
    $("#lives-hora").innerHTML = provisorio ? `${vivos.length ? `<i class="ponto"></i> ` : ""}${t("Atualizando…")}` : `${vivos.length ? `<i class="ponto"></i> ${vivos.length === 1 ? t("1 canal ao vivo agora") : t("{n} canais ao vivo agora", { n: vivos.length })}` : t("Ninguém da lista ao vivo agora")} · ${t("conferido às {h}, a cada {n} min", { h: hora(), n: S.atualizarLivesMin })}`;
    $("#lista-lives").innerHTML = vivos.length ? vivos.map((r, i) => {
      const principal = r.on ? `https://twitch.tv/${r.c}` : `https://www.youtube.com/watch?v=${r.ytLive.video}`;
      const sub = r.on ? `${esc(r.jogo)} · ${esc(r.titulo)}` : esc(r.ytLive.titulo);
      const botoes = [r.on ? btTw(r, true) : "", r.ytLive ? btYt(r, true) : ""].join("");
      const extras = [!r.on ? btTw(r, false) : "", r.yt && !r.ytLive ? btYt(r, false) : ""].join("");
      return `
      <div class="live" style="animation-delay:${i * 60}ms">
        <a class="live-av" href="${principal}" target="_blank" rel="noopener"><img src="${img(r.c)}" alt="" loading="lazy"></a>
        <div class="live-tx"><a class="canal" href="${principal}" target="_blank" rel="noopener">${esc(r.nome)}<span class="badge-on">AO VIVO</span></a>
        <span class="titulo">${sub}</span>
        <span class="pls"><span class="pls-rot">${t("Ao vivo em")}</span>${botoes}</span>${extras ? `<span class="pls pls-2"><span class="pls-rot">${t("Também em")}</span>${extras}</span>` : ""}</div></div>`;
    }).join("")
      : `<div class="vazio">${t("Ninguém da lista ao vivo por enquanto. Cola no Discord pra ser avisado quando alguém abrir live.")}</div>`;
    if (provisorio && !off.length) return;   // a lista de offline só muda quando a conferência termina
    $("#off-resumo").textContent = t("Offline agora ({n})", { n: off.length });
    $("#lista-off").innerHTML = off.map((r) => `<div class="off-item"><img src="${img(r.c)}" alt="" loading="lazy"><span class="off-nome">${esc(r.nome)}</span>
      <a class="mini-pl pl-tw" href="https://twitch.tv/${r.c}" target="_blank" rel="noopener" title="${t("Abrir na Twitch")}">${ICO_TW}</a>${r.yt ? `<a class="mini-pl pl-yt" href="${ytCanal(r.yt)}" target="_blank" rel="noopener" title="${t("Abrir no YouTube")}">${ICO_YT}</a>` : ""}</div>`).join("");
  }

  // ---------- brasão de clã (gerado pelo nome; imagem própria em S.brasoes substitui) ----------
  const TINTA = ["#9e2a44", "#2f5f9a", "#3f7a3a", "#1c1b1f", "#5b2a6e", "#b4561f"];
  const METAL = ["#dfbe7a", "#ece6d6"];
  function hashNome(t) { let h = 2166136261; for (const ch of t) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function brasao(nome, tam = 48) {
    if (S.brasoes && S.brasoes[nome]) return `<img class="brasao logo-cla" src="${esc(S.brasoes[nome])}" width="${tam}" height="${tam}" alt="Logo do clã ${esc(nome)}">`;
    const h = hashNome(nome);
    const a = TINTA[h % TINTA.length], m = METAL[(h >>> 4) % 2], b = TINTA[((h >>> 7) % (TINTA.length - 1) + 1 + (h % TINTA.length)) % TINTA.length];
    const esc2 = "M5 5h90v45c0 30-22 48-45 60C27 98 5 80 5 50z";
    const pad = [
      "",
      `<path d="M50 0h50v120H50z" fill="${m}"/>`,
      `<path d="M0 0h100v52H0z" fill="${m}"/>`,
      `<path d="M0 0L100 120H0z" fill="${m}"/>`,
      `<path d="M0 80L50 30l50 50v40H0z" fill="${m}"/>`,
      `<path d="M50 0h50v52H50zM0 52h50v68H0z" fill="${m}"/>`,
      `<path d="M0 0l12 0 88 106v14H88L0 14zM100 0v14L12 120H0v-14L88 0z" fill="${m}"/>`,
      `<path d="M0 44h100v18H0z" fill="${m}"/><path d="M41 0h18v120H41z" fill="${m}"/>`
    ][(h >>> 10) % 8];
    const sigla = esc(nome.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 4).toUpperCase() || "?");
    const fs = sigla.length <= 2 ? 22 : sigla.length === 3 ? 17 : 14;
    const id = "e" + h.toString(36);
    return `<svg class="brasao" viewBox="0 0 100 115" width="${tam}" height="${Math.round(tam * 1.15)}" aria-hidden="true">
      <defs><clipPath id="${id}"><path d="${esc2}"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      <g clip-path="url(#${id})"><rect width="100" height="120" fill="${a === b ? TINTA[(h >>> 3) % TINTA.length] : a}"/>${pad}<rect width="100" height="120" fill="url(#${id}g)"/></g>
      <path d="${esc2}" fill="none" stroke="#dfbe7a" stroke-width="5"/>
      <circle cx="50" cy="55" r="${fs + 9}" fill="#0c0b0a" stroke="#dfbe7a" stroke-width="2.5"/>
      <text x="50" y="${55 + fs * 0.36}" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="800" font-size="${fs}" fill="#f0dfba">${sigla}</text>
    </svg>`;
  }

  // ======================================================================
  // CLÃS ATIVOS
  // ======================================================================
  let clas = [], claAberto = null, mostrarClas = 24;
  // membros dos clãs no ranked 1v1 e no de time (dados/clas.json, robô a cada 3 h) + o 1v1 ao vivo por cima
  let clasDados = null, clasEm = 0;
  async function carregarClasDados() {
    if (clasDados && Date.now() - clasEm < 600000) return;
    try { clasDados = await pegar("dados/clas.json"); clasEm = Date.now(); } catch {}
  }
  function desenharClas() {
    const limite = Date.now() - S.claDiasAtivo * 86400000;
    // listas de membros do próprio clã (config): o jogador conta nelas E no clã do jogo (pode estar em mais de um clã)
    const claDe = new Map();
    for (const [cla, lista] of Object.entries(S.clasMembros || {})) for (const [id] of lista) { if (!claDe.has(id)) claDe.set(id, new Set()); claDe.get(id).add(cla); }
    // tag do clã no nome ("[bK] milho", "GAX | Six Seven") vale quando o campo de clã do jogo está vazio.
    // A tag vira o nome que a maioria de quem usa ela tem no campo (PNLN -> PNLIN, RZ -> RAIZ, DKT -> DRKT)
    const tagDe = (n) => { const m = /^\s*[\[(]\s*([^\])]{1,8}?)\s*[\])]|^\s*([A-Za-z0-9]{2,6})\s*\|/.exec(n || ""); return m ? (m[1] || m[2]).trim() : ""; };
    const votos = new Map();
    for (const p of br) { const tg = tagDe(p.name), c = (p.clan || "").trim(); if (tg && c) { const v = votos.get(tg) || new Map(); v.set(c, (v.get(c) || 0) + 1); votos.set(tg, v); } }
    const apelido = (tg) => { const v = votos.get(tg); if (!v) return tg; const tot = [...v.values()].reduce((a, b) => a + b, 0), [c, n] = [...v].sort((a, b) => b[1] - a[1])[0]; return n >= 2 && n / tot >= 0.75 ? c : tg; };
    // cada jogador: {profileId, name, clan, p (linha do 1v1 ao vivo), u/ru (último 1v1 e rating), t/rt (último time e rating)}
    const mem = new Map();
    for (const [id, n, c, u, ru, tt, rt] of clasDados?.m || []) mem.set(id, { profileId: id, name: n, clan: c, u, ru, t: tt, rt, p: null });
    const noBr = new Set(br.map((p) => p.profileId));
    for (const [id, e] of mem) if (e.ru && !noBr.has(id)) e.ru = 0, e.u = "";   // 1v1 de smurf escondida não conta
    for (const p of br) {
      const e = mem.get(p.profileId) || { profileId: p.profileId, t: "", rt: 0 };
      Object.assign(e, { name: p.name, clan: (p.clan || "").trim() || apelido(tagDe(p.name)) || e.clan || "", p, u: p.lastMatchTime, ru: p.rating });
      mem.set(p.profileId, e);
    }
    const grupos = new Map(), visto = new Map();
    for (const e of mem.values()) {
      const cs = new Set([e.clan, ...(claDe.get(e.profileId) || [])].filter(Boolean));
      if (!cs.size) continue;
      e.rating = e.ru || e.rt;
      const gp = grupoDe && grupoDe.get(e.profileId);
      for (const cla of cs) {
        // a mesma pessoa com duas contas no clã conta uma vez (fica a de 1v1 ou a de maior rating)
        if (gp) { const k = cla + "|" + gp, o = visto.get(k); if (o && (o.p || o.rating >= e.rating)) continue; if (o) grupos.get(cla).todos.delete(o); visto.set(k, e); }
        if (!grupos.has(cla)) grupos.set(cla, { todos: new Set() });
        grupos.get(cla).todos.add(e);
      }
    }
    clas = [...grupos.entries()].map(([nome, g]) => {
      const todos = [...g.todos];
      const m = todos.filter((e) => (e.u && new Date(e.u) >= limite) || (e.t && new Date(e.t) >= limite))
        .sort((a, b) => (b.ru - a.ru) || (b.rt - a.rt));
      return { nome, membros: m, todos: todos.length, melhor: m[0], media: m.length ? Math.round(m.reduce((s, x) => s + x.rating, 0) / m.length) : 0 };
    }).filter((c) => c.membros.length >= S.claMinAtivos)
      .sort((a, b) => b.media - a.media || b.membros.length - a.membros.length);   // pela média (pedido do Marcio, 08/12)
    // clãs fixos (config): entram no fim se não passaram na regra dos ativos
    for (const [nome, f] of Object.entries(S.clasFixos || {})) {
      const c = clas.find((x) => x.nome === nome);
      if (c) { c.cidade = f.cidade; continue; }
      clas.push({ nome, fixo: true, cidade: f.cidade, lista: f.membros || [], membros: [], todos: (grupos.get(nome) || {}).todos || 0 });
    }
    const max = clas[0] ? clas[0].media : 1;   // barra = média do clã perto da maior média
    const nAtivos = clas.filter((c) => !c.fixo).length;
    $("#clas-nota").textContent = (clas.length > nAtivos ? t("{n} clãs com {m} ou mais brasileiros que jogaram ranked (1v1 ou time) nos últimos {d} dias, da maior média pra menor, e os clãs da comunidade no fim. Clica num clã pra ver os membros.", { n: nAtivos, m: S.claMinAtivos, d: S.claDiasAtivo }) : t("{n} clãs com {m} ou mais brasileiros que jogaram ranked (1v1 ou time) nos últimos {d} dias, da maior média pra menor. Clica num clã pra ver os membros.", { n: nAtivos, m: S.claMinAtivos, d: S.claDiasAtivo }));
    $("#lista-clas").innerHTML = [...clas.filter((c) => !c.fixo).slice(0, mostrarClas), ...clas.filter((c) => c.fixo)].map((c, i) => c.fixo ? `
      <button class="cla" data-cla="${esc(c.nome)}" style="animation-delay:${Math.min(i, 20) * 30}ms">
        <span class="crista">${brasao(c.nome, 46)}<span class="pos-cla">${i + 1}</span></span>
        <span class="nome">${esc(c.nome)}</span>
        <span class="info">${c.cidade ? "📍 " + esc(c.cidade) + " · " : ""}${t("clã da comunidade")}</span>
        <span class="info">${t("{n} membros · joga mais em time", { n: c.lista.length })}</span>
        <span class="barra-cla"><i style="width:0%"></i></span>
      </button>` : `
      <button class="cla ${c.nome === S.meuClan ? "meu" : ""} ${c.nome === claAberto ? "ativo" : ""}" data-cla="${esc(c.nome)}" style="animation-delay:${Math.min(i, 20) * 30}ms">
        <span class="crista">${brasao(c.nome, 46)}<span class="pos-cla">${i + 1}</span></span>
        <span class="nome">${esc(c.nome)}</span>
        <span class="info">${c.cidade ? "📍 " + esc(c.cidade) + " · " : ""}${t("{n} ativos de {t} · média {m}", { n: c.membros.length, t: c.todos, m: c.media })}</span>
        <span class="info">⭐ ${esc(c.melhor.name)} (${c.melhor.rating})</span>
        <span class="barra-cla"><i style="width:${Math.round((c.media / max) * 100)}%"></i></span>
      </button>`).join("") + (nAtivos > mostrarClas ? `<button class="btn btn-linha" id="mais-clas" type="button">${t("Ver os {n} clãs", { n: nAtivos })}</button>` : "");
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
    if (c && c.fixo) {
      box.innerHTML = `<h3 class="cab-cla">${brasao(c.nome, 64)}<span>${esc(c.nome)}${c.cidade ? " · " + esc(c.cidade) : ""} · ${t("clã da comunidade")}</span></h3>
        <p>${t("Joga mais em time e no lobby, por isso não entra na contagem do ranked 1v1. Membros:")}</p>
        <ul class="membros-fixos">${c.lista.map(([id, n]) => `<li>${avatar(id, n)}<a href="${perfil(id)}">${esc(n)}</a></li>`).join("")}</ul>`;
      carregarAvatares();
      if (!silencioso) box.scrollIntoView({ block: "nearest", behavior: "smooth" });
      return;
    }
    if (!c) { box.innerHTML = `<p>${t("O clã <b>{c}</b> não tem {m} brasileiros ativos nos últimos {d} dias.", { c: esc(nome), m: S.claMinAtivos, d: S.claDiasAtivo })}</p>`; return; }
    const lista = (S.clasMembros || {})[c.nome];
    const naTela = new Set(c.membros.map((p) => p.profileId));
    const nomesNaTela = new Set(c.membros.map((p) => p.name.trim().toLowerCase()));   // outra conta do mesmo jogador já na tabela
    const outros = lista ? lista.filter(([id, n]) => !naTela.has(id) && !nomesNaTela.has(n.trim().toLowerCase())) : [];
    box.innerHTML = `<h3 class="cab-cla">${brasao(c.nome, 64)}<span>${esc(c.nome)} · ${lista ? t("{a} ativos de {n} membros", { a: c.membros.length, n: lista.length }) : t("{a} ativos de {n} no ranking", { a: c.membros.length, n: c.todos })} · ${t("média {m}", { m: c.media })}</span></h3>
      <div class="tabela-wrap"><table class="tabela"><thead><tr><th>BR</th><th>${t("Jogador")}</th><th>Rating</th><th class="hide-sm">${t("Pico")}</th><th class="hide-sm">${t("V / D")}</th><th class="hide-sm">${t("Última")}</th></tr></thead><tbody>
      ${c.membros.map((e, i) => { const p = e.p; return p ? `<tr style="animation-delay:${Math.min(i, 30) * 18}ms"><td class="pos">${p.rankCountry}</td>
        <td class="jogador">${avatar(p.profileId, p.name)}<a href="${perfil(p.profileId)}">${esc(p.name)}</a></td>
        <td class="rating">${p.rating}</td><td class="hide-sm">${p.maxRating ?? ""}</td>
        <td class="hide-sm">${p.wins} / ${p.losses}</td><td class="hide-sm">${quando(p.lastMatchTime)}</td></tr>` : `<tr style="animation-delay:${Math.min(i, 30) * 18}ms"><td class="pos">–</td>
        <td class="jogador">${avatar(e.profileId, e.name)}<a href="${perfil(e.profileId)}">${esc(e.name)}</a></td>
        <td class="rating">${e.rt} <small class="so-time">${t("time")}</small></td><td class="hide-sm"></td>
        <td class="hide-sm"></td><td class="hide-sm">${quando(e.t)}</td></tr>`; }).join("")}
      </tbody></table></div>${outros.length ? `<p class="outros-membros"><b>Demais membros:</b> ${outros.map(([id, n]) => `<a href="${perfil(id)}">${esc(n)}</a>`).join(" · ")}</p>` : ""}`;
    carregarAvatares();
    if (!silencioso) box.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  $("#lista-clas").addEventListener("click", (ev) => { const b = ev.target.closest(".cla"); if (b) abrirCla(b.dataset.cla); });

  // ======================================================================
  // BUILDS: cartas por categoria + passo a passo animado (e PDF)
  // ======================================================================
  const COR = { dark: "var(--dark)", feudal: "var(--feudal)", castle: "var(--castle)", imperial: "var(--imperial)" };
  const NOME_ERA = { dark: "Dark Age", feudal: "Feudal Age", castle: "Castle Age", imperial: "Imperial Age" };
  const RECS = [["comida", "🍖", t("Comida")], ["madeira", "🌲", t("Madeira")], ["ouro", "🪙", t("Ouro")], ["pedra", "🪨", t("Pedra")], ["obra", "🔨", t("Construindo")]];
  const B = window.BUILDS;
  const cats = [...new Set(B.map((b) => b.cat))];
  let catAtual = "Todas";
  function desenharCartas() {
    $("#cats-build").innerHTML = ["Todas", ...cats].map((c) => `<button class="per ${c === catAtual ? "ativo" : ""}" data-cat="${esc(c)}">${esc(c === "Todas" ? t("Todas") : c)}</button>`).join("");
    $("#lista-builds").innerHTML = B.filter((b) => catAtual === "Todas" || b.cat === catAtual).map((b, i) => `
      <button class="carta" data-build="${b.id}" style="animation-delay:${i * 40}ms">
        <span class="ic">${b.icone}</span>
        <h3>${esc(b.nome)}</h3>
        <span class="pop">${esc(b.pop)}</span>
        <p>${esc(b.resumo)}</p>
        <span class="eras">${[...new Set(b.passos.map((p) => p.e))].map((e) => `<i style="background:${COR[e]}"></i>`).join("")}</span>
        <span class="abrir">▶ ${t("Ver passo a passo")}</span>
      </button>`).join("");
  }
  desenharCartas();
  $("#cats-build").addEventListener("click", (e) => { const c = e.target.closest("[data-cat]"); if (c) { catAtual = c.dataset.cat; desenharCartas(); } });

  let bAtual = null, passo = 0, auto = null;
  function estado(b, ate) {
    const r = { comida: 0, madeira: 0, ouro: 0, pedra: 0, obra: 0 }; let v = 0;
    for (let i = 0; i <= ate; i++) {
      const p = b.passos[i];
      for (const [k, n] of Object.entries(p.d || {})) r[k] = Math.max(0, (r[k] || 0) + n);
      if (p.v) v = p.v;
    }
    return { r, v };
  }
  function abrirBuild(id) {
    bAtual = B.find((b) => b.id === id); if (!bAtual) return;
    passo = 0; pararAuto();
    const el = $("#build-player");
    el.hidden = false;
    el.innerHTML = `
      <div class="bp-topo"><span class="bp-ic">${bAtual.icone}</span>
        <div><h3>${esc(bAtual.nome)} <span class="pop">${esc(bAtual.pop)}</span></h3><span class="credito">${t("Referência:")} ${esc(bAtual.credito)}</span></div>
        <a class="btn btn-ouro bp-pdf" href="pdf/${bAtual.id}.pdf" target="_blank" rel="noopener">📄 PDF</a>
        <button class="bp-x" type="button" aria-label="${t("Fechar")}">×</button></div>
      <div class="bp-palco">
        <div class="bp-era" id="bp-era"></div>
        <div class="bp-cartao" id="bp-cartao"></div>
        <div class="bp-contas">
          <div class="bp-pop"><span>${t("População")}</span><b id="bp-pop">0</b></div>
          <div class="bp-recs" id="bp-recs"></div>
        </div>
      </div>
      <div class="bp-ctrl">
        <button class="btn btn-linha" id="bp-ant" type="button">◀ ${t("Voltar")}</button>
        <button class="btn btn-vinho" id="bp-auto" type="button">▶ ${t("Automático")}</button>
        <button class="btn btn-ouro" id="bp-prox" type="button">${t("Próximo")} ▶</button>
      </div>
      <div class="bp-pontos" id="bp-pontos">${bAtual.passos.map((p, i) => `<button type="button" data-i="${i}" style="--c:${COR[p.e]}" title="${esc(p.q)}"></button>`).join("")}</div>
      <ol class="bp-lista" id="bp-lista">${bAtual.passos.map((p, i) => `<li data-i="${i}" style="--c:${COR[p.e]}"><span class="bp-li-ic">${p.ic || "•"}</span><b>${esc(p.q)}</b> ${esc(p.t)}</li>`).join("")}</ol>
      ${bAtual.dicas && bAtual.dicas.length ? `<ul class="dicas">${bAtual.dicas.map((d) => `<li>💡 ${esc(d)}</li>`).join("")}</ul>` : ""}`;
    el.querySelector(".bp-x").onclick = () => { el.hidden = true; pararAuto(); history.replaceState(null, "", "#builds"); };
    $("#bp-ant").onclick = () => { pararAuto(); irPara(passo - 1); };
    $("#bp-prox").onclick = () => { pararAuto(); irPara(passo + 1); };
    $("#bp-auto").onclick = () => (auto ? pararAuto() : iniciarAuto());
    $("#bp-pontos").onclick = (e) => { const d = e.target.closest("[data-i]"); if (d) { pararAuto(); irPara(+d.dataset.i); } };
    $("#bp-lista").onclick = (e) => { const d = e.target.closest("[data-i]"); if (d) { pararAuto(); irPara(+d.dataset.i); } };
    history.replaceState(null, "", `#build-${id}`);
    irPara(0);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function irPara(i) {
    const b = bAtual; if (!b) return;
    passo = Math.max(0, Math.min(b.passos.length - 1, i));
    const p = b.passos[passo], { r, v } = estado(b, passo), antes = passo > 0 ? estado(b, passo - 1).r : {};
    const era = $("#bp-era");
    era.textContent = NOME_ERA[p.e]; era.style.background = COR[p.e];
    $("#bp-cartao").innerHTML = `<div class="bp-anim" style="--c:${COR[p.e]}">
        <span class="bp-num">${passo + 1}/${b.passos.length}</span>
        <span class="bp-grande">${p.ic || "•"}</span>
        <span class="bp-q">${esc(p.q)}</span>
        <span class="bp-t">${esc(p.t)}</span></div>`;
    const temEco = b.passos.filter((x) => x.d || x.v).length >= 2;
    $(".bp-contas").classList.toggle("so-eras", !temEco);
    if (!temEco) {
      // build de dicas por etapa (sem conta de aldeões): trilha das eras + progresso
      const eras = ["dark", "feudal", "castle", "imperial"], ate = eras.indexOf(p.e);
      const usadas = new Set(b.passos.map((x) => x.e));
      $("#bp-recs").innerHTML = `<div class="bp-trilha">${eras.filter((e) => usadas.has(e) || eras.indexOf(e) <= ate).map((e) =>
        `<div class="bp-etapa ${e === p.e ? "agora" : eras.indexOf(e) < ate ? "feita" : ""}" style="--c:${COR[e]}"><i></i><span>${NOME_ERA[e]}</span></div>`).join("")}</div>
        <div class="bp-prog"><i style="width:${((passo + 1) / b.passos.length) * 100}%"></i></div>
        <div class="bp-prog-tx">${t("Passo {a} de {b}", { a: passo + 1, b: b.passos.length })}</div>`;
    } else {
    conta($("#bp-pop"), v ? v + 1 : 1);
    $("#bp-recs").innerHTML = RECS.filter(([k]) => k !== "obra" || r.obra > 0 || antes.obra > 0).map(([k, ic, nome]) => {
      const n = r[k] || 0, dif = n - (antes[k] || 0);
      const bonecos = Array.from({ length: Math.min(n, 24) }, (_, j) => `<i class="${j >= n - Math.max(dif, 0) ? "novo" : ""}" style="animation-delay:${(j - (n - Math.max(dif, 0))) * 70}ms">🧑‍🌾</i>`).join("");
      return `<div class="bp-rec ${dif > 0 ? "sobe" : dif < 0 ? "desce" : ""}"><span class="bp-rec-ic">${ic}</span><span class="bp-rec-n">${n}${dif ? `<sup>${dif > 0 ? "+" : ""}${dif}</sup>` : ""}</span><span class="bp-rec-nome">${nome}</span><span class="bp-bonecos">${bonecos}${n > 24 ? `<em>+${n - 24}</em>` : ""}</span></div>`;
    }).join("");
    }
    $$("#bp-pontos button").forEach((d, j) => d.classList.toggle("feito", j <= passo));
    $$("#bp-lista li").forEach((li, j) => { li.classList.toggle("atual", j === passo); li.classList.toggle("feito", j < passo); });
    $("#bp-ant").disabled = passo === 0;
    $("#bp-prox").textContent = passo === b.passos.length - 1 ? t("Fim") + " ✔" : t("Próximo") + " ▶";
  }
  function iniciarAuto() {
    if (passo >= bAtual.passos.length - 1) irPara(0);
    $("#bp-auto").textContent = "⏸ " + t("Pausar");
    auto = setInterval(() => { if (passo >= bAtual.passos.length - 1) return pararAuto(); irPara(passo + 1); }, 3500);
  }
  function pararAuto() { if (auto) clearInterval(auto); auto = null; const a = $("#bp-auto"); if (a) a.textContent = "▶ " + t("Automático"); }
  $("#lista-builds").addEventListener("click", (e) => { const c = e.target.closest(".carta"); if (c) abrirBuild(c.dataset.build); });
  document.addEventListener("keydown", (e) => {
    if (!bAtual || $("#build-player").hidden || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === "ArrowRight") { pararAuto(); irPara(passo + 1); }
    if (e.key === "ArrowLeft") { pararAuto(); irPara(passo - 1); }
  });
  if (location.hash.startsWith("#build-")) abrirBuild(location.hash.slice(7));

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
        return `<li><span class="data">${new Date(p.data).toLocaleDateString(window.LOCALE || "pt-BR")}</span><a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.titulo)}</a>${novo}</li>`;
      }).join("");
    } catch {
      lista.innerHTML = `<li>${t("As notas não carregaram agora.")} <a href="https://www.ageofempires.com/news/" target="_blank" rel="noopener">${t("Abrir o site oficial")}</a>.</li>`;
    }
  }

  // ======================================================================
  // OVERLAY: acha o perfil e monta o link pro OBS
  // ======================================================================
  async function procurarOverlay() {
    const q = $("#ov-busca").value.trim(); const box = $("#ov-res");
    if (q.length < 2) { box.innerHTML = '<p class="nota">Manda pelo menos 2 letras do nick.</p>'; return; }
    box.innerHTML = '<p class="nota">Procurando…</p>';
    try {
      const d = await pegar(`${API}/leaderboards/rm_1v1?search=${encodeURIComponent(q)}`);
      const l = d.players.slice(0, 8);
      box.innerHTML = l.length ? l.map((p) => `<button class="ov-op" type="button" data-id="${p.profileId}">${avatar(p.profileId, p.name)}${bandeira(p.country)} <b>${esc(p.name)}</b> <span>${p.rating} · #${nf(p.rank)} no mundo</span></button>`).join("")
        : `<p class="nota">${t("Não achei esse nick no ranking 1v1. Confere a grafia do jogo, não a da Steam.")}</p>`;
      carregarAvatares();
    } catch { box.innerHTML = `<p class="erro">${t("Não consegui procurar agora. Tenta de novo daqui a pouco.")}</p>`; }
  }
  $("#ov-ir").addEventListener("click", procurarOverlay);
  $("#ov-busca").addEventListener("keydown", (e) => { if (e.key === "Enter") procurarOverlay(); });
  const escalar = () => { const f = $("#ov-frame"), w = f.parentElement.clientWidth; if (w) f.style.transform = `scale(${w / 1920})`; };
  window.addEventListener("resize", escalar);
  $("#ov-res").addEventListener("click", (e) => {
    const b = e.target.closest(".ov-op"); if (!b) return;
    $$(".ov-op").forEach((x) => x.classList.toggle("ativo", x === b));
    const url = new URL(`overlay/?id=${b.dataset.id}`, location.href).href;
    $("#ov-url").value = url; $("#ov-frame").src = url + "&demo=1&cartao=sempre"; $("#ov-link").hidden = false;
    requestAnimationFrame(escalar);
  });
  $("#ov-copiar").addEventListener("click", async () => {
    const i = $("#ov-url"); i.select();
    try { await navigator.clipboard.writeText(i.value); } catch { document.execCommand("copy"); }
    $("#ov-copiar").textContent = t("Copiado") + " ✔"; setTimeout(() => ($("#ov-copiar").textContent = t("Copiar")), 2000);
  });

  // ======================================================================
  // COACH (janela) e WhatsApp
  // ======================================================================
  $("#precos").innerHTML = S.coach.precos.map((p) => `<div class="preco"><b>${esc(t(p.nome))}</b><span>${esc(t(p.valor))}</span></div>`).join("");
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
