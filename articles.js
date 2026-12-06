/* =========================================================
   articles.js — LOS POSTS (versión original en español)
   Para publicar un artículo nuevo:
   1. Añade un objeto aquí (slug único, cat, filterTags, grad,
      emojis, minutos, fecha ISO y el bloque es{...}).
   2. Añade su traducción en i18n.js → articles[slug].
   Gradientes disponibles: g-medieval, g-gatos, g-luna,
   g-playlist, g-egipto, g-memes (definidos en styles.css).
   Categorías válidas: historia, animales, espacio, musica, internet.
   ========================================================= */
window.QPS_ARTICLES = [

  {
    slug: 'era-medieval-con-tu-telefono',
    cat: 'historia',
    filterTags: ['historia'],
    grad: 'g-medieval',
    e1: '📱', e2: '🏰',
    minutes: 8,
    date: '2026-11-28',
    es: {
      title: '¿Qué pasaría si llegas a la era medieval con solo tu teléfono?',
      excerpt: 'Batería limitada, cero señal y una multitud convencida de que tu linterna es un milagro.',
      hook: 'Respuesta corta: serías el mago más buscado y el peor influencer de la historia.',
      tags: ['Historia', 'Tecnología', 'Supervivencia'],
      body:
        '<p>Apareces en el año 1247 con lo que llevas puesto y un teléfono al 68%. No hay cargador, no hay señal, no hay nadie que entienda qué es un “ajuste de brillo”. Bienvenido a la Edad Media: el único lugar donde tu aparato más valioso es, oficialmente, un objeto sospechoso.</p>' +
        '<h2>Minuto 0: el apagón social</h2>' +
        '<p>Tu primer instinto será buscar Wi-Fi. El segundo, grabar un story. Ambos fracasan con una violencia silenciosa que ninguna app de mindfulness puede igualar. Sin notificaciones, sin mapas y sin saber si “la plaza del pueblo” tiene reseñas, descubres algo aterrador: <strong>el aburrimiento medieval es un deporte extremo</strong>.</p>' +
        '<h2>La batería: tu cuenta regresiva</h2>' +
        '<p>Un teléfono moderno dura unas 24–48 horas con uso moderado. En modo supervivencia (linterna apagada, pantalla al mínimo, cero tentaciones de revisar la galería) podrías estirarlo a tres días. Tres días de magia. Después, un ladrillo de vidrio muy caro que nadie sabe para qué sirve, excepto quizá como espejo de lujo.</p>' +
        '<div class="fact-box"><p class="label">Dato incómodo</p><p>En el siglo XIII, la mayoría de la gente nunca había visto un objeto que emitiera luz propia sin fuego. Una pantalla encendida no era tecnología: era teología.</p></div>' +
        '<h2>Modo linterna: accidentalmente un dios</h2>' +
        '<p>Enciendes la linterna para buscar el baño y tres campesinos caen de rodillas. Felicidades: acabas de fundar una religión sin querer. El problema es que las religiones nuevas necesitan milagros constantes, y tu milagro tiene un 68% de batería que baja cada vez que alguien pide “otra vez la luzcita”.</p>' +
        '<ul><li>Día 1: eres un mago benevolente.</li><li>Día 2: eres un mago con agenda llena.</li><li>Día 3: eres un fraude con un rectángulo apagado.</li></ul>' +
        '<h2>El veredicto</h2>' +
        '<p>Sobrevivirías, pero no como influencer: como leyenda breve. Tu teléfono sería recordado durante generaciones como “el espejo que atrapaba el sol”, y tú como el tipo que sabía cosas rarísimas sobre higiene y gérmenes. Eso, en 1247, ya es un superpoder.</p>' +
        '<div class="verdict-box"><p class="label">Veredicto del laboratorio</p><p>Serías el mago más buscado del reino y el peor influencer de la historia: 72 horas de contenido, cero engagement, final cancelado por la Inquisición.</p></div>'
    }
  },

  {
    slug: 'gatos-pudieran-votar',
    cat: 'animales',
    filterTags: ['animales'],
    grad: 'g-gatos',
    e1: '🐱', e2: '🗳️',
    minutes: 6,
    date: '2026-11-25',
    es: {
      title: '¿Qué pasaría si los gatos pudieran votar?',
      excerpt: 'Campañas basadas en siestas, impuestos pagaderos en atún y cero respeto por el debate.',
      hook: '600 millones de votantes que duermen 16 horas al día y te ignoran por deporte.',
      tags: ['Animales', 'Sociedad', 'Democracia felina'],
      body:
        '<p>Hay unos 600 millones de gatos domésticos en el mundo. Si todos votaran, ningún humano volvería a ganar una elección sin negociar previamente con un ser que duerme 16 horas al día y te ignora por deporte.</p>' +
        '<h2>La democracia felina</h2>' +
        '<p>Los gatos no votarían por ideología: votarían por <strong>temperatura de manta y calidad de atún</strong>. Los partidos humanos tendrían que reescribir sus programas enteros. “Impuestos progresivos” pasaría a ser “impuestos pagaderos en sobres de comida húmeda”. La retórica política alcanzaría por fin su forma final: prometer cajas de cartón para todos.</p>' +
        '<h2>Campañas: siestas y atún</h2>' +
        '<p>Los mítines cambiarían para siempre. Nada de discursos de 40 minutos: los gatos exigen actos de máximo 4 minutos, seguidos de una siesta colectiva obligatoria. Los debates electorales consistirían en dos candidatos mirándose fijamente hasta que uno parpadee. Honestamente, una mejora.</p>' +
        '<div class="fact-box"><p class="label">Dato incómodo</p><p>Los gatos domesticaron su relación con nosotros a su favor: viven gratis, comen gratis y nos hacen creer que la idea fue nuestra. Una campaña política perfecta lleva milenios funcionando.</p></div>' +
        '<h2>El problema del abstencionismo</h2>' +
        '<p>La participación electoral felina sería del 12%: el resto estaría dormido, encima del periódico con los resultados, o habría decidido que la urna es una caja y por tanto de su propiedad. El padrón sería un caos administrativo glorioso: “¿nombre del elector?” — “Mishi. No, el otro Mishi.”</p>' +
        '<h2>El veredicto</h2>' +
        '<p>La política sería más honesta, porque un gato no puede fingir que le importas. Y más tranquila: cualquier crisis de gobierno se resolvería poniendo un rayo de sol en el suelo y esperando a que el gabinete se siente encima.</p>' +
        '<div class="verdict-box"><p class="label">Veredicto del laboratorio</p><p>Ganaría el partido que prometa ventanas al sol y prohíba las aspiradoras. La humanidad perdería todas las elecciones, pero por primera vez entendería exactamente por qué.</p></div>'
    }
  },

  {
    slug: 'luna-bola-de-espejos',
    cat: 'espacio',
    filterTags: ['espacio'],
    grad: 'g-luna',
    e1: '🪩', e2: '🌙',
    minutes: 7,
    date: '2026-11-21',
    es: {
      title: '¿Qué pasaría si la Luna fuera una bola de espejos?',
      excerpt: 'Noches brillantes, mareas dramáticas y la humanidad entera en modo discoteca.',
      hook: '3.474 km de diámetro de pura fiesta reflectante. La astronomía entra en pánico.',
      tags: ['Espacio', 'Física', 'Fiesta cósmica'],
      body:
        '<p>Sustituimos nuestro satélite por una esfera de espejos del mismo tamaño: 3.474 km de diámetro de pura fiesta reflectante. La Tierra entra oficialmente en modo discoteca y la astronomía entra oficialmente en modo pánico.</p>' +
        '<h2>Adiós noches oscuras</h2>' +
        '<p>Una Luna espejo reflejaría la luz solar de forma especular: no un brillo suave, sino <strong>destellos dirigidos</strong>. Cada noche, un punto brillante barrería la superficie terrestre como el reflector de un concierto cósmico. Los pueblos enteros tendrían su “hora del destello”, y los insomnes tendrían una excusa nueva y espectacular.</p>' +
        '<h2>La física se pone intensa</h2>' +
        '<p>Los espejos reflejan, pero también absorben algo de energía. La presión de radiación solar empujaría la esfera de forma distinta a como empuja la roca lunar actual: la órbita necesitaría ajustes finos constantes, como un DJ corrigiendo el BPM. Las mareas seguirían existiendo (la masa manda), pero los astrónomos tendrían que recalcular todo con la cara de quien ve su tesis convertirse en una bola de espejos.</p>' +
        '<div class="fact-box"><p class="label">Dato incómodo</p><p>La Luna real refleja solo alrededor del 12% de la luz que recibe: es más oscura que el asfalto. Llevamos toda la vida llamándola “luminosa” por cortesía.</p></div>' +
        '<h2>Astronomía en modo difícil</h2>' +
        '<p>Los telescopios ópticos quedarían inutilizados cada vez que el destello apuntara a un observatorio. La humanidad tendría que inventar la astronomía de horarios: “el universo solo se deja observar los martes de 3 a 4”. Los murciélagos, los búhos y los adolescentes románticos presentarían quejas formales.</p>' +
        '<h2>El veredicto</h2>' +
        '<p>Sí, sería hermoso. Sí, sería un desastre ecológico y científico. Pero admitámoslo: la primera foto de la Tierra iluminada por una bola de espejos gigante rompería internet para siempre, y ese es un logro que ninguna roca gris ha conseguido jamás.</p>' +
        '<div class="verdict-box"><p class="label">Veredicto del laboratorio</p><p>La Tierra sería la pista de baile más cara del sistema solar: entradas gratis, resaca ecológica incluida y un DJ (el Sol) que nunca acepta peticiones.</p></div>'
    }
  },

  {
    slug: 'playlist-controlara-el-clima',
    cat: 'musica',
    filterTags: ['musica'],
    grad: 'g-playlist',
    e1: '🎧', e2: '⛈️',
    minutes: 5,
    date: '2026-11-18',
    es: {
      title: '¿Qué pasaría si tu playlist controlara el clima?',
      excerpt: 'Baladas causan lluvia, reggaetón provoca olas de calor y el modo aleatorio es un desastre natural.',
      hook: 'Cada reproducción tiene consecuencias. Tu gusto musical se vuelve política pública.',
      tags: ['Música', 'Caos', 'Meteorología'],
      body:
        '<p>Conectamos tu cuenta de streaming al sistema meteorológico global. Cada reproducción tiene consecuencias. Cada “saltar canción” es un fenómeno atmosférico. Tu gusto musical se convierte en política pública.</p>' +
        '<h2>El parte meteorológico suena raro</h2>' +
        '<p>“Mañana soleado con probabilidad de baladas tristes por la tarde.” Los hombres del tiempo tendrían que aprender teoría musical. Las alertas de tormenta llegarían con un mensaje previo: <strong>“alguien acaba de poner reggaetón a las 7 a.m., abríguense”</strong>.</p>' +
        '<h2>Géneros y sus desastres</h2>' +
        '<ul><li>Baladas: lluvia fina, melancolía institucionalizada.</li><li>Reggaetón: olas de calor y humedad del 90%.</li><li>Lo-fi para estudiar: niebla constante, productividad nacional en máximos históricos.</li><li>Metal: granizo. Nadie sabe por qué. Todos lo aceptan.</li><li>Jazz: clima impredecible que se disculpa después.</li></ul>' +
        '<div class="fact-box"><p class="label">Dato incómodo</p><p>Los humanos ya usamos la música para regular el estado de ánimo colectivo: himnos, canciones de protesta, el estribillo que todos gritan. Controlar el clima sería solo el siguiente paso lógico de algo que ya hacemos.</p></div>' +
        '<h2>El modo aleatorio: arma de destrucción</h2>' +
        '<p>Un solo usuario pulsando “aleatorio” en una playlist de 4.000 canciones provocaría un frente frío, tres arcoíris y un microclima de confusión en tu ciudad. Los gobiernos prohibirían el shuffle en espacios públicos. Los DJs serían considerados personal de emergencia.</p>' +
        '<h2>El veredicto</h2>' +
        '<p>La humanidad desarrollaría por fin responsabilidad cultural: saber que poner “esa canción” de tu ex puede causar inundaciones te convierte en una persona más considerada. O en una villana meteorológica. Depende de ti.</p>' +
        '<div class="verdict-box"><p class="label">Veredicto del laboratorio</p><p>El clima sería justo por primera vez: llovería exactamente sobre quien puso la canción triste en la fiesta. Democracia atmosférica pura.</p></div>'
    }
  },

  {
    slug: 'wifi-en-antiguo-egipto',
    cat: 'historia',
    filterTags: ['historia', 'internet'],
    grad: 'g-egipto',
    e1: '📶', e2: '🐫',
    minutes: 9,
    date: '2026-11-14',
    es: {
      title: '¿Qué pasaría si el Wi-Fi existiera en el Antiguo Egipto?',
      excerpt: 'Faraones influencers, pirámides con reseñas y jeroglíficos convertidos en memes.',
      hook: 'Internet 4.500 años antes de tiempo. La historia humana se convierte en un feed infinito.',
      tags: ['Historia', 'Internet', 'Pirámides'],
      body:
        '<p>Año 2500 a.C. Las pirámides están en obra y alguien instala un router en la cámara del rey. El Antiguo Egipto descubre internet 4.500 años antes de tiempo, y la historia humana se convierte en un feed infinito.</p>' +
        '<h2>Faraones influencers</h2>' +
        '<p>El faraón ya se creía un dios; ahora tendría métricas para demostrarlo. Seguidores, likes, alcance orgánico: la propaganda real alcanzaría su forma definitiva. Los discursos del trono se escribirían pensando en el algoritmo. <strong>“Hoy he mandado construir un monumento. Link en mi bio (una estela)”</strong>.</p>' +
        '<h2>Pirámides con reseñas</h2>' +
        '<p>“★★★★☆ Impresionante, pero la cola para entrar es eterna y no hay sombra.” Los constructores recibirían feedback en tiempo real, los arquitectos tendrían crisis de reputación y el Imperio Antiguo inventaría el community management 4.000 años antes que nadie.</p>' +
        '<div class="fact-box"><p class="label">Dato incómodo</p><p>Los egipcios ya eran maestros del branding: nombres repetidos, iconografía consistente, mensajes tallados para durar milenios. Básicamente hacían marketing de contenidos en piedra. El Wi-Fi solo les habría dado velocidad.</p></div>' +
        '<h2>Jeroglíficos: los primeros memes</h2>' +
        '<p>Un sistema de escritura con pájaros, ojos y personas sentadas es, estructuralmente, un paquete de stickers. Los egipcios habrían dominado el meme economy: plantillas reutilizables, formatos reconocibles, humor visual instantáneo. El ojo de Horus sería el sticker de “ojo, cuidado” más usado del Nilo.</p>' +
        '<h2>El veredicto</h2>' +
        '<p>Egipto habría colapsado igual, pero con mejores registros: cada crisis dinástica documentada en hilos, cada sequía con su hashtag. Y nosotros, hoy, tendríamos que estudiar “historia de internet” en lugar de “historia antigua”. El temario sería idéntico.</p>' +
        '<div class="verdict-box"><p class="label">Veredicto del laboratorio</p><p>Las pirámides seguirían en pie, pero llenas de reseñas de una estrella escritas por turistas del Imperio Medio. El misterio moriría; el engagement sería eterno.</p></div>'
    }
  },

  {
    slug: 'memes-moneda-oficial',
    cat: 'internet',
    filterTags: ['internet'],
    grad: 'g-memes',
    e1: '😂', e2: '💸',
    minutes: 6,
    date: '2026-11-10',
    es: {
      title: '¿Qué pasaría si los memes fueran moneda oficial?',
      excerpt: 'La inflación dependería del humor, los bancos serían grupos de WhatsApp y el ahorro sería un sticker.',
      hook: 'La economía mundial se vuelve honesta: todo depende de si algo da risa.',
      tags: ['Internet', 'Economía', 'Risa'],
      body:
        '<p>El banco central adopta el meme como unidad de cuenta. Un chiste visual bien ejecutado paga el alquiler. La economía mundial se vuelve, por primera vez, honesta: todo depende de si algo da risa.</p>' +
        '<h2>El banco central es un grupo de WhatsApp</h2>' +
        '<p>La política monetaria se decidiría en un grupo llamado “Comité de Emisión 🏦😂”. Subir tipos sería fijar un mensaje. La inflación se mediría contando cuántas veces se reenvía el mismo meme hasta que deja de dar risa: <strong>eso ya lo hacemos gratis, ahora sería ciencia económica</strong>.</p>' +
        '<h2>Inflación medida en carcajadas</h2>' +
        '<p>Un meme nuevo vale mucho. Un meme requemado vale cero. Los ahorradores tendrían que diversificar en formatos: stickers, gifs, capturas con texto arriba. Los fondos de inversión contratarían “analistas de humor” con la misma seriedad con la que hoy contratan analistas de riesgo.</p>' +
        '<div class="fact-box"><p class="label">Dato incómodo</p><p>El valor de cualquier moneda es confianza compartida: funciona porque todos creemos que funciona. Un meme funciona exactamente igual. La diferencia es que el meme te avisa cuando pierde valor: deja de dar risa.</p></div>' +
        '<h2>El ahorro: stickers vintage</h2>' +
        '<p>Los memes de 2012 serían los lingotes de oro del nuevo sistema: antiguos, escasos, con un valor nostálgico que nadie puede falsificar. Tu tía reenviando piolines sería, técnicamente, una inversora en activos clásicos. Respeto.</p>' +
        '<h2>El veredicto</h2>' +
        '<p>La economía sería volátil, absurda y extrañamente transparente. Nadie entendería el sistema, igual que ahora, pero al menos las crisis vendrían acompañadas de una imagen graciosa, y eso ya es una mejora de experiencia de usuario.</p>' +
        '<div class="verdict-box"><p class="label">Veredicto del laboratorio</p><p>Seríamos igual de pobres, pero con mejor contenido. Y por primera vez en la historia, “no tengo dinero” y “no tengo ideas” serían exactamente el mismo problema.</p></div>'
    }
  }

];