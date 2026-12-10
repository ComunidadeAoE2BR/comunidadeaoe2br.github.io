// Busca de jogador no topo de todas as páginas: digita o nick, escolhe e abre o perfil (jogador.html?id=).
// Junta duas buscas do aoe2companion: todas as contas (/profiles) e o ranking 1v1 (rating e posição).
(() => {
  "use strict";
  const topo = document.querySelector(".topo");
  if (!topo) return;
  const API = "https://data.aoe2companion.com/api", GUARDA = "busca-vistos", MAX = 8, SEM_FOTO = "fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb";
  const t = window.t || ((s) => s), L = window.LOCALE || "pt-BR";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nf = (n) => Number(n).toLocaleString(L);
  const simples = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const semCla = (s) => simples(s).replace(/^[^|]*\|\s*/, "");   // "GAX | Marcio_RTS" também vale como "marcio_rts"
  const LUPA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>';

  const box = document.createElement("form");
  box.className = "bj"; box.setAttribute("role", "search"); box.autocomplete = "off";
  box.innerHTML = `<span class="bj-lupa">${LUPA}</span>
    <input type="search" class="bj-campo" maxlength="40" spellcheck="false" autocapitalize="off" enterkeyhint="search" role="combobox"
      aria-expanded="false" aria-controls="bj-lista" aria-autocomplete="list" placeholder="${esc(t("Buscar jogador"))}" aria-label="${esc(t("Buscar jogador pelo nick"))}">
    <kbd class="bj-tecla" aria-hidden="true">/</kbd>
    <div class="bj-lista" id="bj-lista" role="listbox" hidden></div>`;
  topo.querySelector(".topo-dir").insertBefore(box, document.getElementById("idioma"));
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
  document.addEventListener("keydown", (e) => {   // tecla "/" leva pra busca
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    e.preventDefault(); campo.focus(); campo.select();
  });
})();
