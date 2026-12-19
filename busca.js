// Duas buscas, lado a lado no topo de todas as páginas:
//  1) GERAL: unidades, civs, tecnologias únicas, builds e as páginas do site (busca-indice.json).
//  2) DE JOGADOR: digita o nick, escolhe e abre o perfil.
//     Junta duas buscas do aoe2companion: todas as contas (/profiles) e o ranking 1v1 (rating e posição).
(() => {
  "use strict";
  const t = window.t || ((s) => s), L = window.LANG || "pt", D = window.I18N || {};
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const simples = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const topo = document.querySelector(".topo-dir");
  if (!topo) return;
  // nome que todo jogador usa -> unidade
  const APELIDO = { xbow: 24, arb: 492, arbalest: 492, skirm: 7, ca: 39, hca: 474, hc: 5, bbc: 36, treb: 331, ram: 1258, mango: 280, so: 588, maa: 75, pike: 358, halb: 359,
    lc: 546, scout: 448, camel: 329, eagle: 751, bel: 1132, lancer: 1370, conq: 771, vill: 83, demo: 527, fire: 529 };
  const PAGINAS = [["📊", t("Ranking"), "index.html#ranking", "ranking rank elo rating top jogador jogadores player players"], ["⚔️", t("Simulador de batalha"), "batalha.html", "batalha simulador luta battle calculadora simulator"],
    ["🧑‍🌾", t("Calculadora de aldeões"), "aldeoes.html", "aldeoes aldeao calculadora villager villagers economia eco"], ["📜", t("Builds"), "index.html#builds", "builds build order bo"],
    ["🔴", t("Lives da comunidade"), "index.html#lives", "lives live ao vivo twitch youtube stream"], ["🎮", t("Jogando agora"), "index.html#jogando", "jogando agora partidas partida ao vivo"],
    ["🛡️", t("Clãs"), "index.html#clas", "clas cla clan clans"], ["🏰", t("Todas as civilizações"), "civs.html", "civs civilizacoes civ civilizacao civilizations"], ["🗡️", t("Todas as unidades"), "unidades.html", "unidades unidade units"],
    ["🧾", t("Patch"), "index.html#patch", "patch atualizacao update notas"], ["🖥️", t("Overlay pra live"), "index.html#overlay", "overlay obs live"]];
  let indice = null;
  const json = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const carregar = () => indice || (indice = Promise.all([json("busca-indice.json"), json(`fandom/nomes-${L}.json`).catch(() => ({}))]).then(([x, n]) => {
    const N = (en) => n[en] || en, dois = (en, sub) => [N(en) !== en && en, sub].filter(Boolean).join(" · ");
    return [
      ...Object.entries(x.u).map(([id, [en, b]]) => ({ g: "u", nomes: [N(en), en], apelido: +id, sub: dois(en, N(b)), href: `unidade.html?u=${id}`, img: `calc/img/u/${id}.webp` })),
      ...x.c.map((en) => ({ g: "c", nomes: [N(en), en], sub: dois(en, t("Civilização")), href: `civ.html?c=${en.toLowerCase()}`, img: `img/civs/${en.toLowerCase()}.webp` })),
      ...Object.entries(x.t).map(([en, c]) => ({ g: "t", nomes: [N(en), en], sub: dois(en, N(c)), href: `civ.html?c=${c.toLowerCase()}`, img: `img/civs/${c.toLowerCase()}.webp` })),
      ...x.b.map(([id, nome, ic]) => { const no = D[`b.${id}.nome`] || nome; return { g: "b", nomes: [no, nome], sub: t("Passo a passo"), href: `index.html#build-${id}`, ic }; }),
      ...PAGINAS.map(([ic, nome, href, chaves]) => ({ g: "p", nomes: [nome], chaves: chaves.split(" "), sub: t("Página do site"), href, ic })),
    ];
  }).catch((e) => { indice = null; throw e; }));
  const GRUPO = { u: t("Unidades"), c: t("Civilizações"), t: t("Tecnologias únicas"), b: t("Builds"), p: t("Páginas") };

  function erros(a, b) {   // letras trocadas entre duas palavras (konik ~ konnik)
    let l = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(l[j] + 1, n[j - 1] + 1, l[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); l = n; }
    return l[b.length];
  }
  function nota(x, q) {   // 0 igual ou apelido · 1 começa com · 2 uma palavra começa com · 3 contém · 4 parecido (erro de digitação)
    let m = x.apelido && Object.hasOwn(APELIDO, q) && APELIDO[q] === x.apelido ? 0 : 9;
    if (x.chaves && x.chaves.some((c) => c.startsWith(q))) m = 2;
    for (const [k, n] of x.nomes.map(simples).entries()) {
      const w = n.split(/[\s-]+/);
      const v = n === q ? 0 : n.startsWith(q) ? 1 : w.some((_, i) => w.slice(i).join(" ").startsWith(q)) ? 2 : q.length >= 3 && n.includes(q) ? 3 : 9;
      m = Math.min(m, v && v < 9 && k ? v + 0.5 : v);          // no nome em inglês vale um pouco menos que no idioma da página
      if (m === 9 && q.length >= 4 && [n, ...w].some((p) => Math.abs(p.length - q.length) <= 2 && erros(p, q) <= (q.length > 6 ? 2 : 1))) m = 4;
    }
    return m;
  }
  async function achar(texto) {
    const q = simples(texto);
    let l = (await carregar()).map((x) => ({ x, n: nota(x, q) })).filter((r) => r.n < 9);
    if (l.some((r) => r.n < 4)) l = l.filter((r) => r.n < 4);         // parecido só aparece quando não há nada melhor
    l.sort((a, b) => a.n - b.n || "ucbpt".indexOf(a.x.g) - "ucbpt".indexOf(b.x.g) || a.x.nomes[0].length - b.x.nomes[0].length);
    // junta por grupo, na ordem do melhor resultado de cada um
    const gs = [...new Set(l.map((r) => r.x.g))];
    return gs.flatMap((g) => l.filter((r) => r.x.g === g).slice(0, gs.length === 1 ? 10 : g === "u" ? 6 : 4)).map((r) => r.x);
  }

  const LUPA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>';
  const box = document.createElement("form");
  box.className = "bj"; box.setAttribute("role", "search"); box.autocomplete = "off";
  box.innerHTML = `<span class="bj-lupa">${LUPA}</span>
    <input type="search" class="bj-campo" maxlength="40" spellcheck="false" autocapitalize="off" enterkeyhint="go" role="combobox"
      aria-expanded="false" aria-controls="bg-lista" aria-autocomplete="list" placeholder="${esc(t("Buscar no site"))}" aria-label="${esc(t("Buscar unidade, civilização, build ou página"))}">
    <kbd class="bj-tecla" aria-hidden="true">/</kbd>
    <div class="bj-lista" id="bg-lista" role="listbox" hidden></div>`;
  topo.insertBefore(box, document.getElementById("idioma"));
  const campo = box.querySelector(".bj-campo"), lista = box.querySelector(".bj-lista");
  let itens = [], sel = -1, pedido = 0;
  const abrir = (v) => { lista.hidden = !v; campo.setAttribute("aria-expanded", v ? "true" : "false"); if (!v) { sel = -1; campo.removeAttribute("aria-activedescendant"); } };
  const item = (x, i) => `<a class="bj-item" id="bg-${i}" role="option" aria-selected="false" tabindex="-1" href="${esc(x.href)}" data-i="${i}">${x.img ? `<img class="bj-foto bj-quad" src="${esc(x.img)}" alt="">` : `<span class="bj-foto bj-quad bj-emoji">${esc(x.ic)}</span>`}
      <span class="bj-quem"><b>${esc(x.nomes[0])}</b><small>${esc(x.sub)}</small></span></a>`;
  async function buscar() {
    const texto = campo.value.trim(), meu = ++pedido;
    if (!texto) { itens = []; abrir(false); return; }
    let l = null;
    try { l = await achar(texto); } catch {}
    if (meu !== pedido) return;
    itens = l || []; sel = -1; campo.removeAttribute("aria-activedescendant");
    const nick = `<button type="button" class="bj-nick" data-nick="${esc(texto)}">${t("Procurar o jogador “{n}”", { n: esc(texto) })} →</button>`;
    lista.innerHTML = itens.length ? itens.map((x, i) => (i && itens[i - 1].g === x.g ? "" : `<p class="bj-tit">${GRUPO[x.g]}</p>`) + item(x, i)).join("") + nick
      : `<p class="bj-aviso">${l ? t("Não achei nada com esse nome.") : t("Não consegui procurar agora. Tenta de novo daqui a pouco.")}</p>${nick}`;
    abrir(true);
  }
  function ir(x) {
    abrir(false);
    const u = new URL(x.href, location.href), aqui = u.pathname === location.pathname && u.search === location.search || (/\/$/.test(location.pathname) && u.pathname === location.pathname + "index.html");
    if (aqui && u.hash.startsWith("#build-")) { location.hash = u.hash; location.reload(); return; }   // a build só abre ao carregar a página
    if (aqui && u.hash) { location.hash = u.hash; return; }
    location.href = u.href;
  }
  campo.addEventListener("input", buscar);
  campo.addEventListener("focus", () => { carregar().catch(() => {}); if (campo.value.trim()) buscar(); });
  campo.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (!lista.hidden) { e.preventDefault(); abrir(false); } else campo.blur(); return; }
    if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || lista.hidden || !itens.length) return;
    e.preventDefault();
    sel = (sel + (e.key === "ArrowDown" ? 1 : sel < 0 ? 0 : -1) + itens.length) % itens.length;
    lista.querySelectorAll(".bj-item").forEach((x, i) => { x.setAttribute("aria-selected", i === sel ? "true" : "false"); if (i === sel) x.scrollIntoView({ block: "nearest" }); });
    campo.setAttribute("aria-activedescendant", "bg-" + sel);
  });
  box.addEventListener("submit", async (e) => { e.preventDefault(); const s = sel; if (s < 0) await buscar(); const x = itens[Math.max(0, s)]; if (x) ir(x); });
  lista.addEventListener("mousedown", (e) => e.preventDefault());   // não tira o foco do campo antes do clique
  lista.addEventListener("click", (e) => { if (e.target.closest(".bj-nick")) abrir(false); });
  lista.addEventListener("click", (e) => { const a = e.target.closest(".bj-item"); if (a && !e.ctrlKey && !e.metaKey) { e.preventDefault(); ir(itens[+a.dataset.i]); } });
  box.addEventListener("focusout", (e) => { if (!box.contains(e.relatedTarget)) abrir(false); });
  document.addEventListener("keydown", (e) => {   // tecla "/" leva pra busca
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    e.preventDefault(); campo.focus(); campo.select();
  });
})();

