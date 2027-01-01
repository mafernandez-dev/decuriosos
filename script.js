/* ============================================================
   DEcuriosos — PODCAST ABSURDO · script.js
   ------------------------------------------------------------
   JavaScript sin frameworks. Controla:
   - Rutas limpias: /articulos/<slug>/ y /categorias/<slug>/
     (en local usa #/articulos/<slug> para abrir con doble clic).
   - Buscador, filtros por categoría y hoja de categorías.
   - Artículo con índice, TL;DR, datos, veredicto y relacionados.
   - Reproductor global que sigue sonando al navegar.
   - Meta tags únicos, canonical, Open Graph, Twitter Cards y
     JSON-LD WebSite / ItemList / BlogPosting / FAQPage.
   - Mantenimiento con noindex,nofollow y bypass ?qa=1.
   - Página 404 con enlaces útiles.
   Los episodios se editan en el panel admin (Supabase).
   episodios-respaldo.js es solo el índice ligero (config,
   categorías y metadatos) y se regenera desde Supabase en el
   build; el contenido y las fuentes de cada episodio viven en
   datos/episodios/<slug>.js y se cargan solo al abrirlo.
   ============================================================ */
(function () {
  "use strict";

  /* La SPA controla el scroll: sin esto el navegador restaura la
     posición de la visita anterior al entrar/recargar y la portada
     abre abajo, en el footer, en vez de en el header/hero. El
     <head> ya lo pone en manual antes del primer pintado; aquí se
     repite por si llega un HTML cacheado anterior. */
  if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
  }

  var DATA = window.PODCAST_DATA || {};
  var CONFIG = DATA.config || {};
  /* Categoría con estreno programado (visibleDesde): invisible
     —sin chip, hoja ni ruta— hasta su día en America/Mexico_City.
     Así «Archivos raros» no se anuncia antes del piloto. */
  var HOY_MX = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(new Date());
  function categoriaVisible(c) {
    var desde = String((c && c.visibleDesde) || "").slice(0, 10);
    return !desde || desde <= HOY_MX;
  }
  var CATEGORIAS = (Array.isArray(DATA.categorias) ? DATA.categorias : []).filter(categoriaVisible);
  /* Miniaturas de categoría (ilustraciones de Miguel, 2026-12-25) */
  var MINIATURAS_CATEGORIA = {
    "misterios-domesticos": "/img/categoria-misterios-domesticos.svg",
    "animales-con-problemas-humanos": "/img/categoria-animales.svg",
    "que-pasaria-si": "/img/categoria-que-pasaria-si.svg",
    "ciencia-sin-bata": "/img/categoria-ciencia-sin-bata.svg",
    "historia-mal-contada": "/img/categoria-historia-mal-contada.svg",
    "archivos-raros": "https://dgiqjyjzgdwjflcbowlz.supabase.co/storage/v1/object/public/article-covers/categorias/categoria-archivos-raros-thumb.webp"
  };
  var MINIATURA_TODOS = "/img/categoria-todos.svg";
  /* Portadas panorámicas completas para el encabezado de categoría */
  var PORTADAS_CATEGORIA = {
    "misterios-domesticos": "/img/portada-categoria-misterios-domesticos.svg",
    "animales-con-problemas-humanos": "/img/portada-categoria-animales.svg",
    "que-pasaria-si": "/img/portada-categoria-que-pasaria-si.svg",
    "ciencia-sin-bata": "/img/portada-categoria-ciencia-sin-bata.svg",
    "historia-mal-contada": "/img/portada-categoria-historia-mal-contada.svg",
    "archivos-raros": "https://dgiqjyjzgdwjflcbowlz.supabase.co/storage/v1/object/public/article-covers/categorias/categoria-archivos-raros.webp"
  };
  CATEGORIAS.forEach(function (c) {
    if (MINIATURAS_CATEGORIA[c.slug]) { c.imagen = MINIATURAS_CATEGORIA[c.slug]; c.ancho = 384; c.alto = 384; }
    if (PORTADAS_CATEGORIA[c.slug]) c.portada = PORTADAS_CATEGORIA[c.slug];
  });
  /* Rotación por fecha: el episodio más nuevo va primero y los viejos
     descienden solos al carrusel de "Más episodios". Desempate por id descendente y slug, para que
     el orden sea el mismo en la SPA y en el prerender. */
  function compararEpisodios(a, b) {
    var fa = String(a.fechaPublicacion || ""), fb = String(b.fechaPublicacion || "");
    if (fa !== fb) return fa < fb ? 1 : -1;
    var ia = Number(a.id) || 0, ib = Number(b.id) || 0;
    if (ia !== ib) return ib - ia;
    return String(a.slug).localeCompare(String(b.slug));
  }
  /* Publicación programada: un episodio con fecha futura
     (publicaEl o fechaPublicacion, YYYY-MM-DD) queda oculto de
     todo —tarjetas, buscador, favoritos, cola, Sorpréndeme,
     conteos y ruta directa (404)— hasta que llega su día en
     America/Mexico_City. Ese día aparece solo, con «Nuevo». */
  function yaPublicado(ep) {
    var fecha = String((ep && (ep.publicaEl || ep.fechaPublicacion)) || "").slice(0, 10);
    return !fecha || fecha <= HOY_MX;
  }
  var EPISODIOS = (Array.isArray(DATA.episodios) ? DATA.episodios : []).filter(function (ep) {
    return ep && ep.slug && ep.titulo && yaPublicado(ep);
  }).sort(compararEpisodios);
  /* Solo los 3 episodios más recientes llevan la etiqueta "Nuevo";
     al publicar otros, la etiqueta pasa sola a los nuevos. */
  var SLUGS_NUEVOS = {};
  EPISODIOS.slice(0, 3).forEach(function (ep) { SLUGS_NUEVOS[ep.slug] = true; });
  /* Para el bloque «Sigue tu curiosidad» solo se anuncia el próximo
     episodio programado (título, categoría y fecha), aunque su
     categoría aún no sea visible: así el piloto de «Archivos raros»
     se anuncia antes del estreno sin que la categoría tenga chip,
     hoja ni ruta. Sigue fuera de EPISODIOS, así que no se puede
     abrir, buscar ni reproducir antes de su día y tampoco entra al
     sitemap ni al JSON-LD. Los anuncios rotan cada lunes sin audio: no se
     puede reproducir ni abrir antes de su día. */
  var EPISODIOS_PROGRAMADOS = (Array.isArray(DATA.episodios) ? DATA.episodios : [])
    .concat(Array.isArray(DATA.config && DATA.config.anunciosProximos) ? DATA.config.anunciosProximos : [])
    .filter(function (ep, i, arr) {
      return ep && ep.slug && ep.titulo && !yaPublicado(ep) &&
        arr.findIndex(function (x) { return x && x.slug === ep.slug; }) === i;
    }).sort(function (a, b) {
    var fa = String(a.publicaEl || a.fechaPublicacion || "");
    var fb = String(b.publicaEl || b.fechaPublicacion || "");
    return fa < fb ? -1 : fa > fb ? 1 : 0;
  });

  /* Carga diferida del contenido: el índice ligero no trae el texto
     completo ni las fuentes (eso era ~75% del peso y crecía con cada
     episodio). Cada artículo prerenderizado incluye su archivo de
     contenido antes de script.js; al navegar desde la portada se
     precarga al pasar el cursor/foco sobre la tarjeta y, si aun así
     no llegó, se pide al abrir el episodio. */
  var CONTENIDOS_CARGANDO = {};
  function aplicarContenido(ep) {
    var detalle = (window.PODCAST_CONTENIDOS || {})[ep.slug];
    if (!detalle) return false;
    ep.contenido = typeof detalle.contenido === "string" ? detalle.contenido : "";
    ep.fuentes = Array.isArray(detalle.fuentes) ? detalle.fuentes : [];
    ep._contenidoCargado = true;
    return true;
  }
  EPISODIOS.forEach(aplicarContenido);
  function cargarContenido(ep) {
    if (!ep) return Promise.resolve(false);
    if (ep._contenidoCargado || typeof ep.contenido === "string") return Promise.resolve(true);
    if (aplicarContenido(ep)) return Promise.resolve(true);
    if (CONTENIDOS_CARGANDO[ep.slug]) return CONTENIDOS_CARGANDO[ep.slug];
    CONTENIDOS_CARGANDO[ep.slug] = new Promise(function (resolve) {
      var script = document.createElement("script");
      script.src = (window.location.protocol === "file:" ? "datos/episodios/" : "/datos/episodios/") +
        encodeURIComponent(ep.slug) + ".js";
      script.async = true;
      script.onload = function () { resolve(aplicarContenido(ep)); };
      script.onerror = function () {
        delete CONTENIDOS_CARGANDO[ep.slug];
        script.remove();
        resolve(false);
      };
      document.head.appendChild(script);
    });
    return CONTENIDOS_CARGANDO[ep.slug];
  }
  function precargarContenido(evento) {
    var enlace = evento.target && evento.target.closest
      ? evento.target.closest('a[data-route^="/articulos/"]') : null;
    if (!enlace) return;
    var slug = enlace.getAttribute("data-route").replace(/^\/articulos\//, "").replace(/\/$/, "");
    var ep = EPISODIOS.find(function (e) { return e.slug === slug; });
    if (ep) cargarContenido(ep);
  }

  var app = document.getElementById("app");
  var miniRoot = document.getElementById("mini-reproductor");
  var audio = document.getElementById("audio-global");
  var anuncios = document.getElementById("anuncios");
  var params = new URLSearchParams(window.location.search);
  var esArchivoLocal = window.location.protocol === "file:";
  var usarHash = esArchivoLocal || CONFIG.usarUrlsLimpias === false;
  var movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.documentElement.classList.add("js");
  document.documentElement.lang = CONFIG.idioma || "es-MX";

  var estado = {
    ruta: "/",
    tipo: "inicio",
    categoriaSlug: "",
    busqueda: params.get("buscar") || "",
    soloFavoritos: false,
    cola: [],
    tema: "auto",
    dormirMin: 0,
    dormirTimer: null,
    hojaAbierta: false,
    buscadorAbierto: !!params.get("buscar"),
    ultimoFoco: null,
    reproductor: {
      slug: "",
      sonando: false,
      tiempo: 0,
      duracion: 0,
      velocidad: 1
    }
  };

  /* --------------------------- Iconos SVG --------------------------- */
  var ICONOS = {
    cafe: '<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a3.5 3.5 0 0 1 0 7H17"/><path d="M7 3v2M11 3v2"/>',
    inicio: '<path d="m3 10.5 9-7.5 9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    categorias: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    audifonos: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="7" rx="2"/><rect x="17" y="14" width="4" height="7" rx="2"/><path d="M19 21h-4"/>',
    volver: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
    retroceder: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    adelantar: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>',
    lavadora: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="13" r="4.5"/><path d="M8 6h.01M11 6h5"/>',
    gato: '<path d="M5 10V4l4 3h6l4-3v6a7 7 0 1 1-14 0z"/><path d="M9 14h.01M15 14h.01M10 17c.6.5 1.4.5 2 0"/>',
    luna: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
    corazon: '<path d="M12 20.5S3.5 15.4 3.5 9.6A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.5 2.9c0 5.8-8.5 10.9-8.5 10.9z"/>',
    dado: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>',
    compartir: '<circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="m8.4 10.8 6.7-4M8.4 13.2l6.7 4"/>',
    siguiente: '<path d="M6 5.5v13l8.5-6.5z"/><path d="M17.5 5.5v13"/>',
    anterior: '<path d="M18 5.5v13L9.5 12z"/><path d="M6.5 5.5v13"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/>',
    lista: '<path d="M8.5 6.5h12M8.5 12h12M8.5 17.5h12"/><path d="M4 6.5h.01M4 12h.01M4 17.5h.01"/>',
    facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
    instagram: '<rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><path d="M17.4 6.6h.01"/>',
    tiktok: '<path d="M9 12.5a4 4 0 1 0 4 4V4.5a5.2 5.2 0 0 0 5 5"/>',
    matraz: '<path d="M10 3h4"/><path d="M10.5 3v5.2L5.6 17a2.4 2.4 0 0 0 2.1 3.6h8.6A2.4 2.4 0 0 0 18.4 17L13.5 8.2V3"/><path d="M8 14.5h8"/><path d="M10.5 17.5h.01M13.5 15.8h.01"/>',
    pergamino: '<path d="M7 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7"/><path d="M7 4a2 2 0 1 0 0 4h11"/><path d="M7 20a2 2 0 1 1 0-4h11"/><path d="M11 9.5h5M11 13h5"/>'
  };

  var REDES = [
    { nombre: "Facebook", icono: "facebook", url: "https://www.facebook.com/share/1AQQNrHrTE/" },
    { nombre: "Instagram", icono: "instagram", url: "https://www.instagram.com/decuriosos.oficial" },
    { nombre: "TikTok", icono: "tiktok", url: "https://www.tiktok.com/@decuriosos.com" }
  ];

  function redesHtml() {
    return '<nav class="pie-redes" aria-label="Redes sociales de DeCuriosos">' +
      REDES.map(function (r) {
        return '<a href="' + r.url + '" target="_blank" rel="noopener noreferrer" aria-label="DeCuriosos en ' + r.nombre + ' (se abre en otra pestaña)">' + icono(r.icono) + "</a>";
      }).join("") + "</nav>";
  }

  function icono(nombre, clase) {
    if (nombre === "play") {
      return '<svg class="' + (clase || "icono") + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
    }
    if (nombre === "corazon-lleno") {
      return '<svg class="' + (clase || "icono") + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 20.5S3.5 15.4 3.5 9.6A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.5 2.9c0 5.8-8.5 10.9-8.5 10.9z"/></svg>';
    }
    if (nombre === "pausa") {
      return '<svg class="' + (clase || "icono") + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
    }
    return '<svg class="' + (clase || "icono") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONOS[nombre] || "") + "</svg>";
  }

  function iconoCategoria(nombre) {
    if (nombre === "Misterios Domésticos") return "lavadora";
    if (nombre === "Animales con problemas humanos") return "gato";
    if (nombre === "Ciencia sin bata") return "matraz";
    if (nombre === "Historia mal contada") return "pergamino";
    return "luna";
  }

  /* --------------------------- Utilidades --------------------------- */
  function escapar(texto) {
    return String(texto == null ? "" : texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function slugify(texto) {
    return String(texto || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 90) || "seccion";
  }

  function recortar(texto, maximo) {
    var limpio = String(texto || "").replace(/\s+/g, " ").trim();
    if (limpio.length <= maximo) return limpio;
    var corte = limpio.slice(0, maximo - 1);
    var antesDeBarra = corte.split("|")[0].trim();
    if (antesDeBarra.length >= 20 && antesDeBarra.length <= maximo) return antesDeBarra;
    corte = corte.replace(/\s+\S*$/, "").replace(/[ ,;:—-]+$/, "");
    return corte + "…";
  }

  function categoriaPorNombre(nombre) {
    return CATEGORIAS.find(function (c) { return c.nombre === nombre; }) || CATEGORIAS[0] || {
      nombre: nombre || "Episodios",
      slug: slugify(nombre || "episodios"),
      descripcion: "",
      imagen: CONFIG.imagenPrincipal || "",
      alt: CONFIG.altImagenPrincipal || "",
      ancho: CONFIG.anchoImagenPrincipal || 1408,
      alto: CONFIG.altoImagenPrincipal || 1760
    };
  }

  function categoriaPorSlug(slug) {
    return CATEGORIAS.find(function (c) { return c.slug === slug; }) || null;
  }

  function episodioPorSlug(slug) {
    return EPISODIOS.find(function (ep) { return ep.slug === slug; }) || null;
  }

  function imagenEpisodio(ep) {
    var cat = categoriaPorNombre(ep.categoria);
    return {
      src: ep.imagen || cat.imagen || CONFIG.imagenPrincipal || "",
      alt: ep.altImagen || cat.alt || CONFIG.altImagenPrincipal || ("Ilustración del episodio " + ep.titulo),
      ancho: ep.anchoImagen || cat.ancho || CONFIG.anchoImagenPrincipal || 1408,
      alto: ep.altoImagen || cat.alto || CONFIG.altoImagenPrincipal || 1760
    };
  }

  function fechaLegible(fecha) {
    if (!fecha) return "";
    var d = new Date(fecha + "T12:00:00");
    if (isNaN(d.getTime())) return fecha;
    return new Intl.DateTimeFormat(CONFIG.idioma || "es-MX", {
      day: "numeric", month: "long", year: "numeric"
    }).format(d);
  }

  function duracionISO(duracion) {
    var m = String(duracion || "").match(/(\d+):(\d{2})/);
    if (!m) return undefined;
    return "PT" + Number(m[1]) + "M" + Number(m[2]) + "S";
  }

  function anunciar(mensaje) {
    if (anuncios) anuncios.textContent = mensaje;
  }

  function vibrar() {
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) { /* sin vibración */ }
  }

  /* ---------- Preferencias locales (sin cuentas) ----------
     Favoritos, escuchados y tema viven en localStorage del
     navegador: nada sale del dispositivo. */
  function leerLocal(clave, defecto) {
    try {
      var crudo = window.localStorage.getItem(clave);
      return crudo == null ? defecto : JSON.parse(crudo);
    } catch (e) { return defecto; }
  }
  function guardarLocal(clave, valor) {
    try { window.localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* modo privado */ }
  }
  var FAVORITOS = {};
  (leerLocal("dc-favoritos", []) || []).forEach(function (slug) { FAVORITOS[slug] = true; });
  var ESCUCHADOS = {};
  (leerLocal("dc-escuchados", []) || []).forEach(function (slug) { ESCUCHADOS[slug] = true; });

  function esFavorito(slug) { return !!FAVORITOS[slug]; }
  /* Chispa celebrando: saltito breve, no bloquea nada. */
  var celebrandoChispa = false;
  function celebrarChispa() {
    try {
      if (celebrandoChispa) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      celebrandoChispa = true;
      var img = document.createElement("img");
      img.src = "/img/chispa/celebrando.svg";
      img.alt = ""; img.setAttribute("aria-hidden", "true");
      img.className = "chispa-celebra";
      var limpiar = function () { img.remove(); celebrandoChispa = false; };
      img.addEventListener("animationend", limpiar, { once: true });
      document.body.appendChild(img);
      /* Respaldo por si animationend no llega; la animación CSS lleva
         forwards, así que nunca reaparece entre el fin y la limpieza. */
      setTimeout(limpiar, 1750);
    } catch (e) { celebrandoChispa = false; /* sin celebración */ }
  }
  function alternarFavorito(slug) {
    var ep = episodioPorSlug(slug);
    if (FAVORITOS[slug]) delete FAVORITOS[slug];
    else FAVORITOS[slug] = true;
    guardarLocal("dc-favoritos", Object.keys(FAVORITOS));
    if (FAVORITOS[slug]) celebrarChispa();
    anunciar((FAVORITOS[slug] ? "Agregado a favoritos: " : "Quitado de favoritos: ") + (ep ? ep.titulo : slug));
    document.querySelectorAll('[data-favorito="' + slug + '"]').forEach(function (boton) {
      var activo = esFavorito(slug);
      boton.setAttribute("aria-pressed", String(activo));
      boton.classList.toggle("activo", activo);
      boton.innerHTML = icono(activo ? "corazon-lleno" : "corazon", boton.dataset.iconoClase || "icono");
      if (ep) boton.setAttribute("aria-label", (activo ? "Quitar de favoritos: " : "Agregar a favoritos: ") + ep.titulo);
    });
    /* Si el filtro de favoritos está activo, la lista se refresca sola;
       en la portada, el bloque de curiosidad refleja el cambio al momento. */
    if (estado.soloFavoritos && document.getElementById("lista-episodios")) actualizarLista();
    else actualizarBloqueCuriosidad();
  }
  function marcarEscuchado(slug) {
    if (!slug || ESCUCHADOS[slug]) return;
    ESCUCHADOS[slug] = true;
    guardarLocal("dc-escuchados", Object.keys(ESCUCHADOS));
    celebrarChispa();
  }

  /* Tema claro/oscuro/automático: data-theme en <html> manda sobre
     prefers-color-scheme (ver styles.css). El arranque sin parpadeo
     lo hace un script inline en index.html y en el prerender. */
  function aplicarTema() {
    var tema = leerLocal("dc-tema", "auto");
    estado.tema = tema === "claro" || tema === "oscuro" ? tema : "auto";
    if (estado.tema === "auto") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", estado.tema);
    var oscuro = estado.tema === "oscuro" ||
      (estado.tema === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) {
      meta.setAttribute("content", oscuro ? "#241a13" : "#fbf3e4");
    });
    document.querySelectorAll('[data-action="tema"]').forEach(function (boton) {
      boton.innerHTML = icono(oscuro ? "sol" : "luna");
      boton.setAttribute("aria-label", "Tema: " + estado.tema + ". Toca para cambiar entre automático, claro y oscuro");
    });
  }
  function ciclarTema() {
    var orden = ["auto", "claro", "oscuro"];
    var siguiente = orden[(orden.indexOf(estado.tema) + 1) % orden.length];
    guardarLocal("dc-tema", siguiente);
    aplicarTema();
    anunciar("Tema " + siguiente);
  }
  function botonTema() {
    var oscuro = estado.tema === "oscuro" ||
      (estado.tema === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    return '<button class="boton-icono" type="button" data-action="tema" aria-label="Tema: ' + estado.tema +
      '. Toca para cambiar entre automático, claro y oscuro">' + icono(oscuro ? "sol" : "luna") + "</button>";
  }


  /* Lector Kidory (solo se ve en teléfonos): preferencias locales. */
  var LECTOR = leerLocal("dc-lector-kidory", {}) || {};
  LECTOR = {
    modo: LECTOR.modo === "audio" ? "audio" : "texto",
    brillo: Math.min(115, Math.max(70, Number(LECTOR.brillo) || 100)),
    tono: ["claro","medio","oscuro"].indexOf(LECTOR.tono) >= 0 ? LECTOR.tono : "medio",
    tamano: Math.min(26, Math.max(16, Number(LECTOR.tamano) || 20)),
    alineacion: ["left","center","justify"].indexOf(LECTOR.alineacion) >= 0 ? LECTOR.alineacion : "left",
    panel: true
  };
  function guardarLector(){ guardarLocal("dc-lector-kidory", {modo:LECTOR.modo,brillo:LECTOR.brillo,tono:LECTOR.tono,tamano:LECTOR.tamano,alineacion:LECTOR.alineacion}); }
  function aplicarLector(){
    var art=document.querySelector(".kidory-seccion"); if(!art) return;
    art.dataset.lectorModo=LECTOR.modo; art.dataset.lectorTono=LECTOR.tono;
    art.style.setProperty("--kidory-brillo", LECTOR.brillo+"%");
    art.style.setProperty("--kidory-tamano", LECTOR.tamano+"px");
    art.style.setProperty("--kidory-alineacion", LECTOR.alineacion);
    document.querySelectorAll("[data-lector-modo]").forEach(function(b){var a=b.getAttribute("data-lector-modo")===LECTOR.modo;b.classList.toggle("activo",a);b.setAttribute("aria-pressed",String(a));});
    document.querySelectorAll("[data-lector-tono]").forEach(function(b){var a=b.getAttribute("data-lector-tono")===LECTOR.tono;b.classList.toggle("activo",a);b.setAttribute("aria-pressed",String(a));});
    document.querySelectorAll("[data-lector-alineacion]").forEach(function(b){var a=b.getAttribute("data-lector-alineacion")===LECTOR.alineacion;b.classList.toggle("activo",a);b.setAttribute("aria-pressed",String(a));});
    var r=document.getElementById("kidory-brillo"); if(r) r.value=LECTOR.brillo;
    var t=document.getElementById("kidory-tamano"); if(t) t.textContent=LECTOR.tamano;
    var panel=document.getElementById("kidory-panel"); if(panel) panel.hidden=!LECTOR.panel;
    var btn=document.querySelector('[data-action="lector-panel"]'); if(btn) btn.setAttribute("aria-expanded",String(LECTOR.panel));
  }
  function lectorCabeceraHtml(ep){
    return '<div class="kidory-lector" aria-label="Modo de lectura">' +
      '<button class="kidory-volver" type="button" data-action="lector-volver" aria-label="Volver a la sección del episodio">' + icono("volver") + '</button>' +
      '<div class="kidory-toggle" role="group" aria-label="Audio o texto">' +
        '<button type="button" data-lector-modo="audio" aria-pressed="false">Audio</button>' +
        '<button type="button" data-lector-modo="texto" aria-pressed="true">Texto</button>' +
      '</div>' +
      '<button class="kidory-sol" type="button" data-action="lector-panel" aria-expanded="true" aria-controls="kidory-panel" aria-label="Ajustes de lectura: brillo, tono, tamaño y alineación">' + icono("sol") + '</button>' +
    '</div>' +
    '<p class="kidory-categoria">' + escapar(ep.categoria) + '</p>' +
    '<h2 class="kidory-titulo">' + escapar(ep.titulo) + '</h2>';
  }
  function lectorPanelHtml(){
    return '<section id="kidory-panel" class="kidory-panel" aria-label="Ajustes de lectura">' +
        '<div class="kidory-brillo-fila"><span class="kidory-sol-mini" aria-hidden="true">☀</span><label class="sr-only" for="kidory-brillo">Brillo del lector</label><input id="kidory-brillo" type="range" min="65" max="115" step="1" value="100"><span class="kidory-sol-grande" aria-hidden="true">☀</span></div>' +
        '<div class="kidory-tonos" role="group" aria-label="Tono del fondo">' +
          '<button type="button" class="tono-claro" data-lector-tono="claro" aria-label="Tono café claro" aria-pressed="false"></button>' +
          '<button type="button" class="tono-medio" data-lector-tono="medio" aria-label="Tono café medio" aria-pressed="false"></button>' +
          '<button type="button" class="tono-oscuro" data-lector-tono="oscuro" aria-label="Tono chocolate" aria-pressed="false"></button>' +
        '</div>' +
        '<div class="kidory-tamano-fila"><button type="button" data-action="lector-menos" aria-label="Letra más pequeña">−</button><strong id="kidory-tamano">20</strong><button type="button" data-action="lector-mas" aria-label="Letra más grande">+</button></div>' +
        '<div class="kidory-alineacion" role="group" aria-label="Alineación del texto">' +
          '<button type="button" data-lector-alineacion="left" aria-label="Alinear a la izquierda" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h13"/></svg></button>' +
          '<button type="button" data-lector-alineacion="center" aria-label="Centrar" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M5.5 18h13"/></svg></button>' +
          '<button type="button" data-lector-alineacion="justify" aria-label="Justificar" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>' +
        '</div>' +
      '</section>';
  }
  function lectorAudioHtml(ep){
    var img = imagenEpisodio(ep);
    var sonando = estado.reproductor.slug === ep.slug && estado.reproductor.sonando;
    return '<div class="kidory-audio">' +
      imgHtml({ src: img.src, alt: "", ancho: img.ancho, alto: img.alto, clase: "kidory-audio-portada" }) +
      '<div class="kidory-barras" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
      '<button class="kidory-play" type="button" data-play="' + escapar(ep.slug) + '" aria-pressed="' + sonando + '" aria-label="' + (sonando ? "Pausar " : "Reproducir ") + escapar(ep.titulo) + '">' + icono(sonando ? "pausa" : "play") + '</button>' +
      '<p class="kidory-duracion">' + escapar(ep.duracion || "") + '</p>' +
      '<div class="kidory-velocidades" role="group" aria-label="Velocidad de reproducción">' +
        [1,1.25,1.5].map(function(v){ return '<button type="button" data-lector-velocidad="' + v + '" aria-pressed="' + (estado.reproductor.velocidad===v) + '">' + v + '×</button>'; }).join("") +
      '</div></div>';
  }

  /* ------------------------------ Rutas ------------------------------ */
  function rutaArticulo(slug) { return "/articulos/" + slug + "/"; }
  function rutaCategoria(slug) { return "/categorias/" + slug + "/"; }

  function hrefRuta(ruta) {
    if (usarHash) return "#" + ruta;
    /* Absoluta desde la base del sitio: un enlace relativo se rompe
       al abrirlo en otra pestaña desde /articulos/<slug>/ y confunde
       a rastreadores que no ejecutan el router. */
    return baseDelSitio() + ruta.replace(/^\//, "");
  }

  function rutaActual() {
    if (/\/404\.html$/.test(window.location.pathname)) return "/404/";
    if (window.location.hash.indexOf("#/") === 0) {
      var desdeHash = window.location.hash.slice(1);
      return desdeHash === "" ? "/" : desdeHash;
    }
    var path = window.location.pathname;
    var articulo = path.match(/\/articulos\/([^/]+)\/?$/);
    if (articulo) return rutaArticulo(decodeURIComponent(articulo[1]));
    var categoria = path.match(/\/categorias\/([^/]+)\/?$/);
    if (categoria) return rutaCategoria(decodeURIComponent(categoria[1]));
    if (/\/acerca-de\/?$/.test(path)) return "/acerca-de/";
    if (path.endsWith("/") || /\/index\.html$/.test(path)) return "/";
    var segmento = path.split("/").filter(Boolean).pop() || "";
    if (episodioPorSlug(segmento)) return rutaArticulo(segmento);
    return "/404/";
  }

  function baseDelSitio() {
    var path = window.location.pathname;
    var marcador = path.match(/^(.*)\/(articulos|categorias)\/[^/]+\/?$/);
    if (marcador) return marcador[1] + "/";
    var acerca = path.match(/^(.*)\/acerca-de\/?$/);
    if (acerca) return acerca[1] + "/";
    if (path.endsWith("/")) return path;
    return path.replace(/[^/]*$/, "");
  }

  function urlAbsoluta(ruta) {
    var sitio = String(CONFIG.urlSitio || "").replace(/\/$/, "");
    if (sitio) return sitio + ruta;
    if (/^https?:$/.test(window.location.protocol)) {
      return window.location.origin + baseDelSitio() + ruta.replace(/^\//, "");
    }
    return ruta;
  }

  function urlImagen(rutaImagen) {
    if (/^(data:|https?:\/\/)/.test(String(rutaImagen || ""))) return rutaImagen;
    var sitio = String(CONFIG.urlSitio || "").replace(/\/$/, "");
    if (sitio) return sitio + "/" + String(rutaImagen || "").replace(/^\//, "");
    try { return new URL(rutaImagen, document.baseURI).href; }
    catch (e) { return rutaImagen || ""; }
  }

  function navegar(ruta, reemplazar) {
    if (usarHash) {
      if (window.location.hash === "#" + ruta) {
        renderizar(true);
      } else if (reemplazar) {
        history.replaceState(null, "", "#" + ruta);
        renderizar(true);
      } else {
        window.location.hash = ruta;
      }
      return;
    }
    var destino = new URL(hrefRuta(ruta), document.baseURI);
    if (reemplazar) history.replaceState(null, "", destino.href);
    else history.pushState(null, "", destino.href);
    renderizar(true);
  }

  /* ------------------------- SEO: meta y JSON-LD ------------------------- */
  function ponerMeta(clave, contenido, esPropiedad) {
    if (contenido == null || contenido === "") return;
    var selector = esPropiedad ? 'meta[property="' + clave + '"]' : 'meta[name="' + clave + '"]';
    var el = document.head.querySelector(selector);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(esPropiedad ? "property" : "name", clave);
      document.head.appendChild(el);
    }
    el.setAttribute("content", contenido);
  }

  function actualizarHead(opciones) {
    var titulo = recortar(opciones.titulo || CONFIG.metaTitle || CONFIG.nombre, 60);
    var descripcion = recortar(opciones.descripcion || CONFIG.metaDescripcion || "", 155);
    var canonical = urlAbsoluta(opciones.ruta || "/");
    var imagen = urlImagen(opciones.imagen || CONFIG.imagenPrincipal || "");
    var alt = opciones.altImagen || CONFIG.altImagenPrincipal || "";

    document.title = titulo;
    if (window.decuriososPageView) window.decuriososPageView();
    document.documentElement.lang = CONFIG.idioma || "es-MX";
    ponerMeta("description", descripcion);
    ponerMeta("keywords", opciones.keywords || CONFIG.palabrasClave || "");
    ponerMeta("author", "DeCuriosos");
    ponerMeta("robots", opciones.robots || "index,follow,max-image-preview:large");

    var linkCanonical = document.head.querySelector('link[rel="canonical"]');
    if (!linkCanonical) {
      linkCanonical = document.createElement("link");
      linkCanonical.rel = "canonical";
      document.head.appendChild(linkCanonical);
    }
    linkCanonical.href = canonical;

    ponerMeta("og:type", opciones.tipoOg || "website", true);
    ponerMeta("og:site_name", CONFIG.nombre || "DeCuriosos", true);
    ponerMeta("og:locale", (CONFIG.idioma || "es-MX").replace("-", "_"), true);
    ponerMeta("og:title", titulo, true);
    ponerMeta("og:description", descripcion, true);
    ponerMeta("og:url", canonical, true);
    ponerMeta("og:image", imagen, true);
    ponerMeta("og:image:alt", alt, true);

    ponerMeta("twitter:card", "summary_large_image");
    ponerMeta("twitter:title", titulo);
    ponerMeta("twitter:description", descripcion);
    ponerMeta("twitter:image", imagen);
    ponerMeta("twitter:image:alt", alt);

    document.head.querySelectorAll("script[data-jsonld-dinamico]").forEach(function (s) { s.remove(); });
    (opciones.jsonLd || []).forEach(function (datos) {
      var script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute("data-jsonld-dinamico", "true");
      script.textContent = JSON.stringify(datos);
      document.head.appendChild(script);
    });
  }

  function organizacion() {
    return { "@type": "Organization", name: "DeCuriosos", url: urlAbsoluta("/") };
  }

  function jsonLdWebSite() {
    return {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: CONFIG.nombre,
      description: CONFIG.metaDescripcion,
      url: urlAbsoluta("/"),
      inLanguage: CONFIG.idioma || "es-MX",
      author: organizacion(),
      editor: { "@type": "Organization", name: "DeCuriosos", url: urlAbsoluta("/") },
      potentialAction: {
        "@type": "SearchAction",
        target: urlAbsoluta("/") + "?buscar={search_term_string}",
        "query-input": "required name=search_term_string"
      }
    };
  }

  function jsonLdPodcast() {
    return {
      "@context": "https://schema.org",
      "@type": "PodcastSeries",
      name: CONFIG.nombre,
      description: CONFIG.metaDescripcion,
      url: urlAbsoluta("/"),
      image: urlImagen(CONFIG.imagenPrincipal || ""),
      inLanguage: CONFIG.idioma || "es-MX",
      genre: ["Comedy", "Humor cotidiano"],
      author: organizacion(),
      editor: { "@type": "Organization", name: "DeCuriosos", url: urlAbsoluta("/") }
    };
  }

  function jsonLdItemList(episodios, nombre, ruta) {
    return {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: nombre,
      url: urlAbsoluta(ruta),
      numberOfItems: episodios.length,
      itemListElement: episodios.map(function (ep, i) {
        var img = imagenEpisodio(ep);
        return {
          "@type": "ListItem",
          position: i + 1,
          url: urlAbsoluta(rutaArticulo(ep.slug)),
          name: ep.titulo,
          image: urlImagen(img.src)
        };
      })
    };
  }

  function jsonLdBlogPosting(ep, textoPlano) {
    var img = imagenEpisodio(ep);
    var datos = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: ep.titulo,
      alternativeHeadline: ep.seoTitle || ep.titulo,
      description: recortar(ep.metaDescripcion || ep.descripcion, 155),
      image: [urlImagen(img.src)],
      datePublished: ep.fechaPublicacion || undefined,
      dateModified: ep.fechaModificacion || ep.fechaPublicacion || undefined,
      inLanguage: CONFIG.idioma || "es-MX",
      articleSection: ep.categoria,
      keywords: ep.palabraClave || "",
      wordCount: textoPlano ? textoPlano.split(/\s+/).filter(Boolean).length : undefined,
      articleBody: textoPlano || undefined,
      author: organizacion(),
      editor: { "@type": "Organization", name: "DeCuriosos", url: urlAbsoluta("/") },
      publisher: { "@type": "Organization", name: "DeCuriosos", url: urlAbsoluta("/") },
      mainEntityOfPage: { "@type": "WebPage", "@id": urlAbsoluta(rutaArticulo(ep.slug)) },
      isPartOf: { "@type": "PodcastSeries", name: CONFIG.nombre, url: urlAbsoluta("/") }
    };
    if (ep.audio) {
      datos.associatedMedia = {
        "@type": "AudioObject",
        name: ep.titulo,
        contentUrl: urlImagen(ep.audio),
        encodingFormat: "audio/mpeg",
        duration: duracionISO(ep.duracion),
        inLanguage: CONFIG.idioma || "es-MX"
      };
    }
    return datos;
  }

  /* Episodio como audio para buscadores: PodcastEpisode con su
     AudioObject (contentUrl, formato y duración ISO 8601). */
  function jsonLdEpisodio(ep) {
    var img = imagenEpisodio(ep);
    var datos = {
      "@context": "https://schema.org",
      "@type": "PodcastEpisode",
      name: ep.titulo,
      description: recortar(ep.metaDescripcion || ep.descripcion, 155),
      url: urlAbsoluta(rutaArticulo(ep.slug)),
      image: urlImagen(img.src),
      datePublished: ep.fechaPublicacion || undefined,
      inLanguage: CONFIG.idioma || "es-MX",
      partOfSeries: { "@type": "PodcastSeries", name: CONFIG.nombre, url: urlAbsoluta("/") },
      author: organizacion()
    };
    if (ep.audio) {
      datos.associatedMedia = {
        "@type": "AudioObject",
        name: ep.titulo,
        contentUrl: urlImagen(ep.audio),
        encodingFormat: "audio/mpeg",
        duration: duracionISO(ep.duracion),
        inLanguage: CONFIG.idioma || "es-MX"
      };
    }
    return datos;
  }

  function jsonLdFaq(preguntas) {
    return {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: CONFIG.idioma || "es-MX",
      mainEntity: preguntas.map(function (p) {
        return {
          "@type": "Question",
          name: p.pregunta,
          acceptedAnswer: { "@type": "Answer", text: p.respuesta }
        };
      })
    };
  }

  function jsonLdMigas(items) {
    return {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: items.map(function (item, i) {
        return {
          "@type": "ListItem",
          position: i + 1,
          name: item.nombre,
          item: urlAbsoluta(item.ruta)
        };
      })
    };
  }

  /* --------------------------- Markdown sencillo --------------------------- */
  function textoSinMarkdown(texto) {
    return String(texto || "")
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/^>\s?/gm, "")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/\*([^*]+)\*/g, "$1")
      .replace(/<u>([^<]+)<\/u>/g, "$1")
      .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  function inline(texto) {
    return escapar(texto)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/&lt;u&gt;([^&]+)&lt;\/u&gt;/g, "<u>$1</u>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  }

  function parsearArticulo(contenido) {
    var bloques = String(contenido || "").split(/\n\s*\n/);
    var h1 = "";
    var html = [];
    var encabezados = [];
    var preguntas = [];
    var idsUsados = {};
    var enFaq = false;
    var preguntaActual = null;
    var faqAbierto = false;
    var faqPrimera = true;
    function cerrarFaq() {
      if (faqAbierto) { html.push("</div></details>"); faqAbierto = false; }
    }

    function idUnico(texto) {
      var base = slugify(textoSinMarkdown(texto));
      var id = base;
      var n = 2;
      while (idsUsados[id]) { id = base + "-" + n; n += 1; }
      idsUsados[id] = true;
      return id;
    }

    bloques.forEach(function (crudo) {
      var bloque = crudo.trim();
      if (!bloque) return;

      if (bloque.indexOf("# ") === 0) {
        h1 = textoSinMarkdown(bloque.slice(2));
        return;
      }
      if (bloque.indexOf("### ") === 0) {
        var titulo3 = bloque.slice(4).trim();
        var id3 = idUnico(titulo3);
        encabezados.push({ nivel: 3, texto: textoSinMarkdown(titulo3), id: id3 });
        if (enFaq) {
          cerrarFaq();
          preguntaActual = { pregunta: textoSinMarkdown(titulo3), respuesta: "" };
          preguntas.push(preguntaActual);
          html.push('<details class="faq-item"' + (faqPrimera ? " open" : "") + '><summary><h3 id="' + id3 + '">' + inline(titulo3) + '</h3><span class="faq-flecha" aria-hidden="true">⌄</span></summary><div class="faq-respuesta">');
          faqPrimera = false;
          faqAbierto = true;
        } else {
          html.push('<h3 id="' + id3 + '" tabindex="-1">' + inline(titulo3) + "</h3>");
        }
        return;
      }
      if (bloque.indexOf("## ") === 0) {
        cerrarFaq();
        var titulo2 = bloque.slice(3).trim();
        var id2 = idUnico(titulo2);
        encabezados.push({ nivel: 2, texto: textoSinMarkdown(titulo2), id: id2 });
        html.push('<h2 id="' + id2 + '" tabindex="-1">' + inline(titulo2) + "</h2>");
        enFaq = /preguntas frecuentes/i.test(titulo2);
        preguntaActual = null;
        return;
      }
      if (bloque.indexOf("> ") === 0) {
        html.push("<blockquote><p>" + inline(bloque.replace(/^>\s?/gm, "")) + "</p></blockquote>");
        return;
      }
      var lineas = bloque.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
      var esLista = lineas.length > 0 && lineas.every(function (l) { return /^[-*]\s/.test(l); });
      var esOrdenada = lineas.length > 0 && lineas.every(function (l) { return /^\d+[.)]\s/.test(l); });
      if (esLista || esOrdenada) {
        var etiqueta = esOrdenada ? "ol" : "ul";
        html.push("<" + etiqueta + ">" + lineas.map(function (l) {
          return "<li>" + inline(l.replace(/^([-*]|\d+[.)])\s/, "")) + "</li>";
        }).join("") + "</" + etiqueta + ">");
        return;
      }
      var parrafo = bloque.replace(/\n/g, " ");
      html.push("<p>" + inline(parrafo) + "</p>");
      if (enFaq && preguntaActual && !preguntaActual.respuesta) {
        preguntaActual.respuesta = textoSinMarkdown(parrafo);
      }
    });

    cerrarFaq();
    return {
      h1: h1,
      html: html.join("\n"),
      encabezados: encabezados,
      preguntas: preguntas.filter(function (p) { return p.pregunta && p.respuesta; }),
      textoPlano: String(contenido || "").split(/\n\s*\n/).map(function (bloque) {
        return textoSinMarkdown(bloque);
      }).filter(Boolean).join("\n\n")
    };
  }


  /* Contenido que viene de Supabase: el cuerpo ya es HTML (lo
     genera el admin). Se limpia igual que en el prerender:
     fuera scripts/iframes y manejadores inline, H1 baja a H2,
     encabezados con id para el índice y FAQ desplegable. */
  function textoSinHtml(html) {
    return String(html || "")
      .replace(/<\/(p|h2|h3|blockquote|li)>/gi, "\n\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"')
      .replace(/&#0?39;/g, "'").replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">").replace(/&amp;/g, "&")
      .replace(/[ \t]+/g, " ")
      .split(/\n\s*\n/).map(function (b) { return b.trim(); })
      .filter(Boolean).join("\n\n");
  }

  function parsearHtml(contenido) {
    var html = String(contenido || "")
      .replace(/<(script|iframe|object|embed|form)[\s\S]*?<\/\1>/gi, "")
      .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, "")
      .replace(/(href\s*=\s*")javascript:[^"]*"/gi, '$1#"')
      .replace(/<h1(\s[^>]*)?>/gi, "<h2$1>").replace(/<\/h1>/gi, "</h2>");
    var preguntas = [];
    var encabezados = [];
    var idsUsados = {};
    function idUnico(texto) {
      var base = slugify(textoSinHtml(texto));
      var id = base;
      var n = 2;
      while (idsUsados[id]) { id = base + "-" + n; n += 1; }
      idsUsados[id] = true;
      return id;
    }
    html = html.replace(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi, function (todo, nivel, attrs, inner) {
      var existente = /\bid="([^"]+)"/i.exec(attrs || "");
      var id = existente ? existente[1] : idUnico(inner);
      if (existente) idsUsados[id] = true;
      encabezados.push({ nivel: Number(nivel), texto: textoSinHtml(inner), id: id });
      return existente ? todo : "<h" + nivel + attrs + ' id="' + id + '" tabindex="-1">' + inner + "</h" + nivel + ">";
    });
    var corte = html.search(/<h2[^>]*>[^<]*preguntas frecuentes/i);
    if (corte >= 0) {
      var finH2 = html.indexOf("</h2>", corte) + 5;
      var cola = html.slice(finH2);
      var primera = true;
      cola = cola.replace(/<h3([^>]*)>([\s\S]*?)<\/h3>\s*(<p[^>]*>[\s\S]*?<\/p>)/gi, function (todo, attrs, inner, parrafo) {
        preguntas.push({ pregunta: textoSinHtml(inner), respuesta: textoSinHtml(parrafo) });
        var abierto = primera ? " open" : "";
        primera = false;
        return '<details class="faq-item"' + abierto + '><summary><h3' + attrs + ">" + inner + '</h3><span class="faq-flecha" aria-hidden="true">⌄</span></summary><div class="faq-respuesta">' + parrafo + "</div></details>";
      });
      html = html.slice(0, finH2) + cola;
    }
    return {
      h1: "",
      html: html,
      encabezados: encabezados,
      preguntas: preguntas.filter(function (p) { return p.pregunta && p.respuesta; }).slice(0, 10),
      textoPlano: textoSinHtml(contenido)
    };
  }

  /* ------------------------------ Imágenes ------------------------------ */
  var PLACEHOLDER = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1408" height="1056" viewBox="0 0 1408 1056"><rect width="1408" height="1056" fill="#f6e8d2"/><circle cx="704" cy="470" r="150" fill="#e3b34c"/><rect x="430" y="650" width="548" height="70" rx="35" fill="#c96f4a"/></svg>'
  );

  /* Variantes responsivas vía el optimizador de imágenes de Vercel
     (/_vercel/image, configurado en vercel.json): el navegador elige
     el ancho según el tamaño real en pantalla y la densidad, en vez
     de descargar siempre el original de 1200px. El original queda
     como data-fallback y para og:image/JSON-LD. Los anchos deben
     estar en "images.sizes" de vercel.json. */
  /* Las portadas se reemplazaron en las mismas URL el 2026-12-24;
     versionarlas fuerza descarga nueva donde la caché guarda las viejas. */
  function versionarPortada(src) {
    return /article-covers/.test(src || "") && (src || "").indexOf("?") === -1 ? src + "?v=20261225" : src;
  }
  function urlOptimizada(src, ancho) {
    return "/_vercel/image?url=" + encodeURIComponent(src) + "&w=" + ancho + "&q=75";
  }
  function esOptimizable(src) {
    return /^https?:\/\//.test(src || "") || /^\/?img\//.test(src || "");
  }
  var ANCHOS_HERO = [640, 828, 1080, 1200];
  var SIZES_HERO = "(min-width: 1024px) 500px, (min-width: 768px) 44vw, calc(100vw - 2rem)";
  var ANCHOS_TARJETA = [400, 640, 828];
  var SIZES_TARJETA = "(min-width: 1024px) 360px, (min-width: 640px) 46vw, 82vw";

  function imgHtml(opciones) {
    var src = versionarPortada(opciones.src || "");
    var anchos = opciones.anchos || (opciones.prioritaria ? ANCHOS_HERO : ANCHOS_TARJETA);
    var sizes = opciones.sizes || (opciones.prioritaria ? SIZES_HERO : SIZES_TARJETA);
    var optimizable = esOptimizable(src);
    var srcset = optimizable
      ? anchos.map(function (w) { return urlOptimizada(src, w) + " " + w + "w"; }).join(", ")
      : "";
    return '<img src="' + escapar(optimizable ? urlOptimizada(src, opciones.prioritaria ? 828 : 640) : src) + '"' +
      (srcset ? ' srcset="' + escapar(srcset) + '" sizes="' + escapar(sizes) + '"' : "") +
      ' alt="' + escapar(opciones.alt || "") + '"' +
      ' width="' + Number(opciones.ancho || 1408) + '"' +
      ' height="' + Number(opciones.alto || 1056) + '"' +
      ' loading="' + (opciones.prioritaria ? "eager" : "lazy") + '"' +
      (opciones.prioritaria ? ' fetchpriority="high"' : "") +
      ' decoding="async"' +
      ' data-fallback="' + escapar(opciones.fallback || CONFIG.imagenPrincipal || PLACEHOLDER) + '"' +
      (opciones.clase ? ' class="' + escapar(opciones.clase) + '"' : "") + ">";
  }

  document.addEventListener("error", function (evento) {
    var el = evento.target;
    if (!el || el.tagName !== "IMG") return;
    var fallback = el.getAttribute("data-fallback");
    /* Sin quitar srcset, el navegador seguiría eligiendo la variante
       que falló en vez del fallback. */
    el.removeAttribute("srcset");
    el.removeAttribute("sizes");
    if (fallback && el.src.indexOf(fallback) === -1 && fallback !== PLACEHOLDER) {
      el.src = fallback;
      el.setAttribute("data-fallback", PLACEHOLDER);
    } else if (el.src !== PLACEHOLDER) {
      el.src = PLACEHOLDER;
    }
  }, true);

  /* --------------------------- Piezas de interfaz --------------------------- */
  function barraSuperior(activa) {
    return '<header class="barra-app"><div class="contenedor barra-app-interior">' +
      '<a class="marca" href="' + hrefRuta("/") + '" data-route="/" aria-label="Ir al inicio del podcast">' +
        '<img class="marca-icono" src="' + "/img/logos/chispa.svg" + '" alt="" width="72" height="72">' +
        '<span class="marca-texto"><strong>DeCuriosos</strong><span>Donde la curiosidad no tiene límites</span></span>' +
      "</a>" +
      '<div class="acciones-telefono">' + botonTema() + "</div>" +
    "</div></header>";
  }

  function navInferior(activa) {
    return '<nav class="nav-inferior" aria-label="Navegación principal"><ul>' +
      '<li><a class="tab-boton" href="' + hrefRuta("/") + '" data-route="/"' + (activa === "inicio" ? ' aria-current="page"' : "") + ' aria-label="Inicio"><span class="tab-icono">' + icono("inicio") + '</span><span class="tab-etiqueta">Inicio</span></a></li>' +
      '<li><button class="tab-boton" type="button" data-action="categorias" aria-haspopup="dialog" aria-expanded="' + estado.hojaAbierta + '" aria-pressed="' + (activa === "categorias") + '" aria-label="Categorías"><span class="tab-icono">' + icono("categorias") + '</span><span class="tab-etiqueta">Categorías</span></button></li>' +
      '<li><button class="tab-boton" type="button" data-action="buscar" aria-expanded="' + estado.buscadorAbierto + '" aria-controls="panel-buscador" aria-label="Buscar"><span class="tab-icono">' + icono("buscar") + '</span><span class="tab-etiqueta">Buscar</span></button></li>' +
    "</ul></nav>";
  }

  function pie() {
    var anio = new Date().getFullYear();
    return '<footer class="pie">' +
      '<a class="pie-marca" href="' + hrefRuta("/") + '" data-route="/" aria-label="DeCuriosos, ir al inicio">' +
        '<img src="' + "/img/logos/chispa.svg" + '" alt="" width="72" height="72">' +
        "<strong>DeCuriosos</strong>" +
      "</a>" +
      '<span class="pie-sep" aria-hidden="true">·</span>' +
      '<span class="pie-lema">Donde la curiosidad no tiene límites.</span>' +
      '<span class="pie-sep" aria-hidden="true">·</span>' +
      '<nav class="pie-enlaces" aria-label="Pie de página">' +
        '<a href="' + hrefRuta("/acerca-de/") + '" data-route="/acerca-de/">Acerca de</a>' +
        '<span class="pie-sep" aria-hidden="true">·</span>' +
        '<a href="/legal">Legal y privacidad</a>' +
        '<span class="pie-sep" aria-hidden="true">·</span>' +
        '<button type="button" class="dc-cookies-enlace" data-cookies>Cookies</button>' +
      "</nav>" +
      '<span class="pie-sep" aria-hidden="true">·</span>' +
      redesHtml() +
      '<span class="pie-sep" aria-hidden="true">·</span>' +
      '<p class="pie-copy">© ' + anio + ' DeCuriosos</p>' +
    "</footer>";
  }

  function herramientas(categoriaActiva) {
    var chips = '<li><a class="chip" href="' + hrefRuta("/") + '" data-route="/"' +
      (!categoriaActiva && !estado.soloFavoritos ? ' aria-current="page"' : "") + ">" + icono("categorias", "icono-pequeno") + "Todos</a></li>" +
      CATEGORIAS.map(function (c) {
        return '<li><a class="chip" href="' + hrefRuta(rutaCategoria(c.slug)) + '" data-route="' + rutaCategoria(c.slug) + '"' +
          (categoriaActiva === c.slug && !estado.soloFavoritos ? ' aria-current="page"' : "") + ">" +
          icono(iconoCategoria(c.nombre), "icono-pequeno") + escapar(c.nombre) + "</a></li>";
      }).join("") +
      '<li><button class="chip" type="button" data-action="favoritos" aria-pressed="' + estado.soloFavoritos + '"' +
        (estado.soloFavoritos ? ' aria-current="page"' : "") + ">" +
        icono(estado.soloFavoritos ? "corazon-lleno" : "corazon", "icono-pequeno") + "Favoritos</button></li>";
    return '<div class="herramientas' + (estado.buscadorAbierto ? " buscador-abierto" : "") + '">' +
      '<div class="buscador" id="panel-buscador" role="search">' + icono("buscar") +
        '<label class="sr-only" for="buscador-episodios">Buscar episodios</label>' +
        '<input id="buscador-episodios" type="search" value="' + escapar(estado.busqueda) + '" placeholder="Busca: gatos, lunes, calcetines…" aria-label="Buscar episodios" autocomplete="off">' +
        /* Una sola X: con texto limpia la búsqueda; sin texto cierra
           el buscador. La X nativa del input se oculta en CSS. */
        '<button class="cerrar-busqueda" type="button" data-action="' + (estado.busqueda ? "limpiar-busqueda" : "cerrar-busqueda") + '" aria-label="' + (estado.busqueda ? "Limpiar búsqueda" : "Cerrar buscador") + '">' + icono("x") + "</button>" +
      "</div>" +
      '<nav class="chips-nav" aria-label="Categorías del podcast"><ul class="chips">' + chips + "</ul></nav>" +
    "</div>";
  }

  function tarjeta(ep, indice, claseExtra) {
    var img = imagenEpisodio(ep);
    var esActual = estado.reproductor.slug === ep.slug;
    var sonando = esActual && estado.reproductor.sonando;
    return '<li class="reveal' + (claseExtra ? ' ' + claseExtra : '') + '" style="transition-delay:' + Math.min(indice || 0, 8) * 60 + 'ms">' +
      '<article class="tarjeta">' +
        '<div class="tarjeta-media">' +
          '<a href="' + hrefRuta(rutaArticulo(ep.slug)) + '" data-route="' + rutaArticulo(ep.slug) + '" aria-label="Leer y escuchar: ' + escapar(ep.titulo) + '">' +
            imgHtml({ src: img.src, alt: img.alt, ancho: img.ancho, alto: img.alto }) +
          "</a>" +
          '<span class="insignias">' +
            (ep.audio ? '<span class="insignia insignia-audio">' + icono("audifonos", "icono-pequeno") + "Con audio</span>" : "") +
            (SLUGS_NUEVOS[ep.slug] ? '<span class="insignia insignia-nuevo">Nuevo</span>' : "") +
          "</span>" +
          '<span class="tarjeta-acciones">' +
            '<button class="boton-favorito' + (esFavorito(ep.slug) ? " activo" : "") + '" type="button" data-favorito="' + escapar(ep.slug) + '" data-icono-clase="icono-pequeno" aria-pressed="' + esFavorito(ep.slug) + '" aria-label="' + (esFavorito(ep.slug) ? "Quitar de favoritos: " : "Agregar a favoritos: ") + escapar(ep.titulo) + '">' + icono(esFavorito(ep.slug) ? "corazon-lleno" : "corazon", "icono-pequeno") + "</button>" +
            '<button class="boton-compartir" type="button" data-compartir="' + escapar(ep.slug) + '" aria-label="Compartir: ' + escapar(ep.titulo) + '">' + icono("compartir", "icono-pequeno") + "</button>" +
          "</span>" +
          (esActual ? '<span class="ecualizador' + (sonando ? "" : " ecualizador-pausado") + '" aria-hidden="true"><span class="eq-bar"></span><span class="eq-bar" style="animation-delay:150ms"></span><span class="eq-bar" style="animation-delay:300ms"></span></span>' : "") +
          (ESCUCHADOS[ep.slug] ? '<img class="cinta-escuchado" src="img/escuchado.svg" alt="Episodio escuchado" width="480" height="148" loading="lazy" decoding="async">' : "") +
          (ep.duracion ? '<span class="insignia insignia-duracion">' + icono("reloj", "icono-pequeno") + escapar(ep.duracion) + "</span>" : "") +
          (ep.audio ? '<button class="boton-play-tarjeta" type="button" data-play="' + escapar(ep.slug) + '" aria-pressed="' + sonando + '" aria-label="' + (sonando ? "Pausar " : "Escuchar ") + escapar(ep.titulo) + (sonando ? "" : " sin salir de aquí") + '">' + icono(sonando ? "pausa" : "play") + "</button>" : "") +
        "</div>" +
        '<a class="tarjeta-texto" href="' + hrefRuta(rutaArticulo(ep.slug)) + '" data-route="' + rutaArticulo(ep.slug) + '" aria-label="Leer: ' + escapar(ep.titulo) + '">' +
          '<p class="tarjeta-categoria">' + escapar(ep.categoria) + "</p>" +
          "<h3>" + escapar(ep.titulo) + "</h3>" +
          (ep.descripcion ? '<p class="tarjeta-descripcion">' + escapar(ep.descripcion) + "</p>" : "") +
        "</a>" +
      "</article></li>";
  }

  function filtrar(episodios) {
    var lista = estado.soloFavoritos
      ? episodios.filter(function (ep) { return esFavorito(ep.slug); })
      : episodios;
    var q = estado.busqueda.trim().toLowerCase();
    if (!q) return lista;
    return lista.filter(function (ep) {
      return [ep.titulo, ep.descripcion, ep.palabraClave, ep.categoria].join(" ").toLowerCase().indexOf(q) !== -1;
    });
  }

  /* Episodios visibles en la pantalla actual, en el orden mostrado:
     es la cola de «Escuchar todo». */
  function episodiosVisibles() {
    var base = EPISODIOS;
    if (estado.tipo === "categoria") {
      var categoria = categoriaPorSlug(estado.categoriaSlug);
      if (categoria) base = EPISODIOS.filter(function (ep) { return ep.categoria === categoria.nombre; });
    }
    return filtrar(base);
  }


  function carruselHtml(itemsHtml, etiqueta, claseExtra) {
    /* Sin role="region" en el <ul>: pisaba el rol de lista y los <li>
       quedaban huérfanos para lectores de pantalla (fallaba Lighthouse:
       li fuera de ul/ol y rol ARIA en elemento incompatible). El
       tabindex y la etiqueta se quedan para desplazamiento con teclado. */
    return '<div class="carrusel' + (claseExtra ? ' ' + claseExtra : '') + '">' +
      '<ul class="parrilla" tabindex="0" aria-label="' + escapar(etiqueta) + ', desliza para ver más episodios">' + itemsHtml + "</ul>" +
      '<div class="carrusel-controles">' +
        '<button class="carrusel-flecha" type="button" data-carrusel="-1" aria-label="Episodios anteriores">‹</button>' +
        '<div class="carrusel-puntos" aria-hidden="true"></div>' +
        '<button class="carrusel-flecha" type="button" data-carrusel="1" aria-label="Episodios siguientes">›</button>' +
      "</div></div>";
  }

  function activarCarruseles() {
    document.querySelectorAll(".carrusel").forEach(function (carrusel) {
      var lista = carrusel.querySelector(".parrilla");
      var puntos = carrusel.querySelector(".carrusel-puntos");
      if (!lista || !puntos || lista.dataset.carruselActivo) return;
      lista.dataset.carruselActivo = "1";
      var tarjetas = lista.children.length;
      var usarContador = tarjetas > 5;
      var indiceActual = 0;
      if (usarContador) {
        puntos.removeAttribute("aria-hidden");
        puntos.setAttribute("aria-live", "polite");
        puntos.className = "carrusel-puntos carrusel-contador";
        var primera = lista.children[0], segundaIni = lista.children[1];
        var pasoIni = segundaIni ? (segundaIni.offsetLeft - primera.offsetLeft) : (primera ? primera.getBoundingClientRect().width + 16 : lista.clientWidth);
        var visiblesIni = pasoIni > 0 ? Math.max(1, Math.round(lista.clientWidth / pasoIni)) : 1;
        indiceActual = Math.min(tarjetas - 1, visiblesIni - 1);
        puntos.textContent = (indiceActual + 1) + " / " + tarjetas;
      } else {
        for (var i = 0; i < tarjetas; i++) {
          var punto = document.createElement("span");
          punto.className = "carrusel-punto" + (i === 0 ? " activo" : "");
          puntos.appendChild(punto);
        }
      }
      var ticking = false;
      lista.addEventListener("scroll", function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(function () {
          ticking = false;
          var tarjeta = lista.querySelector("li");
          if (!tarjeta) return;
          var segunda = lista.children[1];
          var paso = segunda ? (segunda.offsetLeft - tarjeta.offsetLeft) : tarjeta.getBoundingClientRect().width + 16;
          /* El contador marca la última tarjeta visible: en escritorio se
             ven 3 a la vez, así que arranca en 3 / N y llega a N / N sin saltos. */
          var visibles = Math.max(1, Math.round(lista.clientWidth / paso));
          var indice = Math.min(tarjetas - 1, Math.max(0, Math.round(lista.scrollLeft / paso)) + visibles - 1);
          if (indice === indiceActual) return;
          indiceActual = indice;
          if (usarContador) {
            puntos.textContent = (indice + 1) + " / " + tarjetas;
          } else {
            puntos.querySelectorAll(".carrusel-punto").forEach(function (p, j) {
              p.classList.toggle("activo", j === indice);
            });
          }
        });
      }, { passive: true });
    });
  }

  /* Fila de categorías en PC: arrastrar con el mouse y rueda
     horizontal. En táctil el desplazamiento nativo ya funciona. */
  function activarPills() {
    document.querySelectorAll(".chips").forEach(function (fila) {
      if (fila.dataset.pillsActivas) return;
      fila.dataset.pillsActivas = "1";
      var arrastrando = false, movio = false, xInicio = 0, scrollInicio = 0, suprimirClicHasta = 0;
      fila.addEventListener("pointerdown", function (e) {
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        arrastrando = true; movio = false;
        xInicio = e.clientX; scrollInicio = fila.scrollLeft;
      });
      fila.addEventListener("pointermove", function (e) {
        if (!arrastrando) return;
        var dx = e.clientX - xInicio;
        if (!movio && Math.abs(dx) < 5) return;
        if (!movio) { movio = true; fila.classList.add("arrastrando"); }
        fila.scrollLeft = scrollInicio - dx;
        e.preventDefault();
      });
      function soltar() {
        if (!arrastrando) return;
        arrastrando = false;
        fila.classList.remove("arrastrando");
        if (movio) suprimirClicHasta = Date.now() + 250;
        movio = false;
      }
      fila.addEventListener("pointerup", soltar);
      fila.addEventListener("pointercancel", soltar);
      fila.addEventListener("pointerleave", soltar);
      /* El arrastre no debe activar la pill al soltar. */
      fila.addEventListener("click", function (e) {
        if (Date.now() < suprimirClicHasta) {
          e.preventDefault(); e.stopPropagation();
        }
      }, true);
      fila.addEventListener("dragstart", function (e) { e.preventDefault(); });
      fila.addEventListener("wheel", function (e) {
        if (fila.scrollWidth <= fila.clientWidth) return;
        var delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (!delta) return;
        var destino = fila.scrollLeft + delta;
        var maximo = fila.scrollWidth - fila.clientWidth;
        if ((delta < 0 && fila.scrollLeft <= 0) || (delta > 0 && fila.scrollLeft >= maximo)) return;
        e.preventDefault();
        fila.scrollLeft = Math.max(0, Math.min(maximo, destino));
      }, { passive: false });
    });
  }

  function listaEpisodios(episodios, titulo, tagline) {
    if (!episodios.length) {
      return '<div class="estado-vacio"><img class="chispa-vacio ' + (estado.soloFavoritos && !estado.busqueda ? "chispa-flota" : "chispa-balanceo") + '" src="/img/chispa/' + (estado.soloFavoritos && !estado.busqueda ? "enamorada" : "duda") + '.svg" alt="" width="150" height="150" loading="lazy"><h2>Nada por aquí… ni un calcetín</h2>' +
        "<p>" + (estado.soloFavoritos && !estado.busqueda
          ? "Todavía no tienes favoritos. Toca el corazón de un episodio para guardarlo aquí."
          : "Ningún episodio coincide con esa búsqueda en esta categoría.") + "</p>" +
        '<button class="boton-principal" type="button" data-action="ver-todos">Ver todos los episodios</button></div>';
    }
    /* Móvil/tablet: carrusel completo. Escritorio: 6 en cuadrícula y el
       resto en carrusel horizontal, así la altura de la landing queda
       acotada sin importar cuántos episodios haya. Sin botón "Ver más". */
    var tarjetasHtml = episodios.map(function (ep, i) { return tarjeta(ep, i); }).join("");
    var principales = episodios.slice(0, 6);
    var resto = episodios.slice(6);
    var escritorio = '<ul class="parrilla" aria-label="Episodios destacados">' +
      principales.map(function (ep, i) { return tarjeta(ep, i); }).join("") + "</ul>" +
      (resto.length
        ? '<div class="mas-episodios">' +
            '<div class="encabezado-lista encabezado-mas"><h3>Más episodios</h3>' +
            '<p class="conteo">' + resto.length + (resto.length === 1 ? " episodio" : " episodios") + "</p></div>" +
            carruselHtml(resto.map(function (ep, i) { return tarjeta(ep, i + 6); }).join(""), "Más episodios", "carrusel-escritorio") +
          "</div>"
        : "");
    return '<div class="encabezado-lista"><h2>' + escapar(titulo) + '</h2>' +
      '<div class="encabezado-acciones">' +
        '<p class="conteo">' + episodios.length + (episodios.length === 1 ? " episodio" : " episodios") + "</p>" +
        '<button class="boton-accion boton-escuchar-todo" type="button" data-action="escuchar-todo">' + icono("lista", "icono-pequeno") + "Escuchar todo</button>" +
      "</div></div>" +
      (tagline ? '<p class="tagline-categoria">' + escapar(tagline) + "</p>" : "") +
      '<section aria-label="Episodios">' +
        '<div class="solo-movil">' + carruselHtml(tarjetasHtml, "Episodios") + "</div>" +
        '<div class="solo-escritorio">' + escritorio + "</div>" +
      "</section>";
  }

  /* ------------------------------- Portada ------------------------------- */
  /* Episodio destacado del hero (config.episodioDestacado en
     episodios-respaldo.js). Si no existe, se muestra la imagen principal. */
  /* Destacado del hero con rotación semanal automática:
     - Si hay un episodio nuevo esta semana (desde el lunes,
       hora de Ciudad de México), ese manda toda la semana.
     - Si no, cada lunes rota entre los 12 episodios más
       recientes, sin tocar código ni config.
     - config.destacadoFijo: true sigue disponible solo para
       fijar un especial de temporada a propósito; en false
       (el valor actual) la rotación semanal es automática.
     - config.etiquetaEspecialDestacado (slug + etiqueta) cambia
       solo la etiqueta del episodio nuevo en su semana de
       estreno, p. ej. un especial de temporada; pasada esa
       semana la rotación automática sigue sin tocar nada. */
  function lunesDeLaSemana(fecha) {
    var d = new Date(fecha + "T12:00:00Z");
    var dia = d.getUTCDay(); /* 0 domingo ... 6 sábado */
    d.setUTCDate(d.getUTCDate() - ((dia + 6) % 7));
    return d;
  }
  function destacadoActual() {
    var fijo = CONFIG.episodioDestacado ? episodioPorSlug(CONFIG.episodioDestacado) : null;
    if (CONFIG.destacadoFijo || !EPISODIOS.length) {
      return { ep: fijo, etiqueta: CONFIG.etiquetaDestacado || "Episodio destacado" };
    }
    var lunes = lunesDeLaSemana(HOY_MX);
    var lunesTxt = lunes.toISOString().slice(0, 10);
    var nuevoEstaSemana = EPISODIOS.filter(function (ep) {
      var f = String(ep.publicaEl || ep.fechaPublicacion || "").slice(0, 10);
      return f && f >= lunesTxt && f <= HOY_MX;
    })[0];
    if (nuevoEstaSemana) {
      var especial = CONFIG.etiquetaEspecialDestacado;
      var etiqueta = especial && especial.slug === nuevoEstaSemana.slug && especial.etiqueta
        ? especial.etiqueta
        : "Nuevo esta semana · Episodio destacado";
      return { ep: nuevoEstaSemana, etiqueta: etiqueta };
    }
    /* Bolsa en orden estable (id ascendente): si un episodio
       nuevo entra a los 12, el elegido de la semana siguiente
       no se repite por el corrimiento de la lista. */
    var bolsa = EPISODIOS.slice(0, 12).sort(function (a, b) {
      return (Number(a.id) || 0) - (Number(b.id) || 0);
    });
    var semanas = Math.floor(lunes.getTime() / (7 * 86400000));
    var elegido = bolsa[((semanas % bolsa.length) + bolsa.length) % bolsa.length];
    return { ep: elegido, etiqueta: "Episodio destacado de la semana" };
  }
  function heroDestacado() {
    var destacado = destacadoActual();
    var ep = destacado.ep;
    if (!ep) {
      return '<figure class="hero-foto"><span class="cinta" aria-hidden="true"></span>' +
        imgHtml({
          src: CONFIG.imagenPrincipal, alt: CONFIG.altImagenPrincipal,
          ancho: CONFIG.anchoImagenPrincipal, alto: CONFIG.altoImagenPrincipal,
          prioritaria: true, clase: "hero-img"
        }) + "</figure>";
    }
    var img = imagenEpisodio(ep);
    var sonando = estado.reproductor.slug === ep.slug && estado.reproductor.sonando;
    return '<article class="hero-destacado">' +
      '<a class="hero-destacado-imagen" href="' + hrefRuta(rutaArticulo(ep.slug)) + '" data-route="' + rutaArticulo(ep.slug) + '" aria-label="Leer y escuchar: ' + escapar(ep.titulo) + '">' +
        imgHtml({ src: img.src, alt: img.alt, ancho: img.ancho, alto: img.alto, prioritaria: true, clase: "hero-img" }) +
        '<span class="hero-destacado-etiqueta">' + escapar(destacado.etiqueta) + "</span>" +
      "</a>" +
      '<div class="hero-destacado-texto">' +
        '<h2 class="hero-destacado-titulo"><a href="' + hrefRuta(rutaArticulo(ep.slug)) + '" data-route="' + rutaArticulo(ep.slug) + '">' + escapar(ep.titulo) + "</a></h2>" +
        '<p class="hero-destacado-gancho">' + escapar(ep.veredicto || ep.descripcion || "") + "</p>" +
        '<div class="hero-destacado-acciones">' +
          (ep.audio ? '<button class="boton-play-grande" type="button" data-play="' + escapar(ep.slug) + '" aria-pressed="' + sonando + '" aria-label="' + (sonando ? "Pausar " : "Escuchar ") + escapar(ep.titulo) + '">' + icono(sonando ? "pausa" : "play") + "</button>" : "") +
          '<span class="hero-destacado-duracion">' + icono("reloj", "icono-pequeno") + escapar(ep.duracion || "") + "</span>" +
        "</div>" +
      "</div>" +
    "</article>";
  }

  var conteoHecho = false;
  function animarConteos() {
    if (conteoHecho) return;
    conteoHecho = true;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    app.querySelectorAll("[data-conteo]").forEach(function (el) {
      var meta = Number(el.getAttribute("data-conteo")) || 0;
      var inicio = null;
      function paso(ts) {
        if (!inicio) inicio = ts;
        var p = Math.min((ts - inicio) / 1000, 1);
        el.textContent = Math.round(meta * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(paso);
      }
      el.textContent = "0";
      requestAnimationFrame(paso);
    });
  }

  /* Bloque «Sigue tu curiosidad»: vitrina bajo los episodios con el
     próximo programado, los favoritos recientes de este dispositivo y
     un Sorpréndeme grande con Chispa. Solo en la portada sin búsqueda
     ni filtro de favoritos, para no duplicar lo que ya se está viendo. */
  function fechaLarga(fecha) {
    var d = new Date(fecha + "T12:00:00Z");
    if (isNaN(d)) return fecha;
    return new Intl.DateTimeFormat("es-MX", {
      timeZone: "UTC", weekday: "long", day: "numeric", month: "long"
    }).format(d);
  }
  function cuentaRegresiva(fecha) {
    var dias = Math.round((Date.parse(fecha + "T12:00:00Z") - Date.parse(HOY_MX + "T12:00:00Z")) / 86400000);
    if (dias <= 0) return "Llega hoy";
    if (dias === 1) return "Llega mañana";
    return "Faltan " + dias + " días";
  }
  /* Cuenta regresiva grande del destacado: número y unidad por
     separado para poder darle jerarquía visual sin perder el texto
     completo accesible de cuentaRegresiva(). */
  function datosCuentaRegresiva(fecha) {
    var dias = Math.round((Date.parse(fecha + "T12:00:00Z") - Date.parse(HOY_MX + "T12:00:00Z")) / 86400000);
    if (dias <= 0) return { numero: "¡Hoy!", unidad: "ya llegó" };
    if (dias === 1) return { numero: "1", unidad: "día para escucharlo" };
    return { numero: String(dias), unidad: "días para escucharlo" };
  }
  /* Todos los favoritos guardados, del más reciente al más antiguo.
     La tarjeta los muestra en una lista con scroll interno, así que
     ya no se corta en tres: si Miguel guarda cinco, ve los cinco. */
  function favoritosGuardados() {
    return Object.keys(FAVORITOS).reverse().map(episodioPorSlug).filter(Boolean);
  }
  function bloqueCuriosidadHtml() {
    if (estado.tipo !== "inicio" || estado.soloFavoritos || estado.busqueda.trim()) return "";
    var proximo = EPISODIOS_PROGRAMADOS[0];
    var fechaProximo = proximo ? String(proximo.publicaEl || proximo.fechaPublicacion || "").slice(0, 10) : "";
    var imgProximo = proximo ? imagenEpisodio(proximo) : null;
    var cuentaProximo = proximo ? datosCuentaRegresiva(fechaProximo) : null;
    var tarjetaProgramado = proximo
      ? '<article class="curiosidad-tarjeta curiosidad-programado">' +
          imgHtml({ src: imgProximo.src, alt: imgProximo.alt, ancho: imgProximo.ancho, alto: imgProximo.alto, clase: "curiosidad-programado-imagen" }) +
          '<div class="curiosidad-programado-velo" aria-hidden="true"></div>' +
          '<div class="curiosidad-programado-contenido">' +
            '<p class="curiosidad-etiqueta curiosidad-etiqueta-destacada">' + icono("reloj", "icono-pequeno") + "Próximo episodio</p>" +
            '<h3>' + escapar(proximo.titulo) + "</h3>" +
            '<p class="curiosidad-programado-meta">' + escapar(proximo.categoria || "") + " · " + escapar(fechaLarga(fechaProximo)) + "</p>" +
            '<p class="curiosidad-cuenta-grande" aria-label="Cuenta regresiva: ' + escapar(cuentaRegresiva(fechaProximo)) + '">' +
              '<strong aria-hidden="true">' + escapar(cuentaProximo.numero) + "</strong>" +
              '<span aria-hidden="true">' + escapar(cuentaProximo.unidad) + "</span>" +
            "</p>" +
          "</div>" +
        "</article>"
      : '<article class="curiosidad-tarjeta curiosidad-programado curiosidad-programado-vacio">' +
          '<div class="curiosidad-programado-contenido">' +
            '<p class="curiosidad-etiqueta curiosidad-etiqueta-destacada">' + icono("reloj", "icono-pequeno") + "Próximo episodio</p>" +
            "<h3>Chispa está preparando algo</h3>" +
            '<p class="curiosidad-texto">Todavía no hay fecha. La curiosidad, mientras tanto, no se detiene.</p>' +
          "</div>" +
          '<img class="curiosidad-chispa" src="/img/chispa/pensativa.svg" alt="" aria-hidden="true" width="96" height="96" loading="lazy">' +
        "</article>";
    var favoritos = favoritosGuardados();
    var tarjetaFavoritos = '<article class="curiosidad-tarjeta curiosidad-favoritos">' +
      '<div class="curiosidad-cabecera">' +
        '<p class="curiosidad-etiqueta">' + icono("corazon-lleno", "icono-pequeno") + "Tus favoritos</p>" +
        (favoritos.length
          ? '<span class="curiosidad-contador">' + favoritos.length + (favoritos.length === 1 ? " guardado" : " guardados") + "</span>"
          : "") +
      "</div>" +
      (favoritos.length
        ? '<ul class="curiosidad-favoritos-lista" tabindex="0" aria-label="Tus ' + favoritos.length + ' favoritos. Desliza dentro de la tarjeta para verlos todos.">' + favoritos.map(function (ep) {
            var img = imagenEpisodio(ep);
            return '<li><a href="' + hrefRuta(rutaArticulo(ep.slug)) + '" data-route="' + rutaArticulo(ep.slug) + '">' +
              imgHtml({ src: img.src, alt: "", ancho: img.ancho, alto: img.alto, clase: "curiosidad-miniatura" }) +
              '<span><strong>' + escapar(ep.titulo) + "</strong>" +
              "<small>" + escapar(ep.categoria || "") + (ep.duracion ? " · " + escapar(ep.duracion) : "") + "</small></span>" +
            "</a></li>";
          }).join("") + "</ul>" +
          '<div class="curiosidad-favoritos-pie">' +
            (favoritos.length > 3
              ? '<span class="curiosidad-pista">Desliza para ver los ' + favoritos.length + "</span>"
              : "<span></span>") +
            '<button class="curiosidad-ver-todos" type="button" data-action="favoritos-hoja">Ver todos</button>' +
          "</div>"
        : '<h3>Guarda los que te hagan reír</h3>' +
          '<p class="curiosidad-texto">Toca el corazón de un episodio y aparecerá aquí, listo para volver a escucharlo.</p>') +
      "</article>";
    var tarjetaSorpresa = '<article class="curiosidad-tarjeta curiosidad-sorpresa">' +
      '<span class="curiosidad-confeti" aria-hidden="true"></span>' +
      '<img class="curiosidad-chispa curiosidad-chispa-grande chispa-flota" src="/img/chispa/celebrando.svg" alt="" aria-hidden="true" width="120" height="120" loading="lazy">' +
      '<div class="curiosidad-sorpresa-texto">' +
        '<p class="curiosidad-etiqueta curiosidad-etiqueta-juguetona">' + icono("dado", "icono-pequeno") + "¿Sin decidirte?</p>" +
        "<h3>Deja que Chispa elija</h3>" +
        '<p class="curiosidad-texto">Un episodio al azar, sin pensar demasiado. Así nacen las mejores curiosidades.</p>' +
      "</div>" +
      '<button class="boton-principal curiosidad-boton" type="button" data-action="sorprendeme">' + icono("dado", "icono-pequeno") + "Sorpréndeme</button>" +
      "</article>";
    return '<section class="sigue-curiosidad" aria-labelledby="titulo-sigue-curiosidad">' +
      '<div class="encabezado-lista"><h2 id="titulo-sigue-curiosidad">Sigue tu curiosidad</h2></div>' +
      '<p class="curiosidad-intro">Lo que viene, lo que guardaste y una sorpresa para cerrar con café.</p>' +
      '<div class="curiosidad-rejilla">' + tarjetaProgramado + tarjetaFavoritos + tarjetaSorpresa + "</div>" +
    "</section>";
  }
  function actualizarBloqueCuriosidad() {
    var contenedor = document.getElementById("bloque-curiosidad");
    if (contenedor) contenedor.innerHTML = bloqueCuriosidadHtml();
  }

  function renderInicio() {
    estado.tipo = "inicio";
    estado.categoriaSlug = "";
    var totalMinutos = EPISODIOS.reduce(function (suma, ep) {
      var m = String(ep.duracion || "").match(/(\d+):(\d{2})/);
      return suma + (m ? Number(m[1]) * 60 + Number(m[2]) : 0);
    }, 0);
    var minutos = Math.round(totalMinutos / 60);
    var visibles = filtrar(EPISODIOS);

    actualizarHead({
      titulo: CONFIG.metaTitle,
      descripcion: CONFIG.metaDescripcion,
      ruta: "/",
      imagen: CONFIG.imagenPrincipal,
      altImagen: CONFIG.altImagenPrincipal,
      tipoOg: "website",
      jsonLd: [jsonLdWebSite(), jsonLdPodcast(), jsonLdItemList(EPISODIOS, "Episodios del DeCuriosos", "/")]
    });

    app.innerHTML =
      barraSuperior("inicio") +
      '<main id="contenido" class="pagina contenedor" tabindex="-1">' +
        '<section class="hero" aria-labelledby="titulo-portada">' +
          '<div class="hero-texto">' +
            '<p class="etiqueta">' + icono("cafe", "icono-pequeno") + "Humor absurdo, sin prisa</p>" +
            '<h1 id="titulo-portada" class="hero-titulo" tabindex="-1" data-foco><span class="titulo-garabato">DeCuriosos<svg class="garabato" viewBox="0 0 220 14" preserveAspectRatio="none" aria-hidden="true"><path d="M3 10 C 40 3, 75 12, 112 7 S 185 4, 217 8" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg></span><img class="hero-chispa chispa-flota" src="/img/chispa/saludo.svg" alt="" aria-hidden="true" width="72" height="72"></h1>' +
            '<p class="hero-descripcion">Calcetines que desaparecen, gatos que son jefes, palomas inspectoras y lunes opcionales. Episodios cortitos de humor cotidiano para leer y escuchar con un café en la mano.</p>' +
            '<ul class="datos-temporada" aria-label="Datos de la temporada">' +
              "<li>" + icono("audifonos", "icono-pequeno") + '<span data-conteo="' + EPISODIOS.length + '">' + EPISODIOS.length + "</span>" + (EPISODIOS.length === 1 ? " episodio" : " episodios") + "</li>" +
              (minutos ? "<li>" + icono("reloj", "icono-pequeno") + '<span data-conteo="' + minutos + '">' + minutos + "</span> minutos de temporada</li>" : "") +
              "<li>" + icono("categorias", "icono-pequeno") + '<span data-conteo="' + CATEGORIAS.length + '">' + CATEGORIAS.length + "</span> categorías</li>" +
            "</ul>" +
          "</div>" +
          heroDestacado() +
        "</section>" +
        herramientas("") +
        '<div id="lista-episodios">' + listaEpisodios(visibles, estado.soloFavoritos ? "Tus favoritos" : "Episodios", "") + "</div>" +
        '<div id="bloque-curiosidad">' + bloqueCuriosidadHtml() + "</div>" +
        pie() +
      "</main>" +
      '<div class="pila-inferior">' + navInferior("inicio") + "</div>";
    document.body.classList.remove("sin-nav-inferior");
    animarConteos();
  }

  /* ------------------------------ Categoría ------------------------------ */
  function renderCategoria(slug) {
    var categoria = categoriaPorSlug(slug);
    if (!categoria) { render404(); return; }
    estado.tipo = "categoria";
    estado.categoriaSlug = slug;
    var deCategoria = EPISODIOS.filter(function (ep) { return ep.categoria === categoria.nombre; });
    var visibles = filtrar(deCategoria);
    var titulo = recortar(categoria.nombre + " | DeCuriosos", 60);

    actualizarHead({
      titulo: titulo,
      descripcion: categoria.metaDescripcion || categoria.descripcion,
      ruta: rutaCategoria(slug),
      imagen: categoria.imagen,
      altImagen: categoria.alt,
      tipoOg: "website",
      keywords: categoria.nombre + ", episodios de humor, humor absurdo",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: categoria.nombre,
          description: categoria.metaDescripcion || categoria.descripcion,
          url: urlAbsoluta(rutaCategoria(slug)),
          inLanguage: CONFIG.idioma || "es-MX",
          author: organizacion(),
          editor: { "@type": "Organization", name: "DeCuriosos", url: urlAbsoluta("/") }
        },
        jsonLdItemList(deCategoria, "Episodios de " + categoria.nombre, rutaCategoria(slug)),
        jsonLdMigas([
          { nombre: "Inicio", ruta: "/" },
          { nombre: categoria.nombre, ruta: rutaCategoria(slug) }
        ])
      ]
    });

    app.innerHTML =
      barraSuperior("categorias") +
      '<main id="contenido" class="pagina contenedor" tabindex="-1">' +
        '<section class="categoria-hero" aria-labelledby="titulo-categoria">' +
          "<div>" +
            '<ol class="migas" aria-label="Ruta de navegación"><li><a href="' + hrefRuta("/") + '" data-route="/">Inicio</a></li><li aria-hidden="true">›</li><li aria-current="page">' + escapar(categoria.nombre) + "</li></ol>" +
            '<p class="etiqueta">' + icono(iconoCategoria(categoria.nombre), "icono-pequeno") + "Categoría</p>" +
            '<h1 id="titulo-categoria" class="titulo-pagina" tabindex="-1" data-foco>' + escapar(categoria.nombre) + "</h1>" +
            '<p class="descripcion-pagina">' + escapar(categoria.descripcion) + ". " + deCategoria.length + (deCategoria.length === 1 ? " episodio" : " episodios") + " para leer y escuchar.</p>" +
          "</div>" +
          imgHtml({
            src: categoria.portada || categoria.imagen, alt: categoria.alt,
            ancho: categoria.portada ? 960 : categoria.ancho,
            alto: categoria.portada ? 540 : categoria.alto,
            prioritaria: true, clase: "hero-img categoria-portada"
          }) +
        "</section>" +
        herramientas(slug) +
        '<div id="lista-episodios">' + listaEpisodios(visibles, estado.soloFavoritos ? "Tus favoritos" : categoria.nombre, categoria.descripcion) + "</div>" +
        pie() +
      "</main>" +
      '<div class="pila-inferior">' + navInferior("categorias") + "</div>";
    document.body.classList.remove("sin-nav-inferior");
  }

  /* ------------------------------- Artículo ------------------------------- */
  function reproductorHtml(ep) {
    if (!ep.audio) return "";
    var img = imagenEpisodio(ep);
    var esActual = estado.reproductor.slug === ep.slug;
    var sonando = esActual && estado.reproductor.sonando;
    var tiempo = esActual ? estado.reproductor.tiempo : 0;
    var duracion = esActual ? estado.reproductor.duracion : 0;
    return '<section class="reproductor" aria-label="Escuchar el episodio">' +
      '<div class="reproductor-cabecera">' +
        imgHtml({ src: img.src, alt: "", ancho: img.ancho, alto: img.alto }) +
        '<div style="min-width:0"><h2>' + icono("audifonos") + "Escucha el episodio</h2>" +
        '<p class="reproductor-titulo">' + escapar(ep.titulo) + (ep.duracion ? " · " + escapar(ep.duracion) + " minutos" : "") + "</p>" +
        (esActual ? '<p class="reproductor-estado">' + (sonando ? "Sonando ahora" : "En pausa") + " · sigue sonando si cambias de pantalla</p>" : "") +
        "</div></div>" +
      '<div class="progreso">' +
        '<label class="sr-only" for="progreso-episodio">Progreso del episodio</label>' +
        '<input id="progreso-episodio" class="seek" type="range" min="0" max="' + (duracion || 100) + '" step="0.1" value="' + tiempo + '"' +
          (!esActual || !duracion ? " disabled" : "") +
          ' aria-valuetext="' + formatoTiempo(tiempo) + " de " + formatoTiempo(duracion) + '">' +
        '<div class="tiempos"><span id="tiempo-actual">' + formatoTiempo(tiempo) + '</span><span id="tiempo-restante">' +
          (duracion ? "-" + formatoTiempo(Math.max(0, duracion - tiempo)) : escapar(ep.duracion || "0:00")) + "</span></div>" +
      "</div>" +
      '<div class="controles">' +
        '<button class="boton-salto" type="button" data-action="retroceder" aria-label="Retroceder 15 segundos">' + icono("retroceder") + "<small>15</small></button>" +
        '<button class="boton-play-grande" type="button" data-play="' + escapar(ep.slug) + '" aria-pressed="' + sonando + '" aria-label="' + (sonando ? "Pausar " : "Reproducir ") + escapar(ep.titulo) + '">' + icono(sonando ? "pausa" : "play") + "</button>" +
        '<button class="boton-salto" type="button" data-action="adelantar" aria-label="Adelantar 15 segundos">' + icono("adelantar") + "<small>15</small></button>" +
        '<button class="boton-velocidad" type="button" data-action="velocidad" aria-label="Velocidad de reproducción: ' + estado.reproductor.velocidad + ' por. Toca para cambiarla">' + estado.reproductor.velocidad + "×</button>" +
        '<button class="boton-dormir' + (estado.dormirMin ? " activo" : "") + '" type="button" data-action="dormir" aria-pressed="' + (estado.dormirMin > 0) + '" aria-label="Temporizador para dormir: ' + (estado.dormirMin ? estado.dormirMin + " minutos" : "apagado") + '. Toca para cambiarlo entre apagado, 15, 30 y 45 minutos">' + (estado.dormirMin ? '<img class="chispa-dormida" src="/img/chispa/dormida.svg" alt="" width="26" height="26" aria-hidden="true">' : icono("luna", "icono-pequeno")) + "</button>" +
      "</div></section>";
  }

  function renderArticulo(slug) {
    var ep = episodioPorSlug(slug);
    if (!ep) { render404(); return; }
    if (ep._contenidoCargado || typeof ep.contenido === "string" || aplicarContenido(ep)) {
      renderArticuloListo(ep);
      return;
    }
    estado.tipo = "articulo";
    estado.categoriaSlug = categoriaPorNombre(ep.categoria).slug;
    document.body.classList.add("sin-nav-inferior");
    app.innerHTML =
      '<header class="barra-articulo"><div class="contenedor barra-articulo-interior">' +
        '<a class="volver" href="' + hrefRuta("/") + '" data-route="/" aria-label="Volver a todos los episodios">' + icono("volver") + "<span>Episodios</span></a>" +
        '<p class="barra-articulo-categoria">' + escapar(ep.categoria) + "</p>" +
        '<span class="espaciador-barra" aria-hidden="true"></span>' +
      "</div></header>" +
      '<main id="contenido" class="pagina contenedor articulo-ancho" tabindex="-1">' +
        '<article class="articulo"><h1 tabindex="-1" data-foco>' + escapar(ep.titulo) + "</h1>" +
        '<p role="status">Cargando el episodio…</p>' + reproductorHtml(ep) +
        "</article>" + pie() +
      "</main>";
    aplicarLector();
    cargarContenido(ep).then(function (ok) {
      if (estado.ruta !== rutaArticulo(slug)) return;
      if (ok) { renderArticuloListo(ep); return; }
      var estadoEl = app.querySelector('[role="status"]');
      if (estadoEl) {
        estadoEl.innerHTML = 'No pudimos cargar el texto. <button type="button" data-action="reintentar-contenido" data-slug="' +
          escapar(ep.slug) + '">Reintentar</button>';
      }
    });
  }

  function renderArticuloListo(ep) {
    estado.tipo = "articulo";
    estado.categoriaSlug = categoriaPorNombre(ep.categoria).slug;
    var categoria = categoriaPorNombre(ep.categoria);
    var img = imagenEpisodio(ep);
    var parseado = ep.esHtml ? parsearHtml(ep.contenido) : parsearArticulo(ep.contenido);
    var indice = EPISODIOS.indexOf(ep);
    var anterior = EPISODIOS[indice - 1] || null;
    var siguiente = EPISODIOS[indice + 1] || null;
    var relacionados = EPISODIOS.filter(function (otro) {
      return otro.slug !== ep.slug && otro.categoria === ep.categoria;
    });
    if (!relacionados.length) {
      relacionados = EPISODIOS.filter(function (otro) { return otro.slug !== ep.slug; });
    }
    relacionados = relacionados.slice(0, 3);

    var jsonLd = [
      jsonLdBlogPosting(ep, parseado.textoPlano),
      jsonLdEpisodio(ep),
      jsonLdMigas([
        { nombre: "Inicio", ruta: "/" },
        { nombre: ep.categoria, ruta: rutaCategoria(categoria.slug) },
        { nombre: ep.titulo, ruta: rutaArticulo(ep.slug) }
      ])
    ];
    if (parseado.preguntas.length) jsonLd.push(jsonLdFaq(parseado.preguntas));

    actualizarHead({
      titulo: ep.metaTitle || ep.seoTitle || ep.titulo,
      descripcion: ep.metaDescripcion || ep.descripcion,
      ruta: rutaArticulo(ep.slug),
      imagen: img.src,
      altImagen: img.alt,
      tipoOg: "article",
      keywords: [ep.palabraClave, ep.categoria, "episodios de humor", "humor absurdo"].filter(Boolean).join(", "),
      jsonLd: jsonLd
    });

    var indiceHtml = parseado.encabezados.length
      ? '<nav class="bloque-zona indice" aria-label="Índice de contenidos"><h2>En este episodio</h2><ol>' +
        parseado.encabezados.map(function (h) {
          return '<li class="nivel-' + h.nivel + '"><a href="#' + h.id + '" data-anchor="' + h.id + '">' + escapar(h.texto) + "</a></li>";
        }).join("") + "</ol></nav>"
      : "";


    var fuentes = Array.isArray(ep.fuentes) ? ep.fuentes.filter(function (f) {
      return f && (f.title || f.titulo) && /^https?:\/\//.test(f.url || "");
    }) : [];
    var fuentesHtml = fuentes.length
      ? '<aside class="fuentes" aria-labelledby="fuentes-titulo"><h2 id="fuentes-titulo">Fuentes</h2><ul>' + fuentes.map(function (f) {
          var nota = f.note || f.nota;
          return '<li><a href="' + escapar(f.url) + '" target="_blank" rel="noopener noreferrer">' + escapar(f.title || f.titulo) + "</a>" +
            (nota ? '<span class="fuente-nota">' + escapar(nota) + "</span>" : "") + "</li>";
        }).join("") + "</ul></aside>"
      : "";

    app.innerHTML =
      '<div class="anim-slide-in">' +
      '<header class="barra-articulo"><div class="contenedor barra-articulo-interior">' +
        '<a class="volver" href="' + hrefRuta("/") + '" data-route="/" aria-label="Volver a todos los episodios">' + icono("volver") + "<span>Episodios</span></a>" +
        '<p class="barra-articulo-categoria">' + escapar(ep.categoria) + "</p>" +
        '<span class="espaciador-barra" aria-hidden="true"></span>' +
      "</div></header>" +
      '<main id="contenido" class="pagina contenedor articulo-ancho" tabindex="-1">' +
        '<article class="articulo">' +
          '<p class="articulo-categoria"><a href="' + hrefRuta(rutaCategoria(categoria.slug)) + '" data-route="' + rutaCategoria(categoria.slug) + '">' + escapar(ep.categoria) + "</a>" +
            (ep.duracion ? '<span class="duracion">' + icono("reloj", "icono-pequeno") + " " + escapar(ep.duracion) + " min de audio</span>" : "") +
          "</p>" +
          '<h1 tabindex="-1" data-foco>' + escapar(parseado.h1 || ep.titulo) + "</h1>" +

          '<section class="tldr" aria-labelledby="tldr-titulo"><h2 id="tldr-titulo">Resumen rápido</h2><p>' + escapar(ep.tldr || ep.descripcion) + "</p></section>" +
          imgHtml({ src: img.src, alt: img.alt, ancho: img.ancho, alto: img.alto, prioritaria: true, clase: "img-principal" }) +
          reproductorHtml(ep) +
          '<div class="articulo-acciones">' +
            '<button class="boton-accion boton-favorito-articulo' + (esFavorito(ep.slug) ? " activo" : "") + '" type="button" data-favorito="' + escapar(ep.slug) + '" aria-pressed="' + esFavorito(ep.slug) + '" aria-label="' + (esFavorito(ep.slug) ? "Quitar de favoritos: " : "Agregar a favoritos: ") + escapar(ep.titulo) + '">' + icono(esFavorito(ep.slug) ? "corazon-lleno" : "corazon", "icono-pequeno") + (esFavorito(ep.slug) ? "En favoritos" : "Favorito") + "</button>" +
            '<button class="boton-accion" type="button" data-compartir="' + escapar(ep.slug) + '" aria-label="Compartir: ' + escapar(ep.titulo) + '">' + icono("compartir", "icono-pequeno") + "Compartir</button>" +
          "</div>" +
          '<section class="kidory-seccion" aria-label="Lector del episodio">' + lectorCabeceraHtml(ep) + lectorAudioHtml(ep) +
          (indiceHtml ? '<section class="bloque-episodio" aria-label="Contenido del episodio">' + indiceHtml + "</section>" : "") +
          lectorPanelHtml() +
          '<div class="cuerpo-articulo">' + parseado.html + "</div>" +
          (parseado.textoPlano
            ? '<details class="transcripcion"><summary>Leer la transcripción</summary><div class="transcripcion-cuerpo">' +
              parseado.textoPlano.split(/\n\s*\n/).filter(function (parrafo, i) {
                return i > 0 || parrafo.trim() !== (parseado.h1 || ep.titulo).trim();
              }).map(function (parrafo) {
                return "<p>" + escapar(parrafo.trim()) + "</p>";
              }).join("") +
              "</div></details>"
            : "") +
          (ep.veredicto ? '<section class="veredicto" aria-labelledby="veredicto-titulo"><h2 id="veredicto-titulo">Veredicto absurdo</h2><blockquote><p>' + escapar(ep.veredicto) + "</p></blockquote></section>" : "") +
          fuentesHtml +
          "</section>" +
        "</article>" +
        ((anterior || siguiente)
          ? '<nav class="anterior-siguiente" aria-label="Episodio anterior y siguiente">' +
            (anterior ? '<a href="' + hrefRuta(rutaArticulo(anterior.slug)) + '" data-route="' + rutaArticulo(anterior.slug) + '"><small>← Episodio anterior</small><strong>' + escapar(anterior.titulo) + "</strong></a>" : "<span></span>") +
            (siguiente ? '<a class="siguiente" href="' + hrefRuta(rutaArticulo(siguiente.slug)) + '" data-route="' + rutaArticulo(siguiente.slug) + '"><small>Episodio siguiente →</small><strong>' + escapar(siguiente.titulo) + "</strong></a>" : "<span></span>") +
            "</nav>"
          : "") +
        (relacionados.length
          ? '<section class="relacionados" aria-labelledby="relacionados-titulo"><h2 id="relacionados-titulo">Sigue con otro episodio</h2>' + carruselHtml(relacionados.map(tarjeta).join(""), "Episodios relacionados") + "</section>"
          : "") +
        pie() +
      "</main></div>";
    document.body.classList.add("sin-nav-inferior");
    aplicarLector();
  }

  /* ------------------------------ Acerca de ------------------------------ */
  function renderAcerca() {
    estado.tipo = "acerca";
    estado.categoriaSlug = "";
    /* Acerca de anuncia siempre el episodio publicado más reciente,
       sin depender del destacado fijo de temporada del hero. */
    var destacado = EPISODIOS[0] || null;
    actualizarHead({
      titulo: "Acerca de DeCuriosos | Humor absurdo y curiosidad",
      descripcion: "DeCuriosos es una página web con episodios cortitos de humor absurdo para leer y escuchar: misterios domésticos, animales con problemas humanos y ¿qué pasaría si?",
      ruta: "/acerca-de/",
      imagen: CONFIG.imagenPrincipal,
      altImagen: CONFIG.altImagenPrincipal,
      tipoOg: "website",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: "Acerca de DeCuriosos",
          url: urlAbsoluta("/acerca-de/"),
          inLanguage: CONFIG.idioma || "es-MX",
          author: organizacion(),
          publisher: { "@type": "Organization", name: "DeCuriosos", url: urlAbsoluta("/") }
        },
        jsonLdMigas([
          { nombre: "Inicio", ruta: "/" },
          { nombre: "Acerca de", ruta: "/acerca-de/" }
        ])
      ]
    });

    app.innerHTML =
      barraSuperior("acerca") +
      '<main id="contenido" class="pagina contenedor articulo-ancho" tabindex="-1">' +
        '<ol class="migas" aria-label="Ruta de navegación"><li><a href="' + hrefRuta("/") + '" data-route="/">Inicio</a></li><li aria-hidden="true">›</li><li aria-current="page">Acerca de</li></ol>' +
        '<p class="etiqueta">' + icono("cafe", "icono-pequeno") + "Humor absurdo, sin prisa</p>" +
        '<h1 class="titulo-pagina" tabindex="-1" data-foco>Acerca de DeCuriosos</h1>' +
        '<img class="chispa-balanceo chispa-acerca" src="/img/chispa/pensativa.svg" alt="Chispa, la mascota de DeCuriosos, con una gran pregunta" width="220" height="220">' +
        '<div class="cuerpo-articulo acerca-cuerpo">' +
          "<p><strong>Chispa es nuestra mascota oficial</strong>: una bolita crema con guantes blancos que vive preguntándose cosas. Si ves un signo de interrogación amarillo flotando por la página, es ella.</p>" +
          "<p><strong>DeCuriosos es una página web con audios</strong>: episodios cortitos de humor absurdo y curiosidad para leer y escuchar con un café en la mano. Calcetines que desaparecen en la lavadora, gatos que son jefes, palomas inspectoras de la ciudad y lunes opcionales: tomamos una idea cotidiana o imposible y la seguimos hasta que empieza a causar problemas.</p>" +
          "<h2>Las categorías</h2>" +
          "<ul>" + CATEGORIAS.map(function (c) {
            return '<li><a href="' + hrefRuta(rutaCategoria(c.slug)) + '" data-route="' + rutaCategoria(c.slug) + '">' +
              escapar(c.nombre) + "</a>: " + escapar(c.descripcion) + ".</li>";
          }).join("") + "</ul>" +
          "<h2>Cómo se hace cada episodio</h2>" +
          "<p>Cada episodio nace de una pregunta ridícula llevada muy en serio. Primero se escribe el guion en español mexicano hablado, con frases cortas y remates de comedia; después se graba con una sola voz, enérgica y fácil de escuchar, con su saludo y despedida de la casa y unos segundos de silencio al final para que el siguiente episodio no entre de golpe. La portada se ilustra a la medida y el texto completo queda en la página para quien prefiera leerlo.</p>" +
          "<h2>El episodio más reciente</h2>" +
          "<p>El catálogo crece episodio a episodio. " +
            (destacado
              ? 'El más reciente es <a href="' + hrefRuta(rutaArticulo(destacado.slug)) + '" data-route="' + rutaArticulo(destacado.slug) + '">' + escapar(destacado.titulo) + "</a>."
              : "Vuelve pronto para descubrir el siguiente.") +
          "</p>" +
          "<p>Donde la curiosidad no tiene límites.</p>" +
        "</div>" +
        '<div class="acciones-lista acerca-acciones">' +
          '<button class="boton-accion" type="button" data-action="escuchar-todo">' + icono("lista", "icono-pequeno") + "Escuchar todo</button>" +
          '<button class="boton-accion" type="button" data-action="sorprendeme">' + icono("dado", "icono-pequeno") + "Sorpréndeme</button>" +
        "</div>" +
        pie() +
      "</main>" +
      '<div class="pila-inferior">' + navInferior("acerca") + "</div>";
    document.body.classList.remove("sin-nav-inferior");
  }

  /* --------------------------- 404 y mantenimiento --------------------------- */
  function enlacesUtiles() {
    return '<ul class="enlaces-utiles">' +
      '<li><a class="boton-principal" href="' + hrefRuta("/") + '" data-route="/">Ver todos los episodios</a></li>' +
      CATEGORIAS.map(function (c) {
        return '<li><a class="boton-secundario" href="' + hrefRuta(rutaCategoria(c.slug)) + '" data-route="' + rutaCategoria(c.slug) + '">' + escapar(c.nombre) + "</a></li>";
      }).join("") + "</ul>";
  }

  function render404() {
    estado.tipo = "404";
    actualizarHead({
      titulo: "Episodio no encontrado | DeCuriosos",
      descripcion: "Este episodio se escondió como calcetín. Vuelve a la portada o explora las categorías del DeCuriosos.",
      ruta: estado.ruta,
      imagen: CONFIG.imagenPrincipal,
      altImagen: CONFIG.altImagenPrincipal,
      robots: "noindex,follow",
      jsonLd: [{
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: "Episodio no encontrado",
        inLanguage: CONFIG.idioma || "es-MX",
        author: organizacion(),
        editor: { "@type": "Organization", name: "DeCuriosos", url: urlAbsoluta("/") }
      }]
    });
    app.innerHTML =
      barraSuperior("") +
      '<main id="contenido" class="pagina contenedor" tabindex="-1">' +
        '<section class="pagina-simple" aria-labelledby="titulo-404">' +
          '<img class="chispa-balanceo chispa-pagina" src="/img/chispa/pensativa.svg" alt="Chispa pensando dónde quedó este episodio" width="180" height="180">' +
          '<p class="etiqueta">Error 404</p>' +
          '<h1 id="titulo-404" tabindex="-1" data-foco>Este episodio se escondió como calcetín</h1>' +
          "<p>No encontramos ese artículo. Puede que haya cambiado de dirección, que el enlace tenga un error o que el sindicato de calcetines lo haya adoptado.</p>" +
          enlacesUtiles() +
        "</section>" + pie() +
      "</main>" +
      '<div class="pila-inferior">' + navInferior("") + "</div>";
    document.body.classList.remove("sin-nav-inferior");
  }

  function renderMantenimiento() {
    estado.tipo = "mantenimiento";
    actualizarHead({
      titulo: "En mantenimiento | DeCuriosos",
      descripcion: "Estamos ajustando la lavadora y ordenando la silla de la ropa. El DeCuriosos vuelve en un rato.",
      ruta: estado.ruta,
      imagen: CONFIG.imagenPrincipal,
      altImagen: CONFIG.altImagenPrincipal,
      robots: "noindex,nofollow",
      jsonLd: []
    });
    app.innerHTML =
      '<main id="contenido" class="pagina contenedor" tabindex="-1">' +
        '<section class="pagina-simple" aria-labelledby="titulo-mantenimiento">' +
          '<p class="etiqueta">' + icono("cafe", "icono-pequeno") + "Un momento</p>" +
          '<h1 id="titulo-mantenimiento" tabindex="-1" data-foco>Estamos en mantenimiento</h1>' +
          "<p>Estamos ajustando la lavadora, negociando con Chispa y ordenando la silla de la ropa. Vuelve en un rato: el humor absurdo sigue aquí.</p>" +
        "</section>" +
      "</main>";
    document.body.classList.add("sin-nav-inferior");
  }

  /* ------------------------------ Reproductor ------------------------------ */
  function formatoTiempo(segundos) {
    if (!isFinite(segundos) || segundos < 0) return "0:00";
    var m = Math.floor(segundos / 60);
    var s = Math.floor(segundos % 60);
    return m + ":" + String(s).padStart(2, "0");
  }

  function episodioActual() {
    return episodioPorSlug(estado.reproductor.slug);
  }

  function reproducir(slug) {
    var ep = episodioPorSlug(slug);
    if (!ep || !ep.audio) return;
    vibrar();
    if (estado.reproductor.slug === slug) {
      if (audio.paused) audio.play().catch(function () {});
      else audio.pause();
      return;
    }
    estado.reproductor.slug = slug;
    estado.reproductor.tiempo = 0;
    estado.reproductor.duracion = 0;
    audio.src = ep.audio;
    audio.playbackRate = estado.reproductor.velocidad;
    audio.play().catch(function () {
      estado.reproductor.sonando = false;
      actualizarReproductor();
    });
    actualizarMediaSession(ep);
    anunciar("Reproduciendo: " + ep.titulo);
    actualizarReproductor();
  }

  /* Cola de «Escuchar todo»: orden explícito elegido por la persona
     (los episodios visibles). Sin cola, el avance sigue el orden
     general de EPISODIOS, como antes. */
  function reproducirCola(episodios) {
    var conAudio = (episodios || []).filter(function (ep) { return ep.audio; });
    if (!conAudio.length) {
      anunciar("No hay episodios con audio en esta lista");
      return;
    }
    estado.cola = conAudio.map(function (ep) { return ep.slug; });
    anunciar("Escuchando " + conAudio.length + (conAudio.length === 1 ? " episodio" : " episodios") + " en orden. Primero: " + conAudio[0].titulo);
    if (estado.reproductor.slug === conAudio[0].slug && !audio.paused) {
      actualizarReproductor();
      return;
    }
    if (estado.reproductor.slug === conAudio[0].slug) estado.reproductor.slug = "";
    reproducir(conAudio[0].slug);
  }
  function vecinoEnCola(delta) {
    var lista = estado.cola.length
      ? estado.cola
      : EPISODIOS.filter(function (ep) { return ep.audio; }).map(function (ep) { return ep.slug; });
    var i = lista.indexOf(estado.reproductor.slug);
    if (i < 0) return null;
    return lista[i + delta] || null;
  }
  function saltarEpisodio(delta) {
    var destino = vecinoEnCola(delta);
    if (!destino) {
      anunciar(delta > 0 ? "Ya es el último episodio de la lista" : "Ya es el primero de la lista");
      return;
    }
    reproducir(destino);
  }

  /* Aviso breve visible (toast) sobre el reproductor, p. ej. al
     fijar el temporizador para dormir; se desvanece solo. */
  var toastDormirTimer = null;
  function mostrarToastDormir(mensaje) {
    var previo = document.querySelector(".toast-dormir");
    if (previo) previo.remove();
    if (toastDormirTimer) clearTimeout(toastDormirTimer);
    var toast = document.createElement("div");
    toast.className = "toast-dormir";
    toast.setAttribute("aria-hidden", "true");
    toast.textContent = mensaje;
    var reproductor = document.querySelector(".reproductor");
    (reproductor || document.body).appendChild(toast);
    requestAnimationFrame(function () { toast.classList.add("visible"); });
    toastDormirTimer = setTimeout(function () {
      toast.classList.remove("visible");
      setTimeout(function () { toast.remove(); }, 350);
    }, 2600);
  }

  /* Temporizador para dormir: pausa el audio al vencer. */
  function fijarDormir(minutos) {
    estado.dormirMin = minutos;
    if (estado.dormirTimer) { clearTimeout(estado.dormirTimer); estado.dormirTimer = null; }
    if (minutos > 0) {
      estado.dormirTimer = setTimeout(function () {
        estado.dormirMin = 0;
        estado.dormirTimer = null;
        audio.pause();
        anunciar("Temporizador para dormir: audio en pausa. Buenas noches.");
        actualizarReproductor();
        var boton = document.querySelector('[data-action="dormir"]');
        if (boton) {
          boton.classList.remove("activo");
          boton.setAttribute("aria-pressed", "false");
          boton.innerHTML = icono("luna", "icono-pequeno");
        }
      }, minutos * 60 * 1000);
    }
    anunciar(minutos ? "El audio se pausará en " + minutos + " minutos" : "Temporizador para dormir apagado");
    mostrarToastDormir(minutos ? "Se apaga en " + minutos + " min" : "Temporizador apagado");
  }

  /* Compartir con tarjeta: imagen 1200x630 generada en canvas
     (portada + título + marca) vía navigator.share cuando el
     navegador acepta archivos; si no, enlace o portapapeles. */
  function tarjetaCompartir(ep) {
    return new Promise(function (resolve) {
      var img = imagenEpisodio(ep);
      var lienzo = document.createElement("canvas");
      lienzo.width = 1200; lienzo.height = 630;
      var ctx = lienzo.getContext("2d");
      var oscuro = document.documentElement.getAttribute("data-theme") === "oscuro" ||
        (!document.documentElement.getAttribute("data-theme") &&
          window.matchMedia("(prefers-color-scheme: dark)").matches);
      ctx.fillStyle = oscuro ? "#241a13" : "#fbf3e4";
      ctx.fillRect(0, 0, 1200, 630);
      function texto() {
        ctx.fillStyle = oscuro ? "#eda276" : "#9c4a24";
        ctx.font = "800 34px Nunito, system-ui, sans-serif";
        ctx.fillText("DeCuriosos · " + ep.categoria, 660, 110, 480);
        ctx.fillStyle = oscuro ? "#f6e9d7" : "#3e2f25";
        ctx.font = "800 54px 'Baloo 2', Nunito, system-ui, sans-serif";
        var palabras = String(ep.titulo || "").split(/\s+/);
        var linea = "", y = 190;
        palabras.forEach(function (palabra) {
          var prueba = linea ? linea + " " + palabra : palabra;
          if (ctx.measureText(prueba).width > 470 && linea) {
            ctx.fillText(linea, 660, y); linea = palabra; y += 64;
          } else linea = prueba;
        });
        if (linea && y < 540) ctx.fillText(linea, 660, y);
        ctx.fillStyle = oscuro ? "#d8bfa5" : "#6f5847";
        ctx.font = "700 30px Nunito, system-ui, sans-serif";
        ctx.fillText("Donde la curiosidad no tiene límites", 660, 575, 480);
        if (lienzo.toBlob) lienzo.toBlob(function (blob) { resolve(blob); }, "image/png");
        else resolve(null);
      }
      var foto = new Image();
      foto.crossOrigin = "anonymous";
      foto.onload = function () {
        try { ctx.drawImage(foto, 40, 65, 560, 500); } catch (e) { /* sin portada */ }
        texto();
      };
      foto.onerror = texto;
      foto.src = urlImagen(img.src);
    });
  }
  function compartirEpisodio(slug) {
    var ep = episodioPorSlug(slug);
    if (!ep) return;
    var url = urlAbsoluta(rutaArticulo(ep.slug));
    var datos = { title: ep.titulo + " · DeCuriosos", text: ep.descripcion || ep.titulo, url: url };
    function copiar() {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          anunciar("Enlace copiado: " + ep.titulo);
        }).catch(function () { anunciar("Enlace: " + url); });
      } else anunciar("Enlace: " + url);
    }
    if (!navigator.share) { copiar(); return; }
    tarjetaCompartir(ep).then(function (blob) {
      if (blob && window.File && navigator.canShare) {
        var archivo = new File([blob], ep.slug + ".png", { type: "image/png" });
        if (navigator.canShare({ files: [archivo] })) {
          return navigator.share({ title: datos.title, text: datos.text + " " + url, files: [archivo] });
        }
      }
      return navigator.share(datos);
    }).catch(function (error) {
      if (error && error.name === "AbortError") return;
      copiar();
    });
  }

  function actualizarMediaSession(ep) {
    if (!("mediaSession" in navigator) || !window.MediaMetadata) return;
    var img = imagenEpisodio(ep);
    navigator.mediaSession.metadata = new MediaMetadata({
      title: ep.titulo,
      artist: CONFIG.nombre,
      album: ep.categoria,
      artwork: [{ src: urlImagen(img.src), sizes: img.ancho + "x" + img.alto, type: "image/webp" }]
    });
    navigator.mediaSession.setActionHandler("play", function () { audio.play().catch(function () {}); });
    navigator.mediaSession.setActionHandler("pause", function () { audio.pause(); });
    navigator.mediaSession.setActionHandler("seekbackward", function () { saltar(-15); });
    navigator.mediaSession.setActionHandler("seekforward", function () { saltar(15); });
    try {
      navigator.mediaSession.setActionHandler("previoustrack", function () { saltarEpisodio(-1); });
      navigator.mediaSession.setActionHandler("nexttrack", function () { saltarEpisodio(1); });
    } catch (e) { /* navegador sin pistas */ }
  }

  function saltar(delta) {
    var ep = episodioActual();
    if (!ep) {
      var enArticulo = estado.ruta.match(/^\/articulos\/([^/]+)\/$/);
      if (enArticulo) reproducir(enArticulo[1]);
      return;
    }
    var destino = Math.min(
      Math.max(0, audio.currentTime + delta),
      isFinite(audio.duration) ? audio.duration : audio.currentTime
    );
    audio.currentTime = destino;
    estado.reproductor.tiempo = destino;
    actualizarReproductor();
  }

  function renderMini() {
    var ep = episodioActual();
    if (!ep) {
      miniRoot.hidden = true;
      miniRoot.innerHTML = "";
      document.body.classList.remove("con-reproductor");
      return;
    }
    var img = imagenEpisodio(ep);
    var pct = estado.reproductor.duracion > 0
      ? Math.min(100, estado.reproductor.tiempo / estado.reproductor.duracion * 100)
      : 0;
    miniRoot.hidden = false;
    document.body.classList.add("con-reproductor");
    if (miniRoot.dataset.slug === ep.slug && miniRoot.querySelector(".mini-reproductor")) {
      /* Ya está dibujado: solo progreso y tiempo, sin recrearlo. */
      miniRoot.querySelector(".mini-progreso span").style.width = pct + "%";
      var chispaMini = miniRoot.querySelector(".chispa-mini");
      if (chispaMini) chispaMini.classList.toggle("chispa-rebota", !!estado.reproductor.sonando);
      miniRoot.querySelector(".mini-texto > span").textContent =
        (estado.reproductor.sonando ? "Sonando ahora" : "En pausa") + " · " + ep.categoria + " · " +
        formatoTiempo(estado.reproductor.tiempo) +
        (estado.reproductor.duracion ? " / " + formatoTiempo(estado.reproductor.duracion) : "");
    } else {
      miniRoot.dataset.slug = ep.slug;
      miniRoot.innerHTML =
        '<div class="mini-reproductor anim-pop-in" role="region" aria-label="Reproduciendo: ' + escapar(ep.titulo) + '">' +
          '<div class="mini-progreso" aria-hidden="true"><span style="width:' + pct + '%"></span></div>' +
          '<div class="mini-interior">' +
            '<img class="chispa-mini' + (estado.reproductor.sonando ? " chispa-rebota" : "") + '" src="/img/chispa/audifonos.svg" alt="" width="44" height="44" aria-hidden="true">' +
            '<a class="mini-abrir" href="' + hrefRuta(rutaArticulo(ep.slug)) + '" data-route="' + rutaArticulo(ep.slug) + '" aria-label="Abrir el episodio ' + escapar(ep.titulo) + '">' +
              imgHtml({ src: img.src, alt: "", ancho: img.ancho, alto: img.alto }) +
              '<span class="mini-texto"><strong>' + escapar(ep.titulo) + "</strong><span>" +
                (estado.reproductor.sonando ? "Sonando ahora" : "En pausa") + " · " + escapar(ep.categoria) + " · " +
                formatoTiempo(estado.reproductor.tiempo) +
                (estado.reproductor.duracion ? " / " + formatoTiempo(estado.reproductor.duracion) : "") +
              "</span></span></a>" +
            '<button class="boton-icono mini-salto" type="button" data-action="episodio-anterior" aria-label="Episodio anterior">' + icono("anterior") + "</button>" +
            '<button class="boton-play-mini" type="button" data-play="' + escapar(ep.slug) + '" aria-pressed="' + estado.reproductor.sonando + '" aria-label="' + (estado.reproductor.sonando ? "Pausar " : "Reproducir ") + escapar(ep.titulo) + '">' + icono(estado.reproductor.sonando ? "pausa" : "play") + "</button>" +
            '<button class="boton-icono mini-salto" type="button" data-action="episodio-siguiente" aria-label="Episodio siguiente">' + icono("siguiente") + "</button>" +
            '<button class="boton-icono" type="button" data-action="cerrar-reproductor" aria-label="Cerrar el reproductor">' + icono("x") + "</button>" +
          "</div></div>";
    }
    /* El mini-reproductor vive sobre la navegación inferior en teléfono. */
    var pila = app.querySelector(".pila-inferior");
    if (pila && estado.tipo !== "articulo") {
      if (miniRoot.parentNode !== pila) {
        pila.insertBefore(miniRoot, pila.firstChild);
      }
    } else if (miniRoot.parentNode !== document.body) {
      document.body.appendChild(miniRoot);
      miniRoot.style.position = "fixed";
      miniRoot.style.insetInline = "0";
      miniRoot.style.bottom = "0";
      miniRoot.style.zIndex = "30";
    }
    if (pila && estado.tipo !== "articulo") {
      miniRoot.style.position = "";
      miniRoot.style.insetInline = "";
      miniRoot.style.bottom = "";
      miniRoot.style.zIndex = "";
    }
  }

  function actualizarBotonesPlay() {
    document.querySelectorAll("[data-play]").forEach(function (boton) {
      var slug = boton.getAttribute("data-play");
      var ep = episodioPorSlug(slug);
      var sonando = estado.reproductor.slug === slug && estado.reproductor.sonando;
      /* Solo tocar el botón si su estado cambió: reescribir el icono en
         cada timeupdate reemplazaba el nodo entre el toque y el clic y
         el botón «no agarraba» (había que dar varios clics). */
      if (boton.dataset.sonando === String(sonando)) return;
      boton.dataset.sonando = String(sonando);
      boton.setAttribute("aria-pressed", String(sonando));
      boton.innerHTML = icono(sonando ? "pausa" : "play");
      if (ep) {
        boton.setAttribute("aria-label",
          (boton.classList.contains("boton-play-tarjeta") && !sonando ? "Escuchar " : sonando ? "Pausar " : "Reproducir ") +
          ep.titulo + (boton.classList.contains("boton-play-tarjeta") && !sonando ? " sin salir de aquí" : ""));
      }
    });
    actualizarEcualizadores();
  }

  /* El indicador «reproduciendo» (barritas) sigue al episodio actual:
     se quita de la tarjeta anterior y aparece en la nueva. Al pausar
     se queda quieto y atenuado (no desaparece) para que se note cuál
     es el episodio actual; solo se va al cerrar el reproductor.
     Idempotente para no mover el DOM en cada timeupdate. */
  function actualizarEcualizadores() {
    var slug = estado.reproductor.slug;
    var botones = slug
      ? document.querySelectorAll('.boton-play-tarjeta[data-play="' + slug + '"]')
      : [];
    var destinos = [];
    botones.forEach(function (b) { if (b.parentNode) destinos.push(b.parentNode); });
    document.querySelectorAll(".tarjeta-media .ecualizador").forEach(function (eq) {
      if (destinos.indexOf(eq.parentNode) === -1) eq.remove();
      else eq.classList.toggle("ecualizador-pausado", !estado.reproductor.sonando);
    });
    botones.forEach(function (boton) {
      if (boton.parentNode.querySelector(".ecualizador")) return;
      var eq = document.createElement("span");
      eq.className = "ecualizador" + (estado.reproductor.sonando ? "" : " ecualizador-pausado");
      eq.setAttribute("aria-hidden", "true");
      eq.innerHTML = '<span class="eq-bar"></span>' +
        '<span class="eq-bar" style="animation-delay:150ms"></span>' +
        '<span class="eq-bar" style="animation-delay:300ms"></span>';
      boton.parentNode.insertBefore(eq, boton);
    });
  }
  function actualizarReproductor() {
    renderMini();
    actualizarBotonesPlay();
    var seek = document.getElementById("progreso-episodio");
    if (seek) {
      var enArticulo = estado.ruta.match(/^\/articulos\/([^/]+)\/$/);
      var esActual = enArticulo && estado.reproductor.slug === enArticulo[1];
      seek.disabled = !esActual || !estado.reproductor.duracion;
      seek.max = estado.reproductor.duracion || 100;
      if (document.activeElement !== seek) seek.value = esActual ? estado.reproductor.tiempo : 0;
      seek.setAttribute("aria-valuetext",
        formatoTiempo(esActual ? estado.reproductor.tiempo : 0) + " de " + formatoTiempo(estado.reproductor.duracion));
      var actual = document.getElementById("tiempo-actual");
      var restante = document.getElementById("tiempo-restante");
      if (actual) actual.textContent = formatoTiempo(esActual ? estado.reproductor.tiempo : 0);
      if (restante && estado.reproductor.duracion) {
        restante.textContent = "-" + formatoTiempo(Math.max(0, estado.reproductor.duracion - estado.reproductor.tiempo));
      }
    }
  }

  audio.addEventListener("play", function () {
    estado.reproductor.sonando = true;
    actualizarReproductor();
  });
  audio.addEventListener("pause", function () {
    estado.reproductor.sonando = false;
    actualizarReproductor();
  });
  audio.addEventListener("loadedmetadata", function () {
    estado.reproductor.duracion = audio.duration || 0;
    audio.playbackRate = estado.reproductor.velocidad;
    actualizarReproductor();
  });
  audio.addEventListener("timeupdate", function () {
    estado.reproductor.tiempo = audio.currentTime || 0;
    if (audio.duration && audio.currentTime / audio.duration >= 0.9) {
      marcarEscuchado(estado.reproductor.slug);
    }
    actualizarReproductor();
  });
  audio.addEventListener("ended", function () {
    marcarEscuchado(estado.reproductor.slug);
    var siguiente = vecinoEnCola(1);
    if (siguiente) reproducir(siguiente);
    else {
      estado.reproductor.sonando = false;
      estado.reproductor.tiempo = 0;
      anunciar("Fin de la lista de reproducción");
      actualizarReproductor();
    }
  });

  /* --------------------------- Hoja de categorías --------------------------- */
  function conteos() {
    var mapa = {};
    EPISODIOS.forEach(function (ep) { mapa[ep.categoria] = (mapa[ep.categoria] || 0) + 1; });
    return mapa;
  }

  function abrirHoja() {
    if (estado.hojaAbierta) return;
    estado.hojaAbierta = true;
    estado.ultimoFoco = document.activeElement;
    vibrar();
    var cuenta = conteos();
    var filas = '<li><a class="fila-categoria" href="' + hrefRuta("/") + '" data-route="/"' +
      (estado.tipo === "inicio" ? ' aria-current="page"' : "") + ">" +
      imgHtml({ src: MINIATURA_TODOS, alt: "", ancho: 384, alto: 384 }) +
      '<span class="fila-texto"><strong>Todos los episodios</strong><span>La temporada completa, sin filtro</span><small>' +
      EPISODIOS.length + (EPISODIOS.length === 1 ? " episodio" : " episodios") + "</small></span>" +
      (estado.tipo === "inicio" ? '<span class="marca-activa">' + icono("check") + "</span>" : "") + "</a></li>" +
      CATEGORIAS.map(function (c) {
        var activa = estado.categoriaSlug === c.slug && estado.tipo !== "inicio";
        return '<li><a class="fila-categoria" href="' + hrefRuta(rutaCategoria(c.slug)) + '" data-route="' + rutaCategoria(c.slug) + '"' +
          (activa ? ' aria-current="page"' : "") + ">" +
          imgHtml({ src: c.imagen, alt: "", ancho: c.ancho, alto: c.alto }) +
          '<span class="fila-texto"><strong>' + escapar(c.nombre) + "</strong><span>" + escapar(c.descripcion) + "</span><small>" +
          (cuenta[c.nombre] || 0) + ((cuenta[c.nombre] || 0) === 1 ? " episodio" : " episodios") + "</small></span>" +
          (activa ? '<span class="marca-activa">' + icono("check") + "</span>" : "") + "</a></li>";
      }).join("");

    var fondo = document.createElement("div");
    fondo.className = "fondo-modal";
    fondo.id = "hoja-categorias";
    fondo.innerHTML =
      '<div class="hoja anim-sheet-up" role="dialog" aria-modal="true" aria-label="Elegir categoría">' +
        '<div class="hoja-interior"><div class="asa" aria-hidden="true"></div>' +
          '<div class="hoja-encabezado"><h2>Categorías</h2>' +
          '<button class="boton-cerrar" type="button" data-action="cerrar-hoja" aria-label="Cerrar categorías">' + icono("x") + "</button></div>" +
          '<ul class="lista-categorias">' + filas +
          '<li><button class="fila-categoria fila-favoritos" type="button" data-action="favoritos-hoja" aria-pressed="' + estado.soloFavoritos + '">' +
            '<span class="fila-icono">' + icono(estado.soloFavoritos ? "corazon-lleno" : "corazon") + "</span>" +
            '<span class="fila-texto"><strong>Favoritos</strong><span>Solo los episodios que marcaste</span></span>' +
            (estado.soloFavoritos ? '<span class="marca-activa">' + icono("check") + "</span>" : "") +
          "</button></li></ul>" +
        "</div></div>";
    fondo.addEventListener("click", function (e) {
      if (e.target === fondo) cerrarHoja();
    });
    document.body.appendChild(fondo);
    document.querySelectorAll('[data-action="categorias"]').forEach(function (b) {
      b.setAttribute("aria-expanded", "true");
    });
    var cerrar = fondo.querySelector(".boton-cerrar");
    if (cerrar) cerrar.focus();
  }

  function cerrarHoja() {
    var fondo = document.getElementById("hoja-categorias");
    if (fondo) fondo.remove();
    estado.hojaAbierta = false;
    document.querySelectorAll('[data-action="categorias"]').forEach(function (b) {
      b.setAttribute("aria-expanded", "false");
    });
    if (estado.ultimoFoco && estado.ultimoFoco.focus) estado.ultimoFoco.focus();
  }

  /* ------------------------- Revelado progresivo ------------------------- */
  var observador = null;
  function observarRevelado() {
    var elementos = document.querySelectorAll(".reveal:not(.visible)");
    if (movimientoReducido || typeof IntersectionObserver !== "function") {
      elementos.forEach(function (el) { el.classList.add("visible"); });
      return;
    }
    if (!observador) {
      observador = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (entrada) {
          if (entrada.isIntersecting) {
            entrada.target.classList.add("visible");
            observador.unobserve(entrada.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -5% 0px" });
    }
    elementos.forEach(function (el) { observador.observe(el); });
  }


  /* Tarjeta enfocada en pantallas táctiles: sin hover real, solo
     la tarjeta MÁS visible recibe el efecto flotante (clase
     .enfocada), y tras ~800 ms estable en esa posición, para que
     se vea la transición. Al pasar a otra, la anterior vuelve a
     su estado original de inmediato. Una sola .enfocada en todo
     el documento. La fracción visible se calcula contra el
     viewport y contra el contenedor con scroll horizontal
     (carrusel), así la tarjeta que sobresale a la derecha no
     hereda el efecto. */
  var observadorEnfoque = null;
  var candidatasEnfoque = new Set();
  var enfoqueProgramado = false;
  var candidataEstable = null;
  var temporizadorEnfoque = null;
  var tactilSinHover = window.matchMedia("(hover: none), (pointer: coarse)");

  function fraccionVisible(tarjeta) {
    var r = tarjeta.getBoundingClientRect();
    if (!r.width || !r.height) return 0;
    var izq = Math.max(r.left, 0), der = Math.min(r.right, window.innerWidth);
    var arr = Math.max(r.top, 0), aba = Math.min(r.bottom, window.innerHeight);
    var cont = tarjeta.closest(".parrilla");
    if (cont) {
      var c = cont.getBoundingClientRect();
      izq = Math.max(izq, c.left); der = Math.min(der, c.right);
      arr = Math.max(arr, c.top); aba = Math.min(aba, c.bottom);
    }
    var ancho = Math.max(0, der - izq), alto = Math.max(0, aba - arr);
    return (ancho * alto) / (r.width * r.height);
  }

  function quitarEnfocada(excepto) {
    document.querySelectorAll(".tarjeta.enfocada").forEach(function (t) {
      if (t !== excepto) t.classList.remove("enfocada");
    });
  }

  function elegirTarjetaEnfocada() {
    enfoqueProgramado = false;
    var mejor = null, mejorFraccion = 0;
    candidatasEnfoque.forEach(function (tarjeta) {
      if (!tarjeta.isConnected) { candidatasEnfoque.delete(tarjeta); return; }
      var f = fraccionVisible(tarjeta);
      if (f > mejorFraccion) { mejorFraccion = f; mejor = tarjeta; }
    });
    if (mejorFraccion <= 0.6) mejor = null;
    if (mejor === candidataEstable) return;
    /* Cambió la candidata: la anterior vuelve a su estado
       original ya, y la nueva espera estabilidad antes de
       elevarse, para que la animación se vea. */
    candidataEstable = mejor;
    clearTimeout(temporizadorEnfoque);
    quitarEnfocada(null);
    if (mejor) {
      temporizadorEnfoque = setTimeout(function () {
        if (candidataEstable === mejor && mejor.isConnected &&
            fraccionVisible(mejor) > 0.6) {
          quitarEnfocada(mejor);
          mejor.classList.add("enfocada");
        }
      }, 800);
    }
  }

  function programarEnfoque() {
    if (enfoqueProgramado || !observadorEnfoque) return;
    enfoqueProgramado = true;
    requestAnimationFrame(elegirTarjetaEnfocada);
  }

  function observarTarjetaEnfocada() {
    if (observadorEnfoque) { observadorEnfoque.disconnect(); observadorEnfoque = null; }
    candidatasEnfoque.clear();
    candidataEstable = null;
    clearTimeout(temporizadorEnfoque);
    quitarEnfocada(null);
    if (movimientoReducido || !tactilSinHover.matches ||
        typeof IntersectionObserver !== "function") return;
    observadorEnfoque = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) candidatasEnfoque.add(entrada.target);
        else candidatasEnfoque.delete(entrada.target);
      });
      programarEnfoque();
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    document.querySelectorAll(".tarjeta").forEach(function (t) {
      observadorEnfoque.observe(t);
    });
    document.querySelectorAll(".parrilla").forEach(function (p) {
      p.addEventListener("scroll", programarEnfoque, { passive: true });
    });
    programarEnfoque();
  }

  window.addEventListener("scroll", programarEnfoque, { passive: true });
  window.addEventListener("resize", programarEnfoque, { passive: true });
  if (tactilSinHover.addEventListener) {
    tactilSinHover.addEventListener("change", observarTarjetaEnfocada);
  }

  /* ------------------------------ Render general ------------------------------ */
  function enMantenimiento() {
    return Boolean(CONFIG.mantenimiento) || params.get("mantenimiento") === "1";
  }
  function bypassQA() { return params.get("qa") === "1"; }


  /* Retira la pantalla de carga tras el primer render, dejando ver
     a Chispa saludando un mínimo de ~1.4 s y esperando a que lo
     esencial (fuentes y portada del héroe) esté listo detrás, para
     que la entrada sea fluida y sin saltos. Tope máximo ~3 s:
     nunca deja al usuario atrapado. Solo actúa en la carga inicial;
     en navegaciones internas la capa ya no existe. La capa también
     se va sola por CSS a los 3 s si algo falla. */
  var cargaRetirada = false;
  function retirarCarga() {
    if (cargaRetirada) return;
    cargaRetirada = true;
    var capa = document.getElementById("capa-carga");
    if (!capa) return;
    var reducido = false;
    try {
      reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) { /* sin matchMedia: tiempos normales */ }
    var minimo = reducido ? 150 : 1400;
    var maximo = 3000;
    /* performance.now() cuenta desde el inicio de la navegación,
       así el mínimo incluye lo que tardó en llegar el JS. */
    var transcurrido = (window.performance && performance.now)
      ? performance.now() : minimo;
    var esperaMinima = Math.max(0, minimo - transcurrido);
    var presupuesto = Math.max(0, maximo - transcurrido);

    function salir() {
      capa.classList.add("saliendo");
      setTimeout(function () { capa.remove(); }, reducido ? 60 : 500);
    }

    /* Lo esencial listo: fuentes y la imagen prioritaria del héroe
       (si la vista la trae), sin bloquear más allá del tope. */
    var esenciales = [];
    if (document.fonts && document.fonts.ready) {
      esenciales.push(document.fonts.ready.catch(function () {}));
    }
    var hero = app.querySelector("img.hero-img");
    if (hero && !hero.complete) {
      esenciales.push(new Promise(function (resolve) {
        hero.addEventListener("load", resolve, { once: true });
        hero.addEventListener("error", resolve, { once: true });
      }));
    }
    /* Dos frames para asegurar que el primer render ya se pintó
       detrás de la capa antes de revelar. */
    esenciales.push(new Promise(function (resolve) {
      requestAnimationFrame(function () {
        requestAnimationFrame(resolve);
      });
    }));

    var listo = Promise.all(esenciales);
    var minimoCumplido = new Promise(function (resolve) {
      setTimeout(resolve, esperaMinima);
    });
    var tope = new Promise(function (resolve) {
      setTimeout(resolve, presupuesto);
    });
    Promise.race([Promise.all([listo, minimoCumplido]), tope]).then(salir);
  }

  function renderizar(esNavegacion) {
    cerrarHojaSinFoco();
    estado.ruta = rutaActual();
    var ruta = estado.ruta;

    if (enMantenimiento() && !bypassQA()) {
      renderMantenimiento();
    } else {
      var articulo = ruta.match(/^\/articulos\/([^/]+)\/?$/);
      var categoria = ruta.match(/^\/categorias\/([^/]+)\/?$/);
      /* Navegar a Todos o a una categoría limpia el filtro de
         favoritos; solo el chip «Favoritos» lo activa. */
      if (ruta === "/" || ruta === "" || categoria) estado.soloFavoritos = false;
      if (ruta === "/" || ruta === "") renderInicio();
      else if (ruta === "/acerca-de/" || ruta === "/acerca-de") renderAcerca();
      else if (articulo) renderArticulo(decodeURIComponent(articulo[1]));
      else if (categoria) renderCategoria(decodeURIComponent(categoria[1]));
      else if (ruta.replace(/\//g, "") && episodioPorSlug(ruta.replace(/\//g, ""))) {
        renderArticulo(ruta.replace(/\//g, ""));
      } else render404();

      if (enMantenimiento() && bypassQA()) {
        var aviso = document.createElement("p");
        aviso.className = "aviso-qa";
        aviso.textContent = "Modo mantenimiento activo · estás viendo el sitio con bypass de QA (?qa=1).";
        app.insertBefore(aviso, app.firstChild);
      }
    }

    enlazarBuscador();
    activarCarruseles();
    activarPills();
    observarRevelado();
    observarTarjetaEnfocada();
    retirarCarga();
    actualizarReproductor();
    /* La fila de categorías es de una sola línea con desplazamiento:
       la pill activa debe quedar a la vista moviendo SOLO la fila.
       scrollIntoView también desplaza la página (y en móvil la fila
       va oculta tras la barra inferior), así que se centra a mano. */
    var chipActivo = document.querySelector('.chips .chip[aria-current="page"]');
    var filaChips = chipActivo ? chipActivo.closest(".chips") : null;
    if (chipActivo && filaChips && filaChips.offsetParent !== null) {
      var rectChip = chipActivo.getBoundingClientRect();
      var rectFila = filaChips.getBoundingClientRect();
      filaChips.scrollLeft += rectChip.left - rectFila.left -
        (filaChips.clientWidth - rectChip.width) / 2;
    }

    if (esNavegacion) {
      window.scrollTo({ top: 0, behavior: "auto" });
      var foco = app.querySelector("[data-foco]");
      if (foco) foco.focus({ preventScroll: true });
      anunciar(document.title);
    } else {
      /* Carga inicial: abrir arriba (header/hero), salvo que la URL
         traiga un ancla interna real (#seccion) que exista en la
         vista; las rutas #/... de modo local no son anclas. */
      var hashInicial = window.location.hash || "";
      var anclaInicial = null;
      if (hashInicial.length > 1 && hashInicial.indexOf("#/") !== 0) {
        try {
          anclaInicial = document.getElementById(
            decodeURIComponent(hashInicial.slice(1)));
        } catch (e) { anclaInicial = null; }
      }
      if (!anclaInicial) window.scrollTo({ top: 0, behavior: "auto" });
    }
  }

  function cerrarHojaSinFoco() {
    var fondo = document.getElementById("hoja-categorias");
    if (fondo) fondo.remove();
    estado.hojaAbierta = false;
  }

  function actualizarLista() {
    var contenedor = document.getElementById("lista-episodios");
    if (!contenedor) return;
    if (estado.tipo === "categoria") {
      var categoria = categoriaPorSlug(estado.categoriaSlug);
      var episodios = EPISODIOS.filter(function (ep) { return ep.categoria === categoria.nombre; });
      contenedor.innerHTML = listaEpisodios(filtrar(episodios),
        estado.soloFavoritos ? "Tus favoritos" : categoria.nombre, categoria.descripcion);
    } else {
      contenedor.innerHTML = listaEpisodios(filtrar(EPISODIOS),
        estado.soloFavoritos ? "Tus favoritos" : "Episodios", "");
    }
    actualizarBloqueCuriosidad();
    activarCarruseles();
    activarPills();
    observarRevelado();
    observarTarjetaEnfocada();
    actualizarBotonesPlay();
  }

  /* La única X cambia de función según haya texto o no. */
  function actualizarBotonBusqueda() {
    var boton = document.querySelector('.buscador [data-action="limpiar-busqueda"], .buscador [data-action="cerrar-busqueda"]');
    if (!boton) return;
    var limpiar = !!estado.busqueda;
    boton.setAttribute("data-action", limpiar ? "limpiar-busqueda" : "cerrar-busqueda");
    boton.setAttribute("aria-label", limpiar ? "Limpiar búsqueda" : "Cerrar buscador");
  }

  /* Cierre automático en móvil/tablet: si se deja de usar el buscador
     se cierra solo, pero la búsqueda y el filtro se conservan; al
     reabrir con Buscar el texto sigue ahí. */
  var temporizadorCierreBuscador = null;
  function cancelarCierreBuscador() {
    if (temporizadorCierreBuscador) window.clearTimeout(temporizadorCierreBuscador);
    temporizadorCierreBuscador = null;
  }
  function programarCierreBuscador() {
    cancelarCierreBuscador();
    if (!estado.buscadorAbierto || !window.matchMedia("(max-width: 1023px)").matches) return;
    temporizadorCierreBuscador = window.setTimeout(function () {
      cerrarBuscador(null, false);
    }, 8000);
  }

  function enlazarBuscador() {
    var input = document.getElementById("buscador-episodios");
    if (!input) return;
    input.addEventListener("input", function () {
      estado.busqueda = input.value;
      actualizarLista();
      actualizarBotonBusqueda();
      programarCierreBuscador();
    });
    input.addEventListener("focus", function () {
      if (!estado.buscadorAbierto) abrirBuscador(false);
      programarCierreBuscador();
    });
    input.addEventListener("keydown", function (evento) {
      if (evento.key === "Enter") {
        evento.preventDefault();
        cerrarBuscador(null, false);
      }
    });
    var panel = document.getElementById("panel-buscador");
    if (panel) {
      panel.addEventListener("pointerdown", programarCierreBuscador);
      panel.addEventListener("focusout", function (evento) {
        if (panel.contains(evento.relatedTarget)) return;
        window.setTimeout(function () {
          if (!panel.contains(document.activeElement)) cerrarBuscador(null, false);
        }, 200);
      });
    }
  }

  function sincronizarBuscador() {
    var herramientasEl = document.querySelector(".herramientas");
    if (herramientasEl) herramientasEl.classList.toggle("buscador-abierto", estado.buscadorAbierto);
    document.querySelectorAll('[data-action="buscar"]').forEach(function (b) {
      b.setAttribute("aria-expanded", String(estado.buscadorAbierto));
    });
  }

  function abrirBuscador(enfocar) {
    estado.buscadorAbierto = true;
    sincronizarBuscador();
    programarCierreBuscador();
    var input = document.getElementById("buscador-episodios");
    if (!input) return;
    input.scrollIntoView({ behavior: movimientoReducido ? "auto" : "smooth", block: "center" });
    if (enfocar !== false) {
      window.setTimeout(function () { input.focus({ preventScroll: true }); }, movimientoReducido ? 0 : 180);
    }
  }

  function cerrarBuscador(boton, devolverFoco) {
    estado.buscadorAbierto = false;
    cancelarCierreBuscador();
    sincronizarBuscador();
    var input = document.getElementById("buscador-episodios");
    if (input && document.activeElement === input) input.blur();
    if (devolverFoco === false) return;
    var destino = boton || document.querySelector('.nav-inferior [data-action="buscar"]');
    if (destino) destino.focus({ preventScroll: true });
  }

  function enfocarBuscador(boton) {
    vibrar();
    var input = document.getElementById("buscador-episodios");
    if (!input) {
      estado.buscadorAbierto = true;
      navegar("/");
      window.setTimeout(function () { abrirBuscador(true); }, 80);
      return;
    }
    /* En móvil/tablet el buscador vive oculto tras el botón Buscar de
       la barra inferior: tocarlo de nuevo lo cierra. En escritorio el
       campo siempre está visible y el botón solo lo enfoca. */
    if (estado.buscadorAbierto && window.matchMedia("(max-width: 1023px)").matches) {
      cerrarBuscador(boton);
      return;
    }
    abrirBuscador(true);
  }

  /* ------------------------------ Eventos globales ------------------------------ */
  document.addEventListener("pointerover", precargarContenido);
  document.addEventListener("focusin", precargarContenido);

  document.addEventListener("pointerdown", function (evento) {
    if (!estado.buscadorAbierto || !window.matchMedia("(max-width: 1023px)").matches) return;
    if (evento.target.closest("#panel-buscador") || evento.target.closest('[data-action="buscar"]')) return;
    cerrarBuscador(null, false);
  });

  document.addEventListener("click", function (evento) {
    var ancla = evento.target.closest("[data-anchor]");
    if (ancla) {
      evento.preventDefault();
      var destino = document.getElementById(ancla.getAttribute("data-anchor"));
      if (destino) {
        var detalle = destino.closest("details.faq-item");
        if (detalle) detalle.open = true;
        destino.scrollIntoView({ behavior: movimientoReducido ? "auto" : "smooth", block: "start" });
        destino.focus({ preventScroll: true });
        if (!usarHash) history.replaceState(null, "", "#" + destino.id);
      }
      return;
    }

    var skip = evento.target.closest(".skip-link");
    if (skip) {
      evento.preventDefault();
      var contenido = document.getElementById("contenido");
      if (contenido) {
        contenido.scrollIntoView({ behavior: movimientoReducido ? "auto" : "smooth" });
        contenido.focus({ preventScroll: true });
      }
      return;
    }

    var play = evento.target.closest("[data-play]");
    if (play) {
      reproducir(play.getAttribute("data-play"));
      return;
    }

    var favorito = evento.target.closest("[data-favorito]");
    if (favorito) {
      vibrar();
      alternarFavorito(favorito.getAttribute("data-favorito"));
      return;
    }

    var compartir = evento.target.closest("[data-compartir]");
    if (compartir) {
      vibrar();
      compartirEpisodio(compartir.getAttribute("data-compartir"));
      return;
    }

    var flecha = evento.target.closest("[data-carrusel]");
    if (flecha) {
      var listaC = flecha.closest(".carrusel").querySelector(".parrilla");
      var tarjetaC = listaC.querySelector("li");
      var segundaC = listaC.children[1];
      var pasoC = tarjetaC && segundaC ? (segundaC.offsetLeft - tarjetaC.offsetLeft) : (tarjetaC ? tarjetaC.getBoundingClientRect().width + 24 : listaC.clientWidth);
      listaC.scrollBy({ left: Number(flecha.getAttribute("data-carrusel")) * pasoC, behavior: movimientoReducido ? "auto" : "smooth" });
      return;
    }
    var lectorBtn = evento.target.closest("[data-lector-modo],[data-lector-tono],[data-lector-alineacion],[data-lector-velocidad]");
    if (lectorBtn) {
      vibrar();
      if (lectorBtn.hasAttribute("data-lector-modo")) {
        LECTOR.modo = lectorBtn.getAttribute("data-lector-modo");
        guardarLector(); aplicarLector();
      } else if (lectorBtn.hasAttribute("data-lector-tono")) { LECTOR.tono=lectorBtn.getAttribute("data-lector-tono"); guardarLector(); aplicarLector(); }
      else if (lectorBtn.hasAttribute("data-lector-velocidad")) {
        estado.reproductor.velocidad = Number(lectorBtn.getAttribute("data-lector-velocidad"));
        audio.playbackRate = estado.reproductor.velocidad;
        document.querySelectorAll("[data-lector-velocidad]").forEach(function(b){ b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-lector-velocidad"))===estado.reproductor.velocidad)); });
        var bv=document.querySelector(".boton-velocidad"); if(bv) bv.textContent = estado.reproductor.velocidad + "×";
      }
      else { LECTOR.alineacion=lectorBtn.getAttribute("data-lector-alineacion"); guardarLector(); aplicarLector(); }
      return;
    }
    var accion = evento.target.closest("[data-action]");
    if (accion) {
      var nombre = accion.getAttribute("data-action");
      if (nombre === "lector-volver") { var epSec=document.querySelector(".articulo"); if(epSec) epSec.scrollIntoView({behavior: movimientoReducido ? "auto" : "smooth", block:"start"}); }
      else if (nombre === "lector-panel") { LECTOR.panel=!LECTOR.panel; aplicarLector(); }
      else if (nombre === "lector-menos") { LECTOR.tamano=Math.max(16,LECTOR.tamano-1); guardarLector(); aplicarLector(); }
      else if (nombre === "lector-mas") { LECTOR.tamano=Math.min(26,LECTOR.tamano+1); guardarLector(); aplicarLector(); }
      else if (nombre === "reintentar-contenido") renderArticulo(accion.getAttribute("data-slug"));
      else if (nombre === "categorias") abrirHoja();
      else if (nombre === "cerrar-hoja") cerrarHoja();
      else if (nombre === "buscar") enfocarBuscador(accion);
      else if (nombre === "cerrar-busqueda") cerrarBuscador();
      else if (nombre === "favoritos-hoja") {
        vibrar();
        cerrarHojaSinFoco();
        if (estado.tipo !== "inicio" && estado.tipo !== "categoria") navegar("/");
        estado.soloFavoritos = true;
        anunciar("Mostrando tus favoritos");
        actualizarLista();
        var tituloFav = document.querySelector("#lista-episodios h2");
        if (tituloFav) tituloFav.scrollIntoView({ behavior: movimientoReducido ? "auto" : "smooth", block: "start" });
      }
      else if (nombre === "limpiar-busqueda") {
        estado.busqueda = "";
        var input = document.getElementById("buscador-episodios");
        if (input) { input.value = ""; input.focus(); }
        actualizarBotonBusqueda();
        programarCierreBuscador();
        actualizarLista();
      } else if (nombre === "ver-todos") {
        estado.busqueda = "";
        estado.soloFavoritos = false;
        navegar("/");
      } else if (nombre === "favoritos") {
        vibrar();
        estado.soloFavoritos = !estado.soloFavoritos;
        anunciar(estado.soloFavoritos ? "Mostrando tus favoritos" : "Mostrando todos los episodios");
        accion.setAttribute("aria-pressed", String(estado.soloFavoritos));
        if (estado.soloFavoritos) accion.setAttribute("aria-current", "page");
        else accion.removeAttribute("aria-current");
        accion.innerHTML = icono(estado.soloFavoritos ? "corazon-lleno" : "corazon", "icono-pequeno") + "Favoritos";
        /* Solo un chip activo a la vez: al activar Favoritos, Todos y las
           categorías dejan de verse seleccionados; al desactivarlo vuelve
           el de la pantalla actual. */
        document.querySelectorAll(".chips .chip[data-route]").forEach(function (chip) {
          var rutaChip = chip.getAttribute("data-route");
          var esActual = rutaChip === estado.ruta || (rutaChip === "/" && (estado.ruta === "/" || estado.ruta === ""));
          if (!estado.soloFavoritos && esActual) chip.setAttribute("aria-current", "page");
          else chip.removeAttribute("aria-current");
        });
        actualizarLista();
      } else if (nombre === "escuchar-todo") {
        vibrar();
        reproducirCola(episodiosVisibles());
      } else if (nombre === "sorprendeme") {
        vibrar();
        var candidatos = EPISODIOS.filter(function (ep) {
          return estado.tipo !== "articulo" || rutaArticulo(ep.slug) !== estado.ruta;
        });
        var elegido = candidatos[Math.floor(Math.random() * candidatos.length)];
        if (elegido) {
          anunciar("Sorpresa: " + elegido.titulo);
          navegar(rutaArticulo(elegido.slug));
        }
      } else if (nombre === "tema") {
        vibrar();
        ciclarTema();
      } else if (nombre === "episodio-anterior") { vibrar(); saltarEpisodio(-1); }
      else if (nombre === "episodio-siguiente") { vibrar(); saltarEpisodio(1); }
      else if (nombre === "dormir") {
        vibrar();
        var opciones = [0, 15, 30, 45];
        var siguienteMin = opciones[(opciones.indexOf(estado.dormirMin) + 1) % opciones.length];
        fijarDormir(siguienteMin);
        accion.classList.toggle("activo", siguienteMin > 0);
        accion.setAttribute("aria-pressed", String(siguienteMin > 0));
        accion.setAttribute("aria-label", "Temporizador para dormir: " +
          (siguienteMin ? siguienteMin + " minutos" : "apagado") +
          ". Toca para cambiarlo entre apagado, 15, 30 y 45 minutos");
        accion.innerHTML = siguienteMin
          ? '<img class="chispa-dormida" src="/img/chispa/dormida.svg" alt="" width="30" height="30" aria-hidden="true">'
          : icono("luna", "icono-pequeno");
      } else if (nombre === "retroceder") { vibrar(); saltar(-15); }
      else if (nombre === "adelantar") { vibrar(); saltar(15); }
      else if (nombre === "velocidad") {
        vibrar();
        var velocidades = [1, 1.25, 1.5, 2, 0.75];
        var i = velocidades.indexOf(estado.reproductor.velocidad);
        estado.reproductor.velocidad = velocidades[(i + 1) % velocidades.length];
        audio.playbackRate = estado.reproductor.velocidad;
        accion.textContent = estado.reproductor.velocidad + "×";
        accion.setAttribute("aria-label", "Velocidad de reproducción: " + estado.reproductor.velocidad + " por. Toca para cambiarla");
        anunciar("Velocidad " + estado.reproductor.velocidad + " por");
      } else if (nombre === "cerrar-reproductor") {
        audio.pause();
        estado.cola = [];
        estado.reproductor.slug = "";
        estado.reproductor.sonando = false;
        estado.reproductor.tiempo = 0;
        estado.reproductor.duracion = 0;
        actualizarReproductor();
      }
      return;
    }

    var enlace = evento.target.closest("[data-route]");
    if (enlace) {
      evento.preventDefault();
      cerrarHojaSinFoco();
      /* Ir a Todos/Inicio significa ver la temporada completa: la
         búsqueda guardada (que el cierre automático conserva) se
         limpia aquí, o la lista seguiría filtrada sin verse el porqué
         en móvil/tablet, donde el buscador vive oculto. */
      if (enlace.getAttribute("data-route") === "/") estado.busqueda = "";
      navegar(enlace.getAttribute("data-route"));
    }
  });

  document.addEventListener("input", function (evento) {
    if (evento.target && evento.target.id === "kidory-brillo") {
      LECTOR.brillo = Number(evento.target.value); guardarLector(); aplicarLector();
    }
    if (evento.target && evento.target.id === "progreso-episodio") {
      var segundos = Number(evento.target.value);
      if (episodioActual()) {
        audio.currentTime = segundos;
        estado.reproductor.tiempo = segundos;
        var actual = document.getElementById("tiempo-actual");
        if (actual) actual.textContent = formatoTiempo(segundos);
      }
    }
  });

  document.addEventListener("keydown", function (evento) {
    if (evento.key === "Escape" && estado.hojaAbierta) cerrarHoja();
    else if (evento.key === "Escape" && estado.buscadorAbierto &&
             window.matchMedia("(max-width: 1023px)").matches) cerrarBuscador();
  });

  /* Gesto de regreso desde el borde izquierdo en el artículo. */
  var toqueInicial = null;
  document.addEventListener("touchstart", function (evento) {
    var t = evento.touches[0];
    toqueInicial = t && estado.tipo === "articulo" && t.clientX < 28
      ? { x: t.clientX, y: t.clientY }
      : null;
  }, { passive: true });
  document.addEventListener("touchend", function (evento) {
    var inicio = toqueInicial;
    toqueInicial = null;
    var t = evento.changedTouches[0];
    if (!inicio || !t) return;
    if (t.clientX - inicio.x > 80 && Math.abs(t.clientY - inicio.y) < 60) navegar("/");
  }, { passive: true });

  window.addEventListener("popstate", function () { renderizar(true); });
  window.addEventListener("hashchange", function () {
    if (usarHash) renderizar(true);
  });

  /* Service Worker + actualización automática.
     Nadie tiene que borrar historial: al publicarse una versión nueva
     (sw.js con VERSION distinta) el navegador la detecta, se activa
     sola y aquí decidimos cómo aplicarla:
     - Sin audio sonando: la página se recarga una sola vez, sola.
     - Con audio sonando: NO se interrumpe; aparece un aviso discreto
       "Hay una versión nueva" con botón Actualizar.
     En la primera visita no hay controlador previo, así que no se
     recarga nada. La ruta es absoluta (/sw.js) para que también
     funcione dentro de /articulos/<slug> y /categorias/<slug>. */
  if (/^https?:$/.test(window.location.protocol) && "serviceWorker" in navigator) {
    var habiaControlador = !!navigator.serviceWorker.controller;
    var actualizacionAplicada = false;

    function audioSonando() {
      return !!(audio && !audio.paused && !audio.ended && audio.currentTime > 0);
    }

    function mostrarAvisoVersionNueva() {
      if (document.getElementById("aviso-version")) return;
      var aviso = document.createElement("div");
      aviso.id = "aviso-version";
      aviso.className = "aviso-version anim-pop-in";
      aviso.setAttribute("role", "status");
      aviso.innerHTML =
        '<img src="' + "/img/logos/chispa.svg" + '" alt="" width="256" height="256" />' +
        "<div><strong>Hay una versión nueva</strong>" +
        "<span>Se aplica cuando quieras, sin cortar tu episodio.</span></div>" +
        '<button type="button" class="aviso-version-boton">Actualizar</button>' +
        '<button type="button" class="aviso-version-cerrar" aria-label="Ahora no">Ahora no</button>';
      aviso.querySelector(".aviso-version-boton").addEventListener("click", function () {
        window.location.reload();
      });
      aviso.querySelector(".aviso-version-cerrar").addEventListener("click", function () {
        aviso.remove();
      });
      document.body.appendChild(aviso);
    }

    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!habiaControlador || actualizacionAplicada) return;
      actualizacionAplicada = true;
      if (audioSonando()) { mostrarAvisoVersionNueva(); return; }
      /* Guarda anti-loop: como máximo una recarga automática cada 8 s.
         Antes era 1 minuto y con despliegues seguidos la recarga se
         suprimía en silencio, dejando la versión anterior en pantalla. */
      try {
        var ultima = Number(sessionStorage.getItem("dc-recarga-version") || 0);
        if (Date.now() - ultima < 8000) { mostrarAvisoVersionNueva(); return; }
        sessionStorage.setItem("dc-recarga-version", String(Date.now()));
      } catch (e) { /* sessionStorage no disponible: se recarga igual */ }
      window.location.reload();
    });

    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).then(function (registro) {
        /* Revisar si hay versión nueva al volver a la pestaña y cada
           hora en sesiones largas, sin esperar a la próxima visita. */
        function revisarActualizacion() { registro.update().catch(function () {}); }
        /* También al cargar: sin esto, el navegador puede tardar hasta
           24 h en revisar si hay un sw.js nuevo y el visitante recurrente
           sigue con el JS anterior en caché. */
        revisarActualizacion();
        document.addEventListener("visibilitychange", function () {
          if (document.visibilityState === "visible") revisarActualizacion();
        });
        window.addEventListener("focus", revisarActualizacion);
        setInterval(revisarActualizacion, 60 * 60 * 1000);
      }).catch(function () {
        /* Si el hosting no lo permite, la página sigue funcionando. */
      });
    });
  }

  aplicarTema();
  try {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", aplicarTema);
  } catch (e) { /* navegador sin listener de media */ }
  renderizar(false);
})();
