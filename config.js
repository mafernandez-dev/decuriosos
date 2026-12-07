/* =========================================================
   config.js â€” CENTRO DE CONTROL EDITABLE
   Todo lo que se personaliza vive aquÃ­: marca, colores,
   tipografÃ­as, textos (espaÃ±ol), datos y comportamiento.
   Para aÃ±adir un post nuevo: articles.js (ES) + i18n.js (EN).
   ========================================================= */
window.QPS_CONFIG = {
  brand: {
    name: 'DeCuriosos',
    logo: 'img/logo-decuriosos.png',
    domain: 'https://decuriosos.com',
    social: {
      instagram: 'https://instagram.com/decuriosos',
      tiktok: 'https://tiktok.com/@decuriosos',
      x: 'https://x.com/decuriosos'
    }
  },
  assets: {
    imageBase: '/articles',
    imageExt: 'png',
    articlePage: 'articulo.html'
  },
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
  features: {
    ads: true,
    newsletter: true,
    questionBox: true,
    languageToggle: true,
    parallax: true,
    grain: true
  },
  behavior: {
    toastMs: 3600,
    revealThreshold: 0.12,
    queuePreview: 3,
    questionMax: 140,
    questionLimit: 1,
    questionWindowDays: 7,
    voteMark: 'tint'
  },
  storage: {
    lang: 'qps_lang',
    questions: 'qps_questions',
    votes: 'qps_votes',
    emails: 'qps_emails',
    consent: 'qps_consent'
  },
  /* Google Analytics: pon enabled:true y tu measurementId (G-XXXX).
     El script SOLO se carga si el usuario aceptÃ³ cookies de mediciÃ³n. */
  analytics: {
    enabled: false,
    measurementId: ''
  },
  /* Mascota "Chispa" en PNG transparentes (img/mascota-<pose>.png).
     Cada sticker se coloca por datos: target = selector existente,
     place = esquina, pose = reposo, hover = pose al pasar el cursor.
     Si un PNG no existe, ese sticker se oculta sin romper el layout. */
  mascot: {
    name: 'Chispa',
    filePattern: 'img/mascota-{pose}.png',
    /* Stickers del podio: img/mascota-podio-1.png (oro), -2 (plata), -3 (bronce).
       Si un archivo no existe, ese puesto vuelve a su medalla numÃ©rica. */
    podiumPattern: 'img/mascota-podio-{rank}.png',
    stickers: [
      { id: 'hero',  pose: 'saluda',   hover: 'fiesta',   target: '.hero-visual', place: 'bl',    bubble: 'hero',  bubblePlace: 'top' },
      { id: 'night', pose: 'piensa',   hover: 'sorpresa', target: '.night-card',  place: 'br',    bubble: 'night', bubblePlace: 'top' },
      { id: 'buzon', pose: 'lee',      hover: 'guino',    target: '.buzon-form',  place: 'edge-tr', bubble: 'buzon', bubblePlace: 'bottom' },
      { id: 'cta',   pose: 'fiesta',   hover: 'saluda',   target: '.cta-inner',   place: 'br', bubble: 'cta',   bubblePlace: 'top' },
      { id: 'art-hero',    pose: 'lee',    hover: 'sorpresa', target: '.post-hero-inner', place: 'br',   bubble: 'artHero',    flip: true },
      { id: 'art-toc',     pose: 'dato',   hover: 'guino',    target: '.post-aside',      place: 'flow', bubble: 'artToc' },
      { id: 'art-related', pose: 'senala', hover: 'fiesta',   target: '.post-related',    place: 'tr',   bubble: 'artRelated' }, /* senala ya apunta a la izquierda: NO usar flip aquÃ­ */
      { id: 'archive',     pose: 'estudia', hover: 'guino',   target: '.page-hero-inner', place: 'br',   bubble: 'archive' }
    ]
  },
  /* ---------- TEXTOS DE INTERFAZ (ESPAÃ‘OL) ---------- */
  texts: {
    meta: {
      title: 'DeCuriosos â€” DÃ³nde la curiosidad no tiene lÃ­mites.',
      description: 'Experimentos mentales divertidos: Â¿quÃ© pasarÃ­a si llegas a la era medieval con tu telÃ©fono, si los gatos votaran o si la Luna fuera una bola de espejos? Lectura rÃ¡pida, absurda y adictiva.'
    },
    a11y: {
      skip: 'Saltar al contenido',
      menuOpen: 'Abrir menÃº',
      menuClose: 'Cerrar menÃº',
      search: 'Buscar escenarios',
      email: 'Correo electrÃ³nico',
      question: 'Tu pregunta imposible',
      lang: 'Cambiar idioma',
      closeArticle: 'Cerrar artÃ­culo',
      deleteQuestion: 'Eliminar pregunta',
      rating: 'CalificaciÃ³n: 5 de 5'
    },
    nav: {
      scenarios: 'Escenarios',
      how: 'CÃ³mo funciona',
      community: 'Comunidad',
      faq: 'FAQ',
      subscribe: 'Suscribirse'
    },
    hero: {
      badge: 'Laboratorio de caos',
      titleHtml: 'Â¿QuÃ© pasarÃ­a si lo imposible tuviera <span class="hl">respuestas Ã©picas</span>?',
      sub: 'Experimentos mentales absurdamente documentados para millennials con curiosidad, poco tiempo y mucha imaginaciÃ³n.',
      ctaExplore: 'Explorar escenarios',
      ctaRandom: 'ðŸŽ² SorprÃ©ndeme',
      searchPlaceholder: 'Busca: medievo, gatos, Wi-Fi...',
      searchBtn: 'Buscar',
      filterGroup: 'Filtrar escenarios por categorÃ­a',
      all: 'Todos',
      badge1: 'Modo historia: ON',
      badge2: 'Caos nivel: Ã©pico'
    },
    categories: {
      historia: 'Historia',
      animales: 'Animales',
      espacio: 'Espacio',
      musica: 'MÃºsica',
      internet: 'Internet'
    },
    featured: { label: 'Episodio destacado', cta: 'Leer experimento' },
    trust: { lead: 'Ideal para leer en' },
    ads: { label: 'Publicidad' },
    problem: {
      title: 'El internet serio ya no te sorprende',
      sub: 'Sabemos cÃ³mo empieza: abres el navegador para â€œver algo rÃ¡pidoâ€ y terminas leyendo otra nota olvidable que no te cuenta nada nuevo.',
      nightKicker: 'TÃº, probablemente',
      nightQuote: 'â€œSolo cinco minutos mÃ¡s...â€'
    },
    solution: {
      title: 'La soluciÃ³n: preguntas ridÃ­culas, respuestas Ã©picas',
      sub: 'Convertimos dudas imposibles en relatos rÃ¡pidos, con lÃ³gica, humor y suficientes datos como para ganar una discusiÃ³n absurda.'
    },
    scenarios: {
      title: 'Episodios destacados',
      hint: 'Filtra por categorÃ­a o busca tu prÃ³xima obsesiÃ³n. Toca una tarjeta para leer el experimento completo.',
      status: 'Mostrando {v} de {t} escenarios',
      minutes: '{n} min de caos',
      read: 'Leer â†’',
      emptyTitle: 'NingÃºn escenario encontrÃ³ tu bÃºsqueda.',
      emptyHint: 'Prueba con â€œgatosâ€, â€œWi-Fiâ€ o â€œespacioâ€, o limpia los filtros.',
      emptyBtn: 'Limpiar filtros'
    },
    how: { title: 'CÃ³mo funciona el laboratorio', sub: 'Tres pasos. Cero solemnidad.' },
    buzon: {
      title: 'ðŸ“® BuzÃ³n de caos',
      desc: 'EnvÃ­a tu pregunta al laboratorio. La revisaremos y, si la aprobamos, aparecerÃ¡ en la cola compartida.',
      submit: 'Lanzar al laboratorio',
      queue: 'En la cola ahora',
      empty: 'La cola estÃ¡ vacÃ­a. El multiverso espera tu primera pregunta.',
      placeholder: 'Â¿QuÃ© pasarÃ­a si...?',
      autoPrefix: 'Â¿QuÃ© pasarÃ­a si ',
      voteA11y: 'Votar por esta pregunta',
      mineTag: 'tuya',
      more: 'Ver las demÃ¡s preguntas ({n})',
      less: 'Mostrar menos',
      rank: 'Las mÃ¡s votadas del multiverso',
      sayA11y: 'Escuchar a Chispa',
      say1: 'Â¡Somos el nÃºmero #1!',
      say2: 'Â¡Podemos remontar, no te desanimes!',
      say3: 'Â¡Con tu voto podemos subir!',
      limitToast: 'ðŸ“® Cupo semanal usado: vuelve en {t}.',
      dupToast: 'ðŸ“® Esa pregunta ya existe en la cola: el multiverso no acepta clones.'
    },
    community: { title: 'Lo que dice la comunidad', sub: 'Personas reales leyendo cosas irreales.' },
    pricing: {
      title: 'Elige tu nivel de caos',
      sub: 'La lectura principal seguirÃ¡ siendo gratuita. El apoyo opcional ayuda a mantener el laboratorio vivo.'
    },
    faq: { title: 'Preguntas frecuentes', sub: 'Las dudas serias sobre un proyecto poco serio.' },
    cta: {
      badge: 'Newsletter semanal',
      title: 'Recibe una pregunta ridÃ­cula cada semana',
      sub: 'Un experimento mental, cero spam y el tipo de contenido que hace que alguien responda: â€œÂ¿por quÃ© estoy leyendo esto a esta hora?â€',
      btn: 'Quiero caos',
      btnDone: 'âœ“ Dentro del caos',
      fine: 'Prometo no enviar contenido aburrido. Si eso llega a pasar, puedes culpar al multiverso.',
      placeholder: 'tu@correo.com',
      statusOk: 'Ya estÃ¡s en la lista. El multiverso te escribe los viernes.',
      statusInvalid: 'Escribe un correo vÃ¡lido para recibir el caos.'
    },
    footer: {
      tagline: 'DÃ³nde la curiosidad no tiene lÃ­mites.',
      privacy: 'Privacidad', cookies: 'Cookies', terms: 'TÃ©rminos', contact: 'Contacto',
      rights: 'Â© {y} DeCuriosos. Todos los multiversos reservados.',
      made: 'Hecho con curiosidad, cafeÃ­na y preguntas peligrosas.'
    },
    reader: {
      share: 'Compartir',
      random: 'ðŸŽ² Otro al azar',
      back: 'Volver a la portada',
      related: 'Sigue explorando el caos'
    },
    post: {
      toc: 'En este experimento',
      prev: 'Anterior',
      next: 'Siguiente',
      all: 'Ver todos los artÃ­culos'
    },
    archive: {
      metaTitle: 'MÃ¡s artÃ­culos â€” DeCuriosos',
      metaDesc: 'Archivo de experimentos mentales absurdos: todos los episodios del laboratorio que no caben en la portada.',
      badge: 'Archivo del laboratorio',
      title: 'MÃ¡s artÃ­culos para romper tu tarde',
      sub: 'Todos los episodios que no caben en la portada. Filtra, busca y abre el que te robe la productividad.',
      back: 'â† Volver a la portada',
      navArchive: 'Archivo',
      moreCta: 'Ver mÃ¡s artÃ­culos',
      moreHint: '{n} episodios mÃ¡s esperando en el archivo'
    },
    mascot: {
      hero: 'Â¡Pasa, pasa! Hoy rompemos la fÃ­sica.',
      night: 'Yo tambiÃ©n leo a las 2 a.m.â€¦',
      buzon: 'Escribe tu pregunta, yo la cuido.',
      cta: 'Â¡Una por semana, lo prometo!',
      artHero: 'Silencioâ€¦ que se lee.',
      artToc: 'El mapa del caos, por aquÃ­.',
      artRelated: 'Por allÃ¡ hay mÃ¡s caos.',
      archive: 'El archivista soy yo: busca sin miedo.'
    },
    legal: {
      badge: 'Legal',
      updated: 'Ãšltima actualizaciÃ³n: {d}',
      writeBtn: 'âœ‰ï¸ Escribir al laboratorio',
      consentTitle: 'ðŸª Cookies para un caos controlado',
      consentText: 'Usamos almacenamiento local para idioma y preferencias. Las preguntas y los votos se guardan en Supabase; las preguntas nuevas quedan pendientes hasta que las aprobemos. Google Analytics y AdSense solo se activan con tu permiso.',
      accept: 'Aceptar todo',
      reject: 'Solo necesarias',
      manage: 'Preferencias de cookies',
      policy: 'PolÃ­tica de cookies',
      consentSaved: 'Preferencias guardadas. El multiverso respeta tu decisiÃ³n.'
    },
    toasts: {
      copied: 'Enlace copiado. Que el caos se propague.',
      filtersCleared: 'Filtros limpios. El caos vuelve a estar completo.',
      questionAdded: 'ðŸ“® Pregunta lanzada al laboratorio. Ya estÃ¡ en la cola.',
      questionRemoved: 'Pregunta retirada del laboratorio.',
      undo: 'Deshacer',
      subscribed: 'ðŸŽ‰ SuscripciÃ³n confirmada. Primera pregunta ridÃ­cula: en camino.',
      already: 'Ese correo ya estÃ¡ dentro del caos. âœ“',
      langChanged: 'Idioma cambiado a espaÃ±ol.'
    }
  },
  /* ---------- DATOS DE CONTENIDO (ESPAÃ‘OL) ---------- */
  content: {
    featuredCount: 3,
    /* 'auto' = la tarjeta destacada rota sola cada semana ISO (cambia los lunes);
       'manual' = fija heroFeatured y desactiva la rotaciÃ³n.
       El orden de rotaciÃ³n es el orden de articles.js. */
    featuredMode: 'auto',
    heroFeatured: 'era-medieval-con-tu-telefono',
    /* Stats: mode 'real' = conteo vivo de artÃ­culos; mode 'weekly' = valor
       simulado de forma determinista por semana ISO (cambia cada lunes,
       idÃ©ntico para todos los visitantes durante esa semana). */
    stats: [
      { id: 'posts', mode: 'real', prefix: '+', label: 'escenarios publicados' },
      { id: 'reads', mode: 'weekly', min: 41, max: 63, suffix: 'K', label: 'lecturas mensuales' },
      { id: 'time', mode: 'weekly', min: 8, max: 11, suffix: ' min', label: 'de lectura promedio' },
      { id: 'share', mode: 'weekly', min: 94, max: 98, suffix: '%', label: 'lo comparte con amigos' }
    ],
    trustBrands: ['El Feed Semanal', 'La Sobremesa', 'Modo Aleatorio', 'Cerebro en Pausa'],
    painPoints: [
      { id: 'gray', icon: 'ðŸ¥±', title: 'Titulares grises', text: 'Todo parece escrito con la misma plantilla aburrida.' },
      { id: 'data', icon: 'ðŸ“‰', title: 'Datos sin diversiÃ³n', text: 'La informaciÃ³n estÃ¡ bien, pero le falta chispa, drama y caos.' },
      { id: 'curiosity', icon: 'ðŸ§ ', title: 'Curiosidad sin recompensa', text: 'Tienes preguntas increÃ­bles y el internet solo responde con tibieza.' }
    ],
    nightItems: [
      { id: 'n1', time: '2:00 a.m.', text: 'â€œÂ¿Y si los dinosaurios tuvieran Wi-Fi?â€' },
      { id: 'n2', time: '2:07 a.m.', text: 'â€œÂ¿Y si mi gato supiera votar?â€' },
      { id: 'n3', time: '2:13 a.m.', text: 'â€œÂ¿Y si la Luna fuera una bola de espejos?â€' }
    ],
    benefits: [
      { id: 'premise', icon: 'ðŸ§ ', iconClass: 'ico-violet', span: 'b-wide', title: 'Premisa imposible', text: 'Partimos de una pregunta que nadie hizo en una reuniÃ³n seria, pero todos hicieron en silencio.' },
      { id: 'cinema', icon: 'ðŸŽ¬', iconClass: 'ico-cyan', span: 'b-wide', title: 'Narrativa cinematogrÃ¡fica', text: 'Nada de respuestas secas: esto se lee como una pelÃ­cula con presupuesto dudoso y final glorioso.' },
      { id: 'science', icon: 'ðŸ¤“', iconClass: 'ico-magenta', span: '', title: 'Ciencia disfrazada', text: 'Datos reales al servicio del absurdo. Aprendes sin darte cuenta.' },
      { id: 'debate', icon: 'ðŸ”¥', iconClass: 'ico-amber', span: 'b-xwide', title: 'Debate instantÃ¡neo', text: 'Cada artÃ­culo estÃ¡ pensado para compartirse, discutirse y arruinar maravillosamente cualquier conversaciÃ³n seria.' }
    ],
    steps: [
      { id: 'launch', title: 'Lanza la pregunta', text: 'Escribe la duda mÃ¡s ridÃ­cula que se te ocurra en el buzÃ³n de abajo. SÃ­, ese que funciona de verdad.' },
      { id: 'break', title: 'El laboratorio la rompe', text: 'Cruzamos lÃ³gica, historia, ciencia y drama telenovelero hasta que la respuesta se vuelve Ã©pica.' },
      { id: 'share', title: 'Comparte el veredicto', text: 'Lo mandas a tu grupo, alguien responde â€œesto no tiene sentidoâ€ y entonces funcionÃ³.' }
    ],
    testimonials: [
      { id: 'dani', name: 'Dani R.', initials: 'DR', avatarBg: '#EDE9FE', avatarFg: '#6D28D9', role: 'Lee mientras calienta la sopa', quote: 'â€œAntes leÃ­a noticias aburridas; ahora discuto si los gatos necesitarÃ­an debates electorales.â€' },
      { id: 'mau', name: 'Mau V.', initials: 'MV', avatarBg: '#CFFAFE', avatarFg: '#0E7490', role: 'Colecciona teorÃ­as inÃºtiles', quote: 'â€œEs el Ãºnico lugar donde â€˜historiaâ€™ y â€˜absurdoâ€™ son la misma categorÃ­a.â€' },
      { id: 'sofi', name: 'Sofi C.', initials: 'SC', avatarBg: '#FBCFE8', avatarFg: '#BE185D', role: 'Experta en procrastinar con estilo', quote: 'â€œPerfecto para leer mientras se calienta el cafÃ© y se cae el Wi-Fi.â€' }
    ],
    plans: [
      {
        id: 'curious', featured: false, badge: '', name: 'Modo Curioso', price: 'Gratis', period: '', note: 'para siempre',
        features: ['Todos los escenarios pÃºblicos', 'Un caos semanal por email', 'BuzÃ³n abierto: tu pregunta entra en la cola', 'Publicidad responsable'],
        cta: 'Empezar gratis', ctaStyle: 'btn-light', target: '#suscripcion'
      },
      {
        id: 'mecenas', featured: true, badge: 'Recomendado', name: 'Mecenas del Caos', price: '$24.79', period: ' MXN/mes', note: 'apoyo opcional',
        features: ['Todo lo del Modo Curioso', 'Acceso anticipado a episodios', 'Tu pregunta pasa al frente de la cola'],
        cta: 'Apoyar prÃ³ximamente', ctaStyle: 'btn-primary', target: '#suscripcion'
      },
      {
        id: 'deity', featured: false, badge: '', name: 'Deidad del Multiverso', price: '$49.79', period: ' MXN/mes', note: 'nivel leyenda',
        features: ['Todo lo anterior', 'Votas prÃ³ximas preguntas', 'Stickers digitales ridÃ­culamente exclusivos'],
        cta: 'Ser deidad', ctaStyle: 'btn-light', target: '#suscripcion'
      }
    ],
    faq: [
      { id: 'science', q: 'Â¿Esto es ciencia real?', a: 'No exactamente. Usamos lÃ³gica, datos y contexto real como ingredientes, pero el objetivo principal es reÃ­r, imaginar y compartir.' },
      { id: 'propose', q: 'Â¿Puedo proponer una pregunta?', a: 'SÃ­: el BuzÃ³n de caos estÃ¡ abierto. Escribe tu â€œÂ¿quÃ© pasarÃ­a siâ€¦?â€ y entra directo en la cola del laboratorio.' },
      { id: 'funding', q: 'Â¿CÃ³mo se financia el proyecto?', a: 'Con Google AdSense y futuros apoyos opcionales. La prioridad es que la experiencia no se vuelva invasiva ni arruine la lectura.' },
      { id: 'cadence', q: 'Â¿Cada cuÃ¡nto publican?', a: 'La meta saludable es publicar al menos un escenario por semana. MÃ¡s caos puede ser mejor, pero tambiÃ©n necesitamos dormir.' },
      { id: 'share', q: 'Â¿Puedo compartir los artÃ­culos?', a: 'Por favor. Cada artÃ­culo tiene un botÃ³n de compartir con enlace directo. La Ãºnica regla: si ganas una discusiÃ³n absurda, menciona la fuente.' }
    ],
    legal: {
      updated: '2026-12-05',
      email: 'hola@decuriosos.com',
      pages: {
        privacidad: {
          title: 'PolÃ­tica de privacidad',
          desc: 'QuÃ© datos trata el laboratorio, con quiÃ©n los comparte y cÃ³mo ejercer tus derechos.',
          blocks: [
            { h: 'Responsable', p: ['DeCuriosos ("el laboratorio") es un proyecto editorial independiente. Para cualquier asunto de datos personales usa el correo publicado en la pÃ¡gina de Contacto; respondemos en un mÃ¡ximo de 30 dÃ­as.'] },
            { h: 'Datos que tratamos', ul: ['Datos tÃ©cnicos mÃ­nimos que Google Analytics y Google AdSense procesan con tu consentimiento: identificadores de cookie, pÃ¡ginas vistas y paÃ­s aproximado.', 'Las preguntas que envÃ­as al BuzÃ³n y los votos se guardan en Supabase. Las preguntas nuevas quedan pendientes de revisiÃ³n y solo se muestran al aprobarlas. En tu navegador guardamos una clave aleatoria para recordar tus votos y el lÃ­mite de envÃ­o semanal.', 'Tu correo si te suscribes al newsletter: hoy queda en tu dispositivo; con Supabase pasarÃ¡ a nuestra lista de envÃ­o.'] },
            { h: 'Finalidades y base legal', ul: ['MediciÃ³n de audiencia y mejora del contenido: tu consentimiento (Analytics).', 'Publicidad que financia el laboratorio: tu consentimiento (AdSense).', 'Funciones del laboratorio (cola, votos, idioma, suscripciÃ³n): ejecuciÃ³n de la relaciÃ³n de uso o consentimiento segÃºn el caso.', 'Nunca vendemos tus datos ni elaboramos perfiles con lo que escribes en el buzÃ³n.'] },
            { h: 'Terceros: Google y Supabase', p: ['Google Ireland Ltd. (Analytics y AdSense) y Supabase Inc. (base de datos y autenticaciÃ³n) actÃºan como proveedores encargados del tratamiento. Google puede transferir datos fuera del EEE amparÃ¡ndose en clÃ¡usulas contractuales tipo; Supabase alojarÃ¡ en la regiÃ³n que configuremos (por defecto, UE). Sus polÃ­ticas detallan cookies y transferencias.'] },
            { h: 'ConservaciÃ³n', p: ['Las cookies de mediciÃ³n y publicidad duran lo indicado en la PolÃ­tica de cookies. Los datos del buzÃ³n y tus votos en el dispositivo permanecen hasta que los borres; en Supabase se conservarÃ¡n mientras exista el proyecto o tu cuenta y se eliminan a peticiÃ³n.'] },
            { h: 'Tus derechos', p: ['Puedes acceder, rectificar, suprimir, oponerte, limitar y portar tus datos, y retirar el consentimiento cuando quieras desde "Preferencias de cookies" o escribiÃ©ndonos. En UE/Reino Unido puedes reclamar ante tu autoridad de control; en California, ejercer derechos CCPA/CPRA sin discriminaciÃ³n.'] },
            { h: 'Menores', p: ['El laboratorio no dirige contenido a menores de 13 aÃ±os ni recopila conscientemente sus datos. Si detectamos un envÃ­o o cuenta de un menor, lo eliminamos.'] },
            { h: 'Cambios', p: ['Actualizaremos esta polÃ­tica cuando cambien los servicios (por ejemplo al activar Supabase o AdSense). La fecha de versiÃ³n aparece arriba; los cambios sustanciales se avisarÃ¡n en la portada.'] }
          ]
        },
        cookies: {
          title: 'PolÃ­tica de cookies',
          desc: 'QuÃ© cookies y almacenamiento usa el laboratorio, para quÃ© y cÃ³mo controlarlos.',
          blocks: [
            { h: 'QuÃ© usamos y por quÃ©', p: ['Usamos almacenamiento local propio para idioma, preferencias y el marcador de tus votos. Las preguntas y los votos se guardan en Supabase. Solo usamos cookies de terceros de Google Analytics y Google AdSense si das tu permiso.'] },
            { h: 'Inventario', table: { head: ['Nombre', 'Proveedor', 'Finalidad', 'DuraciÃ³n'], rows: [
              ['qps_lang, qps_votes, qps_questions_submitted_at, qps_voter_id, qps_consent', 'DeCuriosos (localStorage)', 'Idioma, marcador de voto, lÃ­mite de envÃ­o y consentimiento', 'Hasta que los borres'],
              ['_ga, _ga_<ID>', 'Google Analytics', 'Distinguir visitantes y medir audiencia', '2 aÃ±os'],
              ['__gads, __gpi, __eoi', 'Google AdSense', 'Frecuencia de anuncios, mediciÃ³n y antifraude', '13 / 13 / 6 meses'],
              ['IDE, DSID, test_cookie', 'Google (DoubleClick)', 'Publicidad personalizada y comprobaciÃ³n de cookies', '13 meses / sesiÃ³n / sesiÃ³n'],
              ['sb-<ref>-auth-token', 'Supabase', 'SesiÃ³n tÃ©cnica cuando el laboratorio en la nube estÃ© activo', 'SesiÃ³n / 1 semana']
            ] } },
            { h: 'GestiÃ³n del consentimiento', p: ['Al entrar por primera vez verÃ¡s el banner: "Aceptar todo" habilita mediciÃ³n y publicidad; "Solo necesarias" deja el laboratorio funcionando sin ellas. Puedes cambiarlo cuando quieras desde "Preferencias de cookies" en el footer; el cambio se aplica al instante y se guarda en qps_consent.'] },
            { h: 'CÃ³mo desactivar ademÃ¡s', ul: ['Desde tu navegador: bloquea o borra cookies y datos de sitio (Chrome, Safari, Firefox, Edge).', 'Publicidad personalizada de Google: adssettings.google.com.', 'MediciÃ³n de Google Analytics: tools.google.com/dlpage/gaoptout.', 'Sin cookies necesarias, el buzÃ³n y el idioma no podrÃ¡n recordarse entre visitas.'] },
            { h: 'MÃ¡s informaciÃ³n', p: ['Para el detalle de datos, derechos y transferencias consulta la PolÃ­tica de privacidad y la pÃ¡gina de Contacto.'] }
          ]
        },
        terminos: {
          title: 'TÃ©rminos y condiciones',
          desc: 'Las reglas de uso del laboratorio: quÃ© puedes hacer, quÃ© no y de quiÃ©n es quÃ©.',
          blocks: [
            { h: 'Objeto', p: ['Estos tÃ©rminos regulan el uso de DeCuriosos, un laboratorio editorial de experimentos mentales humorÃ­sticos. Al navegar aceptas estos tÃ©rminos y la PolÃ­tica de privacidad.'] },
            { h: 'Uso permitido', ul: ['Leer, compartir y citar los artÃ­culos mencionando la fuente y enlazando al original.', 'Proponer preguntas en el buzÃ³n y votar las de otros, con respeto y sin spam.', 'No usar el sitio para actividades ilÃ­citas, scraping masivo, suplantaciÃ³n o daÃ±o a la infraestructura.'] },
            { h: 'Propiedad intelectual', p: ['Los textos, la mascota Chispa y el diseÃ±o son obra del laboratorio, salvo recursos de terceros con su licencia. Puedes compartir extractos breves con atribuciÃ³n; la reproducciÃ³n Ã­ntegra o comercial requiere permiso escrito.'] },
            { h: 'Contenido editorial', p: ['Los artÃ­culos son entretenimiento con base real: no constituyen asesorÃ­a cientÃ­fica, legal, mÃ©dica ni financiera. Los "veredictos" son humor documentado, no recomendaciones.'] },
            { h: 'Enlaces y terceros', p: ['Enlazamos servicios de Google y Supabase y redes sociales; no controlamos sus contenidos ni polÃ­ticas. La publicidad se identifica como tal y se rige por tu consentimiento de cookies.'] },
            { h: 'Responsabilidad', p: ['El sitio se ofrece "tal cual": no garantizamos disponibilidad continua ni ausencia de errores. En la medida que permita la ley, no respondemos por daÃ±os indirectos derivados del uso o de la imposibilidad de uso.'] },
            { h: 'Ley aplicable', p: ['Estos tÃ©rminos se rigen por las leyes de los Estados Unidos Mexicanos; para usuarios en la UE o California se aplican ademÃ¡s las normas imperativas de protecciÃ³n de datos y consumo de su jurisdicciÃ³n. Cualquier disputa se intentarÃ¡ resolver primero por contacto directo.'] }
          ]
        },
        contacto: {
          title: 'Contacto',
          desc: 'El canal oficial para dudas, prensa, correcciones y derechos de datos.',
          blocks: [
            { h: 'EscrÃ­benos', p: ['Para dudas, prensa, correcciones, derechos de datos o colaboraciones usa el correo del botÃ³n de abajo. TodavÃ­a no hay formulario con backend: el correo directo es el canal oficial.'] },
            { h: 'QuÃ© incluir', ul: ['Asunto claro: "Datos personales", "CorrecciÃ³n", "Prensa" o "ColaboraciÃ³n".', 'Si ejerces derechos: el dato concreto y quÃ© quieres que hagamos (acceso, rectificaciÃ³n, supresiÃ³nâ€¦).', 'Si reportas un error: el artÃ­culo o secciÃ³n y quÃ© viste.'] },
            { h: 'Plazos', p: ['Respondemos en un mÃ¡ximo de 30 dÃ­as naturales; los derechos de datos se atienden en el plazo legal aplicable (1 mes en UE, 45 dÃ­as en California).'] },
            { h: 'Privacidad de tu mensaje', p: ['Tu correo y mensaje se usan solo para atenderte y se conservan el tiempo necesario para cerrar la solicitud; no se aÃ±aden al newsletter sin tu alta explÃ­cita.'] }
          ]
        }
      }
    },
    /* AdSense real. Con enabled:true y tu client, los slots sirven unidades de Google
       y los house-ads se retiran solos. Mientras estÃ© en false, cada slot muestra su
       house-ad si existe; si un slot no tiene house-ad (como 'top'), queda oculto y
       reservado hasta que actives AdSense. */
    adsense: {
      enabled: false,
      client: '',
      slots: { top: '', infeed: '' }
    },
    /* Clave publicable: puede estar en el navegador. Nunca poner aquÃ­ sb_secret_. */
    supabase: {
      enabled: true,
      url: 'https://dgiqjyjzgdwjflcbowlz.supabase.co',
      publishableKey: 'sb_publishable_kxl6JRZYBKEyYNPHlaJIKA_JZPo5vKK'
    },
    /* House-ads por slot. Hoy ambos slots ('top' e 'infeed') quedan reservados y
       ocultos para AdSense. Si algÃºn dÃ­a quieres un anuncio interno temporal,
       aÃ±ade aquÃ­ una entrada con slot:'top' o 'infeed'. */
    ads: []
  }
};

