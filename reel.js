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
