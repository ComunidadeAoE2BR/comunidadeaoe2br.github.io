// Calculadora de aldeões: quantos aldeões em cada recurso pra produzir sem parar.
// Conta da AoE2 DE Tools (Survivalist): aldeões = custo ÷ (taxa de coleta × tempo de treino) × prédios.
// Dados em calc/dados.js (gerado por calc/gerar_dados.py).
(function () {
  const C = window.CALC, raiz = document.getElementById("calc");
  if (!C || !raiz) return;
  const t = window.t || ((s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v && k in v ? v[k] : "")));
  const ERAS = [[1, "Dark"], [2, "Feudal"], [3, "Castle"], [4, "Imperial"]];
  // melhorias por grupo, na ordem do jogo (cada uma pede a anterior)
  const GRUPOS = [
    ["wood", "w", t("Madeira"), [202, 203, 221]],
    ["farm", "f", t("Fazenda"), [14, 13, 12]],
    ["cart", "f", t("Carrinhos"), [213, 249]],
    ["gold", "g", t("Ouro"), [55, 182]],
    ["stone", "s", t("Pedra"), [278, 279]],
  ];
  const LG = { pt: "pt", en: "en", es: "es", de: "de", fr: "fr", tr: "tr", zh: "zh", "zh-tw": "zh-tw" }[window.LANG] || "en";
  const nomeMel = (id) => C.melhorias[id].nm[LG] || C.melhorias[id].en;
  const ERA_N = { 1: "Dark Age", 2: "Feudal Age", 3: "Castle Age", 4: "Imperial Age" };
  const FONTES = [["farm", t("Fazenda")], ["shepherd", t("Ovelhas")], ["hunter", t("Caça")], ["forager", t("Frutas")]];
  const ri = (k) => `<img class="ri" src="calc/img/r/${k}.webp" alt="">`;
  const RES = [["f", "food", ri("food"), t("Comida")], ["w", "wood", ri("wood"), t("Madeira")], ["g", "gold", ri("gold"), t("Ouro")], ["s", "stone", ri("stone"), t("Pedra")]];
  const slug = (p) => p.toLowerCase().replace(/\W+/g, "-").replace(/^-|-$/g, "");
  const icU = (u) => `<img class="iu" src="calc/img/u/${u}.webp" alt="" loading="lazy">`;
  const icB = (p) => `<img class="ib" src="calc/img/b/${slug(p)}.webp" alt="">`;
  const escudo = (c) => `<img class="esc" src="img/civs/${c.toLowerCase()}.webp" alt="">`;
  const civs = Object.keys(C.civs).sort();
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nf = (x) => x.toLocaleString(window.LOCALE || "pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

  // era em que a civ pega a melhoria (Burgundians: uma era antes) e se ela tem
  const eraDe = (id) => Math.max(1, C.melhorias[id].e - ((C.antes || {})[S.civ] || 0));
  const temMel = (id) => eraDe(id) <= S.era && C.melhorias[id].civs.includes(S.civ);
  // melhorias grátis da civ (texto oficial do jogo): ligadas sozinhas quando a era chega
  const gratisCiv = () => ((C.gratis || {})[S.civ] || []).filter((id) => temMel(id));
  const efetivo = (on, tirar) => [...new Set([...on, ...gratisCiv()])].filter((x) => x !== tirar);
  let S = { civ: "Franks", era: 2, fonte: "farm", on: null, lista: [] };
  try { const g = JSON.parse(localStorage.getItem("calc") || "null"); if (g && C.civs[g.civ]) { S = Object.assign(S, g); delete S.niv; } } catch {}
  if (!Array.isArray(S.on)) S.on = [];   // começa tudo desmarcado: a pessoa escolhe
  const salvar = () => { try { localStorage.setItem("calc", JSON.stringify(S)); } catch {} };

  const daCiv = () => C.civs[S.civ].filter(([, e]) => e <= S.era);
  const temNaCiv = (uid, p) => C.civs[S.civ].some(([u, e, b]) => u === uid && b === p && e <= S.era);
  S.lista = [];   // a produção começa vazia toda vez: a pessoa escolhe as unidades

  function taxa(chave, grupo) {
    const base = C.taxas[grupo][chave], b = (C.bonus[S.civ] || {})[chave];
    if (b >= 1) return b / 60;           // taxa fixa por minuto (fazenda de Aztecs, Slavs...)
    return b ? base * (1 + b) : base;    // bônus em %
  }
  // nível de cada grupo = quantas melhorias seguidas estão ligadas (e a civ tem nessa era)
  function nivel(on, grupo) {
    const ids = GRUPOS.find((g) => g[0] === grupo)[3]; let n = 0;
    for (const id of ids) { if (on.includes(id) && temMel(id)) n++; else break; }
    return n;
  }
  function taxas(on = S.on) {
    let comida;
    if (S.fonte !== "farm") comida = taxa(S.fonte, "food");
    else {
      const hp = nivel(on, "farm") >= 2, carro = nivel(on, "cart");  // só o Heavy Plow muda a velocidade
      const k = carro >= 2 ? "hand cart" : carro === 1 ? (hp ? "wheelbarrow heavy plow" : "wheelbarrow") : (hp ? "farm heavy plow" : "farmer");
      comida = taxa(k, "food");
    }
    const w = ["lumberjack", "double-bit axe", "bow saw", "two-man saw"][nivel(on, "wood")];
    const g = ["gold miner", "gold mining", "gold shaft mining"][nivel(on, "gold")];
    const st = ["stone miner", "stone mining", "stone shaft mining"][nivel(on, "stone")];
    return { f: comida, w: taxa(w, "wood"), g: taxa(g, "gold"), s: taxa(st, "stone") };
  }
  // fração de aldeões por recurso pra uma lista de melhorias ligadas
  // custo e tempo da unidade com o bônus da civ na era escolhida (texto oficial de cada civ)
  function real(uid, p) {
    const u = C.unidades[uid], m = ((C.mods || {})[S.civ] || {})[`${uid}|${p}`] || {}, e = S.era - 1, x = { n: u.n, m };
    x.tt = Math.round(u.tt * (m.tt ? m.tt[e] : 1) * 10) / 10;
    RES.forEach(([k]) => (x[k] = u[k] ? Math.round(u[k] * (m[k] ? m[k][e] : 1)) : 0));
    return x;
  }
  // etiquetas do bônus: "+10% mais rápido", "−20% ouro"
  function etiquetas(m) {
    const e = S.era - 1, nomeRes = Object.fromEntries(RES.map(([k, , , n]) => [k, n])), out = [];
    if (m.tt && m.tt[e] < 1) out.push("+" + t("{n}% mais rápido", { n: Math.round((1 / m.tt[e] - 1) * 100) }));
    RES.forEach(([k]) => { if (m[k] && m[k][e] < 1) out.push(`−${Math.round((1 - m[k][e]) * 100)}% ${minus(nomeRes[k])}`); });
    return out;
  }

  function conta(on = S.on, tirar = null) {
    const tx = taxas(efetivo(on, tirar)), soma = { f: 0, w: 0, g: 0, s: 0 };
    S.lista.forEach((it) => {
      if (!temNaCiv(it.u, it.p)) return;
      const u = real(it.u, it.p);
      RES.forEach(([k]) => { if (u[k]) soma[k] += (u[k] / (tx[k] * u.tt)) * it.q; });
    });
    const arred = {}; RES.forEach(([k]) => (arred[k] = Math.ceil(soma[k] - 1e-9)));
    return { tx, soma, arred, tot: RES.reduce((a, [k]) => a + arred[k], 0) };
  }
  // ligar uma liga as anteriores do grupo; desligar desliga as de depois
  function alternar(id) {
    const ids = GRUPOS.find((g) => g[3].includes(id))[3], i = ids.indexOf(id), on = new Set(S.on);
    if (on.has(id)) ids.slice(i).forEach((x) => on.delete(x)); else ids.slice(0, i + 1).forEach((x) => on.add(x));
    return [...on];
  }

  const cab = (n, txt) => `<div class="painel-cab"><span class="num">${n}</span><h3>${txt}</h3></div>`;
  raiz.innerHTML = `
    <div class="calc-esq">
      <section class="painel">${cab(1, t("Civilização e era"))}
        <div class="calc-ctl">
          <div class="calc-civ">
            <button type="button" id="calc-civ-bt" class="calc-civ-bt" aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(t("Civilização"))}"></button>
            <div id="calc-civ-lista" class="calc-civ-lista" role="listbox" hidden>${civs.map((c) => `<button type="button" role="option" data-civ="${c}">${escudo(c)}<span>${c}</span></button>`).join("")}</div>
          </div>
          <div class="periodos" id="calc-eras">${ERAS.map(([e, n]) => `<button class="per" data-era="${e}">${n}</button>`).join("")}</div>
        </div>
      </section>
      <section class="painel">${cab(2, t("Melhorias de coleta"))}
        <label class="calc-fonte-l"><span>${ri("food")} ${t("Comida de")}</span><select id="calc-fonte">${FONTES.map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label>
        <div id="calc-mel" class="calc-mel"></div>
      </section>
      <section class="painel">${cab(3, t("Toque numa unidade pra adicionar"))}
        <div class="calc-add"><div id="calc-unid" class="calc-unid-grade"></div></div>
      </section>
    </div>
    <aside class="calc-dir">
      <section class="painel">${cab("✓", t("Resultado"))}
        <div id="calc-res" class="calc-res"></div>
      </section>
      <section class="painel">${cab("⚑", t("Sua produção"))}
        <div id="calc-lista" class="calc-lista"></div>
      </section>
      <p class="nota calc-aviso">${t("O bônus da civ entra na coleta, no custo e na velocidade de produção (texto oficial de cada civ, bônus de time incluído). Tecnologias como Conscription e descontos que dependem do jogo (Saxons por TC) não entram.")}
        ${t("Taxas de coleta:")} <a href="https://aoe2-de-tools.herokuapp.com/villagers-required/" target="_blank" rel="noopener">AoE2 DE Tools (Survivalist)</a>. ${t("Custos e tempos: dados do jogo.")}</p>
    </aside>`;

  const $ = (s) => raiz.querySelector(s);

  function opcoesUnid() {
    const grupos = {};
    daCiv().forEach(([u, e, p]) => { (grupos[p] = grupos[p] || []).push(u); });
    const ordem = ["Town Center", "Barracks", "Archery Range", "Stable", "Siege Workshop", "Castle", "Monastery", "Dock", "Market"];
    const ks = Object.keys(grupos).sort((x, y) => ((ordem.indexOf(x) + 1 || 99) - (ordem.indexOf(y) + 1 || 99)) || x.localeCompare(y));
    $("#calc-unid").innerHTML = ks.map((p) => `<div class="cg"><div class="cg-t">${icB(p)}<span>${esc(p)}</span></div><div class="cg-u">${
      grupos[p].map((u) => `<button type="button" class="cu-add" data-u="${u}" data-p="${esc(p)}" title="${esc(C.unidades[u].n)}">${icU(u)}<span>${esc(C.unidades[u].n)}</span></button>`).join("")}</div></div>`).join("");
  }

  const minus = (n) => (["de", "zh", "zh-tw"].includes(LG) ? n : n.toLowerCase());
  const NA = { f: t("na comida"), w: t("na madeira"), g: t("no ouro"), s: t("na pedra") };
  const icAld = `<img class="iu-ald" src="calc/img/u/83.webp" alt="">`;

  function desenharMel(atual) {
    const nomeRes = Object.fromEntries(RES.map(([k, , , n]) => [k, n]));
    $("#calc-mel").innerHTML = GRUPOS.map(([gid, rk, rot, ids]) => `<div class="mel-grupo"><div class="mel-rot">${ri({ w: "wood", f: "food", g: "gold", s: "stone" }[rk])}<span>${rot}</span></div><div class="mel-itens">${
      ids.map((id) => {
        const m = C.melhorias[id], gratis = gratisCiv().includes(id), ligado = gratis || (S.on.includes(id) && temMel(id));
        let efeito, cls = "";
        if (!m.civs.includes(S.civ)) { efeito = t("{civ} não tem", { civ: S.civ }); cls = " nao"; }
        else if (eraDe(id) > S.era) { efeito = ERA_N[eraDe(id)]; cls = " nao"; }
        else {
          const outro = gratis ? conta(S.on, id) : conta(alternar(id)), dif = ligado ? outro.tot - atual.tot : atual.tot - outro.tot;
          if (dif > 0) efeito = t("−{n} aldeão(s)", { n: dif });
          else if (gid === "farm" && id !== 13) efeito = t("Mais comida por fazenda, não acelera a coleta");
          else if ((gid === "farm" || gid === "cart") && S.fonte !== "farm") efeito = t("Só conta na fazenda");
          else if (!atual.soma[rk]) efeito = t("Nada aqui gasta {r}", { r: ["de", "zh", "zh-tw"].includes(LG) ? nomeRes[rk] : nomeRes[rk].toLowerCase() });
          else efeito = t("Ajuda pouco: não muda a conta");
          if (dif <= 0) cls = " zero";
          if (gratis) cls += " gratis";
        }
        return `<button type="button" class="mel${ligado ? " on" : ""}${cls}" data-id="${id}" aria-pressed="${ligado}"${cls === " nao" || gratis ? " disabled" : ""}${gratis ? ` title="${esc(t("Grátis pros {civ}: vem sozinha quando a era chega", { civ: S.civ }))}"` : ""}>
          <span class="mel-ic"><img src="calc/img/t/${id}.webp" alt=""><i class="mel-ck">✓</i></span>
          <span class="mel-tx"><b>${esc(nomeMel(id))}</b>${gratis ? `<em class="mel-gratis">${t("Grátis · {civ}", { civ: S.civ })}</em>` : ""}<small>${efeito}</small></span></button>`;
      }).join("")}</div></div>`).join("");
  }

  function desenhar() {
    $("#calc-civ-bt").innerHTML = `${escudo(S.civ)}<span>${S.civ}</span><i>▾</i>`;
    raiz.querySelectorAll("#calc-civ-lista [data-civ]").forEach((b) => b.setAttribute("aria-selected", b.dataset.civ === S.civ));
    raiz.querySelectorAll("#calc-eras .per").forEach((b) => b.classList.toggle("ativo", +b.dataset.era === S.era));
    $("#calc-fonte").value = S.fonte;
    const atual = conta(), tx = atual.tx, soma = { f: 0, w: 0, g: 0, s: 0 };
    desenharMel(atual);
    $("#calc-lista").innerHTML = !S.lista.length ? `<p class="cu-vazio">${t("Nada ainda. Toque numa unidade embaixo pra começar.")}</p>` : S.lista.map((it, i) => {
      const u = real(it.u, it.p), base = C.unidades[it.u], ok = temNaCiv(it.u, it.p), bon = etiquetas(u.m);
      const parte = RES.filter(([k]) => u[k]).map(([k, , ic]) => {
        const v = (u[k] / (tx[k] * u.tt)) * it.q;
        if (ok) soma[k] += v;
        return `<span class="cu-ald">${icAld}<b>${Math.ceil(v - 1e-9)}</b> ${NA[k]}</span>`;
      }).join("");
      const custo = RES.filter(([k]) => u[k]).map(([k, , ic, nome]) => `<span class="cu-val">${ic}${u[k] !== base[k] ? `<s>${base[k]}</s>` : ""}<b>${u[k]}</b> ${minus(nome)}</span>`).join("");
      return `<div class="calc-unid${ok ? "" : " fora"}">
        <div class="cu-top">${icU(it.u)}<div class="cu-nome"><b>${esc(u.n)}</b><small>${icB(it.p)} ${esc(it.p)}</small></div><button class="cu-x" data-i="${i}" aria-label="${esc(t("Remover"))}">×</button></div>
        <div class="cu-linha"><span class="cu-rot">${t("Custo")}</span><div class="cu-vals">${custo}</div></div>
        <div class="cu-linha"><span class="cu-rot">${t("Produção")}</span><div class="cu-vals"><span class="cu-val"><i class="cu-relogio">⏱</i>${u.tt !== base.tt ? `<s>${base.tt}</s>` : ""}<b>${u.tt.toLocaleString(window.LOCALE || "pt-BR", { maximumFractionDigits: 1 })}</b> ${t("segundos cada")}</span></div></div>
        ${bon.length ? `<div class="cu-bonus">${escudo(S.civ)}<span>${t("Bônus dos {civ}", { civ: S.civ })}: <b>${bon.join(" · ")}</b></span></div>` : ""}
        <div class="cu-linha cu-meta"><span class="cu-rot">${t("Aldeões pra produzir sem parar")}</span>
          ${ok ? `<div class="cu-vals">${parte}</div>` : `<div class="cu-vals">${t("Essa civ não tem nessa era")}</div>`}</div>
        <div class="ct"><button data-i="${i}" data-d="-1">−</button><span>${t("{n} prédio(s)", { n: it.q })}</span><button data-i="${i}" data-d="1">+</button></div>
      </div>`;
    }).join("") || `<p class="nota">${t("Adicione uma unidade pra ver a conta.")}</p>`;
    const tot = atual.tot;
    $("#calc-res").innerHTML = RES.map(([k, , ic, nome]) => `<div class="calc-r"><small>${ic} ${nome}</small><b>${Math.ceil(soma[k] - 1e-9)}</b><span>${t("{x} por aldeão/min", { x: nf(tx[k] * 60) })}</span></div>`).join("")
      + `<div class="calc-tot">${t("Total: <b>{n} aldeões</b> trabalhando só pra isso", { n: tot })}</div>`;
    salvar();
  }

  const lista = $("#calc-civ-lista"), bt = $("#calc-civ-bt");
  const abrir = (sim) => { lista.hidden = !sim; bt.setAttribute("aria-expanded", sim); if (sim) lista.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" }); };
  bt.addEventListener("click", () => abrir(lista.hidden));
  lista.addEventListener("click", (e) => { const b = e.target.closest("[data-civ]"); if (!b) return; S.civ = b.dataset.civ; abrir(false); opcoesUnid(); desenhar(); });
  document.addEventListener("click", (e) => { if (!e.target.closest(".calc-civ")) abrir(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") abrir(false); });
  $("#calc-eras").addEventListener("click", (e) => {
    const b = e.target.closest(".per"); if (!b) return;
    S.era = +b.dataset.era; opcoesUnid(); desenhar();
  });
  $("#calc-fonte").addEventListener("change", (e) => { S.fonte = e.target.value; desenhar(); });
  $("#calc-mel").addEventListener("click", (e) => { const b = e.target.closest(".mel"); if (!b || b.disabled) return; S.on = alternar(+b.dataset.id); desenhar(); });
  $("#calc-unid").addEventListener("click", (e) => {
    const b = e.target.closest(".cu-add"); if (!b) return;
    const uid = +b.dataset.u, p = b.dataset.p;
    const ja = S.lista.find((x) => x.u === uid && x.p === p);
    if (ja) ja.q++; else S.lista.push({ u: uid, p, q: 1 });
    desenhar();
  });
  $("#calc-lista").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const i = +b.dataset.i;
    if (b.classList.contains("cu-x")) S.lista.splice(i, 1);
    else { S.lista[i].q += +b.dataset.d; if (S.lista[i].q < 1) S.lista.splice(i, 1); }
    desenhar();
  });
  opcoesUnid(); desenhar();
})();
