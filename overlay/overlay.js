(() => {
  "use strict";
  // ---------- parâmetros (?nome=valor na URL) ----------
  const P = new URLSearchParams(location.search);
  const EU = Number(P.get("id") || 26479408);            // conta do Marcio_RTS
  const CARTAO_S = P.get("cartao") ?? "25";               // segundos do cartão grande; "sempre" ou "0"
  const BARRA = P.get("barra") || "topo";                 // topo | direita | nao
  const ENTRE = P.get("entre") || "esconder";             // entre partidas: esconder | ultima
  const DEMO = P.get("demo") === "1";                     // mostra a última partida como se fosse agora
  const INTERVALO = 12000;                                // checa a API a cada 12 s
  if (P.get("fundo")) { document.body.classList.add("com-fundo"); document.body.style.backgroundImage = `url("${P.get("fundo")}")`; }
  if (BARRA === "direita") document.body.classList.add("barra-direita");

  const API = "https://data.aoe2companion.com/api";
  const $ = (q) => document.querySelector(q);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const bandeira = (cc) => /^[a-z]{2}$/i.test(cc || "") ? `<img class="flag" src="https://flagcdn.com/w40/${cc.toLowerCase()}.png" alt="${esc(cc)}">` : "";
  const FILAS = { rm_1v1: "RANKED 1V1", ew_1v1: "EMPIRE WARS 1V1", rm_team: "RANKED EM TIME", unranked: "PARTIDA SEM RANKING" };

  async function pegar(url) {
    const r = await fetch(url, { cache: "no-store" });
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
      civ: p.civName || p.civ, civImg: p.civImageUrl,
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
      <div class="civ"><img src="${esc(j.civImg)}" alt=""><span>${esc(j.civ)}</span></div>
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
    return `<img class="civ-mini" src="${esc(j.civImg)}" alt="">
      <div class="b-txt">
        <div class="b-nome">${j.cla ? `<span style="color:var(--ouro)">${esc(j.cla)}</span> ` : ""}${esc(j.nome)}</div>
        <div class="b-info"><b>${j.rating ?? "—"}</b> · ${rank}${j.rank ? ` · Mundo #${j.rank.toLocaleString("pt-BR")}` : ""}</div>
      </div>`;
  }

  let atual = null;         // matchId mostrado
  let timerCartao = null;

  function mostrar(m, eu, ele, h2h, aoVivo) {
    const mapa = m.mapName || "";
    $("#cartao").classList.toggle("ultima", !aoVivo);
    $("#c-status").textContent = aoVivo ? "AO VIVO" : (eu.venceu ? "ÚLTIMA PARTIDA · VITÓRIA" : eu.venceu === false ? "ÚLTIMA PARTIDA · DERROTA" : "ÚLTIMA PARTIDA");
    $("#c-fila").textContent = FILAS[m.leaderboardId] || "PARTIDA";
    $("#c-eu").innerHTML = htmlLado(eu);
    $("#c-ele").innerHTML = htmlLado(ele);
    $("#c-mapa").textContent = mapa;
    $("#c-mapa-img").src = m.mapImageUrl || "";
    const h = h2h && h2h.v + h2h.d > 0
      ? `Confronto direto<b>${h2h.v} × ${h2h.d}</b>`
      : h2h ? "Primeiro confronto" : "";
    $("#c-h2h").innerHTML = h;
    $("#b-eu").innerHTML = htmlBarra(eu);
    $("#b-ele").innerHTML = htmlBarra(ele);
    $("#b-h2h").textContent = h2h && h2h.v + h2h.d > 0 ? `${h2h.v}×${h2h.d}` : "";
    $("#b-mapa").textContent = mapa;

    clearTimeout(timerCartao);
    $("#cartao").classList.remove("escondido");
    $("#barra").classList.add("escondido");
    if (CARTAO_S !== "sempre") {
      timerCartao = setTimeout(() => {
        $("#cartao").classList.add("escondido");
        if (BARRA !== "nao") $("#barra").classList.remove("escondido");
      }, Number(CARTAO_S) * 1000);
    }
  }

  function esconder() {
    clearTimeout(timerCartao);
    $("#cartao").classList.add("escondido");
    $("#barra").classList.add("escondido");
  }

  async function checar() {
    let m;
    try {
      const d = await pegar(`${API}/matches?profile_ids=${EU}&count=1`);
      m = (d.matches || [])[0];
    } catch (e) { return; }                          // API fora: mantém o que está na tela
    if (!m) return;
    const jogadores = m.teams.flatMap((t) => t.players);
    const umContraUm = m.teams.length === 2 && jogadores.length === 2;
    const aoVivo = !m.finished;
    const mostrarEsta = umContraUm && (aoVivo || DEMO || ENTRE === "ultima");
    if (!mostrarEsta) { if (atual !== null) { esconder(); atual = null; } return; }
    const chave = `${m.matchId}:${aoVivo}`;
    if (chave === atual) return;                     // nada mudou
    const pEu = jogadores.find((p) => p.profileId === EU);
    const pEle = jogadores.find((p) => p.profileId !== EU);
    if (!pEu || !pEle) return;
    const fila = m.leaderboardId || "rm_1v1";
    const [eu, ele, h2h] = await Promise.all([dadosJogador(pEu, fila), dadosJogador(pEle, fila), confronto(EU, pEle.profileId, m.matchId)]);
    if (!aoVivo && atual && atual.startsWith(`${m.matchId}:`) && !DEMO && ENTRE !== "ultima") { esconder(); atual = chave; return; }
    atual = chave;
    mostrar(m, eu, ele, h2h, aoVivo);
  }

  checar();
  setInterval(checar, INTERVALO);
})();
