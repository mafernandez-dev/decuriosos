/* Banner de cookies de DeCuriosos.
   Consentimiento real: Google Analytics solo mide si la persona acepta.
   La elección se guarda en localStorage (decuriosos-consent). */
(function () {
  "use strict";
  var CLAVE = "decuriosos-consent";
  var banner = null;
  var temporizador = null;
  var yaProgramado = false;

  function eleccion() {
    try { return window.localStorage.getItem(CLAVE); } catch (e) { return null; }
  }
  function guardar(valor) {
    try { window.localStorage.setItem(CLAVE, valor); } catch (e) {}
    window.__dcConsent = valor;
  }
  function borrarCookiesGA() {
    document.cookie.split(";").forEach(function (parte) {
      var nombre = parte.split("=")[0].trim();
      if (nombre === "_ga" || nombre.indexOf("_ga_") === 0) {
        [window.location.hostname, "." + window.location.hostname.replace(/^www\./, "")].forEach(function (dominio) {
          document.cookie = nombre + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=" + dominio;
        });
        document.cookie = nombre + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
      }
    });
  }
  function aplicar(valor) {
    guardar(valor);
    if (typeof window.gtag === "function") {
      window.gtag("consent", "update", {
        analytics_storage: valor === "accepted" ? "granted" : "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied"
      });
    }
    if (valor === "accepted") {
      if (typeof window.__dcCargarGA === "function") window.__dcCargarGA();
      window.__dcUltimaRutaMedida = null;
      if (typeof window.decuriososPageView === "function") window.decuriososPageView();
    } else {
      borrarCookiesGA();
    }
  }

  function estilos() {
    if (document.getElementById("dc-cookies-estilos")) return;
    var css = document.createElement("style");
    css.id = "dc-cookies-estilos";
    css.textContent =
      ".dc-cookies{position:fixed;left:1rem;right:1rem;bottom:1rem;z-index:80;max-width:26rem;margin-inline:auto;" +
      "background:var(--surface,#fffaf0);color:var(--text,#3e2f25);border:1px solid var(--border,#e2cda9);" +
      "border-radius:1.4rem;box-shadow:0 18px 45px rgba(62,47,37,.22);padding:1rem 1.1rem;" +
      "font-family:var(--font-body,Nunito,system-ui,sans-serif);animation:dc-cookies-entra .45s ease both}" +
      "@media(min-width:768px){.dc-cookies{left:auto;right:1.5rem;margin-inline:0}}" +
      "@keyframes dc-cookies-entra{from{opacity:0;transform:translateY(1rem)}to{opacity:1;transform:none}}" +
      ".dc-cookies-cabecera{display:flex;align-items:center;gap:.65rem;margin-bottom:.35rem}" +
      ".dc-cookies-cabecera img{width:2.4rem;height:2.4rem;border-radius:.8rem;object-fit:cover}" +
      ".dc-cookies h2{font-family:var(--font-display,\"Baloo 2\",system-ui,sans-serif);font-size:1.1rem;margin:0}" +
      ".dc-cookies p{margin:.25rem 0 .85rem;font-size:.94rem;line-height:1.5;color:var(--dim,#6f5847)}" +
      ".dc-cookies a{color:var(--accent,#9c4a24);font-weight:800}" +
      ".dc-cookies-botones{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}" +
      ".dc-cookies button{min-height:2.9rem;border-radius:999px;font:inherit;font-weight:900;cursor:pointer;padding:.6rem 1rem}" +
      ".dc-cookies-aceptar{border:0;background:var(--accent,#9c4a24);color:var(--on-accent,#fff7ea)}" +
      ".dc-cookies-rechazar{border:1px solid var(--border,#e2cda9);background:transparent;color:var(--text,#3e2f25)}" +
      ".dc-cookies button:focus-visible{outline:3px solid var(--accent,#9c4a24);outline-offset:2px}" +
      ".dc-cookies-enlace{border:0;background:none;padding:0;font:inherit;color:var(--accent,#9c4a24);font-weight:800;cursor:pointer;text-decoration:underline}" +
      "@media(prefers-reduced-motion:reduce){.dc-cookies{animation:none}}";
    document.head.appendChild(css);
  }

  function ajustarPosicion() {
    if (!banner) return;
    var pila = document.querySelector(".pila-inferior");
    var alto = pila ? pila.getBoundingClientRect().height : 0;
    banner.style.bottom = (alto > 0 ? alto + 12 : 16) + "px";
  }

  function cerrar() {
    if (banner) banner.remove();
    banner = null;
    window.removeEventListener("resize", ajustarPosicion);
  }

  function mostrar() {
    if (banner) { ajustarPosicion(); return; }
    estilos();
    banner = document.createElement("section");
    banner.className = "dc-cookies";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Aviso de cookies");
    banner.innerHTML =
      '<div class="dc-cookies-cabecera"><img src="/img/logos/logo-gato-jefe.png" alt="" width="72" height="72">' +
      "<h2>Cookies, sin drama</h2></div>" +
      "<p>Usamos cookies de medición (Google Analytics) para saber qué episodios gustan más. " +
      'Sin publicidad. Puedes leer el detalle en <a href="/legal#cookies">nuestra política de cookies</a>.</p>' +
      '<div class="dc-cookies-botones">' +
      '<button type="button" class="dc-cookies-rechazar">Rechazar</button>' +
      '<button type="button" class="dc-cookies-aceptar">Aceptar</button></div>';
    banner.querySelector(".dc-cookies-aceptar").addEventListener("click", function () { aplicar("accepted"); cerrar(); });
    banner.querySelector(".dc-cookies-rechazar").addEventListener("click", function () { aplicar("rejected"); cerrar(); });
    document.body.appendChild(banner);
    ajustarPosicion();
    window.addEventListener("resize", ajustarPosicion);
    if (window.ResizeObserver) {
      var pila = document.querySelector(".pila-inferior");
      if (pila) new ResizeObserver(ajustarPosicion).observe(pila);
    }
  }

  estilos();
  window.decuriososAbrirCookies = mostrar;

  document.addEventListener("click", function (evento) {
    if (evento.target.closest && evento.target.closest("[data-cookies]")) {
      evento.preventDefault();
      mostrar();
    }
  });

  if (!eleccion()) {
    var alHacerScroll = function () {
      if (yaProgramado || window.scrollY < 40) return;
      yaProgramado = true;
      window.removeEventListener("scroll", alHacerScroll);
      temporizador = window.setTimeout(mostrar, 2500);
    };
    window.addEventListener("scroll", alHacerScroll, { passive: true });
  }
})();
