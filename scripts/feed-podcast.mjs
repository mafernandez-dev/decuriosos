/* ============================================================
   FEED PODCAST ESCALONADO (Spotify / Apple)
   ------------------------------------------------------------
   Lanzamiento propuesto: lunes 2027-01-04. Para cambiarlo,
   edita solo `lanzamiento` (fecha ISO, hora de Ciudad de
   México). Antes de esa fecha el feed va vacío: se conecta
   en Spotify el día del lanzamiento, ya con los 12 iniciales.

   - Día del lanzamiento: los 12 iniciales, en el orden que
     eligió redes sociales.
   - Después: 3 episodios por semana del catálogo anterior al
     lanzamiento, mezclando categorías (ronda por categoría,
     del más reciente al más viejo dentro de cada una), hasta
     agotar el catálogo.
   - El reno navideño queda guardado y entra el 1 de diciembre
     posterior al lanzamiento.
   - Episodios nuevos del sitio publicados desde el lanzamiento
     entran el mismo día, sin esperar la fila del catálogo.
   La fecha que ve Spotify (fechaFeed) es la de liberación en
   el feed, no la original del sitio.
   ============================================================ */
export const FEED_PODCAST = {
  lanzamiento: '2027-01-04',
  porSemana: 3,
  iniciales: [
    'que-pasaria-si-apareciera-la-uva-numero-13',
    'el-misterio-de-los-tuppers-sin-tapa',
    'los-gatos-no-son-mascotas-son-jefes',
    'los-platanos-son-radiactivos',
    'cleopatra-estuvo-mas-cerca-del-iphone',
    'calcetines-desaparecidos-en-la-lavadora',
    'la-arana-de-la-esquina-que-paga-renta-con-favores',
    'que-pasaria-si-los-lunes-fueran-opcionales',
    'los-pulpos-tienen-tres-corazones',
    'habia-mamuts-cuando-ya-existian-las-piramides',
    'el-control-remoto-que-desaparece-y-reaparece',
    'las-hormigas-tienen-mejor-organizacion-que-tu-oficina'
  ],
  reservadosDiciembre: [
    'el-reno-que-pidio-vacaciones-en-plena-nochebuena'
  ]
};

const ORDEN_CATEGORIAS = [
  'Misterios Domésticos',
  'Animales con problemas humanos',
  '¿Qué pasaría si?',
  'Ciencia sin bata',
  'Historia mal contada'
];

const DIA = 24 * 60 * 60 * 1000;
const aFecha = iso => new Date(String(iso).slice(0, 10) + 'T12:00:00-06:00');
const aIso = fecha => fecha.toISOString().slice(0, 10);

/* Cola del catálogo anterior al lanzamiento, mezclando
   categorías en rondas para que cada semana salga variado. */
function colaCatalogo(episodios, lanzamiento) {
  const excluidos = new Set([...FEED_PODCAST.iniciales, ...FEED_PODCAST.reservadosDiciembre]);
  const resto = episodios.filter(ep =>
    ep.audio && !excluidos.has(ep.slug) &&
    aFecha(ep.fechaPublicacion || ep.publicaEl) < lanzamiento);
  const porCategoria = new Map(ORDEN_CATEGORIAS.map(c => [c, []]));
  for (const ep of resto) {
    if (!porCategoria.has(ep.categoria)) porCategoria.set(ep.categoria, []);
    porCategoria.get(ep.categoria).push(ep);
  }
  const cola = [];
  let quedan = resto.length;
  while (quedan > 0) {
    for (const lista of porCategoria.values()) {
      if (lista.length) { cola.push(lista.shift()); quedan--; }
    }
  }
  return cola;
}

/* Episodios que el feed debe traer en `hoyIso` (YYYY-MM-DD,
   Ciudad de México), cada uno con su fechaFeed de liberación.
   `episodios` ya viene filtrado a publicados (sin programados
   a futuro) y ordenado del más reciente al más viejo. */
export function episodiosDelFeed(episodios, hoyIso) {
  const lanzamiento = aFecha(FEED_PODCAST.lanzamiento);
  const hoy = aFecha(hoyIso);
  if (hoy < lanzamiento) return [];

  const porSlug = new Map(episodios.filter(ep => ep.audio).map(ep => [ep.slug, ep]));
  const salida = [];

  FEED_PODCAST.iniciales.forEach(slug => {
    const ep = porSlug.get(slug);
    if (ep) salida.push({ ...ep, fechaFeed: FEED_PODCAST.lanzamiento });
  });

  const semanas = Math.floor((hoy - lanzamiento) / (7 * DIA));
  colaCatalogo(episodios, lanzamiento)
    .slice(0, semanas * FEED_PODCAST.porSemana)
    .forEach((ep, i) => {
      const semana = Math.floor(i / FEED_PODCAST.porSemana) + 1;
      salida.push({ ...ep, fechaFeed: aIso(new Date(lanzamiento.getTime() + semana * 7 * DIA)) });
    });

  const diciembre = aFecha(FEED_PODCAST.lanzamiento.slice(0, 4) + '-12-01');
  if (hoy >= diciembre) {
    for (const slug of FEED_PODCAST.reservadosDiciembre) {
      const ep = porSlug.get(slug);
      if (ep) salida.push({ ...ep, fechaFeed: aIso(diciembre) });
    }
  }

  for (const ep of episodios) {
    if (!ep.audio) continue;
    const fecha = aFecha(ep.fechaPublicacion || ep.publicaEl);
    if (fecha >= lanzamiento && fecha <= hoy &&
        !salida.some(e => e.slug === ep.slug)) {
      salida.push({ ...ep, fechaFeed: aIso(fecha) });
    }
  }

  /* Más reciente primero; a igual fecha, el orden de liberación. */
  return salida
    .map((ep, i) => [ep, i])
    .sort((a, b) => b[0].fechaFeed.localeCompare(a[0].fechaFeed) || a[1] - b[1])
    .map(([ep]) => ep);
}