// ---------- busca de jogador
(() => {
  "use strict";
  const topo = document.querySelector(".topo-dir");
  if (!topo) return;
  const API = "https://data.aoe2companion.com/api", GUARDA = "busca-vistos", MAX = 8, SEM_FOTO = "fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb";
  const t = window.t || ((s) => s), L = window.LOCALE || "pt-BR";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nf = (n) => Number(n).toLocaleString(L);
  const simples = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const semCla = (s) => simples(s).replace(/^[^|]*\|\s*/, "");   // "GAX | Marcio_RTS" também vale como "marcio_rts"
  const LUPA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>';

  const box = document.createElement("form");
  box.className = "bj bj-jog"; box.setAttribute("role", "search"); box.autocomplete = "off";
  box.innerHTML = `<span class="bj-lupa">${LUPA}</span>
    <input type="search" class="bj-campo" maxlength="40" spellcheck="false" autocapitalize="off" enterkeyhint="search" role="combobox"
      aria-expanded="false" aria-controls="bj-lista" aria-autocomplete="list" placeholder="${esc(t("Buscar jogador"))}" aria-label="${esc(t("Buscar jogador pelo nick"))}">
    <div class="bj-lista" id="bj-lista" role="listbox" hidden></div>`;
  topo.insertBefore(box, document.getElementById("idioma"));
  const campo = box.querySelector(".bj-campo"), lista = box.querySelector(".bj-lista");

  let vistos = [];
  try { vistos = JSON.parse(localStorage.getItem(GUARDA) || "[]").filter((p) => p && p.id); } catch {}
  let itens = [], sel = -1, pedido = 0, relogio = 0, abreAoChegar = false, pronto = "";
  const cache = new Map();

  const abrir = (v) => { lista.hidden = !v; campo.setAttribute("aria-expanded", v ? "true" : "false"); if (!v) { sel = -1; campo.removeAttribute("aria-activedescendant"); } };
  function item(p, i) {
    const ini = esc((p.nome.replace(/^[^|]*\|\s*/, "").replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2) || "?").toUpperCase());
    const foto = p.foto ? `<img class="bj-foto" src="https://avatars.akamai.steamstatic.com/${esc(p.foto)}_medium.jpg" alt="">` : `<span class="bj-foto">${ini}</span>`;
    const flag = /^[a-z]{2}$/i.test(p.pais || "") ? `<img class="flag" src="https://flagcdn.com/w40/${p.pais.toLowerCase()}.png" alt="${esc(p.pais.toUpperCase())}">` : "";
    const pos = p.posPais && /^br$/i.test(p.pais || "") ? t("#{n} no Brasil", { n: nf(p.posPais) }) : p.pos ? t("#{n} no mundo", { n: nf(p.pos) }) : "";
    const sub = [p.cla && esc(p.cla), pos, p.jogos ? t("{n} partidas", { n: nf(p.jogos) }) : ""].filter(Boolean).join(" · ");
    return `<a class="bj-item" id="bj-${i}" role="option" aria-selected="false" tabindex="-1" href="jogador.html?id=${p.id}" data-i="${i}">${foto}
      <span class="bj-quem"><b>${flag}${esc(p.nome)}</b><small>${sub}</small></span>
      ${p.rating ? `<span class="bj-nota">${p.rating}<small>1v1</small></span>` : ""}</a>`;
  }
  function desenhar(l, titulo) {
    itens = l; sel = -1; campo.removeAttribute("aria-activedescendant");
    lista.innerHTML = (titulo ? `<p class="bj-tit">${titulo}</p>` : "") + l.map(item).join("");
    lista.querySelectorAll("img").forEach((im) => im.addEventListener("error", () => { if (im.className === "flag") im.remove(); else im.style.visibility = "hidden"; }, { once: true }));
    abrir(true);
  }
  const recado = (s) => { itens = []; lista.innerHTML = `<p class="bj-aviso">${s}</p>`; abrir(true); };

  async function pegar(url) {
    const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }
  function nota(p, q) {   // nome igual > começa com > contém; depois conta verificada, brasileiro, rating e os mais jogados
    const n = simples(p.nome), s = semCla(p.nome);
    return (n === q || s === q ? 0 : n.startsWith(q) || s.startsWith(q) ? 1 : 2);
  }
  const br = (p) => (/^br$/i.test(p.pais || "") ? 1 : 0);
  async function procurar(texto) {
    const q = simples(texto);
    if (cache.has(q)) return cache.get(q);
    const e = encodeURIComponent(texto.trim());
    const [c, r] = await Promise.allSettled([pegar(`${API}/profiles?search=${e}&page=1`), pegar(`${API}/leaderboards/rm_1v1?search=${e}&page=1`)]);
    if (c.status === "rejected" && r.status === "rejected") throw new Error("busca");
    const m = new Map();
    for (const p of (c.value?.profiles || [])) m.set(p.profileId, { id: p.profileId, nome: p.name || "?", pais: p.country, cla: (p.clan || "").trim(), foto: p.avatarhash === SEM_FOTO ? "" : p.avatarhash, top: !!p.verified, jogos: +p.games || 0 });
    for (const p of (r.value?.players || [])) m.set(p.profileId, { id: p.profileId, nome: p.name || "?", pais: p.country, cla: (p.clan || "").trim(), jogos: p.games, ...(m.get(p.profileId) || {}), rating: p.rating, pos: p.rank, posPais: p.rankCountry });
    const todos = [...m.values()], vivos = todos.filter((p) => p.jogos || p.rating);   // conta que nunca jogou só entra se não houver outra
    const l = (vivos.length ? vivos : todos).sort((a, b) => nota(a, q) - nota(b, q) || (b.top ? 1 : 0) - (a.top ? 1 : 0) || br(b) - br(a) || (b.rating || 0) - (a.rating || 0) || b.jogos - a.jogos).slice(0, MAX);
    if (c.status === "fulfilled" && r.status === "fulfilled") cache.set(q, l);
    return l;
  }
  async function buscar() {
    const texto = campo.value.trim(), meu = ++pedido; pronto = "";
    if (!texto) { abreAoChegar = false; mostrarVistos(); return; }
    if (texto.length < 2) { abreAoChegar = false; recado(t("Digite pelo menos 2 letras do nick.")); return; }
    if (!itens.length) recado(t("Procurando…"));
    try {
      const l = await procurar(texto);
      if (meu !== pedido) return;
      pronto = texto;
      if (!l.length) { recado(t("Não achei esse jogador. Confere o nick do jogo.")); return; }
      if (abreAoChegar) { ir(l[0]); return; }
      if (document.activeElement === campo) desenhar(l);
    } catch { if (meu === pedido) recado(t("Não consegui procurar agora. Tenta de novo daqui a pouco.")); }
    finally { if (meu === pedido) abreAoChegar = false; }
  }
  function mostrarVistos() { if (vistos.length) desenhar(vistos, t("Vistos por último")); else { itens = []; abrir(false); } }
  function lembrar(p) {
    vistos = [{ id: p.id, nome: p.nome, pais: p.pais, cla: p.cla, foto: p.foto }, ...vistos.filter((x) => x.id !== p.id)].slice(0, 5);
    try { localStorage.setItem(GUARDA, JSON.stringify(vistos)); } catch {}
  }
  function ir(p) { lembrar(p); abrir(false); location.href = `jogador.html?id=${p.id}`; }

  campo.addEventListener("input", () => { clearTimeout(relogio); abreAoChegar = false; pedido++; pronto = ""; relogio = setTimeout(buscar, campo.value.trim() ? 280 : 0); });
  campo.addEventListener("focus", () => { if (campo.value.trim().length >= 2 && itens.length && pronto) abrir(true); else if (!campo.value.trim()) mostrarVistos(); });
  campo.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (!lista.hidden) { e.preventDefault(); abrir(false); } else campo.blur(); return; }
    if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || lista.hidden || !itens.length) return;
    e.preventDefault();
    sel = (sel + (e.key === "ArrowDown" ? 1 : sel < 0 ? 0 : -1) + itens.length) % itens.length;
    lista.querySelectorAll(".bj-item").forEach((x, i) => { x.setAttribute("aria-selected", i === sel ? "true" : "false"); if (i === sel) x.scrollIntoView({ block: "nearest" }); });
    campo.setAttribute("aria-activedescendant", "bj-" + sel);
  });
  box.addEventListener("submit", (e) => {
    e.preventDefault();
    if (sel >= 0 && itens[sel]) return ir(itens[sel]);
    const x = campo.value.trim();
    if (x.length < 2) return;
    if (pronto === x && itens.length) return ir(itens[0]);
    clearTimeout(relogio); abreAoChegar = true; buscar(); abreAoChegar = true;   // Enter antes de a lista chegar: abre o 1º quando vier
  });
  lista.addEventListener("mousedown", (e) => e.preventDefault());   // não tira o foco do campo antes do clique
  lista.addEventListener("click", (e) => { const a = e.target.closest(".bj-item"); if (a) lembrar(itens[+a.dataset.i]); });
  document.addEventListener("click", (e) => { if (!box.contains(e.target)) abrir(false); });
  box.addEventListener("focusout", (e) => { if (!box.contains(e.relatedTarget)) abrir(false); });
  // "Procurar o jogador X", na lista da busca geral: passa o texto pra cá
  document.addEventListener("click", (e) => { const b = e.target.closest(".bj-nick"); if (!b) return; campo.value = b.dataset.nick; campo.focus(); campo.dispatchEvent(new Event("input")); });
})();
