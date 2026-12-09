// Motor do simulador de batalha (nosso, não é cópia de nenhum outro).
// Duas armadas andam uma contra a outra em campo plano, sem micro: cada unidade pega o inimigo mais perto,
// anda até ficar no alcance e bate no ritmo do jogo. Dano = máx(1, soma por classe de máx(0, ataque − armadura)),
// a conta oficial do AoE2. Stats e melhorias: dados do jogo (batalha/dados.js).
(function () {
  const B = window.BATALHA;
  const CL = (u) => new Set(u.arm.map((a) => a[0]));

  // stats de uma unidade pra uma civ, era e melhorias ligadas
  function stats(uid, civ, era, ligadas) {
    const u = B.unidades[uid], cl = CL(u), i = era - 1;
    const s = { uid: +uid, n: u.n, hp: u.hp, rel: u.rel, del: u.del, rng: u.rng, minr: u.minr, vel: u.vel, acc: u.acc,
      atk: new Map(u.atk.map(([c, a]) => [c, a])), arm: new Map(u.arm.map(([c, a]) => [c, a])),
      bd: 0, rbd: 0, regen: 0, cl, area: u.area, melee: !(u.rng > 0) };
    const regras = ((B.bonus[civ] || {})[uid] || []).map(([tp, v]) => [tp, v[i]]);
    // o jogo guarda os stats da primeira era: Scout Cavalry tem 3 de ataque na Dark Age e ganha +2 na Feudal
    if (+uid === 448 && era >= 2) regras.push(["atk", 2]);
    const tem = (tp) => regras.some(([x, v]) => x === tp && v);
    let hpMais = 0, hpPct = 0, velPct = 0, cad = 0;
    const base = s.melee ? 4 : 3;
    for (const id of u.mel) {
      const m = B.melh[id], eraTec = (B.civs[civ].t || {})[id];
      if (!m || !eraTec || eraTec > era || !ligadas.has(+id)) continue;
      const dob = (m.atkm && tem("dobra_atkm")) ? 2 : 1;
      const dobA = ([74, 76, 77].includes(+id) && tem("dobra_arm")) ? 2 : 1;
      if (m.atkm) s.atk.set(4, (s.atk.get(4) || 0) + m.atkm * dob);
      if (m.atkp) s.atk.set(3, (s.atk.get(3) || 0) + m.atkp);
      if (m.am) s.arm.set(4, (s.arm.get(4) || 0) + m.am * dobA);
      if (m.ap) s.arm.set(3, (s.arm.get(3) || 0) + m.ap * dobA);
      if (m.rng && s.rng > 0) s.rng += m.rng;
      if (m.hp) hpMais += m.hp;
      if (m.vel) velPct += m.vel;
      if (m.acc) s.acc = m.acc;
      if (m.cad && !cl.has(38)) cad += m.cad;          // Thumb Ring: mais rápido só pra Archery Units (não Skirmisher)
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
      else if (tp === "cad") cad += v;
      else if (tp === "vel") velPct += v;
      else if (tp === "rng" && s.rng > 0) s.rng += v;
      else if (tp === "bd") s.bd += v;
      else if (tp === "rbd") s.rbd += v;
      else if (tp === "regen") s.regen += v;
    }
    s.hp = Math.round((s.hp + hpMais) * (1 + hpPct));
    s.vel = s.vel * (1 + velPct);
    s.rel = s.rel / (1 + cad);
    // custo com desconto da civ
    const k = ((B.custo[civ] || {})[uid]) || {};
    s.custo = { f: Math.round(u.f * (k.f ? k.f[i] : 1)), w: Math.round(u.w * (k.w ? k.w[i] : 1)), g: Math.round(u.g * (k.g ? k.g[i] : 1)), s: Math.round(u.s * (k.s ? k.s[i] : 1)) };
    s.raio = cl.has(5) ? 0.55 : cl.has(20) ? 0.5 : (cl.has(8) || cl.has(30)) ? 0.4 : 0.22;
    return s;
  }

  // dano de um golpe de a em d (conta do jogo)
  function dano(a, d) {
    let t = 0;
    for (const [c, v] of a.atk) {
      if (!d.arm.has(c)) continue;
      let x = Math.max(0, v - d.arm.get(c));
      if (c !== 3 && c !== 4) x *= (1 + a.bd) * (1 - d.rbd);       // dano bônus (Gurjaras, Sicilians...)
      t += x;
    }
    return Math.max(1, t);
  }

  // números de um contra um, sem andar: quantos golpes e quanto tempo pra matar
  function duelo(a, d) {
    const g = dano(a, d), golpes = Math.ceil(d.hp / g);
    return { dano: g, golpes, tempo: (golpes - 1) * a.rel + a.del };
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
      const cols = Math.max(1, Math.ceil(Math.sqrt(lista.length * 2.2)));
      lista.forEach((s, k) => {
        const lin = Math.floor(k / cols), col = k % cols;
        const passo = Math.max(0.55, s.raio * 2.3);
        const x = (lado ? 1 : -1) * (5 + lin * passo) + (r() - 0.5) * 0.3;
        const y = (col - (Math.min(cols, lista.length) - 1) / 2) * passo + (r() - 0.5) * 0.3;
        us.push({ id: us.length, lado, s, x, y, hp: s.hp, cd: r() * 0.4, alvo: null, vivo: true, morreuEm: null });
      });
    });
    const golpes = [];   // {t, de, para, dmg}
    const quadros = [], serie = [[], []];
    const tiros = [], danos = [];   // pra animação: flechas [solta, chega, x0, y0, x1, y1] e golpes [t, alvo, dano]
    const R2 = (x) => Math.round(x * 100) / 100;
    const hpMax = [0, 1].map((l) => us.filter((u) => u.lado === l).reduce((s, u) => s + u.hp, 0));
    let t = 0, proxQuadro = 0, proxSeg = 0;
    const vivos = (l) => us.filter((u) => u.vivo && u.lado === l);
    while (t < MAX) {
      const a = vivos(0), b = vivos(1);
      if (t >= proxSeg) { serie[0].push(a.reduce((s, u) => s + u.hp, 0)); serie[1].push(b.reduce((s, u) => s + u.hp, 0)); proxSeg += 1; }
      if (!a.length || !b.length) break;
      // golpes que chegam agora
      for (let k = golpes.length - 1; k >= 0; k--) {
        const g = golpes[k]; if (g.t > t) continue;
        golpes.splice(k, 1);
        const alvo = us[g.para];
        if (!alvo.vivo || (g.melee && !us[g.de].vivo)) continue;
        alvo.hp -= g.dmg;
        if (opt.quadros) danos.push([R2(t), alvo.id, Math.round(g.dmg * 10) / 10]);
        if (alvo.hp <= 0) { alvo.vivo = false; alvo.hp = 0; alvo.morreuEm = t; }
      }
      const ordem = r() < 0.5 ? us : [...us].reverse();
      for (const u of ordem) {
        if (!u.vivo) continue;
        if (u.s.regen) u.hp = Math.min(u.s.hp, u.hp + u.s.regen / 60 * dt);
        u.cd -= dt;
        const inimigos = u.lado ? a : b;
        if (!u.alvo || !u.alvo.vivo) {
          let m = null, md = 1e9;
          for (const e of inimigos) { if (!e.vivo) continue; const dd = (e.x - u.x) ** 2 + (e.y - u.y) ** 2; if (dd < md) { md = dd; m = e; } }
          u.alvo = m;
        }
        const e = u.alvo; if (!e) continue;
        const dx = e.x - u.x, dy = e.y - u.y, dist = Math.hypot(dx, dy) || 0.001;
        const alcance = u.s.raio + e.s.raio + (u.s.melee ? 0.25 : u.s.rng);
        if (dist <= alcance) {
          if (u.cd <= 0) {
            u.cd = u.s.rel;
            const acerta = u.s.melee || r() * 100 < u.s.acc;
            const voo = u.s.melee ? 0 : dist / 7;
            if (acerta) golpes.push({ t: t + u.s.del + voo, de: u.id, para: e.id, dmg: dano(u.s, e.s), melee: u.s.melee });
            u.atirou = t;
            if (opt.quadros && !u.s.melee) {
              // a flecha sai depois do atraso do disparo; a que erra cai perto do alvo
              const ex = acerta ? e.x : e.x + (r() - 0.5) * 1.6, ey = acerta ? e.y : e.y + (r() - 0.5) * 1.6;
              tiros.push([R2(t + u.s.del), R2(t + u.s.del + voo), R2(u.x), R2(u.y), R2(ex), R2(ey)]);
            }
          }
        } else {
          const p = Math.min(u.s.vel * dt, dist - alcance + 0.01);
          u.x += dx / dist * p; u.y += dy / dist * p;
        }
      }
      // ninguém fica em cima de ninguém
      const v = us.filter((u) => u.vivo);
      for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
        const p = v[i], q = v[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.001, min = p.s.raio + q.s.raio;
        if (d < min) { const emp = (min - d) / 2; p.x -= dx / d * emp; p.y -= dy / d * emp; q.x += dx / d * emp; q.y += dy / d * emp; }
      }
      if (opt.quadros && t >= proxQuadro) {
        quadros.push(us.map((u) => [Math.round(u.x * 100) / 100, Math.round(u.y * 100) / 100, u.vivo ? Math.round(u.hp / u.s.hp * 100) / 100 : 0, u.atirou && t - u.atirou < 0.25 ? 1 : 0]));
        proxQuadro += quadroCada;
      }
      t += dt;
    }
    const res = [0, 1].map((l) => {
      const todos = us.filter((u) => u.lado === l), vv = todos.filter((u) => u.vivo);
      const perdas = { f: 0, w: 0, g: 0, s: 0 };
      todos.filter((u) => !u.vivo).forEach((u) => { for (const k in perdas) perdas[k] += u.s.custo[k]; });
      return { total: todos.length, vivos: vv.length, hp: Math.round(vv.reduce((s, u) => s + u.hp, 0)), hpMax: hpMax[l], perdas };
    });
    const venc = res[0].vivos && !res[1].vivos ? 0 : res[1].vivos && !res[0].vivos ? 1 : -1;
    return { venc, res, tempo: Math.round(t), serie, quadros, tiros, danos, unidades: us.map((u) => ({ lado: u.lado, uid: u.s.uid, raio: u.s.raio, melee: u.s.melee, morreu: u.morreuEm })) };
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

  window.MOTOR = { stats, dano, duelo, lutar, simular };
})();
