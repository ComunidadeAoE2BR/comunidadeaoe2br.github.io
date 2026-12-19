// Simulador de batalha: duas armadas, era, civ, melhorias. Dois modelos de tela pra escolher (?modelo=a | b):
//  A "Arena": botão Lutar, 10 lutas, replay animado da luta típica.
//  B "Duelo": resultado na hora a cada mudança, barra de força, números do 1 contra 1.
(function () {
  const B = window.BATALHA, M = window.MOTOR, raiz = document.getElementById("batalha");
  if (!B || !M || !raiz) return;
  const t = window.t || ((s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v && k in v ? v[k] : "")));
  const MODELO = (new URLSearchParams(location.search).get("modelo") || "a").toLowerCase() === "b" ? "b" : "a";
  document.body.dataset.modelo = MODELO;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ERAS = [[1, "Dark"], [2, "Feudal"], [3, "Castle"], [4, "Imperial"]];
  const COR = ["#4b8df8", "#ef5350"], NOME_LADO = [t("Exército azul"), t("Exército vermelho")];
  const icU = (u, cls = "iu") => `<img class="${cls}" src="calc/img/u/${u}.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`;
  const ri = (k) => `<img class="ri" src="calc/img/r/${k}.webp" alt="">`;
  const RES = [["f", "food"], ["w", "wood"], ["g", "gold"], ["s", "stone"]];
  const civsOrd = Object.keys(B.civs).filter((c) => c !== "_").sort();
  const escudo = (c) => c === "_" ? `<span class="esc esc-vazio">⚔</span>` : `<a href="civ.html?c=${c.toLowerCase()}" title="${t("Sobre a civilização")}"><img class="esc" src="img/civs/${c.toLowerCase()}.webp" alt=""></a>`;
  const nomeCiv = (c) => c === "_" ? t("Sem civ") : c;

  let S = { era: 3, ex: [{ civ: "_", itens: [{ uid: 38, n: 10 }], off: [] }, { civ: "_", itens: [{ uid: 358, n: 10 }], off: [] }] };
  try { const g = JSON.parse(localStorage.getItem("batalha") || "null"); if (g && g.ex) S = g; } catch {}
  const salvar = () => { try { localStorage.setItem("batalha", JSON.stringify(S)); } catch {} };
  // batalha.html?u=<id>[&c=<civ>] (vem da página da unidade): essa unidade no exército A
  {
    const q = new URLSearchParams(location.search), u = q.get("u");
    if (u && B.unidades[u]) {
      const c = Object.keys(B.civs).find((k) => k.toLowerCase() === (q.get("c") || "").toLowerCase());
      const tem = (k) => B.civs[k].u.some(([x]) => x === +u);
      const civ = c && tem(c) ? c : tem("_") ? "_" : Object.keys(B.civs).find(tem);
      const e = (B.civs[civ].u.find(([x]) => x === +u) || [0, 4])[1];
      S.ex[0] = { civ, itens: [{ uid: +u, n: 10 }], off: [] };
      S.era = Math.max(S.era, e);
    }
  }

  const disponiveis = (civ) => B.civs[civ].u.filter(([, e]) => e <= S.era).map(([u]) => u);
  // melhorias que valem pra esse exército (civ tem, era alcança, alguma unidade usa), na ordem do jogo:
  // Blacksmith (ataque, armaduras), University, Stable, Barracks, Archery Range
  const ORDEM = [67, 68, 75, 199, 200, 201, 74, 76, 77, 81, 82, 80, 211, 212, 219, 47, 377, 435, 39, 215, 875, 437, 436, 1452, 22, 213, 249];
  function todasDo(ex) {
    const ids = new Set();
    for (const it of ex.itens) for (const id of B.unidades[it.uid].mel) { const e = (B.civs[ex.civ].t || {})[id]; if (e && e <= S.era) ids.add(+id); }
    const un = Object.keys(B.ut).map(Number).filter((id) => { const x = B.ut[id]; return x.c === ex.civ && x.e <= S.era && ex.itens.some((it) => x.q[it.uid]); });
    return [...ORDEM.filter((id) => ids.has(id)), ...un];
  }
  // na lista aparecem só as da era escolhida e as tecnologias únicas; as outras das eras anteriores entram sempre.
  // as opcionais (relíquias dos Lithuanians) começam desligadas: ficam em ex.sim
  const ligada = (ex, id) => (B.ut[id] || {}).pd ? (ex.sim || []).includes(id) : !ex.off.includes(id);
  const eraDa = (ex, id) => (B.civs[ex.civ].t || {})[id];
  const melhoriasDo = (ex) => todasDo(ex).filter((id) => B.ut[id] || eraDa(ex, id) === S.era);
  const ligadas = (ex) => new Set(todasDo(ex).filter((id) => (!B.ut[id] && eraDa(ex, id) < S.era) || ligada(ex, id)));
  const nomeMel = (id) => { const m = B.melh[id] || B.ut[id]; return id === 702 ? t("4 relíquias (+4 de ataque)") : (m.nl || {})[window.LANG || "pt"] || m.n; };
  function exercito(ex) { const on = ligadas(ex); return ex.itens.map((it) => ({ s: M.stats(it.uid, ex.civ, S.era, on), n: it.n })); }
  function custo(ex) { const c = { f: 0, w: 0, g: 0, s: 0 }; for (const { s, n } of exercito(ex)) for (const k in c) c[k] += s.custo[k] * n; return c; }
  const total = (c) => c.f + c.w + c.g + c.s;
  const custoHtml = (c) => RES.filter(([k]) => c[k]).map(([k, i]) => `<span class="bt-r">${ri(i)}${c[k].toLocaleString("pt-BR")}</span>`).join("") || "<span class='bt-r'>0</span>";
  // a civ não tem mais a unidade nessa era: troca por uma que tenha
  function ajeitar() {
    for (const ex of S.ex) {
      if (!B.civs[ex.civ]) ex.civ = "_";
      const ok = new Set(disponiveis(ex.civ));
      // voltou pra uma era que tem o exército de antes: ele volta
      if (ex.antes && ex.antes.civ === ex.civ && ex.antes.itens.every((it) => ok.has(it.uid))) { ex.itens = ex.antes.itens; delete ex.antes; }
      if (ex.itens.some((it) => !ok.has(it.uid))) {
        if (!ex.antes) ex.antes = { civ: ex.civ, itens: JSON.parse(JSON.stringify(ex.itens)) };
        ex.itens = ex.itens.filter((it) => ok.has(it.uid));
        if (!ex.itens.length) ex.itens = [{ uid: [...ok][0], n: 10 }];
      }
    }
  }

  // ---------------------------------------------------------------- desenho da tela
  function cartaExercito(ex, lado) {
    const mel = melhoriasDo(ex), on = mel.filter((id) => ligada(ex, id)).length;
    const c = custo(ex);
    return `<div class="bt-ex" data-lado="${lado}" style="--cor:${COR[lado]}">
      <h3><span class="bt-ponto"></span>${NOME_LADO[lado]}</h3>
      <label class="bt-civ">${escudo(ex.civ)}<select data-acao="civ" aria-label="${t("Civilização")}">
        <option value="_" ${ex.civ === "_" ? "selected" : ""}>${t("Sem civ (todas as melhorias, sem bônus)")}</option>
        ${civsOrd.map((c) => `<option value="${c}" ${c === ex.civ ? "selected" : ""}>${c}</option>`).join("")}</select></label>
      ${ex.itens.map((it, k) => `<div class="bt-item">
        <button class="bt-unid" type="button" data-acao="trocar" data-k="${k}">${icU(it.uid)}<span><b>${esc(B.unidades[it.uid].n)}</b><small>${t("trocar unidade")}</small></span></button>
        <div class="bt-qtd"><button type="button" data-acao="menos" data-k="${k}" aria-label="${t("Uma a menos")}">−</button>
          <input type="number" min="1" max="60" value="${it.n}" data-acao="qtd" data-k="${k}" aria-label="${t("Quantidade")}">
          <button type="button" data-acao="mais" data-k="${k}" aria-label="${t("Uma a mais")}">+</button></div>
        ${ex.itens.length > 1 ? `<button class="bt-tira" type="button" data-acao="tirar" data-k="${k}" aria-label="${t("Tirar")}">×</button>` : ""}
      </div>`).join("")}
      <div class="bt-acoes">${ex.itens.length < 4 ? `<button class="btn btn-linha" type="button" data-acao="add">+ ${t("Outra unidade")}</button>` : ""}
        <button class="btn btn-linha" type="button" data-acao="igualar" title="${t("Põe a quantidade que deixa o custo mais perto do outro exército")}">⚖ ${t("Igualar custo")}</button></div>
      <div class="bt-custo"><span>${t("Custo do exército")}</span>${custoHtml(c)}</div>
      <details class="bt-mel"><summary>${t("Melhorias")} <b>${on} ${t("de")} ${mel.length}</b></summary>
        <div class="bt-mel-lista">${mel.map((id) => `<label class="${ligada(ex, id) ? "on" : ""}"><input type="checkbox" data-acao="mel" data-id="${id}" ${ligada(ex, id) ? "checked" : ""}>${B.ut[id] ? "★ " : ""}${esc(nomeMel(id))}</label>`).join("") || `<small>${t("Nenhuma melhoria nessa era.")}</small>`}</div>
        ${mel.some((id) => B.ut[id]) ? `<small class="bt-mel-nota">${t("★ só essa civilização tem")}</small>` : ""}
        ${S.era > 1 && todasDo(ex).length > mel.length ? `<small class="bt-mel-nota">${t("As melhorias das eras anteriores já entram.")}</small>` : ""}
      </details>
    </div>`;
  }

  function desenhar() {
    ajeitar(); salvar();
    raiz.innerHTML = `
      <div class="bt-eras" role="radiogroup" aria-label="${t("Era")}">${ERAS.map(([e, n]) => `<button type="button" role="radio" aria-checked="${S.era === e}" class="${S.era === e ? "ativo" : ""}" data-era="${e}">${n}</button>`).join("")}</div>
      <p class="nota bt-nota-era">${t("Os dois exércitos entram com as melhorias de combate dessa era (Blacksmith, Barracks, Stable, Archery Range, University). Dá pra desligar cada uma.")}</p>
      <div class="bt-frente">${cartaExercito(S.ex[0], 0)}<div class="bt-vs"><span>VS</span></div>${cartaExercito(S.ex[1], 1)}</div>
      ${MODELO === "a" ? `<div class="bt-lutar"><button class="btn btn-ouro btn-grande" type="button" data-acao="lutar">⚔ ${t("Lutar")}</button></div>` : ""}
      <div id="bt-res" class="bt-res" aria-live="polite"></div>`;
    if (MODELO === "b") agendar();
    else if (ultimo) mostrarA(ultimo);
  }

  // ---------------------------------------------------------------- escolher unidade
  function escolher(lado, k) {
    const ex = S.ex[lado], ok = disponiveis(ex.civ);
    const porPredio = {};
    for (const u of ok) (porPredio[B.unidades[u].b] ||= []).push(u);
    const dlg = document.createElement("div");
    dlg.className = "bt-modal";
    dlg.innerHTML = `<div class="bt-caixa" role="dialog" aria-modal="true" aria-label="${t("Escolher unidade")}">
      <div class="bt-caixa-topo"><input type="search" placeholder="${t("Procurar unidade")}" aria-label="${t("Procurar unidade")}"><button type="button" class="bt-fechar" aria-label="${t("Fechar")}">×</button></div>
      <div class="bt-grade">${Object.entries(porPredio).map(([p, us]) => `<div class="bt-grupo"><h4>${esc(p)}</h4><div>${us.map((u) => `<button type="button" data-u="${u}" data-nome="${esc(B.unidades[u].n.toLowerCase())}">${icU(u)}<span>${esc(B.unidades[u].n)}</span></button>`).join("")}</div></div>`).join("")}</div></div>`;
    document.body.appendChild(dlg);
    const fechar = () => dlg.remove();
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest(".bt-fechar")) return fechar();
      const b = e.target.closest("[data-u]"); if (!b) return;
      const uid = +b.dataset.u;
      if (k === -1) ex.itens.push({ uid, n: 5 }); else ex.itens[k].uid = uid;
      fechar(); desenhar();
    });
    const busca = dlg.querySelector("input");
    busca.addEventListener("input", () => { const q = busca.value.trim().toLowerCase(); dlg.querySelectorAll("[data-u]").forEach((b) => (b.hidden = q && !b.dataset.nome.includes(q))); dlg.querySelectorAll(".bt-grupo").forEach((g) => (g.hidden = ![...g.querySelectorAll("[data-u]")].some((b) => !b.hidden))); });
    document.addEventListener("keydown", function f(e) { if (e.key === "Escape") { fechar(); document.removeEventListener("keydown", f); } });
    busca.focus();
  }

  raiz.addEventListener("click", (e) => {
    const era = e.target.closest("[data-era]"); if (era) { S.era = +era.dataset.era; return desenhar(); }
    const b = e.target.closest("[data-acao]"); if (!b || b.tagName === "SELECT" || b.type === "checkbox" || b.type === "number") return;
    const card = b.closest(".bt-ex"), lado = card ? +card.dataset.lado : -1, ex = S.ex[lado], k = +b.dataset.k;
    const a = b.dataset.acao;
    if (a === "lutar") return lutarA();
    if (ex && a !== "igualar") delete ex.antes;
    if (a === "trocar") return escolher(lado, k);
    if (a === "add") return escolher(lado, -1);
    if (a === "menos") ex.itens[k].n = Math.max(1, ex.itens[k].n - 1);
    if (a === "mais") ex.itens[k].n = Math.min(60, ex.itens[k].n + 1);
    if (a === "tirar") ex.itens.splice(k, 1);
    if (a === "igualar") igualar(lado);
    desenhar();
  });
  raiz.addEventListener("change", (e) => {
    const el = e.target, card = el.closest(".bt-ex"); if (!card) return;
    const ex = S.ex[+card.dataset.lado];
    if (el.dataset.acao === "civ") ex.civ = el.value;
    if (el.dataset.acao === "qtd") ex.itens[+el.dataset.k].n = Math.max(1, Math.min(60, Math.round(+el.value || 1)));
    if (el.dataset.acao === "mel") { const id = +el.dataset.id; if ((B.ut[id] || {}).pd) ex.sim = el.checked ? [id] : []; else ex.off = el.checked ? ex.off.filter((x) => x !== id) : [...ex.off, id]; }
    desenhar();
  });
  // igualar: muda a quantidade da 1ª unidade deste lado pra chegar mais perto do custo do outro
  function igualar(lado) {
    const alvo = total(custo(S.ex[1 - lado])), ex = S.ex[lado];
    let melhor = 1, dif = 1e9;
    for (let n = 1; n <= 60; n++) { ex.itens[0].n = n; const d = Math.abs(total(custo(ex)) - alvo); if (d < dif) { dif = d; melhor = n; } }
    ex.itens[0].n = melhor;
  }

  // ---------------------------------------------------------------- resultado
  let ultimo = null, timer = null, anim = null;
  const nomeEx = (lado) => S.ex[lado].itens.map((it) => `${it.n} × ${B.unidades[it.uid].n}`).join(" + ");
  function veredito(r) {
    const [a, b] = r.vit, n = r.runs.length;
    if (a >= 9 || b >= 9) return { lado: a > b ? 0 : 1, txt: t("Vitória clara: {e}", { e: nomeEx(a > b ? 0 : 1) }) };
    if (a >= 6 || b >= 6) return { lado: a > b ? 0 : 1, txt: t("Vantagem: {e}", { e: nomeEx(a > b ? 0 : 1) }) };
    return { lado: -1, txt: t("Luta equilibrada: cada lado ganhou algumas") };
  }
  function grafico(serie, hpMax) {
    const W = 600, H = 150, n = Math.max(serie[0].length, serie[1].length, 2);
    const linha = (s, l) => s.map((v, i) => `${(i / (n - 1) * W).toFixed(1)},${(H - v / hpMax[l] * (H - 8) - 4).toFixed(1)}`).join(" ");
    return `<svg class="bt-graf" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${t("Vida dos dois exércitos, segundo a segundo")}">
      <line x1="0" y1="${H - 4}" x2="${W}" y2="${H - 4}" class="eixo"/>
      ${[0, 1].map((l) => `<polyline points="${linha(serie[l], l)}" fill="none" stroke="${COR[l]}" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`).join("")}</svg>
      <div class="bt-graf-leg"><span>0 s</span><span>${n - 1} s</span></div>`;
  }
  function tabela(run) {
    const L = run.res;
    const pct = (l) => Math.round(L[l].hp / L[l].hpMax * 100);
    return `<table class="tabela bt-tab"><thead><tr><th></th><th style="color:${COR[0]}">${esc(nomeEx(0))}</th><th style="color:${COR[1]}">${esc(nomeEx(1))}</th></tr></thead><tbody>
      <tr><td>${t("Sobreviventes")}</td><td>${L[0].vivos} / ${L[0].total}</td><td>${L[1].vivos} / ${L[1].total}</td></tr>
      <tr><td>${t("Vida que sobrou")}</td><td>${L[0].hp.toLocaleString("pt-BR")} <small>(${pct(0)}%)</small></td><td>${L[1].hp.toLocaleString("pt-BR")} <small>(${pct(1)}%)</small></td></tr>
      <tr><td>${t("Perdas")}</td><td>${custoHtml(L[0].perdas)}</td><td>${custoHtml(L[1].perdas)}</td></tr>
      <tr><td>${t("Duração da luta (com a aproximação)")}</td><td colspan="2">${run.tempo} s</td></tr></tbody></table>`;
  }
  function duelos() {
    const A = exercito(S.ex[0]), C = exercito(S.ex[1]), a = A[0].s, b = C[0].s, ga = M.grupo(A, a), gb = M.grupo(C, b);
    const da = M.duelo(a, b, ga, gb), db = M.duelo(b, a, gb, ga);
    const f = (x) => x.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
    // o que o grupo está dando (Monaspa, Shield Wall, Centurion...), contado com todo mundo vivo
    const doGrupo = (g, n) => {
      const l = [g.mais && t("+{n} de ataque", { n: g.mais }), g.am && t("+{n} de armadura", { n: g.am }), g.hp && t("+{n}% de vida", { n: f(g.hp * 100) }),
        g.cad && t("ataca {n}% mais rápido", { n: Math.round((1 / (1 - g.cad) - 1) * 100) }), g.vel && t("anda {n}% mais rápido", { n: Math.round(g.vel * 100) }), g.cura && t("cura {n} de vida por minuto", { n: g.cura })].filter(Boolean);
      return l.length ? `<span class="bt-grupo-bonus">${t("Bônus do grupo no começo da luta")}: <b>${l.join(" · ")}</b></span>` : "";
    };
    const linha = (s, d, o, l, g) => `<div class="bt-du" style="--cor:${COR[l]}">${icU(s.uid)}<div><b>${esc(s.n)}</b>
      ${doGrupo(g)}
      <span>${t("{d} de dano por golpe no {o}", { d: f(d.dano), o: esc(o.n) })}${d.bonus ? ` <em class="bt-bonus">${t("{b} é dano bônus", { b: f(d.bonus) })}</em>` : ""}</span>
      ${d.carga ? `<span>${t("{d} de dano no primeiro golpe (carga)", { d: f(d.carga) })}</span>` : ""}
      <span>${d.sacrificio ? t("{g} unidades pra derrubar um (cada uma explode)", { g: d.golpes }) : t("{g} golpes pra derrubar um ({s} s)", { g: d.golpes, s: f(d.tempo) })}${d.duasVidas ? " " + t("contando a cavalo e a pé") : ""}</span>
      <span class="miudo">${t("Vida {hp} · ataque a cada {r} s · alcance {a}", { hp: Math.round(s.hp * (1 + g.hp)), r: f(s.rel * (1 - g.cad)), a: f(s.rng) })}</span></div></div>`;
    return `<div class="bt-duelos"><h4>${t("Um contra um")}</h4>${linha(a, da, b, 0, ga)}${linha(b, db, a, 1, gb)}</div>`;
  }
  const lutarAgora = () => M.simular(S.ex.map(exercito));

  // modelo A: botão, 10 lutas, replay animado
  function lutarA() {
    const box = document.getElementById("bt-res");
    box.innerHTML = `<p class="nota">${t("Lutando 10 vezes…")}</p>`;
    setTimeout(() => { ultimo = lutarAgora(); mostrarA(ultimo, ultimo.tipica); box.scrollIntoView({ behavior: "smooth", block: "start" }); }, 30);
  }
  function mostrarA(r, qual = r.tipica) {
    const v = veredito(r), run = r.runs[qual];
    document.getElementById("bt-res").innerHTML = `
      <div class="bt-ver" style="--cor:${v.lado < 0 ? "var(--ouro)" : COR[v.lado]}"><b>${esc(v.txt)}</b><span>${t("Azul ganhou {a} · Vermelho ganhou {b} (de 10)", { a: r.vit[0], b: r.vit[1] })}</span></div>
      <div class="bt-runs">${r.runs.map((x, i) => `<button type="button" class="${i === qual ? "ativo" : ""}" data-run="${i}" style="--cor:${x.venc < 0 ? "#888" : COR[x.venc]}">${i + 1}</button>`).join("")}<small>${t("Toca numa luta pra assistir. A marcada é a típica (a do meio).")}</small></div>
      <div class="bt-arena"><canvas width="900" height="460"></canvas>
        <div class="bt-play"><button type="button" data-play aria-label="${t("Pausar")}">❚❚</button><input type="range" min="0" max="${run.quadros.length - 1}" value="0" aria-label="${t("Tempo")}"><span class="bt-tempo">0 s</span>
        ${[0.5, 1, 2, 4].map((x) => `<button type="button" data-vel="${x}" class="${x === 1 ? "ativo" : ""}">×${x}</button>`).join("")}</div></div>
      <div class="bt-res-grade"><div>${tabela(run)}<h4>${t("Vida dos dois exércitos, segundo a segundo")}</h4>${grafico(run.serie, [run.res[0].hpMax, run.res[1].hpMax])}</div>${duelos()}</div>
      ${aviso()}`;
    const box = document.getElementById("bt-res");
    box.querySelectorAll("[data-run]").forEach((b) => (b.onclick = () => mostrarA(r, +b.dataset.run)));
    replay(box.querySelector(".bt-arena"), run);
  }

  // modelo B: resultado na hora
  function agendar() { clearTimeout(timer); timer = setTimeout(mostrarB, 120); }
  function mostrarB() {
    const r = lutarAgora(), v = veredito(r), run = r.runs[r.tipica], pa = r.vit[0] * 10;
    document.getElementById("bt-res").innerHTML = `
      <div class="bt-forca"><div class="bt-forca-barra"><i style="width:${pa}%;background:${COR[0]}"></i><i style="width:${r.vit[1] * 10}%;background:${COR[1]}"></i></div>
        <div class="bt-forca-txt"><span style="color:${COR[0]}">${t("Azul vence {n} de 10", { n: r.vit[0] })}</span><b>${esc(v.txt)}</b><span style="color:${COR[1]}">${t("Vermelho vence {n} de 10", { n: r.vit[1] })}</span></div></div>
      <div class="bt-res-grade">${duelos()}<div><h4>${t("A luta típica")}</h4>${tabela(run)}<h4>${t("Vida dos dois exércitos, segundo a segundo")}</h4>${grafico(run.serie, [run.res[0].hpMax, run.res[1].hpMax])}</div></div>
      ${aviso()}`;
  }
  const aviso = () => `<details class="bt-aviso"><summary>${t("O que o simulador não mostra")}</summary>
    <p>${t("Os dois exércitos andam um contra o outro em campo plano, sem micro, a 10 tiles de distância. Cada luta acaba em 3 minutos. São 10 lutas com começos um pouco diferentes; a típica é a do meio.")}</p>
    <p>${t("Entram: stats do jogo, melhorias, tecnologias únicas, bônus de combate das civs e descontos de custo. Entram também os efeitos especiais: o Konnik que segue a pé, dano em área, ataque de carga, flechas extras, ataque que ignora armadura, bônus de grupo (Monaspa, Shield Wall, Centurion, heróis) e os outros das unidades únicas. O bônus de grupo cai quando a tropa vai morrendo.")}</p>
    <p>${t("Ninguém micra: os dois lados atacam direto, e quem atira fica parado atirando, sem hit and run. Não entram: elevação, conversão de monge, fogo no chão do Mounted Trebuchet e troca de modo (Ratha, War Chariot, Jian Swordsman). Unidade com alcance mínimo atira mesmo de perto, e flecha que erra não acerta outra unidade.")}</p>
    <p class="miudo">${esc(B.fonte)} ${t("Motor próprio do site.")}</p></details>`;

  // ---------------------------------------------------------------- replay no canvas
  const imgs = {};
  const img = (u) => imgs[u] || (imgs[u] = Object.assign(new Image(), { src: `calc/img/u/${u}.webp` }));
  function replay(el, run) {
    if (anim) cancelAnimationFrame(anim);
    const cv = el.querySelector("canvas"), cx = cv.getContext("2d"), barra = el.querySelector("input[type=range]"), tempo = el.querySelector(".bt-tempo");
    const Q = run.quadros, U = run.unidades;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const q of Q) for (const [x, y] of q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const pad = 1.5; x0 -= pad; x1 += pad; y0 -= pad + 2; y1 += pad;  // espaço em cima pro placar
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = cv.clientWidth || 900, H = cv.clientHeight || 460;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const esc_ = Math.min(W / (x1 - x0), H / (y1 - y0));
    const ox = (W - (x1 - x0) * esc_) / 2, oy = (H - (y1 - y0) * esc_) / 2;
    const px = (x) => ox + (x - x0) * esc_, py = (y) => oy + (y - y0) * esc_;
    U.forEach((u) => { img(u.uid); if (u.era) img(u.era.uid); });
    // Konnik: montado até cair, no chão por 3 s, depois a pé
    const forma = (u, tt) => u.era && (u.levantou == null || tt < u.levantou) ? u.era : u;
    const noChao = (u, tt) => u.caiu != null && tt >= u.caiu && (u.levantou == null || tt < u.levantou);
    let f = 0, vel = 1, tocando = true, ultimoT = performance.now();
    const T = run.tiros || [], D = run.danos || [];
    const golpesDe = U.map(() => []); for (const d of D) golpesDe[d[1]].push(d[0]);
    const ultimoGolpe = (i, tt) => { let g = -1; for (const x of golpesDe[i]) { if (x > tt) break; g = x; } return g; };
    function placar(q) {
      const n = [0, 0]; q.forEach(([, , hp], i) => { if (hp > 0) n[U[i].lado]++; });
      const tot = [0, 0]; U.forEach((u) => tot[u.lado]++);
      cx.font = "700 15px Inter, system-ui, sans-serif"; cx.textBaseline = "middle";
      const txt = [`${n[0]} / ${tot[0]}`, `${n[1]} / ${tot[1]}`], w = 74, h = 30, y = 12;
      [0, 1].forEach((l) => {
        const x = l ? W - w - 12 : 12;
        cx.fillStyle = "rgba(10,12,16,.72)"; cx.beginPath(); cx.roundRect(x, y, w, h, 15); cx.fill();
        cx.fillStyle = COR[l]; cx.beginPath(); cx.arc(x + 15, y + h / 2, 6, 0, 7); cx.fill();
        cx.fillStyle = "#fff"; cx.textAlign = "left"; cx.fillText(txt[l], x + 27, y + h / 2 + 1);
      });
    }
    function quadro() {
      const fi = Math.max(0, Math.min(Q.length - 1, Math.floor(f))), q = Q[fi], tt = f / 10;
      // posição suave entre dois quadros
      const q2 = Q[Math.min(Q.length - 1, fi + 1)], fr = Math.min(1, Math.max(0, f - fi));
      const pos = (i) => [q[i][0] + (q2[i][0] - q[i][0]) * fr, q[i][1] + (q2[i][1] - q[i][1]) * fr];
      cx.clearRect(0, 0, W, H);
      cx.fillStyle = "#1d2617"; cx.fillRect(0, 0, W, H);
      cx.strokeStyle = "rgba(255,255,255,.04)"; cx.lineWidth = 1;
      for (let gx = Math.ceil(x0); gx < x1; gx++) { cx.beginPath(); cx.moveTo(px(gx), 0); cx.lineTo(px(gx), H); cx.stroke(); }
      for (let gy = Math.ceil(y0); gy < y1; gy++) { cx.beginPath(); cx.moveTo(0, py(gy)); cx.lineTo(W, py(gy)); cx.stroke(); }
      // quem morreu há tempo: sombra no chão
      U.forEach((u, i) => { if (u.morreu == null || tt < u.morreu + 0.6) return; const [x, y] = q[i]; cx.fillStyle = "rgba(0,0,0,.3)"; cx.beginPath(); cx.ellipse(px(x), py(y), u.raio * esc_ * 0.9, u.raio * esc_ * 0.55, 0, 0, 7); cx.fill(); });
      U.forEach((u, i) => {
        const morto = u.morreu != null && tt >= u.morreu;
        if (morto && tt >= u.morreu + 0.6) return;
        const [x, y] = pos(i), hp = q[i][2], at = q[i][3];
        const fm = forma(u, tt), r = Math.max(5, fm.raio * esc_), X = px(x), Y = py(y);
        cx.save();
        const chao = noChao(u, tt); if (chao) cx.globalAlpha = 0.4;
        // morte: some aos poucos e afunda um pouco
        if (morto) { const k = (tt - u.morreu) / 0.6; cx.globalAlpha = 1 - k; cx.translate(X, Y); cx.scale(1 - k * 0.3, 1 - k * 0.3); cx.translate(-X, -Y); }
        cx.fillStyle = COR[u.lado]; cx.beginPath(); cx.arc(X, Y, r + 2, 0, 7); cx.fill();
        const im = imgs[fm.uid];
        if (im && im.complete && im.naturalWidth) { cx.save(); cx.beginPath(); cx.arc(X, Y, r, 0, 7); cx.clip(); cx.drawImage(im, X - r, Y - r, r * 2, r * 2); cx.restore(); }
        if (morto) { cx.fillStyle = "rgba(120,0,0,.45)"; cx.beginPath(); cx.arc(X, Y, r, 0, 7); cx.fill(); }
        // clarão de quem levou golpe agora
        const g = morto ? -1 : ultimoGolpe(i, tt);
        if (g >= 0 && tt - g < 0.18) { cx.fillStyle = `rgba(255,255,255,${0.55 * (1 - (tt - g) / 0.18)})`; cx.beginPath(); cx.arc(X, Y, r, 0, 7); cx.fill(); }
        if (at && !morto) { cx.strokeStyle = "rgba(255,240,200,.95)"; cx.lineWidth = 2; cx.beginPath(); cx.arc(X, Y, r + 4, 0, 7); cx.stroke(); }
        if (!morto && !chao) {
          cx.fillStyle = "rgba(0,0,0,.6)"; cx.fillRect(X - r, Y - r - 6, r * 2, 3);
          cx.fillStyle = hp > 0.5 ? "#7bd88f" : hp > 0.25 ? "#f2c14e" : "#ef5350"; cx.fillRect(X - r, Y - r - 6, r * 2 * hp, 3);
        }
        cx.restore();
      });
      // flechas no ar: um risco claro que sobe e desce no caminho
      cx.lineCap = "round";
      for (const [a, b, ax, ay, bx, by] of T) {
        if (tt < a || tt > b || b <= a) continue;
        const k = (tt - a) / (b - a), d = Math.hypot(bx - ax, by - ay), arco = Math.min(1.2, d * 0.12);
        const xa = ax + (bx - ax) * k, ya = ay + (by - ay) * k - Math.sin(Math.PI * k) * arco;
        const k2 = Math.max(0, k - 0.06), xb = ax + (bx - ax) * k2, yb = ay + (by - ay) * k2 - Math.sin(Math.PI * k2) * arco;
        cx.strokeStyle = "rgba(255,236,190,.95)"; cx.lineWidth = 2;
        cx.beginPath(); cx.moveTo(px(xb), py(yb)); cx.lineTo(px(xa), py(ya)); cx.stroke();
      }
      // números de dano subindo
      cx.font = "700 13px Inter, system-ui, sans-serif"; cx.textAlign = "center"; cx.textBaseline = "alphabetic";
      for (const [t0, alvo, dmg] of D) {
        if (t0 > tt) break;
        const k = (tt - t0) / 0.8; if (k > 1) continue;
        const [x, y] = q[alvo], r = Math.max(5, U[alvo].raio * esc_);
        const txt = "-" + (Number.isInteger(dmg) ? dmg : dmg.toFixed(1));
        cx.globalAlpha = 1 - k; cx.lineWidth = 3; cx.strokeStyle = "rgba(0,0,0,.75)";
        const ty = py(y) - r - 10 - k * 18;
        cx.strokeText(txt, px(x), ty); cx.fillStyle = U[alvo].lado ? "#ffd2cf" : "#d4e4ff"; cx.fillText(txt, px(x), ty);
        cx.globalAlpha = 1;
      }
      placar(q);
      barra.value = fi; tempo.textContent = `${Math.floor(tt)} s / ${run.tempo} s`;
    }
    function passo(agora) {
      const dt = Math.max(0, (agora - ultimoT) / 1000); ultimoT = agora;
      if (tocando) { f += dt * 10 * vel; if (f >= Q.length - 1) { f = Q.length - 1; tocando = false; el.querySelector("[data-play]").textContent = "▶"; } }
      quadro();
      if (document.body.contains(cv)) anim = requestAnimationFrame(passo);
    }
    el.querySelector("[data-play]").onclick = (e) => { if (f >= Q.length - 1) f = 0; tocando = !tocando; e.currentTarget.textContent = tocando ? "❚❚" : "▶"; };
    barra.oninput = () => { f = +barra.value; };
    el.querySelectorAll("[data-vel]").forEach((b) => (b.onclick = () => { vel = +b.dataset.vel; el.querySelectorAll("[data-vel]").forEach((x) => x.classList.toggle("ativo", x === b)); }));
    anim = requestAnimationFrame(passo);
  }

  desenhar();
})();
