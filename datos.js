/* =========================================================
   datos.js — LABORATORIO DE DATOS INÚTILES
   Verdades a medias, documentadas con cariño y cero rigor.
   Cada dato vive en su tarjeta: no hay página individual.
   Imágenes opcionales: img/datos/<id>.png (si no existe,
   se muestra el degradado de categoría con el emoji).
   ========================================================= */
window.QPS_DATOS_CATS = {
  criaturas: { emoji: '🦕', es: 'Criaturas', en: 'Creatures' },
  cuerpo:    { emoji: '🧠', es: 'Cuerpo humano', en: 'Human body' },
  planeta:   { emoji: '🌊', es: 'Espacio y Tierra', en: 'Space & Earth' },
  historia:  { emoji: '🏛️', es: 'Historia absurda', en: 'Absurd history' }
};

window.QPS_DATOS = [
  {
    id: 'trex-plumas', cat: 'criaturas', img: 'img/datos/trex-plumas.png',
    titulo: 'El T-Rex tenía plumas',
    texto: 'En 2016, varios estudios confirmaron que el depredador más temido del Cretácico era, en realidad, un pollo de ocho toneladas con problemas de actitud. La comunidad científica tardó años en aceptarlo: nadie quería ser el primero en decirle a un tiranosaurio que se parecía a su almuerzo.',
    veredicto: 'Jurassic Park no era una película de terror: era una comedia romántica entre gallinas gigantes.',
    titulo_en: 'The T-Rex had feathers',
    texto_en: 'In 2016, several studies confirmed that the most feared predator of the Cretaceous was, in fact, an eight-ton chicken with attitude problems. The scientific community took years to accept it: nobody wanted to be the first to tell a tyrannosaur it looked like its own lunch.',
    veredicto_en: 'Jurassic Park was never a horror movie: it was a rom-com between giant hens.'
  },
  {
    id: 'abejas-rostros', cat: 'criaturas', img: 'img/datos/abejas-rostros.png',
    titulo: 'Las abejas reconocen rostros humanos',
    texto: 'Un estudio de la Universidad de Queensland demostró que las abejas distinguen caras humanas con el mismo método que usan para identificar flores. Es decir: cuando una abeja te pica, no fue un accidente. Te reconoció, te evaluó y decidió que no merecías miel.',
    veredicto: 'Las abejas recuerdan quién les robó miel en 2019. Yo no recuerdo a mi vecino de hace tres años.',
    titulo_en: 'Bees can recognize human faces',
    texto_en: 'A University of Queensland study showed that bees distinguish human faces using the same method they use for flowers. In other words: when a bee stings you, it wasn’t an accident. It recognized you, evaluated you, and decided you didn’t deserve honey.',
    veredicto_en: 'Bees remember who stole their honey in 2019. I can’t remember my neighbor from three years ago.'
  },
  {
    id: 'cerebro-energia', cat: 'cuerpo', img: 'img/datos/cerebro-energia.png',
    titulo: 'Tu cerebro gasta el 20% de tu energía',
    texto: 'Representa solo el 2% de tu peso, pero consume una quinta parte de tus calorías diarias. La mayor parte se va en mantenerte alerta para que puedas recordar, a las 3 a.m., que dejaste el horno encendido en 2019.',
    veredicto: 'Tu cerebro es un empleado que cobra caro, trabaja poco y nunca olvida tus errores.',
    titulo_en: 'Your brain burns 20% of your energy',
    texto_en: 'It’s only 2% of your weight, yet it consumes a fifth of your daily calories. Most of it goes into keeping you alert so you can remember, at 3 a.m., that you left the oven on in 2019.',
    veredicto_en: 'Your brain is an employee who charges a lot, works little, and never forgets your mistakes.'
  },
  {
    id: 'estomago-acido', cat: 'cuerpo', img: 'img/datos/estomago-acido.png',
    titulo: 'Tu estómago podría disolver una navaja',
    texto: 'El ácido gástrico tiene un pH de entre 1 y 2, suficiente para corroer metal. Tu estómago produce una capa de moco nueva cada pocos días para no digerirse a sí mismo mientras digiere tu desayuno.',
    veredicto: 'Eres la única fábrica del mundo que se disuelve y se reconstruye antes del almuerzo.',
    titulo_en: 'Your stomach could dissolve a razor blade',
    texto_en: 'Gastric acid has a pH between 1 and 2, enough to corrode metal. Your stomach grows a new mucus layer every few days so it doesn’t digest itself while digesting your breakfast.',
    veredicto_en: 'You are the only factory in the world that dissolves and rebuilds itself before lunch.'
  },
  {
    id: 'oceano-inexplorado', cat: 'planeta', img: 'img/datos/oceano-inexplorado.png',
    titulo: 'Conocemos mejor Marte que nuestro océano',
    texto: 'Menos del 25% del fondo marino ha sido cartografiado con detalle. Hay más mapas de la superficie marciana que de la fosa donde perdiste tu celular en la playa en 2015.',
    veredicto: 'Si existen civilizaciones inteligentes bajo el mar, ya no nos hablan: vieron nuestras redes sociales.',
    titulo_en: 'We know Mars better than our own ocean',
    texto_en: 'Less than 25% of the seafloor has been mapped in detail. There are more maps of the Martian surface than of the trench where you lost your phone at the beach in 2015.',
    veredicto_en: 'If intelligent civilizations exist under the sea, they stopped talking to us: they saw our social media.'
  },
  {
    id: 'luna-recesion', cat: 'planeta', img: 'img/datos/luna-recesion.png',
    titulo: 'La Luna se aleja 3.8 cm cada año',
    texto: 'La misma distancia que tú te alejas de tus metas cada 2 de enero. Los astrónomos lo llaman “recesión lunar”; tú lo llamas “lunes”.',
    veredicto: 'En 500 millones de años la Luna se habrá ido. Tus excusas, si te esfuerzas, mucho antes.',
    titulo_en: 'The Moon drifts 3.8 cm away every year',
    texto_en: 'The same distance you drift from your goals every January 2nd. Astronomers call it “lunar recession”; you call it “Monday”.',
    veredicto_en: 'In 500 million years the Moon will be gone. Your excuses, if you try, much sooner.'
  },
  {
    id: 'roma-sangre', cat: 'historia', img: 'img/datos/roma-sangre.png',
    titulo: 'En Roma, la sangre de gladiador era medicina',
    texto: 'Los médicos romanos recetaban sangre de gladiador caído para tratar la epilepsia, bajo la teoría de que la vitalidad del guerrero se transfería al paciente. Hoy sabemos que no funcionaba, pero el placebo tenía excelentes relaciones públicas.',
    veredicto: 'La industria farmacéutica romana inventó el marketing antes que la medicina.',
    titulo_en: 'In Rome, gladiator blood was medicine',
    texto_en: 'Roman physicians prescribed fallen gladiators’ blood to treat epilepsy, under the theory that the warrior’s vitality transferred to the patient. Today we know it didn’t work, but the placebo had excellent public relations.',
    veredicto_en: 'The Roman pharma industry invented marketing before medicine.'
  },
  {
    id: 'cleopatra-iphone', cat: 'historia', img: 'img/datos/cleopatra-iphone.png',
    titulo: 'Cleopatra vivió más cerca del iPhone que de las pirámides',
    texto: 'La Gran Pirámide de Giza se terminó alrededor del 2560 a.C.; Cleopatra nació en el 69 a.C. El primer iPhone llegó en 2007. Hagan sus cuentas: la faraona estaba más cerca de tuitear el estreno de su película que de ver construir su propia tumba.',
    veredicto: 'Las pirámides ya eran turismo vintage cuando Cleopatra pidió su selfie.',
    titulo_en: 'Cleopatra lived closer to the iPhone than to the pyramids',
    texto_en: 'The Great Pyramid of Giza was finished around 2560 BC; Cleopatra was born in 69 BC. The first iPhone arrived in 2007. Do the math: the pharaoh was closer to tweeting her movie premiere than to watching her own tomb being built.',
    veredicto_en: 'The pyramids were already vintage tourism when Cleopatra asked for her selfie.'
  }
];