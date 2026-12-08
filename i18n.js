// Idiomas do site (08/12/2026). O português é a base: a frase em pt É a chave.
// Cada idioma mora em lang/<código>.js como window.I18N = { "frase em pt": "tradução" }.
// Frase sem tradução aparece em português. Pra mudar um texto em pt, mude também a chave nos arquivos lang/.
(function () {
  var IDIOMAS = window.IDIOMAS = {
    pt: "Português", en: "English", es: "Español"
  };
  var l = null;
  try { l = localStorage.getItem("idioma"); } catch (e) {}
  if (!IDIOMAS[l]) {
    l = "pt";
    var nav = navigator.languages || [navigator.language || "pt"];
    for (var i = 0; i < nav.length; i++) {
      var c = String(nav[i]).toLowerCase(), b = c.split("-")[0];
      if (IDIOMAS[c]) { l = c; break; }
      if (IDIOMAS[b]) { l = b; break; }
    }
  }
  window.LANG = l;
  window.LOCALE = { pt: "pt-BR", zh: "zh-CN" }[l] || l;
  window.I18N = {};
  document.documentElement.lang = window.LOCALE;
  if (/^(ar|fa|he|ur)$/.test(l)) document.documentElement.dir = "rtl";
  if (l !== "pt") document.write('<script src="lang/' + l + '.js?v=1"><\/script>');

  // t("Ganhou {n} posições", { n: 3 })
  window.t = function (pt, vars) {
    var s = (window.I18N && window.I18N[pt]) || pt;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return k in vars ? vars[k] : m; });
    return s;
  };

  // Traduz o HTML fixo: textos soltos e os atributos placeholder, aria-label, title e alt.
  window.traduzirPagina = function (raiz) {
    if (window.LANG === "pt") return;
    var D = window.I18N, w = document.createTreeWalker(raiz || document.body, NodeFilter.SHOW_TEXT), n, lista = [];
    while ((n = w.nextNode())) lista.push(n);
    lista.forEach(function (n) {
      var p = n.parentNode; if (!p || /^(SCRIPT|STYLE)$/.test(p.nodeName)) return;
      var tx = n.nodeValue, k = tx.trim();
      if (k && D[k]) n.nodeValue = tx.replace(k, D[k]);
    });
    (raiz || document).querySelectorAll("[placeholder],[aria-label],[title],[alt]").forEach(function (el) {
      ["placeholder", "aria-label", "title", "alt"].forEach(function (a) {
        var v = el.getAttribute(a); if (v && D[v]) el.setAttribute(a, D[v]);
      });
    });
    if (D["__titulo"]) document.title = D["__titulo"];
    var md = document.querySelector('meta[name="description"]'); if (md && D["__descricao"]) md.setAttribute("content", D["__descricao"]);
  };

  // Builds: chaves "b.<id>.nome", "b.<id>.p<i>.t" etc. (geradas por lang/extrair.py)
  window.traduzirBuilds = function () {
    if (window.LANG === "pt" || !window.BUILDS) return;
    var D = window.I18N, x = function (k, v) { return D[k] || v; };
    window.BUILDS.forEach(function (b) {
      var p = "b." + b.id + ".";
      ["cat", "nome", "pop", "resumo", "credito"].forEach(function (f) { if (b[f]) b[f] = x(p + f, b[f]); });
      b.passos.forEach(function (s, i) { s.q = x(p + "p" + i + ".q", s.q); s.t = x(p + "p" + i + ".t", s.t); });
      if (b.dicas) b.dicas = b.dicas.map(function (d, i) { return x(p + "d" + i, d); });
    });
  };

  // Seletor no topo
  document.addEventListener("DOMContentLoaded", function () {
    var s = document.getElementById("idioma");
    if (!s) return;
    s.innerHTML = Object.keys(IDIOMAS).map(function (c) {
      return '<option value="' + c + '"' + (c === window.LANG ? " selected" : "") + ">" + IDIOMAS[c] + "</option>";
    }).join("");
    s.addEventListener("change", function () {
      try { localStorage.setItem("idioma", s.value); } catch (e) {}
      location.reload();
    });
  });
})();
