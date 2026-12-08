// Objetos da capa se mexem ao rolar (cada um na sua velocidade e giro). Só transform: leve.
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const itens = [...document.querySelectorAll("[data-vel]")];
  if (!itens.length) return;
  let pendente = false;
  const mexe = () => {
    pendente = false;
    const y = Math.min(scrollY, 1400);
    for (const el of itens) {
      const v = +el.dataset.vel, g = +el.dataset.giro || 0;
      el.style.transform = `translate3d(0, ${(y * v).toFixed(1)}px, 0) rotate(${(y * g * 10).toFixed(1)}deg)`;
    }
  };
  addEventListener("scroll", () => { if (!pendente) { pendente = true; requestAnimationFrame(mexe); } }, { passive: true });
  mexe();
})();

// Giro do ranking: anda sozinho devagar; para enquanto a pessoa mexe (mouse em cima, arrasto,
// toque, roda do mouse ou setas) e volta a andar 3 s depois. Duas cópias = volta sem pulo.
(() => {
  const t = document.getElementById("giro-trilho");
  if (!t) return;
  const parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let mexendo = 0, emCima = false, x = 0;
  const pausa = () => { mexendo = performance.now(); };
  const metade = () => { const c = t.querySelector(".giro-copia"); return c ? c.offsetLeft : 0; };
  const voltaMeio = () => { const m = metade(); if (!m) return; if (t.scrollLeft >= m) t.scrollLeft -= m; else if (t.scrollLeft <= 0) t.scrollLeft += m; };
  const passo = () => {
    if (!parado && !emCima && performance.now() - mexendo > 3000 && !document.hidden) {
      x += 0.6; const n = Math.floor(x); if (n) { t.scrollLeft += n; x -= n; }
      const m = metade(); if (m && t.scrollLeft >= m) t.scrollLeft -= m;
    }
    requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
  t.addEventListener("mouseenter", () => { emCima = true; });
  t.addEventListener("mouseleave", () => { emCima = false; pausa(); });
  t.addEventListener("touchstart", pausa, { passive: true });
  t.addEventListener("scroll", () => { if (emCima || performance.now() - mexendo < 3000) voltaMeio(); }, { passive: true });
  // roda do mouse em pé vira rolagem de lado
  t.addEventListener("wheel", (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { t.scrollLeft += e.deltaY; e.preventDefault(); } pausa(); }, { passive: false });
  // arrastar com o mouse
  let ini = null;
  t.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; ini = { x: e.clientX, s: t.scrollLeft }; t.classList.add("arrastando"); });
  addEventListener("pointermove", (e) => { if (!ini) return; t.scrollLeft = ini.s - (e.clientX - ini.x); pausa(); });
  addEventListener("pointerup", () => { if (ini) { ini = null; t.classList.remove("arrastando"); voltaMeio(); } });
  document.querySelectorAll(".giro-seta").forEach((b) => b.addEventListener("click", () => {
    pausa(); voltaMeio(); t.scrollBy({ left: +b.dataset.dir * Math.max(240, t.clientWidth * 0.6), behavior: "smooth" });
  }));
})();

// Tema escuro / claro: o <head> já aplicou o salvo (ou o do sistema); aqui só a troca.
(() => {
  const bt = document.getElementById("tema-bt");
  if (!bt) return;
  const cor = () => document.querySelector('meta[name="theme-color"]')?.setAttribute("content", document.documentElement.dataset.tema === "claro" ? "#ffffff" : "#0d0e12");
  cor();
  bt.addEventListener("click", () => {
    const t = document.documentElement.dataset.tema === "claro" ? "escuro" : "claro";
    document.documentElement.dataset.tema = t;
    try { localStorage.setItem("tema", t); } catch (e) {}
    cor();
  });
})();
