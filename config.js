/* =========================================================
   config.js — CENTRO DE CONTROL EDITABLE
   Todo lo que se personaliza vive aquí: marca, colores,
   tipografías, textos (español), datos y comportamiento.
   Para añadir un post nuevo: articles.js (ES) + i18n.js (EN).
   ========================================================= */
window.QPS_CONFIG = {
  brand: {
    name: 'DeCuriosos',
    logo: 'img/logos/logo-decuriosos.png',
    domain: 'https://decuriosos.com',
    social: {
      instagram: 'https://instagram.com/decuriosos',
      tiktok: 'https://tiktok.com/@decuriosos',
      x: 'https://x.com/decuriosos'
    }
  },
  assets: { imageBase: '/articles', imageExt: 'png', articlePage: 'articulo.html' },
  theme: {
    fontImportUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;700&display=swap',
    fontBody: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    fontDisplay: "'Space Grotesk', 'Inter', system-ui, sans-serif",
    radius: 16,
    colors: {
      bg: '#FAFAFA', surface: '#FCFCFD', surface2: '#F5F3FF',
      ink: '#111111', ink2: '#3F3F46', muted: '#6B7280', faint: '#71717A',
      line: '#E4E4E7', lineSoft: '#EDE9FE',
      violet: '#6D28D9', violetDeep: '#5B21B6', violetSoft: '#EDE9FE',
      violetFaint: '#F5F3FF', violetMid: '#8B5CF6', violetPale: '#C4B5FD',
      cyan: '#0E7490', cyanBright: '#22D3EE', cyanPale: '#CFFAFE',
      magenta: '#BE185D', magentaBright: '#F472B6', magentaPale: '#FBCFE8',
      amber: '#B45309', amberBright: '#FBBF24', amberPale: '#FDE68A',
      green: '#15803D', greenBright: '#4ADE80', greenPale: '#A7F3D0',
      blue: '#2563EB', red: '#DC2626',
      footer: '#0B0B0D', footerLine: '#27272A',
      darkSurface: '#18181B', darkLine: '#3F3F46', darkText: '#D4D4D8', darkMuted: '#A1A1AA'
    }
  },
  features: { ads: true, newsletter: true, questionBox: true, languageToggle: true, parallax: true, grain: true, sparks: true, loader: true, pageFade: true, haptics: true },
  behavior: { toastMs: 3600, revealThreshold: 0.12, queuePreview: 3, questionMax: 140, questionLimit: 1, questionWindowDays: 7, voteMark: 'tint' },
  storage: { lang: 'qps_lang', questions: 'qps_questions', votes: 'qps_votes', emails: 'qps_emails', consent: 'qps_consent' },
  /* Google Analytics: pon enabled:true y tu measurementId (G-XXXX).
     El script SOLO se carga si el usuario aceptó cookies de medición. */
  analytics: {
  enabled: true,
  measurementId: 'G-55KJVXCSCQ'  // ← pega tu ID real aquí
},
  /* Mascota "Chispa" en PNG transparentes (img/mascota-<pose>.png). */
  mascot: {
  name: 'Chispa',
  filePattern: 'img/mascotas/mascota-{pose}.png',
  podiumPattern: 'img/mascotas/mascota-podio-{rank}.png',
    stickers: [
      { id: 'hero',  pose: 'saluda',   hover: 'fiesta',   target: '.hero-visual', place: 'bl',    bubble: 'hero',  bubblePlace: 'top' },
      { id: 'night', pose: 'piensa',   hover: 'sorpresa', target: '.night-card',  place: 'br',    bubble: 'night', bubblePlace: 'top' },
      { id: 'buzon', pose: 'lee',      hover: 'guino',    target: '.buzon-form',  place: 'edge-tr', bubble: 'buzon', bubblePlace: 'bottom' },
      { id: 'cta',   pose: 'fiesta',   hover: 'saluda',   target: '.cta-inner',   place: 'br', bubble: 'cta',   bubblePlace: 'top' },
      { id: 'art-hero',    pose: 'lee',    hover: 'sorpresa', target: '.post-hero-inner', place: 'br',   bubble: 'artHero',    flip: true },
      { id: 'art-toc',     pose: 'dato',   hover: 'guino',    target: '.post-aside',      place: 'flow', bubble: 'artToc' },
      { id: 'art-related', pose: 'senala', hover: 'fiesta',   target: '.post-related',    place: 'tr',   bubble: 'artRelated' },
      { id: 'archive',     pose: 'estudia', hover: 'guino',   target: '.page-hero-inner', place: 'br',   bubble: 'archive' }
    ]
  },
  texts: {
    meta: {
      title: 'DeCuriosos — Donde la curiosidad no tiene límites.',
      description: 'Experimentos mentales divertidos: ¿qué pasaría si llegas a la era medieval con tu teléfono, si los gatos votaran o si la Luna fuera una bola de espejos? Lectura rápida, absurda y adictiva.'
    },
    a11y: {
      skip: 'Saltar al contenido', menuOpen: 'Abrir menú', menuClose: 'Cerrar menú',
      search: 'Buscar escenarios', email: 'Correo electrónico', question: 'Tu pregunta imposible',
      lang: 'Cambiar idioma', closeArticle: 'Cerrar artículo', deleteQuestion: 'Eliminar pregunta', rating: 'Calificación: 5 de 5'
    },
    nav: { scenarios: 'Escenarios', how: 'Cómo funciona', community: 'Datos curiosos', faq: 'FAQ', subscribe: 'Suscribirse' },
    hero: {
      badge: 'Laboratorio de caos',
      titleHtml: '¿Qué pasaría si lo imposible tuviera <span class="hl">respuestas épicas</span>?',
      sub: 'Experimentos mentales absurdamente documentados para millennials con curiosidad, poco tiempo y mucha imaginación.',
      ctaExplore: 'Explorar escenarios', ctaRandom: '🎲 Sorpréndeme',
      searchPlaceholder: 'Busca: medievo, gatos, Wi-Fi...', searchBtn: 'Buscar',
      filterGroup: 'Filtrar escenarios por categoría', all: 'Todos',
      badge1: 'Modo historia: ON', badge2: 'Caos nivel: épico'
    },
    app: {
      tabArticles: 'Artículos',
      tabDatos: 'Datos',
      tabBuzon: 'Buzón',
      tabUnete: 'Únete',
      tabSettings: 'Ajustes',
      sheetTitle: 'Ajustes',
      langLabel: 'Idioma',
      groupExplore: 'Explorar',
      groupLegal: 'Legal'
    },
    categories: { historia: 'Historia', animales: 'Animales', espacio: 'Espacio', musica: 'Música', internet: 'Internet' },
    featured: { label: 'Episodio destacado', cta: 'Leer experimento' },
    trust: { lead: 'Ideal para leer en' },
    ads: { label: 'Publicidad' },
    problem: {
      title: 'El internet serio ya no te sorprende',
      sub: 'Sabemos cómo empieza: abres el navegador para “ver algo rápido” y terminas leyendo otra nota olvidable que no te cuenta nada nuevo.',
      nightKicker: 'Tú, probablemente', nightQuote: '“Solo cinco minutos más...”'
    },
    solution: {
      title: 'La solución: preguntas ridículas, respuestas épicas',
      sub: 'Convertimos dudas imposibles en relatos rápidos, con lógica, humor y suficientes datos como para ganar una discusión absurda.'
    },
    scenarios: {
      title: 'Episodios destacados',
      hint: 'Filtra por categoría o busca tu próxima obsesión. Toca una tarjeta para leer el experimento completo.',
      status: 'Mostrando {v} de {t} escenarios', minutes: '{n} min de caos', read: 'Leer →',
      emptyTitle: 'Ningún escenario encontró tu búsqueda.',
      emptyHint: 'Prueba con “gatos”, “Wi-Fi” o “espacio”, o limpia los filtros.', emptyBtn: 'Limpiar filtros'
    },
    how: { title: 'Cómo funciona el laboratorio', sub: 'Tres pasos. Cero solemnidad.' },
    buzon: {
      title: '📮 Buzón de caos',
      desc: 'Tu pregunta se envía al laboratorio y pasa revisión antes de publicarse. Si supera el filtro, aparece en la cola. La cuidamos con la seriedad que no merece.',
      submit: 'Lanzar al laboratorio', queue: 'En la cola ahora',
      empty: 'La cola está vacía. El multiverso espera tu primera pregunta.',
      placeholder: '¿Qué pasaría si...?', autoPrefix: '¿Qué pasaría si ',
      voteA11y: 'Votar por esta pregunta', mineTag: 'tuya',
      more: 'Ver las demás preguntas ({n})', less: 'Mostrar menos',
      rank: 'Las más votadas del multiverso', sayA11y: 'Escuchar a Chispa',
      say1: '¡Somos el número #1!', say2: '¡Podemos remontar, no te desanimes!', say3: '¡Con tu voto podemos subir!',
      limitToast: '📮 Cupo semanal usado: vuelve en {t}.',
      dupToast: '📮 Esa pregunta ya existe en la cola: el multiverso no acepta clones.',
      questionPending: '📮 Pregunta enviada al laboratorio. La revisaremos y, si se aprueba, aparecerá en la cola.',
      cloudSubmitError: 'No se pudo enviar tu pregunta. Intenta de nuevo.',
      cloudReadError: 'No se pudo cargar la cola compartida. Intenta recargar la página.',
      cloudVoteError: 'No se pudo guardar tu voto. Intenta de nuevo.'
    },  

    faq: { title: 'Preguntas frecuentes', sub: 'Las dudas serias sobre un proyecto poco serio.' },
    cta: {
      badge: 'Newsletter semanal', title: 'Recibe una pregunta ridícula cada semana',
      sub: 'Un experimento mental, cero spam y el tipo de contenido que hace que alguien responda: “¿por qué estoy leyendo esto a esta hora?”',
      btn: 'Quiero caos', btnDone: '✓ Dentro del caos',
      fine: 'Prometo no enviar contenido aburrido. Si eso llega a pasar, puedes culpar al multiverso.',
      placeholder: 'tu@correo.com',
      statusOk: 'Ya estás en la lista. El multiverso te escribe los viernes.',
      statusDup: 'Tu correo ya está registrado: estás dentro del caos desde antes. ✓',
      statusInvalid: 'Escribe un correo válido para recibir el caos.'
    },
    footer: {
      tagline: 'Donde la curiosidad no tiene límites.',
      privacy: 'Privacidad', cookies: 'Cookies', terms: 'Términos', contact: 'Contacto',
      rights: '© {y} DeCuriosos. Todos los multiversos reservados.',
      thanks: 'Agradecimientos',
      datos: 'Datos curiosos',
      made: 'Hecho con curiosidad, cafeína y preguntas peligrosas.'
    },
    reader: { share: 'Compartir', random: '🎲 Otro al azar', back: 'Volver a la portada', related: 'Sigue explorando el caos' },
    support: {
  credit: 'Este artículo fue solicitado por {name}. Gracias por financiar el caos.',
  creditA11y: 'Artículo solicitado por un mecenas',
  cta: '🧪 Solicitar un artículo — $99 MXN',
  ctaSecondary: '☕ Invitar un café sin solicitud',
footnote: 'Tu nombre en el artículo y en el',
footnoteLink: 'muro',
priceNote: 'Ko-fi',
  stepsTitle: 'Cómo funciona',
  rulesTitle: 'Reglas del laboratorio'
},
thanks: {
  metaTitle: 'Muro de agradecimientos — DeCuriosos',
  metaDesc: 'Las personas que financiaron el caos: cada artículo solicitado lleva su nombre en los créditos.',
  badge: 'Mecenas del caos',
  title: 'Muro de agradecimientos',
  sub: 'Cada nombre de este muro financió un experimento mental. Si el tuyo aún no está, ya sabes dónde vive el botón.',
  empty: 'Aún no hay mecenas en el muro. El primer nombre que aparezca aquí tendrá gloria eterna (y un artículo con su firma).',
  credit: 'Solicitó',
  back: '← Volver a la portada'
},
    post: { toc: 'En este experimento', prev: 'Anterior', next: 'Siguiente', all: 'Ver todos los artículos' },
    archive: {
      metaTitle: 'Más artículos — DeCuriosos',
      metaDesc: 'Archivo de experimentos mentales absurdos: todos los episodios del laboratorio que no caben en la portada.',
      badge: 'Archivo del laboratorio', title: 'Más artículos para romper tu tarde',
      sub: 'Todos los episodios que no caben en la portada. Filtra, busca y abre el que te robe la productividad.',
      back: '← Volver a la portada', navArchive: 'Archivo', moreCta: 'Ver más artículos', moreHint: '{n} episodios más esperando en el archivo'
    },
    mascot: {
      hero: '¡Pasa, pasa! Hoy rompemos la física.', night: 'Yo también leo a las 2 a.m.…',
      buzon: 'Escribe tu pregunta, yo la cuido.', cta: '¡Una por semana, lo prometo!',
      artHero: 'Silencio… que se lee.', artToc: 'El mapa del caos, por aquí.',
      artRelated: 'Por allá hay más caos.', archive: 'El archivista soy yo: busca sin miedo.'
    },
    legal: {
      badge: 'Legal', updated: 'Última actualización: {d}', writeBtn: '✉️ Escribir al laboratorio',
      consentTitle: '🍪 Cookies para un caos controlado',
      consentText: 'Usamos almacenamiento propio para idioma, votos y preferencias. Con tu permiso añadimos Google Analytics (medición) y Google AdSense (publicidad); Supabase almacena la cola comunitaria del buzón para revisarla y publicarla.',
      accept: 'Aceptar todo', reject: 'Solo necesarias', manage: 'Preferencias de cookies',
      policy: 'Política de cookies', consentSaved: 'Preferencias guardadas. El multiverso respeta tu decisión.'
    },
    datos: {
      title: 'Laboratorio de datos curiosos',
      sub: 'Cosas que Chispa investigó para que tú no tengas que hacerlo. Todas suenan falsas. Algunas casi lo son.',
      badge: 'Según Chispa',
      pageSub: 'El archivo completo de verdades a medias, documentadas con cariño y cero rigor periodístico.',
      veredicto: 'Veredicto',
      seeAll: 'Ver todos los datos curiosos',
      back: '← Volver a la portada',
      empty: 'Aún no hay datos en el laboratorio. Chispa está investigando.',
      metaTitle: 'Laboratorio de datos curiosos — DeCuriosos',
      hintFront: 'Toca para voltear',
      hintBack: 'Toca para volver',
      prev: 'Anterior',
      next: 'Siguiente',
      metaDesc: 'Datos absurdamente documentados que suenan falsos pero se sienten ciertos. Cortesía de Chispa y su equipo de investigación imaginaria.'
    },
    pwa: {
      install: 'Instalar app',
      installed: '🎉 App instalada. Nos vemos en tu pantalla de inicio.',
      already: 'Ya estás usando la app instalada.',
      helpTitle: 'Instalar DeCuriosos',
      helpIos1: 'Toca el botón Compartir de Safari.',
      helpIos2: 'Elige "Agregar a pantalla de inicio".',
      helpIos3: 'Confirma con Agregar.',
      helpOther1: 'Abre el menú del navegador (⋮ o ⋯).',
      helpOther2: 'Elige "Instalar app" o "Añadir a pantalla de inicio".',
      helpOther3: 'Confirma la instalación.',
      helpNote: 'La app se abre sin barras del navegador y funciona incluso sin conexión.'
    },
    toasts: {
      copied: 'Enlace copiado. Que el caos se propague.', filtersCleared: 'Filtros limpios. El caos vuelve a estar completo.',
      questionAdded: '📮 Pregunta lanzada al laboratorio. Ya está en la cola.', questionRemoved: 'Pregunta retirada del laboratorio.',
      undo: 'Deshacer', subscribed: '🎉 Suscripción confirmada. Primera pregunta ridícula: en camino.',
      already: 'Ese correo ya está dentro del caos. ✓', langChanged: 'Idioma cambiado a español.'
    }
  },
  content: {
    featuredCount: 3,
    featuredMode: 'auto',
    heroFeatured: 'era-medieval-con-tu-telefono',
    stats: [
      { id: 'posts', mode: 'real', prefix: '+', label: 'escenarios publicados' },
      { id: 'reads', mode: 'weekly', min: 41, max: 63, suffix: 'K', label: 'lecturas mensuales' },
      { id: 'time', mode: 'weekly', min: 8, max: 11, suffix: ' min', label: 'de lectura promedio' },
      { id: 'share', mode: 'weekly', min: 94, max: 98, suffix: '%', label: 'lo comparte con amigos' }
    ],
    trustBrands: ['El Feed Semanal', 'La Sobremesa', 'Modo Aleatorio', 'Cerebro en Pausa'],
    painPoints: [
      { id: 'gray', icon: '🥱', title: 'Titulares grises', text: 'Todo parece escrito con la misma plantilla aburrida.' },
      { id: 'data', icon: '📉', title: 'Datos sin diversión', text: 'La información está bien, pero le falta chispa, drama y caos.' },
      { id: 'curiosity', icon: '🧠', title: 'Curiosidad sin recompensa', text: 'Tienes preguntas increíbles y el internet solo responde con tibieza.' }
    ],
    nightItems: [
      { id: 'n1', time: '2:00 a.m.', text: '“¿Y si los dinosaurios tuvieran Wi-Fi?”' },
      { id: 'n2', time: '2:07 a.m.', text: '“¿Y si mi gato supiera votar?”' },
      { id: 'n3', time: '2:13 a.m.', text: '“¿Y si la Luna fuera una bola de espejos?”' }
    ],
    benefits: [
      { id: 'premise', icon: '🧠', iconClass: 'ico-violet', span: 'b-wide', title: 'Premisa imposible', text: 'Partimos de una pregunta que nadie hizo en una reunión seria, pero todos hicieron en silencio.' },
      { id: 'cinema', icon: '🎬', iconClass: 'ico-cyan', span: 'b-wide', title: 'Narrativa cinematográfica', text: 'Nada de respuestas secas: esto se lee como una película con presupuesto dudoso y final glorioso.' },
      { id: 'science', icon: '🤓', iconClass: 'ico-magenta', span: '', title: 'Ciencia disfrazada', text: 'Datos reales al servicio del absurdo. Aprendes sin darte cuenta.' },
      { id: 'debate', icon: '🔥', iconClass: 'ico-amber', span: 'b-xwide', title: 'Debate instantáneo', text: 'Cada artículo está pensado para compartirse, discutirse y arruinar maravillosamente cualquier conversación seria.' }
    ],
    steps: [
      { id: 'launch', title: 'Lanza la pregunta', text: 'Escribe la duda más ridícula que se te ocurra en el buzón de abajo. Sí, ese que funciona de verdad.' },
      { id: 'break', title: 'El laboratorio la rompe', text: 'Cruzamos lógica, historia, ciencia y drama telenovelero hasta que la respuesta se vuelve épica.' },
      { id: 'share', title: 'Comparte el veredicto', text: 'Lo mandas a tu grupo, alguien responde “esto no tiene sentido” y entonces funcionó.' }
    ],
   support: {
  title: 'Tu pregunta, publicada con tu firma',
  text: 'Investigamos y escribimos tu "¿qué pasaría si…?" con el estilo del laboratorio. Tu nombre va en el artículo y en el muro.',
  steps: [
    { id: 'pay', title: 'Apoya y escribe tu pregunta', text: 'Entra a Ko-fi, deja tu apoyo y escribe tu "¿qué pasaría si…?" en el mensaje.' },
    { id: 'review', title: 'Revisamos en 48 h', text: 'Si encaja, te confirmamos por correo; si no, devolvemos el 100%.' },
    { id: 'publish', title: 'Publicamos con tu nombre', text: 'En 2–4 semanas tu artículo está en portada con tu crédito.' }
  ],
  rules: [
    'Sin política partidista, contenido adulto, difamación ni asesoría médica o legal.',
    'Si no encaja, devolvemos el 100% sin preguntas incómodas.',
    'El tema es tuyo; el estilo y el veredicto, del laboratorio.'
  ]
},
    faq: [
      { id: 'science', q: '¿Esto es ciencia real?', a: 'No exactamente. Usamos lógica, datos y contexto real como ingredientes, pero el objetivo principal es reír, imaginar y compartir.' },
      { id: 'propose', q: '¿Puedo proponer una pregunta?', a: 'Sí: el Buzón de caos está abierto. Escribe tu “¿qué pasaría si…?” y se enviará al laboratorio para revisión. Si se aprueba, aparecerá en la cola comunitaria.' },
      { id: 'funding', q: '¿Cómo se financia el proyecto?', a: 'Con Google AdSense y apoyos opcionales vía Ko-fi: por $99 MXN puedes solicitar un artículo con tu nombre en los créditos. La prioridad es que la experiencia no se vuelva invasiva ni arruine la lectura.' },
      { id: 'cadence', q: '¿Cada cuánto publican?', a: 'La meta saludable es publicar al menos un escenario por semana. Más caos puede ser mejor, pero también necesitamos dormir.' },
      { id: 'share', q: '¿Puedo compartir los artículos?', a: 'Por favor. Cada artículo tiene un botón de compartir con enlace directo. La única regla: si ganas una discusión absurda, menciona la fuente.' }
    ],
    legal: {
      updated: '2026-12-05',
      email: 'hola@decuriosos.com',
      pages: {
        privacidad: {
          title: 'Política de privacidad',
          desc: 'Qué datos trata el laboratorio, con quién los comparte y cómo ejercer tus derechos.',
          blocks: [
            { h: 'Responsable', p: ['DeCuriosos ("el laboratorio") es un proyecto editorial independiente. Para cualquier asunto de datos personales usa el correo publicado en la página de Contacto; respondemos en un máximo de 30 días.'] },
            { h: 'Datos que tratamos', ul: ['Datos técnicos mínimos que Google Analytics y Google AdSense procesan con tu consentimiento: identificadores de cookie, páginas vistas y país aproximado.', 'Lo que escribes en el Buzón de caos se envía a nuestra base de datos (Supabase) para revisión y posible publicación en la cola comunitaria; el idioma, el consentimiento, tus marcas de voto, tu identificador anónimo de voto y el control de límite de envío se guardan en tu dispositivo.', 'Tu correo si te suscribes al newsletter se guarda en tu dispositivo y en nuestra base de datos (Supabase) como lista de envío del laboratorio.'] },
            { h: 'Finalidades y base legal', ul: ['Medición de audiencia y mejora del contenido: tu consentimiento (Analytics).', 'Publicidad que financia el laboratorio: tu consentimiento (AdSense).', 'Funciones del laboratorio (cola, votos, idioma, suscripción): ejecución de la relación de uso o consentimiento según el caso.', 'Nunca vendemos tus datos ni elaboramos perfiles con lo que escribes en el buzón.'] },
            { h: 'Terceros: Google y Supabase', p: ['Google Ireland Ltd. (Analytics y AdSense) y Supabase Inc. (base de datos y autenticación) actúan como proveedores encargados del tratamiento. Google puede transferir datos fuera del EEE amparándose en cláusulas contractuales tipo; Supabase alojará en la región que configuremos (por defecto, UE). Sus políticas detallan cookies y transferencias.'] },
            { h: 'Conservación', p: ['Las cookies de medición y publicidad duran lo indicado en la Política de cookies. Las preguntas del buzón y los correos del newsletter se conservan en Supabase mientras exista el proyecto o hasta que solicites su eliminación; el idioma, el consentimiento y tus marcas de voto permanecen en tu dispositivo hasta que los borres.'] },
            { h: 'Tus derechos', p: ['Puedes acceder, rectificar, suprimir, oponerte, limitar y portar tus datos, y retirar el consentimiento cuando quieras desde "Preferencias de cookies" o escribiéndonos. En UE/Reino Unido puedes reclamar ante tu autoridad de control; en California, ejercer derechos CCPA/CPRA sin discriminación.'] },
            { h: 'Menores', p: ['El laboratorio no dirige contenido a menores de 13 años ni recopila conscientemente sus datos. Si detectamos un envío o cuenta de un menor, lo eliminamos.'] },
            { h: 'Cambios', p: ['Actualizaremos esta política cuando cambien los servicios (por ejemplo al activar Supabase o AdSense). La fecha de versión aparece arriba; los cambios sustanciales se avisarán en la portada.'] }
          ]
        },
        cookies: {
          title: 'Política de cookies',
          desc: 'Qué cookies y almacenamiento usa el laboratorio, para qué y cómo controlarlos.',
          blocks: [
            { h: 'Qué usamos y por qué', p: ['Usamos almacenamiento local propio para que el laboratorio funcione (idioma, votos, límite de envío del buzón, preferencias y consentimiento) y, solo con tu permiso, cookies de terceros de Google Analytics (medición) y Google AdSense (publicidad). Supabase usa cookies técnicas de sesión para la cola comunitaria del buzón y el acceso al panel de administración.'] },
            { h: 'Inventario', table: { head: ['Nombre', 'Proveedor', 'Finalidad', 'Duración'], rows: [
              ['qps_lang, qps_votes, qps_emails, qps_consent, qps_voter_id, qps_questions_submitted_at', 'DeCuriosos (localStorage)', 'Preferencias, votos, consentimiento, control de límite del buzón e identificador anónimo de voto', 'Hasta que los borres'],
              ['qps_questions', 'DeCuriosos (localStorage)', 'Cola local del buzón solo si Supabase está desactivado o no está disponible', 'Hasta que los borres'],
              ['_ga, _ga_<ID>', 'Google Analytics', 'Distinguir visitantes y medir audiencia', '2 años'],
              ['__gads, __gpi, __eoi', 'Google AdSense', 'Frecuencia de anuncios, medición y antifraude', '13 / 13 / 6 meses'],
              ['IDE, DSID, test_cookie', 'Google (DoubleClick)', 'Publicidad personalizada y comprobación de cookies', '13 meses / sesión / sesión'],
              ['sb-<ref>-auth-token', 'Supabase', 'Sesión técnica de la cola comunitaria (buzón) y acceso al panel de administración', 'Sesión / 1 semana']
            ] } },
            { h: 'Gestión del consentimiento', p: ['Al entrar por primera vez verás el banner: "Aceptar todo" habilita medición y publicidad; "Solo necesarias" deja el laboratorio funcionando sin ellas. Puedes cambiarlo cuando quieras desde "Preferencias de cookies" en el footer; el cambio se aplica al instante y se guarda en qps_consent.'] },
            { h: 'Cómo desactivar además', ul: ['Desde tu navegador: bloquea o borra cookies y datos de sitio (Chrome, Safari, Firefox, Edge).', 'Publicidad personalizada de Google: adssettings.google.com.', 'Medición de Google Analytics: tools.google.com/dlpage/gaoptout.', 'Sin cookies necesarias, el buzón y el idioma no podrán recordarse entre visitas.'] },
            { h: 'Más información', p: ['Para el detalle de datos, derechos y transferencias consulta la Política de privacidad y la página de Contacto.'] }
          ]
        },
        terminos: {
          title: 'Términos y condiciones',
          desc: 'Las reglas de uso del laboratorio: qué puedes hacer, qué no y de quién es qué.',
          blocks: [
            { h: 'Objeto', p: ['Estos términos regulan el uso de DeCuriosos, un laboratorio editorial de experimentos mentales humorísticos. Al navegar aceptas estos términos y la Política de privacidad.'] },
            { h: 'Uso permitido', ul: ['Leer, compartir y citar los artículos mencionando la fuente y enlazando al original.', 'Proponer preguntas en el buzón y votar las de otros, con respeto y sin spam.', 'No usar el sitio para actividades ilícitas, scraping masivo, suplantación o daño a la infraestructura.'] },
            { h: 'Propiedad intelectual', p: ['Los textos, la mascota Chispa y el diseño son obra del laboratorio, salvo recursos de terceros con su licencia. Puedes compartir extractos breves con atribución; la reproducción íntegra o comercial requiere permiso escrito.'] },
            { h: 'Contenido editorial', p: ['Los artículos son entretenimiento con base real: no constituyen asesoría científica, legal, médica ni financiera. Los "veredictos" son humor documentado, no recomendaciones.'] },
            { h: 'Enlaces y terceros', p: ['Enlazamos servicios de Google y Supabase y redes sociales; no controlamos sus contenidos ni políticas. La publicidad se identifica como tal y se rige por tu consentimiento de cookies.'] },
            { h: 'Responsabilidad', p: ['El sitio se ofrece "tal cual": no garantizamos disponibilidad continua ni ausencia de errores. En la medida que permita la ley, no respondemos por daños indirectos derivados del uso o de la imposibilidad de uso.'] },
            { h: 'Ley aplicable', p: ['Estos términos se rigen por las leyes de los Estados Unidos Mexicanos; para usuarios en la UE o California se aplican además las normas imperativas de protección de datos y consumo de su jurisdicción. Cualquier disputa se intentará resolver primero por contacto directo.'] }
          ]
        },
        contacto: {
          title: 'Contacto',
          desc: 'El canal oficial para dudas, prensa, correcciones y derechos de datos.',
          blocks: [
            { h: 'Escríbenos', p: ['Para dudas, prensa, correcciones, derechos de datos o colaboraciones usa el correo del botón de abajo. Todavía no hay formulario con backend: el correo directo es el canal oficial.'] },
            { h: 'Qué incluir', ul: ['Asunto claro: "Datos personales", "Corrección", "Prensa" o "Colaboración".', 'Si ejerces derechos: el dato concreto y qué quieres que hagamos (acceso, rectificación, supresión…).', 'Si reportas un error: el artículo o sección y qué viste.'] },
            { h: 'Plazos', p: ['Respondemos en un máximo de 30 días naturales; los derechos de datos se atienden en el plazo legal aplicable (1 mes en UE, 45 días en California).'] },
            { h: 'Privacidad de tu mensaje', p: ['Tu correo y mensaje se usan solo para atenderte y se conservan el tiempo necesario para cerrar la solicitud; no se añaden al newsletter sin tu alta explícita.'] }
          ]
        }
      }
    },
    /* AdSense real. Con enabled:true y tu client, los slots sirven unidades de Google
       y los house-ads se retiran solos. Mientras esté en false, cada slot queda oculto
       y reservado hasta que actives AdSense. */
    adsense: { enabled: false, client: '', slots: { top: '', infeed: '' } }
  },
  /* Ko-fi: cambia estas URL cuando crees tu página de Ko-fi. */
support: {
  kofi: 'https://ko-fi.com/decuriosos',
  price: '$99 MXN'
},
community: {
  formAnchor: '#buzon'
},
deploy: { hook: 'https://api.vercel.com/v1/integrations/deploy/prj_NeYuTugJZcX7L4MLMwn37MWtGPcI/FGLoVZfDAF' },
  /* Clave publicable: puede estar en el navegador. Nunca poner aquí sb_secret_. */
  supabase: {
    enabled: true,
    url: 'https://dgiqjyjzgdwjflcbowlz.supabase.co',
    publishableKey: 'sb_publishable_kxl6JRZYBKEyYNPHlaJIKA_JZPo5vKK'
  },
  ads: []
};

