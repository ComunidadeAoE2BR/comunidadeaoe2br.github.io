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
  const U = { ...B.unidades, ...B.outras };                       // outras: navios, monges, aríetes... (não entram no simulador)
  const DA = Object.fromEntries(CIVS.map((c) => [c, [...B.civs[c].u, ...(B.civs[c].o || [])]]));
  let NOMES = {};
  const nome = (en) => NOMES[en] || en;
  const unica = (id) => U[id].arm.some(([c]) => c === 19);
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
    const l = DA[civ].filter(([id]) => U[id]);
    const por = [1, 2, 3, 4].map((e) => l.filter(([, x]) => x === e)).filter((x) => x.length);
    return por.map((g) => `<div class="wk-era"><h3>${esc(era(g[0][1]))}</h3><div class="wk-us">${g.map(([id]) =>
      `<a class="wk-u${unica(id) ? " wk-uu" : ""}" href="unidade.html?u=${id}">${icU(id)}<span>${esc(nome(U[id].n))}</span></a>`).join("")}</div></div>`).join("");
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
  // classes de armadura do jogo (3 e 4 são as armaduras comuns; 31 e 39 são internas do jogo)
  const CLASSES = { 1: t("Infantaria"), 5: t("Elefantes"), 8: t("Cavalaria"), 11: t("Construções"), 13: t("Defesas de pedra"), 15: t("Arqueiros"),
    16: t("Navios"), 17: t("Aríetes"), 19: t("Unidades únicas"), 20: t("Armas de cerco"), 21: t("Construções comuns"), 22: t("Muralhas e portões"),
    23: t("Unidades de pólvora"), 25: t("Monges"), 26: t("Castelos"), 27: t("Lanceiros"), 28: t("Arqueiros montados"), 29: t("Infantaria de choque"),
    30: t("Camelos"), 32: "Condottieri", 34: t("Barcos de pesca"), 35: "Mamelukes", 36: t("Heróis"), 37: t("Cerco pesado"), 38: "Skirmishers" };
  // a primeira da lista que a unidade tiver é o tipo dela (o que ela é antes de tudo)
  const ORDEM = [16, 25, 20, 17, 30, 28, 5, 8, 38, 27, 29, 23, 15, 1, 37, 34, 35, 32, 36, 19];
  const classesDe = (u) => ORDEM.filter((c) => u.arm.some(([k]) => k === c));
  const arm = (u, c) => (u.arm.find(([k]) => k === c) || [0, 0])[1];
  // [classe, dano bônus, quando] de tudo que a unidade soma
  function bonusDe(u) {
    const l = [], poe = (atk, nota) => { for (const [c, v] of atk || []) if (v > 0 && CLASSES[c]) l.push([c, v, nota]); };
    poe(u.atk);
    if (u.era) poe(u.era[1].atk, t("a partir da {e}", { e: era(u.era[0]) }));
    const e = u.esp || {};
    if (e.carga) poe(e.carga.atk, t("no ataque de carga"));
    if (e.extra) poe(e.extra.atk, t("em cada flecha extra"));
    return l.sort((a, b) => b[1] - a[1]);
  }
  const linhaBase = (n) => n.replace(/^(Elite|Heavy|Imperial) /, "");
  // uma por linha de unidade (Elite e normal não repetem), as primeiras n
  function semRepetir(ids) { const v = new Set(); return ids.filter((id) => { const k = linhaBase(U[id].n); return v.has(k) ? false : v.add(k); }); }
  const mini = (id, extra = "") => `<a class="wk-mini" href="unidade.html?u=${id}" title="${esc(nome(U[id].n))}">${icU(id)}<span>${esc(nome(U[id].n))}</span>${extra}</a>`;
  const mais = (n) => n > 0 ? `<span class="wk-mais">${t("mais {n} unidades", { n })}</span>` : "";
  // exemplos conhecidos primeiro (as comuns), depois as únicas
  const COMUNS = [38, 569, 448, 441, 4, 492, 7, 6, 74, 567, 93, 359, 329, 330, 751, 752, 39, 474, 5, 1132, 1134, 1370, 1258, 548, 280, 588, 279, 542, 36, 331, 125, 539, 442, 1103, 1104, 13];
  const ordComum = (a, b) => { const p = (x) => { const i = COMUNS.indexOf(+x); return i < 0 ? 99 : i; }; return p(a) - p(b) || unica(a) - unica(b); };

  function tabelaBonus(u) {
    const l = bonusDe(u);
    const corpo = l.length ? `<table class="wk-tab"><thead><tr><th>${t("Dano extra")}</th><th>${t("Contra a classe")}</th><th>${t("Quem é dessa classe")}</th></tr></thead><tbody>${l.map(([c, v, nota]) => {
      const q = semRepetir(Object.keys(U).filter((id) => U[id].arm.some(([k]) => k === c)).sort(ordComum));
      return `<tr><td><b class="wk-mais-dano">+${v}</b></td><td><strong>${esc(CLASSES[c])}</strong>${nota ? `<small>${esc(nota)}</small>` : ""}</td><td><div class="wk-minis">${q.length ? q.slice(0, 4).map((id) => mini(id)).join("") + mais(q.length - 4) : `<span class="miudo">${t("Construções, não unidades")}</span>`}</div></td></tr>`;
    }).join("")}</tbody></table>` : `<p class="miudo">${t("Esta unidade não tem dano bônus contra ninguém.")}</p>`;
    return cartao(t("Dano bônus"), t("O que ela machuca mais: soma esse dano ao ataque normal."), corpo, "wk-bom");
  }
  function tabelaClasses(u) {
    const l = classesDe(u).map((c) => {
      const q = Object.keys(U).map((id) => [id, Math.max(0, ...bonusDe(U[id]).filter(([k]) => k === c).map(([, v]) => v)) - Math.max(0, arm(u, c))]).filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1] || ordComum(a[0], b[0]));
      const un = semRepetir(q.map(([id]) => id)), val = Object.fromEntries(q);
      return `<tr><td><strong>${esc(CLASSES[c])}</strong></td><td>${un.length ? `<div class="wk-minis">${un.slice(0, 6).map((id) => mini(id, `<b>+${val[id]}</b>`)).join("")}${mais(un.length - 6)}</div>` : `<span class="miudo">${t("Nenhuma unidade tem bônus contra essa classe.")}</span>`}</td></tr>`;
    }).join("");
    return cartao(t("Classe de armadura"), t("O tipo dela no jogo. Quem tem bônus contra essas classes machuca mais."),
      l ? `<table class="wk-tab"><thead><tr><th>${t("Classe")}</th><th>${t("Quem tem bônus contra ela")}</th></tr></thead><tbody>${l}</tbody></table>` : `<p class="miudo">${t("Esta unidade não tem classe especial.")}</p>`, "wk-ruim");
  }
  const cartao = (tit, sub, corpo, cls = "") => `<section class="wk-cart ${cls}"><h2>${tit}</h2><p class="wk-sub">${sub}</p>${corpo}</section>`;

  // ---- quem ela mata e pra quem ela morre: o simulador do site luta com as unidades comuns da mesma era, com o mesmo gasto
  const RIVAIS = { 1: [74, 93], 2: [75, 93, 4, 7, 448, 751], 3: [77, 358, 24, 6, 39, 546, 38, 329, 753, 1370, 1132, 280, 279],
    4: [567, 359, 492, 6, 474, 5, 441, 569, 330, 752, 1372, 1134, 588, 542] };
  const preco = (u) => u.f + u.w + u.g + u.s;
  function lutas(id, civ, e) {
    const M = window.MOTOR;
    const u = U[id], A = M.stats(id, civ, e, M.todas(id, civ, e)), out = [];
    for (const r of RIVAIS[e]) {
      if (r === +id) continue;
      const v = U[r], D = M.stats(r, "_", e, M.todas(r, "_", e)), pu = preco(A.custo), pv = preco(D.custo);      // preço já com o desconto da civ
      const verba = Math.min(Math.max(1200, 5 * pu, 5 * pv), 30 * pu, 30 * pv), n = (x) => Math.max(1, Math.round(verba / x));
      // quem atira e anda mais rápido que o corpo a corpo faz hit and run
      const foge = (x, y) => x.proj && !x.siege && y.melee && !y.siege && x.vel > y.vel, micro = [foge(A, D), foge(D, A)];
      let s = 0; for (const semente of [11, 12, 13]) { const z = M.lutar([[{ s: A, n: n(pu) }], [{ s: D, n: n(pv) }]], semente, { micro }).res; s += z[0].hp / z[0].hpMax - z[1].hp / z[1].hpMax; }
      out.push([r, s / 3, micro[0] || micro[1]]);
    }
    return out.sort((a, b) => b[1] - a[1]);
  }
  function tabelaLutas(id, civ, e) {
    const u = U[id], l = lutas(id, civ, e), tem = (x, y) => bonusDe(x).some(([c, v]) => y.arm.some(([k, a]) => k === c && v > a));
    const li = (r, s, hr, bom) => `<li>${mini(r, (bom ? tem(u, U[r]) : tem(U[r], u)) ? `<em>${t("bônus")}</em>` : "")}<span class="wk-sobra">${hr ? `<em class="wk-hr">${t("com hit and run")}</em> ` : ""}${t("sobra {p}% da vida", { p: Math.max(1, Math.round(Math.abs(s) * 100)) })}</span></li>`;
    const bloco = (tit, itens, cls) => `<div class="${cls}"><h3>${tit}</h3>${itens ? `<ul>${itens}</ul>` : `<p class="miudo">${t("Nenhuma das comuns dessa era.")}</p>`}</div>`;
    const g = l.filter(([, s]) => s > 0.1), p = l.filter(([, s]) => s < -0.1).reverse(), m = l.filter(([, s]) => Math.abs(s) <= 0.1);
    return cartao(t("Quem ela mata e pra quem ela morre"), t("Luta no nosso simulador contra as unidades comuns da {e}: mesmo gasto dos dois lados, todas as melhorias, campo aberto. Quem atira e é mais rápido faz hit and run; o resto luta sem micro.", { e: esc(era(e)) }),
      `<div class="wk-vs">${g.length ? bloco(t("Ela mata"), g.map(([r, s, hr]) => li(r, s, hr, true)).join(""), "wk-mata") : `<div class="wk-mata"><h3>${t("Ela mata")}</h3><p class="miudo">${t("Sozinha, com o mesmo gasto, nenhuma das comuns. Onde ela se sai melhor:")}</p><div class="wk-minis">${l.slice(0, 3).map(([r]) => mini(r)).join("")}</div></div>`}${bloco(t("Ela morre pra"), p.map(([r, s, hr]) => li(r, s, hr, false)).join(""), "wk-morre")}</div>
      ${m.length ? `<div class="wk-igual"><b>${t("Luta parelha")}</b><div class="wk-minis">${m.map(([r]) => mini(r)).join("")}</div></div>` : ""}`);
  }

  // a ficha da unidade, no modelo da wiki
  function ficha(id, u, e, quem) {
    const num = (v) => Number(v).toLocaleString(window.LOCALE || L, { maximumFractionDigits: 2 });
    const ic = (p) => `<img src="calc/img/${p}.webp" alt="">`;
    const l = (rot, val, i = "") => val === "" || val == null ? "" : `<tr><th>${i ? ic(i) : ""}${rot}</th><td>${val}</td></tr>`;
    const at = (c) => (u.atk.find(([k]) => k === c) || [0, 0])[1], cl = classesDe(u), b = bonusDe(u);
    const civs = quem.length > 3 ? `<a href="#quem-tem">${t("{n} de {t} civilizações", { n: quem.length, t: CIVS.length })}</a>`
      : quem.map((c) => `<a class="wk-fciv" href="civ.html?c=${c.toLowerCase()}"><img src="${icCiv(c)}" alt="">${esc(nome(c))}</a>`).join("");
    const bl = (tit, linhas) => `<tbody><tr><th class="wk-ftit" colspan="2">${tit}</th></tr>${linhas}</tbody>`;
    // preço com o desconto da civ, quando a unidade é de uma só
    const cc = quem.length === 1 && e && B.unidades[id] ? window.MOTOR.stats(id, quem[0], e, new Set()).custo : u;
    const pr = (k) => !u[k] ? "" : cc[k] === u[k] ? u[k] : `<s>${u[k]}</s> <b>${cc[k]}</b> <span class="miudo">${t("com o bônus da civ")}</span>`;
    const predio = u.b ? u.b.toLowerCase().replace(/ /g, "-") : "";
    return `<aside class="wk-ficha"><table>
      ${bl(t("Informações da unidade"), l(t("Tipo"), cl.length ? `<b>${esc(CLASSES[cl[0]])}</b>` : "") + l(t("Civilização"), civs) + l(t("Idade"), e ? esc(era(e)) : ""))}
      ${bl(t("Treinamento"), l(t("Treinada em"), u.b ? esc(nome(u.b)) : "", predio && "b/" + predio)
        + l(t("Comida"), pr("f"), "r/food") + l(t("Madeira"), pr("w"), "r/wood") + l(t("Ouro"), pr("g"), "r/gold") + l(t("Pedra"), pr("s"), "r/stone")
        + l(t("Tempo de treino"), u.trem ? t("{n} segundos", { n: num(u.trem) }) : ""))}
      ${bl(t("Estatísticas"), l(t("Vida"), num(u.hp), "s/vida") + l(t("Ataque corpo a corpo"), at(4) || "", "s/atk") + l(t("Ataque de perfuração"), at(3) || "", "s/perf")
        + l(t("Dano bônus"), b.map(([c, v, nota]) => `<div class="wk-fb"><b>+${v}</b> ${esc(CLASSES[c])}${nota ? ` <span class="miudo">${nota}</span>` : ""}</div>`).join(""))
        + l(t("Recarga"), u.atk.length ? t("{n} segundos", { n: num(u.rel) }) : "", "s/rec")
        + l(t("Alcance"), u.rng ? (u.minr ? num(u.minr) + "–" : "") + num(u.rng) : "", "s/alc")
        + l(t("Precisão"), u.rng && u.acc && u.atk.length ? u.acc + "%" : "")
        + l(t("Armadura corpo a corpo"), arm(u, 4), "s/arm") + l(t("Armadura de perfuração"), arm(u, 3), "s/armp")
        + l(t("Classe de armadura"), cl.map((c) => `<div>${esc(CLASSES[c])}</div>`).join(""))
        + l(t("Velocidade"), num(u.vel), "s/vel") + l(t("Campo de visão"), u.vis ? num(u.vis) : ""))}
    </table><p class="miudo">${t("Valores base, sem melhorias nem bônus de civ (dados do jogo).")}</p></aside>`;
  }
  async function paginaUnidade(id) {
    const u = U[id], n = nome(u.n), tx = await texto("unidade", id);
    document.title = `${n} · AoE2 BR`;
    const quem = CIVS.filter((c) => DA[c].some(([x]) => x === +id)).sort((a, b) => ordena(nome(a), nome(b)));
    const eras = quem.map((c) => DA[c].find(([x]) => x === +id)[1]), vezes = (x) => eras.filter((y) => y === x).length;
    const e = eras.length ? eras.reduce((m, x) => (vezes(x) > vezes(m) ? x : m)) : 0;      // a era da maioria (Armenians têm Pikeman já na Feudal)
    const b = tx ? blocosTexto(tx.d, tx.ingles) : null, luta = !!B.unidades[id] && preco(u) > 0;
    raiz.innerHTML = `<div class="wk-topo"><img class="wk-ic wk-ic-u" src="calc/img/u/${id}.webp" alt="">
      <div class="wk-nome"><p class="olho">${esc(nome(u.b))}${e ? " · " + esc(era(e)) : ""}</p><h1>${esc(n)}</h1>
      <p class="wk-tipos">${classesDe(u).map((c, i) => `<span class="${i ? "" : "wk-tipo1"}">${esc(CLASSES[c])}</span>`).join("")}</p>
      <a class="wk-voltar" href="unidades.html">← ${t("Todas as unidades")}</a></div>
      ${luta ? `<a class="btn btn-ouro" href="batalha.html?u=${id}${quem.length === 1 ? "&c=" + quem[0].toLowerCase() : ""}">${t("Testar no simulador")}</a>` : ""}</div>
      <div class="wk-corpo">${ficha(id, u, e, quem)}<div class="wk-lado">${tabelaBonus(u)}${tabelaClasses(u)}<div id="wk-lutas"></div></div></div>
      <span id="quem-tem"></span>${sec(t("Quem tem ({n} de {t})", { n: quem.length, t: CIVS.length }), `<div class="wk-civs">${quem.map((c) =>
        `<a href="civ.html?c=${c.toLowerCase()}" title="${esc(nome(c))}"><img src="${icCiv(c)}" alt="${esc(nome(c))}" loading="lazy"><span>${esc(nome(c))}</span></a>`).join("")}</div>`)}
      ${b ? b.aviso + b.visao + b.historia + b.changelog + b.trivia + b.licenca : ""}`;
    // as lutas rodam depois de a página aparecer
    if (luta && e) setTimeout(() => { document.getElementById("wk-lutas").innerHTML = tabelaLutas(id, quem.length === 1 ? quem[0] : "_", e); }, 30);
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
    const ids = Object.keys(U), grupos = new Map();
    for (const id of ids) { const g = unica(id) ? "*" : U[id].b; if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(id); }
    const ord = [...grupos.keys()].sort((a, b) => (a === "*") - (b === "*"));
    raiz.innerHTML = `<p class="olho">${t("Wiki")}</p><h1>${t("Unidades")}</h1>
      <p class="nota">${t("Números do jogo e texto da Age of Empires Wiki de cada unidade.")} <a href="civs.html">${t("Ver as civilizações")} →</a></p>
      ${ord.map((g) => `<div class="wk-era"><h3>${g === "*" ? t("Unidades únicas") : esc(nome(g))}</h3><div class="wk-us">${grupos.get(g)
        .sort((a, b) => g === "*" ? ordena(nome(U[a].n), nome(U[b].n)) : 0).map((id) =>
        `<a class="wk-u" href="unidade.html?u=${id}">${icU(id)}<span>${esc(nome(U[id].n))}</span></a>`).join("")}</div></div>`).join("")}`;
  }

  async function iniciar() {
    [NOMES, DISP, ALIAS] = await Promise.all([`fandom/nomes-${L}.json`, "fandom/disponivel.json", "fandom/alias.json"].map((u) => json(u).catch(() => ({}))));
    const c = CIVS.find((x) => x.toLowerCase() === (q.get("c") || "").toLowerCase());
    const u = q.get("u");
    if (pg === "civ" && c) return paginaCiv(c);
    if (pg === "unidade" && u && U[u]) return paginaUnidade(u);
    if (pg === "unidade" || pg === "unidades") return indiceUnidades();
    return indiceCivs();
  }
  iniciar().catch((e) => { raiz.innerHTML = `<p class="erro">${t("Não consegui abrir esta página.")}</p>`; console.error(e); });
})();
