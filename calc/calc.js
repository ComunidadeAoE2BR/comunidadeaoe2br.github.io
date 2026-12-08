// Calculadora de aldeões: quantos aldeões em cada recurso pra produzir sem parar.
// Conta da AoE2 DE Tools (Survivalist): aldeões = custo ÷ (taxa de coleta × tempo de treino) × prédios.
// Dados em calc/dados.js (gerado por calc/gerar_dados.py).
(function () {
  const C = window.CALC, raiz = document.getElementById("calc");
  if (!C || !raiz) return;
  const t = window.t || ((s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v && k in v ? v[k] : "")));
  const ERAS = [[1, "Dark"], [2, "Feudal"], [3, "Castle"], [4, "Imperial"]];
  const SEM = t("sem melhoria");
  const NIVEIS = {
    farm: [["farmer", SEM], ["farm heavy plow", "Heavy Plow"], ["wheelbarrow", "Wheelbarrow"], ["wheelbarrow heavy plow", "Wheelbarrow + Heavy Plow"], ["hand cart", "Hand Cart + Heavy Plow"]],
    wood: [["lumberjack", SEM], ["double-bit axe", "Double-Bit Axe"], ["bow saw", "Bow Saw"], ["two-man saw", "Two-Man Saw"]],
    gold: [["gold miner", SEM], ["gold mining", "Gold Mining"], ["gold shaft mining", "Gold Shaft Mining"]],
    stone: [["stone miner", SEM], ["stone mining", "Stone Mining"], ["stone shaft mining", "Stone Shaft Mining"]],
  };
  // padrão de cada era: o que um jogador normal já pesquisou
  const PADRAO = { 1: [0, 0, 0, 0], 2: [3, 1, 1, 1], 3: [4, 2, 2, 2], 4: [4, 3, 2, 2] };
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

  let S = { civ: "Franks", era: 2, fonte: "farm", niv: PADRAO[2].slice(), lista: [] };
  try { const g = JSON.parse(localStorage.getItem("calc") || "null"); if (g && C.civs[g.civ]) S = Object.assign(S, g); } catch {}
  const salvar = () => { try { localStorage.setItem("calc", JSON.stringify(S)); } catch {} };

  const daCiv = () => C.civs[S.civ].filter(([, e]) => e <= S.era);
  const temNaCiv = (uid, p) => C.civs[S.civ].some(([u, e, b]) => u === uid && b === p && e <= S.era);
  if (!S.lista.length) {
    const ach = (n) => daCiv().find(([u]) => C.unidades[u].n === n);
    [["Villager", 1], ["Archer", 2]].forEach(([n, q]) => { const x = ach(n); if (x) S.lista.push({ u: x[0], p: x[2], q }); });
  }

  function taxa(chave, grupo) {
    const base = C.taxas[grupo][chave], b = (C.bonus[S.civ] || {})[chave];
    if (b >= 1) return b / 60;           // taxa fixa por minuto (fazenda de Aztecs, Slavs...)
    return b ? base * (1 + b) : base;    // bônus em %
  }
  function taxas() {
    const comida = S.fonte === "farm" ? taxa(NIVEIS.farm[S.niv[0]][0], "food") : taxa(S.fonte, "food");
    return { f: comida, w: taxa(NIVEIS.wood[S.niv[1]][0], "wood"), g: taxa(NIVEIS.gold[S.niv[2]][0], "gold"), s: taxa(NIVEIS.stone[S.niv[3]][0], "stone") };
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
        <div class="calc-niveis">
          <label><span>${ri("food")} ${t("Comida de")}</span><select id="calc-fonte">${FONTES.map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label>
          <label id="calc-farm-l"><span>${ri("food")} ${t("Fazenda")}</span><select data-i="0">${NIVEIS.farm.map(([, n], i) => `<option value="${i}">${n}</option>`).join("")}</select></label>
          <label><span>${ri("wood")} ${t("Madeira")}</span><select data-i="1">${NIVEIS.wood.map(([, n], i) => `<option value="${i}">${n}</option>`).join("")}</select></label>
          <label><span>${ri("gold")} ${t("Ouro")}</span><select data-i="2">${NIVEIS.gold.map(([, n], i) => `<option value="${i}">${n}</option>`).join("")}</select></label>
          <label><span>${ri("stone")} ${t("Pedra")}</span><select data-i="3">${NIVEIS.stone.map(([, n], i) => `<option value="${i}">${n}</option>`).join("")}</select></label>
        </div>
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
      <p class="nota calc-aviso">${t("Custo e tempo de treino padrão, sem desconto de civ ou tecnologia (Conscription, Britons, Huns...). O bônus da civ entra só na coleta.")}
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

  function desenhar() {
    $("#calc-civ-bt").innerHTML = `${escudo(S.civ)}<span>${S.civ}</span><i>▾</i>`;
    raiz.querySelectorAll("#calc-civ-lista [data-civ]").forEach((b) => b.setAttribute("aria-selected", b.dataset.civ === S.civ));
    raiz.querySelectorAll("#calc-eras .per").forEach((b) => b.classList.toggle("ativo", +b.dataset.era === S.era));
    $("#calc-fonte").value = S.fonte;
    $("#calc-farm-l").hidden = S.fonte !== "farm";
    raiz.querySelectorAll(".calc-niveis select[data-i]").forEach((s) => (s.value = S.niv[+s.dataset.i]));
    const tx = taxas(), soma = { f: 0, w: 0, g: 0, s: 0 };
    $("#calc-lista").innerHTML = S.lista.map((it, i) => {
      const u = C.unidades[it.u], ok = temNaCiv(it.u, it.p);
      const parte = RES.filter(([k]) => u[k]).map(([k, , ic]) => {
        const v = (u[k] / (tx[k] * u.tt)) * it.q;
        if (ok) soma[k] += v;
        return `<span>${ic} ${nf(v)}</span>`;
      }).join("");
      const custo = RES.filter(([k]) => u[k]).map(([k, , ic]) => `${ic} ${u[k]}`).join(" ");
      return `<div class="calc-unid${ok ? "" : " fora"}">
        <div class="cu-top">${icU(it.u)}<div class="cu-nome"><b>${esc(u.n)}</b><small>${icB(it.p)} ${esc(it.p)}</small></div><button class="cu-x" data-i="${i}" aria-label="${esc(t("Remover"))}">×</button></div>
        <small class="cu-custo">${custo} · ${u.tt} s</small>
        ${ok ? `<div class="cu-parte">${parte}</div>` : `<div class="cu-parte">${t("Essa civ não tem nessa era")}</div>`}
        <div class="ct"><button data-i="${i}" data-d="-1">−</button><span>${t("{n} prédio(s)", { n: it.q })}</span><button data-i="${i}" data-d="1">+</button></div>
      </div>`;
    }).join("") || `<p class="nota">${t("Adicione uma unidade pra ver a conta.")}</p>`;
    const tot = RES.reduce((a, [k]) => a + Math.ceil(soma[k] - 1e-9), 0);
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
    S.era = +b.dataset.era; S.niv = PADRAO[S.era].slice(); opcoesUnid(); desenhar();
  });
  $("#calc-fonte").addEventListener("change", (e) => { S.fonte = e.target.value; desenhar(); });
  raiz.querySelectorAll(".calc-niveis select[data-i]").forEach((s) => s.addEventListener("change", () => { S.niv[+s.dataset.i] = +s.value; desenhar(); }));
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