/* ---------- Utilidad: fondo blanco/gris de PNG → transparencia real ----------
   Flood-fill desde los bordes: elimina el blanco/gris claro conectado al
   fondo y suaviza el halo; los blancos internos del arte se conservan.
   Cacheada por ruta: cada imagen se procesa una sola vez. ---------- */
window.QPS_TRANSPARENTIZE = (function () {
  var cache = {};
  return function (src, done) {
    if (!src || src.indexOf('data:') === 0) { done(src); return; }
    if (cache[src]) { done(cache[src]); return; }
    var img = new Image();
    img.onload = function () {
      try {
        var w = img.naturalWidth, h = img.naturalHeight;
        var cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        var cx = cv.getContext('2d', { willReadFrequently: true });
        cx.drawImage(img, 0, 0);
        var id = cx.getImageData(0, 0, w, h), px = id.data;
        function lum(i) { return 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; }
        var corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
        var r = 0, g = 0, b = 0;
        corners.forEach(function (i) { r += px[i]; g += px[i + 1]; b += px[i + 2]; });
        r /= 4; g /= 4; b /= 4;
        function isBg(i) {
          if (px[i + 3] === 0) return false;
          var dr = px[i] - r, dg = px[i + 1] - g, db = px[i + 2] - b;
          return Math.sqrt(dr * dr + dg * dg + db * db) < 70 && lum(i) > 130;
        }
        var seen = new Uint8Array(w * h), stack = [];
        function push(x, y) {
          if (x < 0 || y < 0 || x >= w || y >= h) return;
          var p = y * w + x; if (seen[p]) return;
          if (!isBg(p * 4)) return;
          seen[p] = 1; stack.push(p);
        }
        for (var x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
        for (var y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
        var removed = 0;
        while (stack.length) {
          var p = stack.pop(); px[p * 4 + 3] = 0; removed++;
          var xx = p % w, yy = (p / w) | 0;
          push(xx + 1, yy); push(xx - 1, yy); push(xx, yy + 1); push(xx, yy - 1);
          push(xx + 1, yy + 1); push(xx + 1, yy - 1); push(xx - 1, yy + 1); push(xx - 1, yy - 1);
        }
        if (removed) {
          for (var q = 0; q < w * h; q++) {
            var i2 = q * 4; if (!px[i2 + 3]) continue;
            var dr2 = px[i2] - r, dg2 = px[i2 + 1] - g, db2 = px[i2 + 2] - b;
            var d2 = Math.sqrt(dr2 * dr2 + dg2 * dg2 + db2 * db2);
            if (d2 < 90 && lum(i2) > 120) {
              var x2 = q % w, y2 = (q / w) | 0;
              var near = (x2 > 0 && seen[q - 1]) || (x2 < w - 1 && seen[q + 1]) || (y2 > 0 && seen[q - w]) || (y2 < h - 1 && seen[q + w]);
              if (near) px[i2 + 3] = Math.round(px[i2 + 3] * 0.25);
            }
          }
          cx.putImageData(id, 0, 0);
          cache[src] = cv.toDataURL('image/png');
        } else { cache[src] = src; }
        done(cache[src]);
      } catch (e) { cache[src] = src; done(src); }
    };
    img.onerror = function () { cache[src] = src; done(src); };
    img.src = src;
  };
})();