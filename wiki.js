// Páginas de civ e unidade (civ.html?c=<civ>, unidade.html?u=<id>) e os índices (civs.html, unidades.html).
// Texto: Age of Empires Wiki (Fandom, CC BY-SA) traduzido em fandom/<idioma>/<tipo>/<x>.json; sem tradução, cai pro inglês.
// Números (custo, vida, ataque, quem tem): dados do jogo em batalha/dados.js. Nomes oficiais: fandom/nomes-<idioma>.json.
(() => {
  "use strict";
  const B = window.BATALHA, L = window.LANG || "pt";
  const t = window.t || ((s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v && k in v ? v[k] : "")));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const raiz = document.getElementById("wk");
  const pg = document.body.dataset.pagina;
  const q = new URLSearchParams(location.search);
  const CIVS = Object.keys(B.civs).filter((c) => c !== "_");
  let NOMES = {};
  const nome = (en) => NOMES[en] || en;
  const unica = (id) => B.unidades[id].arm.some(([c]) => c === 19);
  const ERAS = ["Dark Age", "Feudal Age", "Castle Age", "Imperial Age"];
  const era = (e) => nome(ERAS[e - 1] || "");
  const icCiv = (c) => `img/civs/${c.toLowerCase()}.webp`;
  const icU = (id) => `<img src="calc/img/u/${id}.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`;
  const ordena = (a, b) => a.localeCompare(b, window.LOCALE || L);

  async function json(url) { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return r.json(); }
  // texto da Fandom no idioma da página; sem ele, o inglês (com aviso); sem os dois, null
  // (fandom/disponivel.json lista só o que passou no conferidor: nada de pedir arquivo que não existe)
  let DISP = {}, ALIAS = {};   // alias.json: unidade de elite que usa a página da base na wiki
  const tem = (lg, k) => (DISP[lg] || []).includes(k);
  async function texto(tipo, x) {
    const k = ALIAS[`${tipo}/${x}`] || `${tipo}/${x}`;
    for (const lg of L === "en" ? ["en"] : [L, "en"]) {
      if (tem(lg, k)) try { return { d: await json(`fandom/${lg}/${k}.json`), ingles: lg !== L }; } catch {}
    }
    return null;
  }

  const paras = (l) => l.map((p) => `<p>${esc(p)}</p>`).join("");
  const sec = (tit, corpo, cls = "") => corpo ? `<section class="wk-sec ${cls}"><h2>${tit}</h2>${corpo}</section>` : "";
  function blocosTexto(d, ingles) {
    const cl = d.changelog || [];
    return { aviso: ingles ? `<p class="wk-aviso">${t("Texto em inglês: a tradução desta página ainda não está pronta.")}</p>` : "",
      visao: sec(t("Visão geral"), paras(d.visao || [])),
      historia: sec(t("História"), paras(d.historia || [])),
      changelog: sec(t("Mudanças por expansão"), cl.length ? `<div class="wk-dlcs">${cl.map((c, i) =>
        `<details class="wk-dlc"${i === cl.length - 1 ? " open" : ""}><summary>${esc(c.dlc)}<small>${c.itens.length}</small></summary><ul>${c.itens.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></details>`).join("")}</div>` : ""),
      trivia: sec(t("Curiosidades"), (d.trivia || []).length ? `<ul class="wk-lista">${d.trivia.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""),
      licenca: `<p class="wk-lic">${t("Texto adaptado da {a}, sob a licença {l}.", {
        a: `<a href="${esc(d.url)}" target="_blank" rel="noopener">Age of Empires Wiki (Fandom)</a>`,
        l: `<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA</a>` })}</p>` };
  }

  // ---------------------------------------------------------------- civ
  const GRUPO = { "#uu": () => t("Unidade única"), "#ut": () => t("Tecnologias únicas"), "#cb": () => t("Bônus da civilização"), "#tb": () => t("Bônus de time") };
  function bonus(l) {
    const g = []; let at = null;
    for (const x of l || []) { if (GRUPO[x]) g.push(at = { k: x, itens: [] }); else if (at) at.itens.push(x); }
    if (!g.length) return "";
    return `<div class="wk-bonus">${g.map((x) => `<div class="wk-card${x.k === "#tb" ? " wk-time" : ""}"><h3>${GRUPO[x.k]()}</h3><ul>${x.itens.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>`).join("")}</div>`;
  }
  function unidadesDa(civ) {
    const l = B.civs[civ].u.filter(([id]) => B.unidades[id]);
    const por = [1, 2, 3, 4].map((e) => l.filter(([, x]) => x === e)).filter((x) => x.length);
    return por.map((g) => `<div class="wk-era"><h3>${esc(era(g[0][1]))}</h3><div class="wk-us">${g.map(([id]) =>
      `<a class="wk-u${unica(id) ? " wk-uu" : ""}" href="unidade.html?u=${id}">${icU(id)}<span>${esc(nome(B.unidades[id].n))}</span></a>`).join("")}</div></div>`).join("");
  }
  async function paginaCiv(civ) {
    const s = civ.toLowerCase(), tx = await texto("civ", s), n = nome(civ);
    document.title = `${n} · AoE2 BR`;
    const b = tx ? blocosTexto(tx.d, tx.ingles) : null;
    raiz.innerHTML = `<div class="wk-topo"><img class="wk-ic wk-ic-civ" src="${icCiv(civ)}" alt="">
      <div class="wk-nome"><p class="olho">${t("Civilização")}</p><h1>${esc(n)}</h1>
      <a class="wk-voltar" href="civs.html">← ${t("Todas as civilizações")}</a></div>
      <a class="btn btn-ouro" href="batalha.html">${t("Abrir o simulador")}</a></div>
      ${b ? b.aviso + b.visao : `<p class="vazio">${t("Ainda não tem texto da wiki pra esta página.")}</p>`}
      ${sec(t("Bônus e exclusivos"), tx ? bonus(tx.d.bonus) : "")}
      ${sec(t("Unidades"), unidadesDa(civ))}
      ${b ? b.historia + b.changelog + b.trivia + b.licenca : ""}`;
  }

  // ---------------------------------------------------------------- unidade
  // classes de armadura do jogo que levam dano bônus
  const CLASSES = { 1: t("Infantaria"), 5: t("Elefantes"), 8: t("Cavalaria"), 11: t("Construções"), 13: t("Defesas de pedra"), 15: t("Arqueiros"),
    16: t("Navios"), 17: t("Aríetes"), 19: t("Unidades únicas"), 20: t("Armas de cerco"), 21: t("Construções comuns"), 22: t("Muralhas e portões"),
    23: t("Unidades de pólvora"), 25: t("Monges"), 26: t("Castelos"), 27: t("Lanceiros"), 28: t("Arqueiros montados"), 29: t("Infantaria de choque"),
    30: t("Camelos"), 35: "Mamelukes", 37: t("Cerco pesado"), 38: "Skirmishers" };
  function danoBonus(u) {
    const l = [], poe = (atk, nota) => { for (const [c, v] of atk || []) if (v > 0 && CLASSES[c]) l.push([c, v, nota]); };
    poe(u.atk);
    if (u.era) poe(u.era[1].atk, t("a partir da {e}", { e: era(u.era[0]) }));
    const e = u.esp || {}, jaTem = (atk) => (atk || []).filter(([c]) => c !== 3 && c !== 4);
    if (e.carga && e.carga.atk) poe(jaTem(e.carga.atk), t("no ataque de carga"));
    if (e.extra && e.extra.atk) poe(jaTem(e.extra.atk), t("em cada flecha extra"));
    const com = l.sort((a, b) => b[1] - a[1]).map(([c, v, nota]) => `<li><b>+${v}</b><span>${t("contra {c}", { c: esc(CLASSES[c]) })}${nota ? `<small>${esc(nota)}</small>` : ""}</span></li>`).join("");
    return sec(t("Dano bônus"), com ? `<ul class="wk-db">${com}</ul>` : `<p class="miudo">${t("Esta unidade não tem dano bônus contra ninguém.")}</p>`);
  }
  function stats(u) {
    const at = (c) => (u.atk.find(([k]) => k === c) || [0, 0])[1], ar = (c) => (u.arm.find(([k]) => k === c) || [0, 0])[1];
    const atk = at(4) || at(3);
    const custo = [["f", "food"], ["w", "wood"], ["g", "gold"], ["s", "stone"]].filter(([k]) => u[k])
      .map(([k, r]) => `<span class="wk-r"><img src="calc/img/r/${r}.webp" alt="">${u[k]}</span>`).join("");
    const c = (r, v) => `<div class="wk-st"><span>${r}</span><b>${v}</b></div>`;
    return `<div class="wk-sts">${c(t("Custo"), custo || "—")}${c(t("Vida"), u.hp)}${c(t("Ataque"), atk)}
      ${c(t("Armadura"), `${ar(4)} / ${ar(3)}`)}${c(t("Alcance"), u.rng ? (u.minr ? u.minr + "–" : "") + u.rng : "—")}
      ${c(t("Velocidade"), u.vel)}${c(t("Recarga"), u.rel + " s")}</div>
      <p class="miudo">${t("Armadura: corpo a corpo / perfuração. Valores base, sem melhorias nem bônus de civ (dados do jogo).")}</p>`;
  }
  async function paginaUnidade(id) {
    const u = B.unidades[id], n = nome(u.n), tx = await texto("unidade", id);
    document.title = `${n} · AoE2 BR`;
    const quem = CIVS.filter((c) => B.civs[c].u.some(([x]) => x === +id)).sort((a, b) => ordena(nome(a), nome(b)));
    const eras = quem.map((c) => B.civs[c].u.find(([x]) => x === +id)[1]), vezes = (x) => eras.filter((y) => y === x).length;
    const e = eras.length ? eras.reduce((m, x) => (vezes(x) > vezes(m) ? x : m)) : 0;      // a era da maioria (Armenians têm Pikeman já na Feudal)
    const b = tx ? blocosTexto(tx.d, tx.ingles) : null;
    raiz.innerHTML = `<div class="wk-topo"><img class="wk-ic wk-ic-u" src="calc/img/u/${id}.webp" alt="">
      <div class="wk-nome"><p class="olho">${esc(nome(u.b))}${e ? " · " + esc(era(e)) : ""}${unica(id) ? " · " + t("Unidade única") : ""}</p><h1>${esc(n)}</h1>
      <a class="wk-voltar" href="unidades.html">← ${t("Todas as unidades")}</a></div>
      <a class="btn btn-ouro" href="batalha.html?u=${id}${quem.length === 1 ? "&c=" + quem[0].toLowerCase() : ""}">${t("Testar no simulador")}</a></div>
      ${stats(u)}
      ${danoBonus(u)}
      ${sec(t("Quem tem ({n} de {t})", { n: quem.length, t: CIVS.length }), `<div class="wk-civs">${quem.map((c) =>
        `<a href="civ.html?c=${c.toLowerCase()}" title="${esc(nome(c))}"><img src="${icCiv(c)}" alt="${esc(nome(c))}" loading="lazy"><span>${esc(nome(c))}</span></a>`).join("")}</div>`)}
      ${b ? b.aviso + b.visao + b.historia + b.changelog + b.trivia + b.licenca : `<p class="vazio">${t("Ainda não tem texto da wiki pra esta página.")}</p>`}`;
  }

  // ---------------------------------------------------------------- índices
  function indiceCivs() {
    document.title = `${t("Civilizações")} · AoE2 BR`;
    raiz.innerHTML = `<p class="olho">${t("Wiki")}</p><h1>${t("Civilizações")}</h1>
      <p class="nota">${t("Bônus, unidades, história e mudanças de cada civilização, com texto da Age of Empires Wiki.")}</p>
      <div class="wk-civs wk-civs-g">${CIVS.slice().sort((a, b) => ordena(nome(a), nome(b))).map((c) =>
        `<a href="civ.html?c=${c.toLowerCase()}"><img src="${icCiv(c)}" alt="" loading="lazy"><span>${esc(nome(c))}</span></a>`).join("")}</div>
      <p class="nota"><a href="unidades.html">${t("Ver todas as unidades")} →</a></p>`;
  }
  function indiceUnidades() {
    document.title = `${t("Unidades")} · AoE2 BR`;
    const ids = Object.keys(B.unidades), grupos = new Map();
    for (const id of ids) { const g = unica(id) ? "*" : B.unidades[id].b; if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(id); }
    const ord = [...grupos.keys()].sort((a, b) => (a === "*") - (b === "*"));
    raiz.innerHTML = `<p class="olho">${t("Wiki")}</p><h1>${t("Unidades")}</h1>
      <p class="nota">${t("Números do jogo e texto da Age of Empires Wiki de cada unidade.")} <a href="civs.html">${t("Ver as civilizações")} →</a></p>
      ${ord.map((g) => `<div class="wk-era"><h3>${g === "*" ? t("Unidades únicas") : esc(nome(g))}</h3><div class="wk-us">${grupos.get(g)
        .sort((a, b) => g === "*" ? ordena(nome(B.unidades[a].n), nome(B.unidades[b].n)) : 0).map((id) =>
        `<a class="wk-u" href="unidade.html?u=${id}">${icU(id)}<span>${esc(nome(B.unidades[id].n))}</span></a>`).join("")}</div></div>`).join("")}`;
  }

  async function iniciar() {
    [NOMES, DISP, ALIAS] = await Promise.all([`fandom/nomes-${L}.json`, "fandom/disponivel.json", "fandom/alias.json"].map((u) => json(u).catch(() => ({}))));
    const c = CIVS.find((x) => x.toLowerCase() === (q.get("c") || "").toLowerCase());
    const u = q.get("u");
    if (pg === "civ" && c) return paginaCiv(c);
    if (pg === "unidade" && u && B.unidades[u]) return paginaUnidade(u);
    if (pg === "unidade" || pg === "unidades") return indiceUnidades();
    return indiceCivs();
  }
  iniciar().catch((e) => { raiz.innerHTML = `<p class="erro">${t("Não consegui abrir esta página.")}</p>`; console.error(e); });
})();
