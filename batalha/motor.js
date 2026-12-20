// Motor do simulador de batalha (nosso, não é cópia de nenhum outro).
// Duas armadas andam uma contra a outra em campo plano, sem micro: cada unidade pega o inimigo mais perto,
// anda até ficar no alcance e bate no ritmo do jogo. Dano = máx(1, soma por classe de máx(0, ataque − armadura)),
// a conta oficial do AoE2. Stats e melhorias: dados do jogo (batalha/dados.js).
// Efeitos especiais (u.esp, vindos do gerar_dados.py):
//   pe: morre montado e segue a pé 3 s depois (Konnik) · ignora: classe de armadura que o ataque ignora (siege resiste)
//   extra {n, atk}: flechas a mais por ataque (sem atk = iguais à principal) · leque: as balas se espalham no grupo
//   area {r, pct, forma volta|linha|cone, cai, amigo}: dano em volta do alvo · passa {pct, alvo}: atravessa e acerta quem está atrás
//   carga {mais | n+atk | tiros+atk, t, alc, area, lento, puro}: golpe especial que recarrega em t segundos
//   escudo [n, por s]: desvia de n projéteis · bloqueia: segura 1 golpe corpo a corpo a cada X s · explode: morre ao atacar
//   abate: ganha ataque (e vida) por morte, até 4 · rasga: tira 1 de armadura por golpe · sangra: dano ao longo de 3 s
//   ferido: +1 de ataque a cada X de vida perdida do alvo · embala: ataca mais rápido a cada golpe · bando: +1 a cada 7 aliados em 15 tiles, até +4 (Monaspa)
//   estoura {r, atk}: ao morrer, fere os inimigos em volta · eco {r, atk, t, n}: a bomba explode de novo t segundos depois
//   furia: +1 de ataque a cada X da própria vida perdida (Hamask) · reflete: devolve parte do dano corpo a corpo · reduz: -X de dano de montados
//   ordo: cura X da vida em 2 s a cada ataque · veneno [dano, s]: cada flecha soma · parede [a cada, até, raio]: armadura por infantaria perto
//   cobra [máx, com quantas iguais, raio]: vida por grupo · aura {r, ids, vel, cad, cura}: Centurion e heróis ajudam quem está perto
//   vinga: cura quando um igual morre perto · lento: -15% de velocidade no alvo por 10 s · regen: vida por minuto
(function () {
  const B = window.BATALHA;
  const CL = (u) => new Set(u.arm.map((a) => a[0]));

  // stats de uma unidade pra uma civ, era e melhorias ligadas
  const ficha = (uid) => B.unidades[uid] || B.formas[uid];
  const RAIO = { 1001: 0.4, 1003: 0.4, 1704: 0.45, 1706: 0.45, 827: 0.45, 829: 0.45, 1123: 0.15, 1125: 0.15 };
  function stats(uid, civ, era, ligadas) {
    const u = ficha(uid), cl = CL(u), i = era - 1, esp = { ...u.esp };
    const s = { uid: +uid, n: u.n, hp: u.hp, rel: u.rel, del: u.del, rng: u.rng, minr: u.minr, vel: u.vel, acc: u.acc, disp: u.disp || 0.33, cheio: !!u.cheio,
      atk: new Map(u.atk.map(([c, a]) => [c, a])), arm: new Map(u.arm.map(([c, a]) => [c, a])),
      bd: 0, rbd: 0, regen: 0, cl, area: u.area, melee: !(u.rng > 0), esp, siege: cl.has(20) };
    s.proj = u.rng > 1;                                            // Steppe Lancer e Kamayuk (alcance 1) batem de lança, não é projétil
    if (esp.rng) s.rng += esp.rng;
    if (esp.regen) s.regen += esp.regen;
    const regras = ((B.bonus[civ] || {})[uid] || []).map(([tp, v]) => [tp, v[i]]);
    for (const id in B.ut) { const T = B.ut[id]; if (T.c === civ && T.e <= era && ligadas.has(+id) && T.q[uid]) regras.push(...T.q[uid]); }
    // os dados guardam os stats da primeira era; o que a unidade ganha sozinha ao passar de era vem em u.era
    if (u.era && era >= u.era[0]) {
      const m = u.era[1]; s.hp += m.hp || 0; s.vel += m.vel || 0;
      for (const [c, a] of m.atk || []) s.atk.set(c, (s.atk.get(c) || 0) + a);
      for (const [c, a] of m.arm || []) s.arm.set(c, (s.arm.get(c) || 0) + a);
    }
    const tem = (tp) => regras.some(([x, v]) => x === tp && v);
    let hpMais = 0, hpPct = 0, velPct = 0, cad = 1, relMais = 0; const custoUt = [];
    const base = s.atk.get(3) > 0 ? 3 : 4;                       // classe do ataque principal (Throwing Axeman é 4 mesmo de longe)
    s.base = base;
    for (const id of u.mel) {
      const m = B.melh[id], eraTec = (B.civs[civ].t || {})[id];
      if (!m || !eraTec || eraTec > era || !ligadas.has(+id)) continue;
      const dob = (m.atkm && tem("dobra_atkm")) ? 2 : 1;
      const dobA = ([74, 76, 77].includes(+id) && tem("dobra_arm")) ? 2 : 1;
      if (m.atkm) s.atk.set(4, (s.atk.get(4) || 0) + m.atkm * dob);
      if (m.atkp) s.atk.set(base, (s.atk.get(base) || 0) + m.atkp);
      if (m.am) s.arm.set(4, (s.arm.get(4) || 0) + m.am * dobA);
      if (m.ap) s.arm.set(3, (s.arm.get(3) || 0) + m.ap * dobA);
      if (m.rng && s.rng > 0) s.rng += m.rng;
      if (m.hp) hpMais += m.hp;
      if (+id === 435) for (const [tp, v] of regras) if (tp === "bloodlines") hpMais += v;
      if (m.vel) velPct += m.vel;
      if (m.acc) s.acc = m.acc;
      if (m.cad && !cl.has(38)) cad *= 1 + (m.cadDe && uid in m.cadDe ? m.cadDe[uid] : m.cad);          // Thumb Ring: mais rápido só pra Archery Units (não Skirmisher)
      for (const [c, a] of m.vs || []) s.atk.set(c, (s.atk.get(c) || 0) + a);
    }
    for (const [tp, v] of regras) {
      if (!v) continue;
      if (tp === "hp") hpMais += v;
      else if (tp === "hp%") hpPct += v;
      else if (tp === "am") s.arm.set(4, (s.arm.get(4) || 0) + v);
      else if (tp === "ap") s.arm.set(3, (s.arm.get(3) || 0) + v);
      else if (tp === "atk") s.atk.set(base, (s.atk.get(base) || 0) + v);
      else if (tp === "atk%") s.atk.set(base, (s.atk.get(base) || 0) * (1 + v));
      else if (tp.startsWith("vs:")) { const c = +tp.slice(3); s.atk.set(c, (s.atk.get(c) || 0) + v); }
      else if (tp === "cad") cad *= 1 + v;
      else if (tp === "esp") Object.assign(esp, v);
      else if (tp === "todo%") for (const [c, a] of s.atk) { if (a > 0) s.atk.set(c, a * (1 + v)); }
      else if (tp === "rel+") relMais += v;
      else if (tp === "acc") s.acc = v;
      else if (tp === "area+" && esp.area) esp.area = { ...esp.area, r: esp.area.r + v };
      else if (tp === "amigo" && esp.area) esp.area = { ...esp.area, amigo: (esp.area.amigo || 0) * v };
      else if (tp === "larg" && esp.passa) esp.passa = { ...esp.passa, larg: v };
      else if (tp === "extra+" && esp.extra) esp.extra = { ...esp.extra, n: esp.extra.n + v };
      else if (tp === "custo") custoUt.push(v);
      else if (tp === "vel") velPct += v;
      else if (tp === "rng" && s.rng > 0) s.rng += v;
      else if (tp === "bd") s.bd += v;
      else if (tp === "rbd") s.rbd += v;
      else if (tp === "regen") s.regen += v;
    }
    s.hp = Math.round((s.hp + hpMais) * (1 + hpPct));
    s.vel = s.vel * (1 + velPct);
    s.rel = s.rel / cad + relMais;
    s.mont = s.atk.has(39);                                       // unidade montada (o Royal Heirs tira 3 do dano delas)
    s.inf = cl.has(1);
    // custo com desconto da civ
    const k = ((B.custo[civ] || {})[uid]) || {};
    s.custo = { f: Math.round(u.f * (k.f ? k.f[i] : 1)), w: Math.round(u.w * (k.w ? k.w[i] : 1)), g: Math.round(u.g * (k.g ? k.g[i] : 1)), s: Math.round(u.s * (k.s ? k.s[i] : 1)) };
    for (const c of custoUt) for (const r in c) s.custo[r] = Math.round(s.custo[r] * c[r][0] + c[r][1]);
    // tamanho de colisão do arquivo do jogo (collision_size): infantaria e arqueiro 0,2, montado e elefante 0,25, cerco 0,5
    s.raio = RAIO[uid] || (cl.has(5) ? 0.25 : cl.has(20) ? 0.5 : cl.has(8) || cl.has(30) ? 0.25 : 0.2);
    s.des = cl.has(5) ? 0.5 : cl.has(20) ? 0.5 : cl.has(8) || cl.has(30) ? 0.36 : 0.22;      // só pro desenho
    if (esp.pe) { s.pe = stats(esp.pe, civ, era, ligadas); s.pe.n = s.n; }
    return s;
  }

  // dano de um golpe de a em d (conta do jogo). op: arm (armadura do alvo agora), am (armadura a mais do grupo), mais (ataque extra), atk (outro ataque), puro
  function contas(a, d, op = {}) {
    let t = 0, bonus = 0;
    const arm = op.arm || d.arm, ig = op.puro ? -1 : d.siege ? 0 : a.esp.ignora || 0;
    for (const [c, v0] of op.atk || a.atk) {
      if (!d.arm.has(c)) continue;
      const v = v0 + (c === a.base && op.mais ? op.mais : 0), ar = arm.get(c) + (op.am && (c === 3 || c === 4) ? op.am : 0);
      let x = Math.max(0, v - (ig === c || (ig === -1 && !d.siege) ? Math.min(0, ar) : ar));
      if (c !== 3 && c !== 4) { x *= (1 + a.bd) * (1 - d.rbd); bonus += x; }       // dano bônus (Gurjaras, Sicilians...)
      t += x;
    }
    if (d.esp.reduz && a.mont) t -= d.esp.reduz;
    return { total: Math.max(1, t), bonus };
  }
  const dano = (a, d, op) => contas(a, d, op).total;
  const atkDe = (l) => l && new Map(l);

  // o que o grupo dá a uma unidade s, com o exército [{s, n}] inteiro junto e vivo
  const GRUPO0 = { mais: 0, am: 0, hp: 0, vel: 0, cad: 0, cura: 0 };
  const passoBando = (n) => Math.min(4, Math.floor(n / 7)), passoParede = (n, P) => Math.min(P[1], Math.floor(n / P[0]));
  const naAura = (A, s) => (A.ids ? A.ids.includes(s.uid) : !s.siege);
  function grupo(ex, s) {
    const E = s.esp, g = { ...GRUPO0 }, conta = (f) => ex.reduce((x, y) => x + (f(y.s) ? y.n : 0), 0) - 1;
    if (E.bando) g.mais = passoBando(conta((x) => E.bando.includes(x.uid)));
    if (E.parede) g.am = passoParede(conta((x) => x.inf), E.parede);
    if (E.cobra) g.hp = E.cobra[0] * Math.min(1, conta((x) => x.uid === s.uid) / E.cobra[1]);
    for (const { s: x, n } of ex) { const A = x.esp.aura; if (A && (x !== s || n > 1) && naAura(A, s)) for (const k of ["vel", "cad", "cura"]) g[k] = Math.max(g[k], A[k] || 0); }
    return g;
  }

  // números de um contra um, sem andar: quantos golpes e quanto tempo pra matar (com carga, flechas extras, Konnik a pé...)
  // ga e gd: bônus do grupo de cada lado
  function duelo(a, d, ga = GRUPO0, gd = GRUPO0) {
    const E = a.esp, c = E.carga, g = contas(a, d, { mais: ga.mais, am: gd.am }), nx = E.extra ? E.extra.n : 0;
    const ext = nx ? contas(a, d, { am: gd.am, atk: atkDe(E.extra.atk) }) : { total: 0, bonus: 0 };
    const normal = g.total + nx * ext.total;
    let golpes = 0, tempo = 0, carga = 0, espera = 0, t = 0;
    const vidas = d.pe ? [d, d.pe] : [d], D = d.esp;
    let prontaEm = 0, bloqEm = 0, esc = D.escudo ? D.escudo[0] : 0, tEsc = 0;
    const ult = [];
    for (const alvo of vidas) {
      const cheia = alvo.hp * (1 + gd.hp); let hp = cheia; const arm = new Map(alvo.arm);
      if (alvo !== d) { t = Math.max(t, tempo + 3); espera = 3; }
      for (let k = 0; k < 3000 && hp > 0; k++) {
        const pronta = c && t >= prontaEm;
        let op = { arm, am: gd.am, mais: ga.mais }, dmg = 0;
        if (E.ferido) op.mais += Math.floor((1 - hp / cheia) / E.ferido);
        if (pronta && c.mais && !(c.lento && alvo.siege)) { op.mais += c.mais; prontaEm = t + c.t; }
        const tiros = [];
        if (pronta && c.n && !alvo.siege) { for (let i = 0; i < c.n; i++) tiros.push(dano(a, alvo, { arm, am: gd.am, mais: c.atk ? 0 : ga.mais, atk: atkDe(c.atk), puro: c.puro })); prontaEm = t + c.t; }
        else {
          tiros.push(dano(a, alvo, op)); for (let i = 0; i < nx; i++) tiros.push(dano(a, alvo, { arm, am: gd.am, atk: atkDe(E.extra.atk) }));
          if (pronta && c.tiros && !alvo.siege) { for (let i = 0; i < c.tiros; i++) tiros.push(dano(a, alvo, { arm, am: gd.am, atk: atkDe(c.atk) })); prontaEm = t + c.t; }
        }
        if (!golpes && pronta) carga = tiros.reduce((x, y) => x + y, 0);
        if (D.escudo) { esc = Math.min(D.escudo[0], esc + (t - tEsc) * D.escudo[1]); tEsc = t; }
        for (const x of tiros) {
          if (D.escudo && (a.proj || (pronta && c.n)) && esc >= 1) { esc--; continue; }
          if (D.bloqueia && !a.proj && !(pronta && c.n) && t >= bloqEm) { bloqEm = t + D.bloqueia; continue; }
          dmg += x;
        }
        if (E.sangra && !alvo.siege) dmg += E.sangra;
        if (E.veneno) dmg += E.veneno[0] * tiros.length;
        if (E.rasga) for (const z of [3, 4]) if (arm.get(z) > 0) arm.set(z, arm.get(z) - 1);
        hp -= dmg; golpes++; tempo = t + a.del;
        let rel = a.rel * (1 - ga.cad);
        if (E.embala) { ult.push(t); rel = Math.max(1, rel - E.embala * ult.filter((x) => t - x < 5).length); }
        t += rel;
        if (E.explode) { golpes += Math.max(0, Math.ceil(hp / Math.max(1, dmg))); hp = 0; }
      }
    }
    return { dano: normal, bonus: g.bonus + nx * ext.bonus, carga: carga > normal ? carga : 0, golpes, tempo, duasVidas: !!d.pe, sacrificio: !!E.explode };
  }

  function rnd(seed) { let x = seed >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }

  // uma luta. exercitos = [[{s, n}], [{s, n}]]; devolve o resultado e os quadros pra animação
  function lutar(exercitos, seed, opt = {}) {
    const r = rnd(seed), dt = 0.05, MAX = 180, quadroCada = 0.1;
    const us = [];
    exercitos.forEach((ex, lado) => {
      const lista = []; ex.forEach(({ s, n }) => { for (let k = 0; k < n; k++) lista.push(s); });
      // ranged atrás, melee na frente
      lista.sort((a, b) => (a.melee === b.melee ? 0 : a.melee ? -1 : 1));
      const cols = Math.max(1, Math.ceil(Math.sqrt(lista.length * 4)));
      lista.forEach((s, k) => {
        const lin = Math.floor(k / cols), col = k % cols;
        const passo = Math.max(0.55, s.raio * 2.3);
        const x = (lado ? 1 : -1) * (5 + lin * passo) + (r() - 0.5) * 0.3;
        const y = (col - (Math.min(cols, lista.length) - 1) / 2) * passo + (r() - 0.5) * 0.3;
        us.push({ id: us.length, lado, s, s0: s.pe && s, x, y, hp: s.hp, max: s.hp, cd: r() * 0.4, alvo: null, olha: 0, vivo: true, morreuEm: null });
      });
    });
    for (const u of us) prepara(u);
    // bônus que dependem de quem está perto: medidos de novo a cada meio segundo
    const temGrupo = us.some((u) => { const E = u.s.esp; return E.bando || E.parede || E.cobra || E.aura; });
    function medeGrupo(u) {
      const E = u.s.esp, g = u.g = { ...GRUPO0 }; let nb = 0, np = 0, nc = 0;
      for (const x of us) {
        if (x === u || !x.vivo || x.lado !== u.lado) continue;
        const A = x.s.esp.aura; if (!A && !E.bando && !E.parede && !E.cobra) continue;
        const d = Math.hypot(x.x - u.x, x.y - u.y);
        if (E.bando && d <= 15 && E.bando.includes(x.s.uid)) nb++;
        if (E.parede && d <= E.parede[2] && x.s.inf) np++;
        if (E.cobra && d <= E.cobra[2] && x.s.uid === u.s.uid) nc++;
        if (A && d <= A.r && naAura(A, u.s)) for (const k of ["vel", "cad", "cura"]) g[k] = Math.max(g[k], A[k] || 0);
      }
      if (E.bando) g.mais = passoBando(nb);
      if (E.parede) g.am = passoParede(np, E.parede);
      if (E.cobra) { const m = u.s.hp * (1 + E.cobra[0] * Math.min(1, nc / E.cobra[1])); u.hp = Math.max(1, u.hp + m - u.max); u.max = m; }
    }
    if (temGrupo) for (const u of us) medeGrupo(u);
    function prepara(u) {
      const E = u.s.esp;
      u.mais = 0; u.abates = 0; u.cargaEm = 0; u.bloqEm = 0; u.golpesDados = []; u.lentoAte = 0; u.sangraAte = 0; u.sangraDe = 0; u.curaAte = 0; u.ordoAte = 0; u.ven = []; u.g = GRUPO0;
      u.arm = u.s.arm; u.esc = E.escudo ? E.escudo[0] : 0;
    }
    // quem caiu do cavalo e ainda vai levantar conta como vivo
    const resta = (u) => u.vivo || u.volta != null;
    const hpDe = (u) => (u.vivo ? u.hp : 0) + (u.s.pe ? u.s.pe.hp : 0);
    const amigos = (u) => us.filter((x) => x.lado === u.lado && x !== u && x.vivo);
    const inimigosDe = (u) => us.filter((x) => x.lado !== u.lado && x.vivo);
    const longe = (p, x, y) => Math.max(0, Math.hypot(p.x - x, p.y - y) - p.s.raio);
    function morre(alvo, por) {
      alvo.vivo = false; alvo.hp = 0;
      if (por && por.s.esp.abate && por.vivo && por.abates < 4 && por.lado !== alvo.lado) {
        const A = por.s.esp.abate; por.abates++; por.mais += A.atk; por.max += A.hp; por.hp += A.hp;
      }
      if (alvo.s.esp.explode === 2 && !alvo.explodiu) { alvo.explodiu = true; emArea(alvo, alvo, alvo.s.esp.area, {}, alvo); }
      const X = alvo.s.esp.estoura;
      if (X && !alvo.explodiu) { alvo.explodiu = true; estouro(alvo, alvo.x, alvo.y, X, alvo.s, null); }
      if (alvo.s.esp.vinga) for (const x of amigos(alvo)) if (x.s.esp.vinga && Math.hypot(x.x - alvo.x, x.y - alvo.y) <= 6) x.curaAte = t + 3;
      if (alvo.s.pe) { alvo.volta = t + 3; alvo.caiu = t; return; }
      alvo.morreuEm = t;
    }
    // explosão solta no chão: só fere inimigos de quem soltou
    function estouro(de, x, y, X, s, por) {
      for (const e of us) if (e.vivo && e.lado !== de.lado && longe(e, x, y) < X.r) fere(e, contas(s, e.s, { atk: new Map(X.atk), arm: e.arm, am: e.g.am }).total, por);
    }
    function fere(alvo, d, por) {
      if (!alvo.vivo) return;
      alvo.hp -= d;
      if (opt.quadros) danos.push([R2(t), alvo.id, Math.round(d * 10) / 10]);
      if (alvo.hp <= 0) morre(alvo, por);
    }
    // um golpe ou projétil que chegou; devolve false se foi desviado ou bloqueado
    function acerta(de, alvo, d, proj) {
      const E = alvo.s.esp;
      if (proj && E.escudo && alvo.esc >= 1) { alvo.esc--; return false; }
      if (!proj && E.bloqueia && t >= alvo.bloqEm) { alvo.bloqEm = t + E.bloqueia; return false; }
      if (!proj || de.s.esp.lento || de.s.esp.carga) {
        if (de.s.esp.rasga) { if (alvo.arm === alvo.s.arm) alvo.arm = new Map(alvo.s.arm); for (const z of [3, 4]) if (alvo.arm.get(z) > 0) alvo.arm.set(z, alvo.arm.get(z) - 1); }
        if (de.s.esp.sangra && !alvo.s.siege) { alvo.sangraAte = t + 3; alvo.sangraDe = de.s.esp.sangra / 3; alvo.sangraPor = de; }
        if (de.s.esp.lento && !alvo.s.siege) alvo.lentoAte = t + 10;
      }
      if (proj && de.s.esp.veneno) { const V = de.s.esp.veneno; alvo.ven.push({ ate: t + V[1], v: V[0] / V[1], por: de }); }
      fere(alvo, d, de);
      if (!proj && E.reflete && de.vivo) fere(de, d * E.reflete, alvo);
      return true;
    }
    // dano em volta do alvo (ou em linha/cone na frente de quem bate)
    function emArea(de, alvo, A, op, centro) {
      const cx = (centro || alvo).x, cy = (centro || alvo).y, dx = alvo.x - de.x, dy = alvo.y - de.y, dd = Math.hypot(dx, dy) || 1;
      for (const x of us) {
        if (!x.vivo || x === alvo || x === de || (x.lado === de.lado && !A.amigo)) continue;
        let k = 0;
        if (A.forma === "volta") { const l = longe(x, cx, cy); if (l < A.r) k = A.cai ? 1 - l / A.r : 1; }
        else {
          const rx = x.x - de.x, ry = x.y - de.y, f = (rx * dx + ry * dy) / dd, lado = Math.abs(rx * dy - ry * dx) / dd;
          if (A.forma === "linha") { if (f > 0 && f - x.s.raio <= dd + A.r && lado <= x.s.raio + 0.1) k = 1; }
          else if (f > 0 && Math.hypot(rx, ry) - x.s.raio <= de.s.raio + A.r && f / (Math.hypot(rx, ry) || 1) >= 0.5) k = 1;
        }
        if (k) fere(x, (A.fixo || Math.max(1, contas(de.s, x.s, { ...op, arm: x.arm, am: x.g.am }).total * A.pct)) * k * (x.lado === de.lado ? A.amigo : 1), de);
      }
    }
    function atravessa(g, de, alvo, P) {
      const dx = alvo.x - g.x, dy = alvo.y - g.y, dd = Math.hypot(dx, dy) || 1, ate = P.alvo ? dd + 2 : de.s.rng + 2;
      for (const x of inimigosDe(de)) {
        if (x === alvo) continue;
        const rx = x.x - g.x, ry = x.y - g.y, f = (rx * dx + ry * dy) / dd;
        if (f <= 0 || f > ate || Math.abs(rx * dy - ry * dx) / dd > x.s.raio + (P.larg || 0.1)) continue;
        if (x.s.esp.escudo && x.esc >= 1) { x.esc--; continue; }
        fere(x, Math.max(1, contas(de.s, x.s, { ...g.op, arm: x.arm, am: x.g.am }).total * P.pct), de);
      }
    }
    // tudo que sai num ataque de u em e: [{op, proj, area, passa, lento}]
    function ataque(u, e, deLonge) {
      const E = u.s.esp, c = E.carga, pronta = c && t >= u.cargaEm, L = [], proj = u.s.proj;
      if (pronta && c.n && !e.s.siege) { u.cargaEm = t + c.t; for (let i = 0; i < c.n; i++) L.push({ op: { atk: atkDe(c.atk), puro: c.puro, mais: c.atk ? 0 : u.mais + u.g.mais }, proj: true }); return L; }
      if (deLonge) return L;
      const op = { mais: u.mais + u.g.mais };
      if (E.furia) op.mais += Math.floor((1 - u.hp / u.max) / E.furia + 1e-9);
      const p = { op, proj, area: E.area, passa: E.passa, principal: true };
      if (pronta && c.mais && !(c.lento && e.s.siege)) { u.cargaEm = t + c.t; op.mais += c.mais; if (c.area) p.area = c.area; if (c.lento) p.lento = true; }
      L.push(p);
      if (E.extra) for (let i = 0; i < E.extra.n; i++) L.push({ op: { atk: atkDe(E.extra.atk) }, proj, area: E.extra.atk ? null : E.area, passa: E.extra.passa || (E.extra.atk ? null : E.passa) });
      if (pronta && c.tiros && !e.s.siege) { u.cargaEm = t + c.t; for (let i = 0; i < c.tiros; i++) L.push({ op: { atk: atkDe(c.atk) }, proj: true, certo: true }); }
      return L;
    }
    const golpes = [];   // {t, de, para, dmg}
    const quadros = [], serie = [[], []];
    const bombas = [];   // segunda explosão do Thunderclap Bombs
    const tiros = [], danos = [];   // pra animação: flechas [solta, chega, x0, y0, x1, y1] e golpes [t, alvo, dano]
    const R2 = (x) => Math.round(x * 100) / 100;
    const hpMax = [0, 1].map((l) => us.filter((u) => u.lado === l).reduce((s, u) => s + hpDe(u), 0));
    let t = 0, proxQuadro = 0, proxSeg = 0;
    function bate(u, e, dist, deLonge) {
      const L = ataque(u, e, deLonge); if (!L.length) return;
      let rel = u.s.rel;
      if (u.s.esp.embala) { u.golpesDados = u.golpesDados.filter((x) => t - x < 5); u.golpesDados.push(t); rel = Math.max(1, rel - u.s.esp.embala * u.golpesDados.length); }
      if (u.s.esp.ordo) u.ordoAte = t + 2;
      u.cd = rel * (1 - u.g.cad); u.atirou = t;
      for (const g of L) {
        const leve = deLonge || (g.proj && u.s.esp.leque);
        let alvo = e, pega = !u.s.proj || g.certo || leve || r() * 100 < u.s.acc;
        // balas em leque: cada uma acerta alguém perto do alvo (o próprio ou um vizinho)
        if (leve) { const v = inimigosDe(u).filter((x) => x === e || longe(x, e.x, e.y) < 0.6); alvo = v[Math.floor(r() * v.length)] || e; }
        const voo = g.proj ? dist / 7 : 0;
        // tiro errado cai perto do alvo: no jogo o desvio máximo é ~0,3 × dispersão × distância
        let fora = null;
        if (!pega) { const ang = r() * 2 * Math.PI, q = Math.sqrt(r()) * u.s.disp * 0.3 * dist; fora = [Math.cos(ang) * q, Math.sin(ang) * q]; }
        golpes.push({ ...g, s: u.s, x: u.x, y: u.y, t: t + u.s.del + voo, de: u.id, para: alvo.id, fora });
        if (opt.quadros && g.proj) {
          // a flecha sai depois do atraso do disparo; a que erra cai perto do alvo
          const ex = alvo.x + (fora ? fora[0] : 0), ey = alvo.y + (fora ? fora[1] : 0);
          tiros.push([R2(t + u.s.del), R2(t + u.s.del + voo), R2(u.x), R2(u.y), R2(ex), R2(ey)]);
        }
      }
    }
    const vivos = (l) => us.filter((u) => resta(u) && u.lado === l);
    while (t < MAX) {
      for (const u of us) if (u.volta != null && t >= u.volta) {        // o Konnik levanta a pé
        u.s = u.s.pe; u.hp = u.max = u.s.hp; u.vivo = true; u.volta = null; u.levantou = t; u.cd = 0; u.alvo = null; prepara(u);
      }
      const a = vivos(0), b = vivos(1);
      if (t >= proxSeg) { serie[0].push(a.reduce((s, u) => s + hpDe(u), 0)); serie[1].push(b.reduce((s, u) => s + hpDe(u), 0)); proxSeg += 1; }
      if (!a.length || !b.length) break;
      if (temGrupo) { const k = Math.round(t / dt) % 10; for (const u of us) if (u.vivo && (u.id % 10 === k || u.levantou === t)) medeGrupo(u); }
      for (let k = bombas.length - 1; k >= 0; k--) if (bombas[k].t <= t) { const b = bombas.splice(k, 1)[0]; estouro(b.de, b.x, b.y, b.X, b.de.s, b.de); }
      // golpes que chegam agora
      for (let k = golpes.length - 1; k >= 0; k--) {
        const g = golpes[k]; if (g.t > t) continue;
        golpes.splice(k, 1);
        const alvo = us[g.para], de = us[g.de];
        if (!g.proj && (!de.vivo || de.s !== g.s)) continue;              // morreu (ou caiu do cavalo) antes de bater
        if (g.fora) {       // errou: pega quem estiver onde caiu (metade do dano; cheio no próprio alvo, no Arambai e no Fire Archer)
          const px = alvo.x + g.fora[0], py = alvo.y + g.fora[1], dono = de.s === g.s ? de : { s: g.s, x: g.x, y: g.y, lado: de.lado, id: de.id, vivo: false };
          if (g.area && g.area.forma === "volta") { emArea(dono, { x: px, y: py }, g.area, g.op, null); continue; }
          let m = null, md = 0.1;
          for (const x of us) if (x.vivo && x.lado !== de.lado) { const l = Math.hypot(x.x - px, x.y - py) - x.s.raio; if (l < md) { md = l; m = x; } }
          if (m) acerta(dono, m, Math.max(1, contas(g.s, m.s, { ...g.op, arm: m.arm, am: m.g.am }).total * (m === alvo || g.s.cheio ? 1 : 0.5)), true);
          continue;
        }
        if (!alvo.vivo) continue;
        const q = { s: g.s, x: g.x, y: g.y, lado: de.lado, id: de.id }, op = g.op;
        if (g.s.esp.ferido) op.mais = (op.mais || 0) + Math.floor((1 - alvo.hp / alvo.max) / g.s.esp.ferido);
        const d = contas(g.s, alvo.s, { ...op, arm: alvo.arm, am: alvo.g.am }).total;
        const X = g.s.esp.eco; if (X) for (let i = 0; i < X.n; i++) bombas.push({ t: t + X.t, x: alvo.x, y: alvo.y, X, de });
        const quem = de.s === g.s ? de : null, autor = quem || Object.assign(q, { vivo: false });
        // a área é medida antes de o alvo sair da conta
        if (g.area) emArea(autor, alvo, g.area, op, alvo);
        if (g.passa) atravessa(g, autor, alvo, g.passa);
        const pegou = acerta(autor, alvo, d, g.proj);
        if (pegou && g.lento) alvo.lentoAte = t + 10;
        if (g.principal && g.s.esp.explode && de.vivo) { de.explodiu = true; morre(de, null); }
      }
      for (const u of us) u.cerco = 0;
      for (const u of us) if (u.vivo && u.s.melee && u.perto && u.alvo && u.alvo.vivo) u.alvo.cerco++;
      const ordem = r() < 0.5 ? us : [...us].reverse();
      for (const u of ordem) {
        if (!u.vivo) continue;
        if (u.s.regen) u.hp = Math.min(u.max, u.hp + u.s.regen / 60 * dt);
        if (t < u.curaAte) u.hp = Math.min(u.max, u.hp + 100 / 60 * dt);                    // Guecha Warrior
        if (u.g.cura) u.hp = Math.min(u.max, u.hp + u.g.cura / 60 * dt);
        if (t < u.ordoAte) u.hp = Math.min(u.max, u.hp + u.max * u.s.esp.ordo / 2 * dt);
        if (u.ven.length) { u.ven = u.ven.filter((v) => t < v.ate); for (const v of u.ven) u.hp -= v.v * dt; if (u.hp <= 0) { morre(u, (u.ven[0] || {}).por); continue; } }
        if (t < u.sangraAte) { u.hp -= u.sangraDe * dt; if (u.hp <= 0) { morre(u, u.sangraPor); continue; } }
        if (u.s.esp.escudo) u.esc = Math.min(u.s.esp.escudo[0], u.esc + u.s.esp.escudo[1] * dt);
        u.cd -= dt;
        const inimigos = u.lado ? a : b;
        // alvo: o mais perto; corpo a corpo que ainda não chegou olha de novo a cada meio segundo e evita quem já está cercado
        if (!u.alvo || !u.alvo.vivo || (u.s.melee && !u.perto && t >= u.olha)) {
          let m = null, md = 1e9;
          for (const e of inimigos) { if (!e.vivo) continue; const dd = Math.hypot(e.x - u.x, e.y - u.y) + (u.s.melee ? (e.cerco || 0) * 0.5 : 0); if (dd < md) { md = dd; m = e; } }
          u.alvo = m; u.olha = t + 0.5;
        }
        const e = u.alvo; if (!e) continue;
        const dx = e.x - u.x, dy = e.y - u.y, dist = Math.hypot(dx, dy) || 0.001;
        const alcance = u.s.raio + e.s.raio + (u.s.melee ? 0.25 : u.s.rng);
        // hit and run (só quando pedem, opt.micro[lado]): atirou, recua do corpo a corpo até poder atirar de novo
        if (opt.micro && opt.micro[u.lado] && u.s.proj && !u.s.siege && u.atirou != null && u.cd > 0) {
          if (t < u.atirou + u.s.del + 0.1) continue;                       // parado até o tiro sair
          let fx = 0, fy = 0;
          for (const x of inimigos) if (x.vivo && x.s.melee) { const ax = u.x - x.x, ay = u.y - x.y, q = Math.hypot(ax, ay) || 0.01; if (q < u.s.rng + 1.5) { fx += ax / q ** 3; fy += ay / q ** 3; } }
          const f = Math.hypot(fx, fy);
          if (f) { const p = u.s.vel * (1 + u.g.vel) * (t < u.lentoAte ? 0.85 : 1) * dt; u.x += fx / f * p; u.y += fy / f * p; continue; }
        }
        u.perto = dist <= alcance;
        if (u.perto) {
          if (u.cd <= 0) bate(u, e, dist, false);
        } else {
          // Fire Lancer e Hearth Troop: atiram uma vez antes de chegar
          const c = u.s.esp.carga;
          if (c && c.n && u.cd <= 0 && t >= u.cargaEm && dist <= u.s.raio + e.s.raio + c.alc && !e.s.siege) { bate(u, e, dist, true); continue; }
          const p = Math.min(u.s.vel * (1 + u.g.vel) * (t < u.lentoAte ? 0.85 : 1) * dt, dist - alcance + 0.01);
          // amigo parado na frente: desvia pelo lado em vez de empurrar
          let vx = dx / dist, vy = dy / dist, lado = 0;
          for (const x of u.lado ? b : a) {
            if (x === u || !x.vivo || !x.perto) continue;
            const ax = x.x - u.x, ay = x.y - u.y, q = Math.hypot(ax, ay);
            if (q > u.s.raio + x.s.raio + 0.2 || ax * vx + ay * vy <= 0.3 * q) continue;
            lado += ax * vy - ay * vx > 0 ? 1 : -1;
          }
          if (lado || (lado === 0 && u.desv && t < u.desvAte)) {
            if (lado && !(u.desv && t < u.desvAte)) u.desv = Math.sign(lado);
            if (lado) u.desvAte = t + 0.4;
            const k = u.desv, nx = -vy * k, ny = vx * k; vx = vx * 0.25 + nx * 0.97; vy = vy * 0.25 + ny * 0.97;
          }
          u.x += vx * p; u.y += vy * p;
        }
      }
      // ninguém fica em cima de ninguém
      const v = us.filter((u) => u.vivo);
      for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
        const p = v[i], q = v[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.001, min = p.s.raio + q.s.raio;
        if (d < min) { const emp = (min - d) / 2; p.x -= dx / d * emp; p.y -= dy / d * emp; q.x += dx / d * emp; q.y += dy / d * emp; }
      }
      if (opt.quadros && t >= proxQuadro) {
        quadros.push(us.map((u) => [Math.round(u.x * 100) / 100, Math.round(u.y * 100) / 100, u.vivo ? Math.max(0.01, Math.round(u.hp / u.max * 100) / 100) : u.volta != null ? 0.01 : 0, u.atirou && t - u.atirou < 0.25 ? 1 : 0]));
        proxQuadro += quadroCada;
      }
      t += dt;
    }
    const res = [0, 1].map((l) => {
      const todos = us.filter((u) => u.lado === l), vv = todos.filter(resta);
      const perdas = { f: 0, w: 0, g: 0, s: 0 };
      todos.filter((u) => !resta(u)).forEach((u) => { for (const k in perdas) perdas[k] += u.s.custo[k]; });
      return { total: todos.length, vivos: vv.length, hp: Math.round(vv.reduce((s, u) => s + hpDe(u), 0)), hpMax: hpMax[l], perdas };
    });
    const venc = res[0].vivos && !res[1].vivos ? 0 : res[1].vivos && !res[0].vivos ? 1 : -1;
    return { venc, res, tempo: Math.round(t), serie, quadros, tiros, danos, unidades: us.map((u) => ({ lado: u.lado, uid: u.s.uid, raio: u.s.des, melee: u.s.melee, morreu: u.morreuEm, caiu: u.caiu, levantou: u.levantou, era: u.s0 && { uid: u.s0.uid, raio: u.s0.des } })) };
  }

  // 10 lutas com começos diferentes; a "típica" é a do meio pela diferença de HP que sobrou
  function simular(exercitos, n = 10) {
    const runs = [];
    for (let k = 0; k < n; k++) runs.push(lutar(exercitos, 1000 + k * 7919, { quadros: true }));
    const nota = (x) => (x.res[0].hp / x.res[0].hpMax) - (x.res[1].hp / x.res[1].hpMax);
    const ord = runs.map((x, i) => [nota(x), i]).sort((a, b) => a[0] - b[0]);
    const tipica = ord[Math.floor(n / 2)][1];
    const vit = [runs.filter((x) => x.venc === 0).length, runs.filter((x) => x.venc === 1).length];
    return { runs, tipica, vit };
  }

  // todas as melhorias que a civ tem pra unidade até essa era (as opcionais, como as relíquias, ficam de fora)
  function todas(uid, civ, era) {
    const T = B.civs[civ].t || {}, l = ficha(uid).mel.filter((m) => T[m] && T[m] <= era).map(Number);
    for (const id in B.ut) { const x = B.ut[id]; if (x.c === civ && x.e <= era && !x.pd && x.q[uid]) l.push(+id); }
    return new Set(l);
  }

  window.MOTOR = { grupo, todas, stats, dano, duelo, lutar, simular };
})();
