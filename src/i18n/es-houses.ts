// The games inside the houses on Kanjereiland (see src/world/House.tsx): the word search themes,
// the picture quiz and the true-or-not-true statements. There is a lot of it on purpose: a child can
// come back many times and keep getting words and questions it has not seen yet.
// Short sentences: a child of six should be able to read them.
// Spanish: word-search words are written in plain A-Z (no accents, no Ñ), so some words differ from English.

import type { Topic } from '../world/rooms';

/**
 * `pic: false`: the picture alone does not tell which word it is (shoes for WALK). Fine next to the
 * written word (word search, crossword), but not in games where the picture is the only clue.
 */
type Word = { word: string; art: string; fact: string; pic?: false };

/**
 * Word search themes. Every visit picks one theme and a few of its words.
 * A word is letters only (no spaces), at most 9 letters (the biggest grid). `art` is its picture.
 */
export const themes: { name: string; topic: Topic; words: Word[] }[] = [
  {
    name: 'La naturaleza',
    topic: 'nature',
    words: [
      { word: 'ARBOL', art: 'tree', fact: 'Un árbol quita CO₂ del aire. Por eso los árboles son geniales.' },
      { word: 'BOSQUE', art: 'g-pine', fact: 'En un bosque viven muchísimos animales.', pic: false },
      { word: 'HOJA', art: 'leaf', fact: 'En otoño las hojas se caen. Se convierten en tierra nueva.' },
      { word: 'PLANTA', art: 'g-sprout', fact: 'Las plantas hacen oxígeno. Nosotros lo respiramos.' },
      { word: 'FLOR', art: 'g-tulip', fact: 'Las flores dan comida a las abejas y a las mariposas.' },
      { word: 'SEMILLA', art: 'seeds', fact: 'Una semilla diminuta puede crecer y hacerse una planta grande.', pic: false },
      { word: 'BELLOTA', art: 'g-acorn', fact: 'De una bellota crece un roble. A las ardillas les encanta comerlas.' },
      { word: 'MANZANA', art: 'g-apple', fact: 'Una manzana de cerca no tiene que viajar lejos.' },
      { word: 'PERA', art: 'g-pear', fact: 'Las peras crecen en el peral.' },
      { word: 'TREBOL', art: 'g-clover', fact: 'A las abejas les encanta el trébol.' },
    ],
  },
  {
    name: 'Los animales',
    topic: 'animals',
    words: [
      { word: 'RANA', art: 'g-frog', fact: 'A la rana le gusta vivir en agua limpia.' },
      { word: 'ABEJA', art: 'bee', fact: 'Las abejas ayudan a que crezcan las flores y la fruta.' },
      { word: 'PATO', art: 'g-duck', fact: 'Los patos nadan en zanjas y estanques.' },
      { word: 'ERIZO', art: 'g-hedgehog', fact: 'Al erizo le encanta un rincón desordenado del jardín.' },
      { word: 'CONEJO', art: 'g-rabbit', fact: 'Los conejos viven en madrigueras bajo la tierra.' },
      { word: 'MARIPOSA', art: 'g-butterfly', fact: 'Antes de ser mariposa, fue oruga.' },
      { word: 'GORRION', art: 'mus', fact: 'El gorrión es un pájaro al que le gusta vivir cerca de las personas.' },
      { word: 'BUHO', art: 'sneeuwuil', fact: 'Un búho caza sobre todo en la oscuridad.' },
      { word: 'ZORRO', art: 'poolvos', fact: 'El zorro ártico se pone un pelaje blanco en invierno.' },
      { word: 'ARDILLA', art: 'g-squirrel', fact: 'La ardilla esconde nueces para el invierno.' },
      { word: 'PAJARO', art: 'g-bird', fact: 'Los pájaros hacen nidos en los árboles y en los arbustos.' },
      { word: 'OSO', art: 'polarbear', fact: 'El oso polar necesita el hielo para cazar.' },
    ],
  },
  {
    name: 'El tiempo',
    topic: 'weather',
    words: [
      { word: 'SOL', art: 'sun', fact: 'El sol da luz y calor. Los paneles solares lo convierten en electricidad.' },
      { word: 'VIENTO', art: 'wind', fact: 'El viento hace girar los molinos eólicos. Así se hace electricidad limpia.' },
      { word: 'LLUVIA', art: 'wx-rain', fact: 'Por el cambio climático, a veces llueve muy fuerte.' },
      { word: 'NIEVE', art: 'wx-snow', fact: 'La nieve es agua congelada que cae de las nubes.' },
      { word: 'NIEBLA', art: 'wx-fog', fact: 'La niebla es una nube que cuelga muy bajita.' },
      { word: 'TORMENTA', art: 'wx-storm', fact: 'En una tormenta el viento sopla muy fuerte. ¡Quédate calentito dentro!' },
      { word: 'NUBE', art: 'wx-cloudy', fact: 'Una nube está hecha de gotitas de agua muy pequeñas.' },
      { word: 'CALOR', art: 'wx-heat', fact: 'Cuando la Tierra se calienta, hay más días de calor.' },
      { word: 'HIELO', art: 'ice', fact: 'En los polos el hielo se derrite porque la Tierra se calienta.' },
      { word: 'ARCOIRIS', art: 'g-rainbow', fact: 'Ves un arcoíris cuando brilla el sol mientras llueve.' },
      { word: 'SMOG', art: 'wx-smog', fact: 'El smog es aire sucio que sale de los coches y las fábricas.' },
      { word: 'GRADOS', art: 'thermometer', fact: 'Un termómetro te dice cuántos grados hace.', pic: false },
    ],
  },
  {
    name: 'La energía',
    topic: 'energy',
    words: [
      { word: 'LAMPARA', art: 'lamp', fact: 'Apaga la lámpara cuando sales de la habitación.' },
      { word: 'TURBINA', art: 'wind', fact: 'Una turbina de viento hace electricidad con el viento, sin humo.', pic: false },
      { word: 'PANEL', art: 'paneel', fact: 'Un panel solar hace electricidad con la luz del sol.' },
      { word: 'CARGADOR', art: 'charger', fact: 'Desenchufa el cargador cuando tu móvil esté lleno.' },
      { word: 'ESTUFA', art: 'kachel', fact: 'Bajar un poco la estufa ahorra mucha energía.' },
      { word: 'RADIO', art: 'radio', fact: 'Apaga la radio cuando nadie la escucha.' },
      { word: 'PORTATIL', art: 'laptop', fact: 'Cierra tu portátil cuando termines.' },
      { word: 'NEVERA', art: 'koelkast', fact: 'Cierra la nevera rápido. Así el frío se queda dentro.' },
      { word: 'ENERGIA', art: 'lamp', fact: 'La energía limpia viene del sol, del viento y del agua.', pic: false },
      { word: 'DINAMO', art: 'part-motor', fact: 'Una dinamo hace electricidad cuando gira.', pic: false },
      { word: 'SUETER', art: 'sweater', fact: '¿Tienes frío? Ponte primero un suéter, antes de subir la calefacción.' },
    ],
  },
  {
    name: 'De camino',
    topic: 'travel',
    words: [
      { word: 'BICI', art: 'bike', fact: 'En bici vas a todas partes sin humo de tubo de escape.' },
      { word: 'TREN', art: 'train', fact: 'Mucha gente viaja junta en un tren. Eso ahorra combustible.' },
      { word: 'BUS', art: 'bus', fact: 'En un bus caben muchísimas personas. Así hay muchos menos coches.' },
      { word: 'COCHE', art: 'car', fact: 'Un coche de gasolina echa CO₂.' },
      { word: 'BARCO', art: 'boat', fact: 'El viento empuja a un barco de vela.' },
      { word: 'PATINETE', art: 'scooter', fact: 'Una moto de gasolina ensucia el aire y hace mucho ruido. ¡Una bici no!' },
      { word: 'ANDAR', art: 'walk', fact: 'Andar es la forma más limpia de viajar.', pic: false },
      { word: 'AVION', art: 'plane', fact: 'Un avión gasta mucho combustible.' },
      { word: 'TRACTOR', art: 'tractor', fact: 'El granjero trabaja el campo con un tractor.' },
      { word: 'SEMAFORO', art: 'stoplicht', fact: 'Rojo es parar, verde es pasar.' },
      { word: 'CASCO', art: 'rider', fact: 'Con casco, vas en bici sin peligro.', pic: false },
    ],
  },
  {
    name: 'Basura y cosas',
    topic: 'waste',
    words: [
      { word: 'BASURA', art: 'bin-pmd', fact: 'La basura va al contenedor que toca. Así se puede volver a usar.', pic: false },
      { word: 'BOTELLA', art: 'bottle', fact: 'Con botellas de plástico viejas se hacen cosas nuevas.' },
      { word: 'LATA', art: 'can', fact: 'Una lata vacía va al contenedor de plásticos y latas.' },
      { word: 'PERIODICO', art: 'newspaper', fact: 'Con periódicos viejos se hace papel nuevo.' },
      { word: 'CAJA', art: 'box', fact: 'Una caja de cartón va al contenedor del papel.' },
      { word: 'BOLSA', art: 'bag', fact: 'Lleva tu propia bolsa a la tienda.' },
      { word: 'PAJITA', art: 'rietje', fact: 'Una pajita de plástico puede acabar en el mar. ¡Bebe sin ella!' },
      { word: 'GLOBO', art: 'balloon', fact: 'Un globo que se escapa volando se convierte en basura.' },
      { word: 'TAZA', art: 'mug', fact: 'Una taza se puede usar una y otra vez.' },
      { word: 'ESPONJA', art: 'sponge', fact: 'Con una esponja se limpian las cosas.' },
      { word: 'TIJERAS', art: 'schaar', fact: 'Corta cosas viejas para hacer algo nuevo.' },
      { word: 'MARTILLO', art: 'hamer', fact: 'Arreglar las cosas es mejor que comprar otras nuevas.' },
    ],
  },
  {
    name: 'Mar y hielo',
    topic: 'sea',
    words: [
      { word: 'MAR', art: 'wave', fact: 'Cuando el hielo se derrite, el mar sube.', pic: false },
      { word: 'OLA', art: 'wave', fact: 'El viento hace olas en el mar.' },
      { word: 'CORAL', art: 'koraal', fact: 'El coral se pone blanco cuando el mar está demasiado cálido.' },
      { word: 'ESTRELLA', art: 'zeester', fact: 'Una estrella de mar suele tener cinco brazos.' },
      { word: 'CANGREJO', art: 'krab', fact: 'Un cangrejo camina de lado.' },
      { word: 'PEZ', art: 'vis', fact: 'Los peces necesitan agua limpia.' },
      { word: 'ICEBERG', art: 'ijsberg', fact: 'La mayor parte de un iceberg está escondida bajo el agua.' },
      { word: 'DELFIN', art: 'dolfijn', fact: 'Un delfín no es un pez. Tiene que subir a respirar.' },
      { word: 'FOCA', art: 'zeehond', fact: 'A las focas les encanta descansar en la playa.' },
      { word: 'MORSA', art: 'walrus', fact: 'Una morsa tiene colmillos largos.' },
      { word: 'TORTUGA', art: 'schildpad', fact: 'A veces una tortuga marina cree que una bolsa de plástico es una medusa.' },
      { word: 'PELICANO', art: 'pelikaan', fact: 'Un pelícano pesca peces con su gran pico.' },
    ],
  },
  {
    name: 'La comida',
    topic: 'food',
    words: [
      { word: 'PAN', art: 'brood', fact: 'El pan se hace con cereales.' },
      { word: 'QUESO', art: 'kaas', fact: 'El queso se hace con leche.' },
      { word: 'LECHE', art: 'melk', fact: 'La leche viene de la vaca.' },
      { word: 'LECHUGA', art: 'sla', fact: 'La lechuga de tu propio huerto es superfresca.' },
      { word: 'TOMATE', art: 'tomaat', fact: 'El tomate crece bien al sol.' },
      { word: 'ZANAHORIA', art: 'carrot', fact: 'Una zanahoria crece bajo la tierra.' },
      { word: 'MIEL', art: 'honing', fact: 'Las abejas hacen miel con las flores.' },
      { word: 'MAIZ', art: 'g-corn', fact: 'El maíz crece muy alto en el campo del granjero.' },
      { word: 'CALABAZA', art: 'g-pumpkin', fact: 'La calabaza está riquísima en sopa.' },
      { word: 'FRESA', art: 'g-strawberry', fact: 'Las fresas de cerca saben mejor en verano.' },
      { word: 'VERDURAS', art: 'veg', fact: 'Comer verduras es bueno para ti y para la Tierra.' },
      { word: 'HUEVO', art: 'ei', fact: 'Una gallina pone un huevo casi todos los días.' },
    ],
  },
  {
    name: 'La granja',
    topic: 'farm',
    words: [
      { word: 'VACA', art: 'koe', fact: 'Una vaca come hierba y da leche. Las vacas eructan un gas que calienta la Tierra.' },
      { word: 'GALLINA', art: 'kip', fact: 'A la gallina le encanta escarbar fuera.' },
      { word: 'OVEJA', art: 'schaap', fact: 'Con la lana de una oveja se hace un suéter calentito.' },
      { word: 'CERDO', art: 'varken', fact: 'Los cerdos se revuelcan en el barro para refrescarse.' },
      { word: 'GRANERO', art: 'schuur', fact: 'El granjero guarda todo tipo de cosas en el granero.' },
      { word: 'ESTABLO', art: 'stal', fact: 'Las vacas duermen en el establo cuando hace frío fuera.' },
      { word: 'CAMPO', art: 'stuk-land', fact: 'El granjero siembra verduras y cereales en el campo.' },
      { word: 'TRIGO', art: 'g-wheat', fact: 'El trigo se muele y se hace harina, y con la harina se hace pan.' },
      { word: 'GAVILLA', art: 'schoof', fact: 'Después de la cosecha, el granjero ata el trigo en gavillas.' },
      { word: 'MOLINO', art: 'molen', fact: 'Un molino muele el grano y lo convierte en harina, con la fuerza del viento.' },
      { word: 'HARINA', art: 'meel', fact: 'La harina es grano molido muy finito.' },
      { word: 'GALLINERO', art: 'kippenhok', fact: 'Las gallinas duermen seguras en el gallinero, lejos del zorro.' },
      { word: 'COMEDERO', art: 'voerbak', fact: 'El granjero pone la comida de los animales en el comedero.' },
      { word: 'ESTIERCOL', art: 'mest', fact: 'El estiércol de los animales hace fuerte el campo. Así todo crece mejor.' },
      { word: 'COMPOST', art: 'compost', fact: 'Las cáscaras y las hojas se convierten en compost: tierra nueva llena de comida para las plantas.' },
      { word: 'GUSANO', art: 'worm', fact: 'Los gusanos hacen la tierra suelta y con aire. Las plantas crecen bien en ella.' },
      { word: 'PALA', art: 'shovel', fact: 'El granjero remueve la tierra con una pala.' },
      { word: 'BARRIL', art: 'regenton', fact: 'Recoge el agua de lluvia en un barril. Así puedes regar las plantas con ella.' },
      { word: 'PATATA', art: 'aardappel', fact: 'Una patata crece bajo la tierra.' },
      { word: 'JUDIAS', art: 'bonen', fact: 'Las judías están llenas de proteínas, igual que la carne. Y son mucho mejores para la Tierra.' },
      { word: 'CAJON', art: 'crate', fact: 'Las verduras van al mercado en un cajón.', pic: false },
    ],
  },
];

/** The picture quiz: three answers, the first is the right one (they are shuffled on the screen). */
export const quiz: { q: string; topic: Topic; a: { art: string; label: string }[]; explain: string }[] = [
  // ---- energy ----
  { topic: 'energy', q: '¿Qué hace electricidad limpia?', a: [{ art: 'wind', label: 'Molino de viento' }, { art: 'factory', label: 'Fábrica' }, { art: 'car', label: 'Coche' }], explain: 'Un molino de viento hace electricidad con el viento, sin humo.' },
  { topic: 'energy', q: '¿Qué hace electricidad con la luz del sol?', a: [{ art: 'paneel', label: 'Panel solar' }, { art: 'radio', label: 'Radio' }, { art: 'lamp', label: 'Lámpara' }], explain: 'Un panel solar atrapa la luz del sol y la convierte en electricidad.' },
  { topic: 'energy', q: 'En casa hace frío. ¿Qué haces primero?', a: [{ art: 'sweater', label: 'Ponerme un suéter' }, { art: 'kachel', label: 'Subir la calefacción' }, { art: 'tv', label: 'Encender la tele' }], explain: 'Ponte un suéter calentito. Así la calefacción no tiene que trabajar tanto.' },
  { topic: 'energy', q: 'Tu móvil ya está lleno. ¿Qué haces con el cargador?', a: [{ art: 'charger', label: 'Desenchufarlo' }, { art: 'lamp', label: 'Dejarlo enchufado' }, { art: 'tv', label: 'Encender la tele' }], explain: 'Un cargador enchufado sigue gastando un poquito de electricidad.' },
  { topic: 'energy', q: 'Sales de la habitación. ¿Qué haces?', a: [{ art: 'lamp', label: 'Apagar la luz' }, { art: 'radio', label: 'Encender la radio' }, { art: 'kachel', label: 'Calentar' }], explain: 'Luz apagada cuando no hay nadie. Así se ahorra electricidad.' },
  { topic: 'energy', q: '¿Qué gasta electricidad, aunque no lo veas?', a: [{ art: 'koelkast', label: 'Nevera' }, { art: 'sweater', label: 'Suéter' }, { art: 'notebook', label: 'Cuaderno' }], explain: 'La nevera está encendida de día y de noche. Por eso hay que cerrar la puerta rápido.' },
  { topic: 'energy', q: 'Has terminado de jugar. ¿Qué haces con la consola?', a: [{ art: 'console', label: 'Apagarla del todo' }, { art: 'tv', label: 'Dejarla en espera' }, { art: 'lamp', label: 'Dejarla encendida' }], explain: 'Aunque esté en espera, gasta electricidad. Apagada del todo es mejor.' },
  { topic: 'energy', q: '¿Cuál es el que no encaja? Todos hacen electricidad limpia, menos…', a: [{ art: 'factory', label: 'Fábrica con humo' }, { art: 'wind', label: 'Molino de viento' }, { art: 'paneel', label: 'Panel solar' }], explain: 'Una fábrica con humo ensucia el aire. El viento y el sol son limpios.' },
  { topic: 'energy', q: '¿Qué gira en un molino de viento?', a: [{ art: 'part-blades', label: 'Las aspas' }, { art: 'part-mast', label: 'El poste' }, { art: 'lamp', label: 'Una lámpara' }], explain: 'El viento empuja las aspas. Así giran.' },
  // ---- travel ----
  { topic: 'travel', q: '¿Cómo vas al cole si está cerca?', a: [{ art: 'bike', label: 'En bici' }, { art: 'car', label: 'En coche' }, { art: 'helicopter', label: 'En helicóptero' }], explain: 'Ir en bici o andando es bueno para ti y para el aire.' },
  { topic: 'travel', q: '¿Qué viaje es mejor para la Tierra?', a: [{ art: 'train', label: 'Tren' }, { art: 'plane', label: 'Avión' }, { art: 'car', label: 'Coche' }], explain: 'Mucha gente viaja junta en un tren. Gasta mucho menos combustible.' },
  { topic: 'travel', q: '¿Qué gasta más combustible?', a: [{ art: 'plane', label: 'Avión' }, { art: 'bike', label: 'Bici' }, { art: 'scooter', label: 'Patinete' }], explain: 'Un avión gasta mucho combustible. Una bici no gasta nada.' },
  { topic: 'travel', q: 'Toda tu clase se va de excursión. ¿Qué es lo más listo?', a: [{ art: 'bus', label: 'Todos en un bus' }, { art: 'car', label: 'Cada uno en un coche' }, { art: 'helicopter', label: 'En helicóptero' }], explain: 'En un bus caben muchos niños. Así hay muchos menos coches.' },
  { topic: 'travel', q: '¿Qué coche no echa humo?', a: [{ art: 'ecar', label: 'Coche eléctrico' }, { art: 'suv', label: 'Coche grande de gasolina' }, { art: 'car', label: 'Coche de gasolina' }], explain: 'Un coche eléctrico funciona con electricidad y no tiene tubo de escape.' },
  { topic: 'travel', q: '¿Cómo vas a la panadería de la esquina?', a: [{ art: 'walk', label: 'Andando' }, { art: 'car', label: 'En coche' }, { art: 'bus', label: 'En bus' }], explain: 'A la vuelta de la esquina se va fácil andando. ¡Sano y limpio!' },
  { topic: 'travel', q: '¿Cuál es el que no encaja? Todos van sin gasolina, menos…', a: [{ art: 'suv', label: 'Coche grande' }, { art: 'bike', label: 'Bici' }, { art: 'scooter', label: 'Patinete' }], explain: 'Un coche grande funciona con gasolina. Una bici y un patinete funcionan con la fuerza de tus piernas.' },
  // ---- waste ----
  { topic: 'waste', q: '¿Dónde tiras una cáscara de plátano?', a: [{ art: 'bin-gft', label: 'Contenedor orgánico' }, { art: 'bin-pmd', label: 'Contenedor de plásticos' }, { art: 'bin-paper', label: 'Contenedor de papel' }], explain: 'Los restos de fruta y verdura van al contenedor orgánico. Se convierten en tierra nueva.' },
  { topic: 'waste', q: '¿Dónde va una botella de plástico?', a: [{ art: 'bin-pmd', label: 'Contenedor de plásticos' }, { art: 'bin-gft', label: 'Contenedor orgánico' }, { art: 'bin-paper', label: 'Contenedor de papel' }], explain: 'Con botellas de plástico viejas se hacen cosas nuevas.' },
  { topic: 'waste', q: '¿Qué va al contenedor del papel?', a: [{ art: 'newspaper', label: 'Periódico' }, { art: 'bottle', label: 'Botella' }, { art: 'apple', label: 'Corazón de manzana' }], explain: 'Con papel viejo se hace papel nuevo.' },
  { topic: 'waste', q: '¿Qué va al contenedor orgánico?', a: [{ art: 'apple', label: 'Corazón de manzana' }, { art: 'can', label: 'Lata' }, { art: 'box', label: 'Caja' }], explain: 'El corazón de una manzana se convierte en compost: tierra nueva para las plantas.' },
  { topic: 'waste', q: '¿Dónde va una lata vacía?', a: [{ art: 'bin-pmd', label: 'Contenedor de plásticos' }, { art: 'bin-gft', label: 'Contenedor orgánico' }, { art: 'bin-paper', label: 'Contenedor de papel' }], explain: 'Las latas, el plástico y los envases van juntos en un contenedor.' },
  { topic: 'waste', q: '¿Dónde va una caja de cartón?', a: [{ art: 'bin-paper', label: 'Contenedor de papel' }, { art: 'bin-pmd', label: 'Contenedor de plásticos' }, { art: 'bin-gft', label: 'Contenedor orgánico' }], explain: 'El cartón es papel. Dobla la caja bien plana y cabrán más.' },
  { topic: 'waste', q: '¿Dónde va una taza rota?', a: [{ art: 'bin-rest', label: 'Resto' }, { art: 'bin-paper', label: 'Contenedor de papel' }, { art: 'bin-gft', label: 'Contenedor orgánico' }], explain: 'Una taza rota no se puede reciclar. Va al contenedor del resto.' },
  { topic: 'waste', q: 'Tu bici está rota. ¿Qué es lo mejor?', a: [{ art: 'wrench', label: 'Arreglarla' }, { art: 'bin-rest', label: 'Tirarla' }, { art: 'car', label: 'Ir en coche' }], explain: 'Arreglar las cosas suele ser mejor que comprar otras nuevas.' },
  { topic: 'waste', q: '¿Qué te llevas a la tienda?', a: [{ art: 'bag', label: 'Tu propia bolsa' }, { art: 'balloon', label: 'Un globo' }, { art: 'tv', label: 'La tele' }], explain: 'Con tu propia bolsa, no necesitas una bolsa de plástico nueva.' },
  { topic: 'waste', q: '¿Qué puedes usar más veces?', a: [{ art: 'mug', label: 'Taza' }, { art: 'rietje', label: 'Pajita de plástico' }, { art: 'balloon', label: 'Globo' }], explain: 'Una taza dura años. Una pajita de plástico se usa solo una vez.' },
  { topic: 'waste', q: 'Tu suéter ya no te cabe. ¿Qué haces?', a: [{ art: 'gift', label: 'Regalarlo' }, { art: 'bin-rest', label: 'Tirarlo' }, { art: 'kachel', label: 'Quemarlo' }], explain: 'Otro niño estará feliz con él. Así el suéter dura mucho tiempo.' },
  // ---- nature and animals ----
  { topic: 'nature', q: '¿Qué quita CO₂ del aire?', a: [{ art: 'tree', label: 'Árbol' }, { art: 'car', label: 'Coche' }, { art: 'tv', label: 'Tele' }], explain: 'Los árboles usan CO₂ para crecer.' },
  { topic: 'sea', q: '¿Qué animal lo pasa mal cuando el hielo se derrite?', a: [{ art: 'polarbear', label: 'Oso polar' }, { art: 'g-rabbit', label: 'Conejo' }, { art: 'g-duck', label: 'Pato' }], explain: 'El oso polar caza desde el hielo. Si el hielo se derrite, la vida se le pone difícil.' },
  { topic: 'nature', q: '¿Dónde les gusta vivir a las abejas?', a: [{ art: 'bijenhotel', label: 'Hotel de abejas' }, { art: 'factory', label: 'Fábrica' }, { art: 'car', label: 'Coche' }], explain: 'Un hotel de abejas y muchas flores: eso hace felices a las abejas.' },
  { topic: 'nature', q: '¿Quién hace la miel?', a: [{ art: 'bee', label: 'Abeja' }, { art: 'g-ladybug', label: 'Mariquita' }, { art: 'g-butterfly', label: 'Mariposa' }], explain: 'Las abejas hacen la miel con el jugo dulce de las flores.' },
  { topic: 'sea', q: '¿Qué se pone blanco cuando el mar está demasiado cálido?', a: [{ art: 'koraal', label: 'Coral' }, { art: 'vis', label: 'Pez' }, { art: 'krab', label: 'Cangrejo' }], explain: 'Si el agua está demasiado cálida, el coral pierde su color. Entonces se pone blanco.' },
  { topic: 'sea', q: '¿Qué animal podría creer que una bolsa de plástico es comida?', a: [{ art: 'schildpad', label: 'Tortuga' }, { art: 'koe', label: 'Vaca' }, { art: 'kip', label: 'Gallina' }], explain: 'En el mar, una bolsa de plástico parece una medusa. ¡Por eso, no hay que tirar basura al mar!' },
  { topic: 'nature', q: '¿Qué le gusta comer a una ardilla?', a: [{ art: 'g-acorn', label: 'Bellota' }, { art: 'kaas', label: 'Queso' }, { art: 'brood', label: 'Pan' }], explain: 'Las ardillas comen nueces y bellotas. Las esconden para el invierno.' },
  { topic: 'nature', q: '¿Qué necesitan las plantas para crecer?', a: [{ art: 'water', label: 'Agua' }, { art: 'tv', label: 'Tele' }, { art: 'car', label: 'Coche' }], explain: 'Las plantas necesitan agua, luz y buena tierra.' },
  { topic: 'nature', q: '¿Dónde le gusta vivir a una rana?', a: [{ art: 'water', label: 'En agua limpia' }, { art: 'factory', label: 'Junto a la fábrica' }, { art: 'bus', label: 'En el bus' }], explain: 'Las ranas necesitan agua limpia para poner sus huevos.' },
  { topic: 'sea', q: '¿Qué animal vive en el hielo cerca del Polo Norte?', a: [{ art: 'walrus', label: 'Morsa' }, { art: 'koe', label: 'Vaca' }, { art: 'g-frog', label: 'Rana' }], explain: 'Las morsas descansan en el hielo. Necesitan el hielo de verdad.' },
  // ---- food and water ----
  { topic: 'food', q: '¿Qué es mejor para la Tierra?', a: [{ art: 'veg', label: 'Verduras de cerca' }, { art: 'plane', label: 'Comida de muy lejos' }, { art: 'bin-rest', label: 'Tirar la comida' }], explain: 'Las verduras de cerca no tienen que viajar lejos. La comida de países lejanos a veces viene en avión, y eso es malo para el aire.' },
  { topic: 'food', q: 'Te sobra pan. ¿Qué haces?', a: [{ art: 'boterham', label: 'Comerlo mañana' }, { art: 'bin-rest', label: 'Tirarlo' }, { art: 'bin-paper', label: 'Contenedor de papel' }], explain: 'Guarda la comida y cómetela luego. ¡Es una pena tirarla!' },
  { topic: 'food', q: 'Te estás lavando los dientes. ¿Qué haces con el grifo?', a: [{ art: 'tap', label: 'Cerrarlo' }, { art: 'water', label: 'Dejarlo abierto' }, { art: 'sponge', label: 'Usar una esponja' }], explain: 'Grifo cerrado mientras te cepillas. Así se ahorra mucha agua.' },
  { topic: 'food', q: '¿Qué se hace con la leche?', a: [{ art: 'kaas', label: 'Queso' }, { art: 'brood', label: 'Pan' }, { art: 'honing', label: 'Miel' }], explain: 'Con la leche se hace queso. El pan se hace con cereales.' },
  { topic: 'food', q: '¿Con qué se hace el pan?', a: [{ art: 'g-wheat', label: 'Cereales' }, { art: 'melk', label: 'Leche' }, { art: 'tomaat', label: 'Tomate' }], explain: 'Con el grano se hace harina, y la harina se hornea y se hace pan.' },
  // ---- weather and climate ----
  { topic: 'weather', q: '¿Cómo se llama el aire sucio sobre una ciudad?', a: [{ art: 'wx-smog', label: 'Smog' }, { art: 'wx-snow', label: 'Nieve' }, { art: 'g-rainbow', label: 'Arcoíris' }], explain: 'El smog viene del humo de los coches y de las fábricas.' },
  { topic: 'weather', q: '¿Qué te dice cuánto calor hace?', a: [{ art: 'thermometer', label: 'Termómetro' }, { art: 'radio', label: 'Radio' }, { art: 'lamp', label: 'Lámpara' }], explain: 'Un termómetro mide la temperatura.' },
  { topic: 'weather', q: '¿Qué le pasa al hielo cuando la Tierra se calienta?', a: [{ art: 'water', label: 'Se derrite' }, { art: 'ice', label: 'Crece' }, { art: 'wx-snow', label: 'Nieva' }], explain: 'Cuando hace más calor, el hielo se derrite. Entonces el mar sube.' },
  { topic: 'weather', q: '¿Cuándo ves un arcoíris?', a: [{ art: 'g-rainbow', label: 'Con sol y lluvia' }, { art: 'wx-fog', label: 'Con niebla' }, { art: 'wx-snow', label: 'Con nieve' }], explain: 'Ves un arcoíris cuando brilla el sol mientras llueve.' },
  // ---- more travel and energy (for the city island) ----
  { topic: 'travel', q: '¿Qué significa un semáforo en rojo?', a: [{ art: 'stoplicht', label: 'Parar' }, { art: 'bike', label: 'Seguir pedaleando' }, { art: 'car', label: 'Ir más rápido' }], explain: 'Rojo es parar. Así la calle es segura.' },
  { topic: 'travel', q: '¿Qué te protege en la bici?', a: [{ art: 'rider', label: 'Un casco' }, { art: 'tv', label: 'Una tele' }, { art: 'balloon', label: 'Un globo' }], explain: 'Un casco protege tu cabeza si te caes.' },
  { topic: 'travel', q: '¿Cómo llega el granjero al campo?', a: [{ art: 'tractor', label: 'Tractor' }, { art: 'plane', label: 'Avión' }, { art: 'boat', label: 'Barco' }], explain: 'El granjero usa el tractor para arar y cosechar el campo.' },
  { topic: 'travel', q: '¿Qué barco lo empuja el viento?', a: [{ art: 'boat', label: 'Barco de vela' }, { art: 'car', label: 'Coche' }, { art: 'bus', label: 'Bus' }], explain: 'Un barco de vela no necesita motor. El viento sopla en la vela.' },
  { topic: 'travel', q: '¿Qué es lo más rápido sin gasolina?', a: [{ art: 'train', label: 'Tren eléctrico' }, { art: 'walk', label: 'Andar' }, { art: 'scooter', label: 'Patinete' }], explain: 'Un tren funciona con electricidad y va muy rápido. Andar y el patinete también son limpios, pero más lentos.' },
  { topic: 'energy', q: '¿Qué te da calor en casa?', a: [{ art: 'deken', label: 'Una manta gruesa' }, { art: 'koelkast', label: 'La nevera abierta' }, { art: 'wx-wind', label: 'La ventana abierta' }], explain: 'Bajo una manta gruesa necesitas menos calefacción.' },
  { topic: 'energy', q: '¿Qué no gasta electricidad?', a: [{ art: 'notebook', label: 'Leer un libro' }, { art: 'tv', label: 'Ver la tele' }, { art: 'console', label: 'Jugar a videojuegos' }], explain: 'Leer un libro o dibujar no gasta nada de electricidad.' },
  { topic: 'energy', q: '¿Qué máquina hace electricidad con humo sucio?', a: [{ art: 'generator', label: 'Generador de diésel' }, { art: 'paneel', label: 'Panel solar' }, { art: 'wind', label: 'Molino de viento' }], explain: 'Un generador de diésel quema combustible. El sol y el viento hacen electricidad sin humo.' },
  // ---- sea, ice and the farm ----
  { topic: 'sea', q: '¿Qué no debe estar en el mar?', a: [{ art: 'bottle', label: 'Botella de plástico' }, { art: 'vis', label: 'Pez' }, { art: 'zeester', label: 'Estrella de mar' }], explain: 'El plástico no debe estar en el mar. ¡Los peces y las estrellas de mar sí!' },
  { topic: 'sea', q: '¿Quién vive en el coral?', a: [{ art: 'clownvis', label: 'Pez payaso' }, { art: 'koe', label: 'Vaca' }, { art: 'kip', label: 'Gallina' }], explain: 'El pez payaso vive en el coral. Allí está seguro.' },
  { topic: 'sea', q: '¿Dónde vive el oso polar?', a: [{ art: 'ijsberg', label: 'En el hielo' }, { art: 'palm', label: 'Bajo una palmera' }, { art: 'school', label: 'En la ciudad' }], explain: 'El oso polar vive en el hielo cerca del Polo Norte.' },
  { topic: 'sea', q: '¿Qué animal tiene que subir a respirar?', a: [{ art: 'dolfijn', label: 'Delfín' }, { art: 'vis', label: 'Pez' }, { art: 'krab', label: 'Cangrejo' }], explain: 'Un delfín no es un pez. Sube a la superficie para respirar.' },
  { topic: 'sea', q: '¿Qué ayuda a mantener limpio el mar?', a: [{ art: 'net', label: 'Pescar la basura' }, { art: 'balloon', label: 'Soltar globos' }, { art: 'rietje', label: 'Usar pajitas' }], explain: 'Sacar la basura del mar ayuda a los animales. Los globos y las pajitas solo hacen más basura.' },
  { topic: 'sea', q: '¿Qué mide una científica en el hielo?', a: [{ art: 'thermometer', label: 'Cuánto calor hace' }, { art: 'radio', label: 'Música' }, { art: 'tv', label: 'Programas de tele' }], explain: 'Los científicos miden cuánto calor hace. Así se ve lo rápido que se derrite el hielo.' },
  { topic: 'farm', q: '¿Qué animal nos da lana?', a: [{ art: 'schaap', label: 'Oveja' }, { art: 'kip', label: 'Gallina' }, { art: 'varken', label: 'Cerdo' }], explain: 'Con la lana de una oveja se hacen suéteres calentitos.' },
  { topic: 'farm', q: '¿Quién pone huevos?', a: [{ art: 'kip', label: 'Gallina' }, { art: 'koe', label: 'Vaca' }, { art: 'varken', label: 'Cerdo' }], explain: 'Una gallina pone un huevo casi todos los días.' },
  { topic: 'farm', q: '¿Qué necesita una plantita para crecer?', a: [{ art: 'watering-can', label: 'Agua' }, { art: 'tv', label: 'Tele' }, { art: 'car', label: 'Coche' }], explain: 'Agua, sol y buena tierra: así una plantita crece bien.' },
  { topic: 'farm', q: '¿Qué hace el granjero con el grano?', a: [{ art: 'meel', label: 'Harina' }, { art: 'melk', label: 'Leche' }, { art: 'honing', label: 'Miel' }], explain: 'El grano se muele y se hace harina. Con ella se hornea el pan.' },
  { topic: 'farm', q: '¿Qué pones para las abejas?', a: [{ art: 'bijenhotel', label: 'Hotel de abejas' }, { art: 'bin-rest', label: 'Cubo de basura' }, { art: 'tractor', label: 'Tractor' }], explain: 'Las abejas silvestres pueden vivir seguras en un hotel de abejas.' },
];

/** True or not true: a statement, whether it is true, and why. Used next to the statements in `quiz.items`. */
export const tf: { text: string; topic: Topic; truth: boolean; explain: string }[] = [
  { topic: 'energy', text: 'Un molino de viento gira aunque no haga viento.', truth: false, explain: 'Sin viento, las aspas no giran. Por eso también tenemos paneles solares.' },
  { topic: 'energy', text: 'Los paneles solares solo funcionan en verano.', truth: false, explain: 'También hacen electricidad en invierno. Un poco menos, porque los días son más cortos.' },
  { topic: 'travel', text: 'Ir en bici es bueno para ti y para el aire.', truth: true, explain: 'Te mueves, y no sale humo de ningún tubo de escape.' },
  { topic: 'travel', text: 'El avión es la forma más limpia de viajar.', truth: false, explain: 'Un avión gasta mucho combustible. El tren es mucho más limpio.' },
  { topic: 'waste', text: 'Una botella de plástico se puede reciclar.', truth: true, explain: 'Con las botellas viejas se hacen botellas nuevas, o incluso suéteres.' },
  { topic: 'waste', text: 'Una cáscara de plátano va con el plástico.', truth: false, explain: 'Una cáscara de plátano va al contenedor orgánico. Se convierte en compost.' },
  { topic: 'sea', text: 'El plástico en el mar es peligroso para los animales.', truth: true, explain: 'A veces las tortugas y los pájaros creen que el plástico es comida.' },
  { topic: 'sea', text: 'Al coral le encanta el agua del mar muy caliente.', truth: false, explain: 'Cuando el mar se calienta demasiado, el coral se pone blanco y se enferma.' },
  { topic: 'farm', text: 'Las abejas son importantes para nuestra comida.', truth: true, explain: 'Las abejas ayudan a las flores y a los árboles frutales. ¡Sin abejas habría menos manzanas!' },
  { topic: 'energy', text: 'Una tele en espera no gasta electricidad.', truth: false, explain: 'En espera todavía gasta un poquito. Apagada del todo es mejor.' },
  { topic: 'energy', text: 'Las duchas más cortas ahorran agua y energía.', truth: true, explain: 'Hay que calentar el agua. Así que una ducha corta ahorra dos veces.' },
  { topic: 'sea', text: 'Un oso polar está bien sin hielo.', truth: false, explain: 'El oso polar caza focas desde el hielo. Sin hielo, pasa hambre.' },
  { topic: 'waste', text: 'La ropa vieja se puede pasar a otra persona.', truth: true, explain: 'Así la ropa dura mucho más. Eso es bueno para la Tierra.' },
  { topic: 'nature', text: 'Plantar un árbol ayuda a luchar contra el cambio climático.', truth: true, explain: 'Un árbol quita CO₂ del aire mientras crece.' },
  { topic: 'waste', text: 'Cuantas más cosas compras, mejor para la Tierra.', truth: false, explain: 'Hacer cosas nuevas gasta energía y materiales. Muchas veces, menos es mejor.' },
  { topic: 'sea', text: 'El mar se está calentando por el cambio climático.', truth: true, explain: 'El mar absorbe mucho calor. Los peces y el coral lo notan.' },
  { topic: 'animals', text: 'A un erizo le gusta un jardín muy ordenado, sin arbustos.', truth: false, explain: 'Al erizo le encantan las hojas, los arbustos y los rincones desordenados.' },
  { topic: 'travel', text: 'Un coche eléctrico no tiene tubo de escape.', truth: true, explain: 'Funciona con electricidad. No sale humo.' },
  { topic: 'food', text: 'El pan que sobra hay que tirarlo enseguida.', truth: false, explain: 'Todavía te lo puedes comer mañana, o hacer torrijas con él.' },
  { topic: 'energy', text: 'Apagar la luz cuando sales ahorra electricidad.', truth: true, explain: 'Una lámpara que nadie usa malgasta electricidad.' },
  { topic: 'weather', text: 'Un termómetro mide lo fuerte que sopla el viento.', truth: false, explain: 'Un termómetro mide cuánto calor hace. El viento se mide con un anemómetro.' },
  { topic: 'weather', text: 'El smog es aire sucio.', truth: true, explain: 'El smog viene del humo de los coches y de las fábricas. Es malo para tus pulmones.' },
  { topic: 'nature', text: 'A la Tierra nunca se le puede acabar el agua.', truth: false, explain: 'El agua limpia para beber es valiosa. Es de listos no malgastarla.' },
  { topic: 'waste', text: 'El corazón de una manzana en el contenedor orgánico se convierte en tierra nueva.', truth: true, explain: 'Con los restos de fruta y verdura se hace compost para las plantas.' },
  { topic: 'farm', text: 'Las vacas sueltan un gas de efecto invernadero.', truth: true, explain: 'Las vacas eructan un gas que se llama metano. Calienta la Tierra.' },
  { topic: 'waste', text: 'A veces puedes arreglar tú mismo un juguete roto.', truth: true, explain: 'Con un poco de pegamento o cinta, ¡muchas veces vuelve a funcionar!' },
  { topic: 'energy', text: 'El sol se va a acabar pronto.', truth: false, explain: 'El sol brillará durante miles de millones de años. Así que la energía solar no se acaba.' },
  { topic: 'waste', text: 'Soltar un globo para que vuele es bueno para la naturaleza.', truth: false, explain: 'Un globo cae en algún sitio y se convierte en basura. Los animales se pueden atragantar con él.' },
  { topic: 'food', text: 'Las verduras de tu propio huerto no tienen que viajar.', truth: true, explain: 'No hace falta camión ni avión. ¡Superlimpio!' },
  { topic: 'nature', text: 'Un grifo que gotea malgasta agua.', truth: true, explain: 'Gota a gota, se pierde mucha agua.' },
  // ---- more about the sea, the ice, the farm and the weather ----
  { topic: 'sea', text: 'Un iceberg está hecho de agua dulce.', truth: true, explain: 'Un iceberg se desprende de un glaciar de tierra. Ese hielo está hecho de nieve, no de agua de mar.' },
  { topic: 'sea', text: 'Un delfín es un pez.', truth: false, explain: 'Un delfín es un mamífero. Tiene que subir a respirar.' },
  { topic: 'sea', text: 'El coral es un animal.', truth: true, explain: 'El coral está hecho de muchos animalitos diminutos que viven juntos.' },
  { topic: 'sea', text: 'Cuando se derrite el hielo del Polo Norte, las morsas tienen menos sitio para descansar.', truth: true, explain: 'Las morsas descansan en el hielo. Sin hielo, tienen que ir a la playa.' },
  { topic: 'sea', text: 'Una estrella de mar suele tener cinco brazos.', truth: true, explain: 'La mayoría de las estrellas de mar tienen cinco brazos. Si se les rompe uno, ¡les vuelve a crecer!' },
  { topic: 'sea', text: 'La basura de la playa siempre se queda en la playa.', truth: false, explain: 'Las olas se la llevan al mar. Por eso la recogemos.' },
  { topic: 'sea', text: 'Los pingüinos viven en el Polo Sur.', truth: true, explain: 'Los pingüinos viven en el Polo Sur. Los osos polares viven cerca del Polo Norte.' },
  { topic: 'weather', text: 'El cambio climático trae más veranos calurosos.', truth: true, explain: 'Cuando la Tierra se calienta, los días de calor llegan más a menudo y son más cálidos.' },
  { topic: 'weather', text: 'Las nubes están hechas de algodón.', truth: false, explain: 'Las nubes están hechas de gotitas de agua o de trocitos de hielo muy pequeños.' },
  { topic: 'weather', text: 'La nieve es agua congelada.', truth: true, explain: 'Cuando hace bastante frío, las gotas de una nube se congelan y forman copos de nieve.' },
  { topic: 'farm', text: 'Las abejas ayudan al granjero.', truth: true, explain: 'Las abejas llevan polen de flor en flor. Eso ayuda a que crezcan manzanas, peras y fresas.' },
  { topic: 'farm', text: 'Una gallina pone huevos.', truth: true, explain: 'Una gallina pone un huevo casi todos los días.' },
  { topic: 'farm', text: 'El queso crece en los árboles.', truth: false, explain: 'El queso se hace con leche, y la leche viene de la vaca.' },
  { topic: 'farm', text: 'Las plantas no necesitan agua.', truth: false, explain: 'Sin agua, las plantas se secan. Por eso el granjero las riega.' },
  { topic: 'food', text: 'Las fresas crecen fuera en invierno.', truth: false, explain: 'Las fresas crecen fuera en verano. En invierno vienen de lejos o de un invernadero con calefacción.' },
  { topic: 'travel', text: 'En un bus caben más personas que en un coche.', truth: true, explain: 'En un bus caben unas cincuenta personas. Eso significa muchos menos coches.' },
  { topic: 'energy', text: 'Un panel solar también hace electricidad cuando está nublado.', truth: true, explain: 'Sí, pero menos. Algo de luz todavía pasa entre las nubes.' },
];

/**
 * "What goes where?": sort the cards into two groups. Every visit picks one set (one not played
 * before) and some of its cards. `group` is 0 or 1; `why` is what Bo says after the choice.
 */
export const groups: {
  name: string;
  topic: Topic;
  /** The two groups: what they are called and their picture. */
  sides: [{ label: string; art: string }, { label: string; art: string }];
  cards: { text: string; art: string; group: 0 | 1; why: string }[];
}[] = [
  {
    name: 'Electricidad en casa',
    topic: 'energy',
    sides: [{ label: 'Gasta electricidad', art: 'lamp' }, { label: 'No necesita electricidad', art: 'sun' }],
    cards: [
      { text: 'Ver la tele', art: 'tv', group: 0, why: 'Una tele funciona con electricidad. Apágala cuando nadie la mira.' },
      { text: 'Leer un libro', art: 'notebook', group: 1, why: 'Un libro no necesita electricidad. Solo un poco de luz.' },
      { text: 'Jugar con la consola', art: 'console', group: 0, why: 'Una consola gasta bastante electricidad.' },
      { text: 'Hacer un dibujo', art: 'drawing', group: 1, why: '¡Dibujar no gasta nada de electricidad!' },
      { text: 'La nevera mantiene la comida fría', art: 'koelkast', group: 0, why: 'La nevera está siempre encendida. Cierra la puerta rápido.' },
      { text: 'Ir al cole en bici', art: 'bike', group: 1, why: 'Vas en bici con tus propias piernas. ¡No hace falta electricidad!' },
      { text: 'Cargar el móvil', art: 'charger', group: 0, why: 'Cargar gasta electricidad. Desenchufa el cargador cuando el móvil esté lleno.' },
      { text: 'Ponerte un suéter', art: 'sweater', group: 1, why: 'Un suéter te da calor sin electricidad ni gas.' },
      { text: 'Música en la radio', art: 'radio', group: 0, why: 'Una radio funciona con electricidad o con pilas.' },
      { text: 'Dar un paseo', art: 'walk', group: 1, why: 'Pasear no gasta electricidad, y es sano.' },
      { text: 'Trabajar con el portátil', art: 'laptop', group: 0, why: 'Un portátil funciona con la electricidad de su batería.' },
      { text: 'Escribir una carta con un bolígrafo', art: 'pen', group: 1, why: 'Un bolígrafo no necesita electricidad.' },
    ],
  },
  {
    name: 'En la calle',
    topic: 'travel',
    sides: [{ label: 'Aire limpio', art: 'g-rainbow' }, { label: 'Aire sucio', art: 'smoke' }],
    cards: [
      { text: 'Ir en bici', art: 'bike', group: 0, why: 'Una bici no tiene tubo de escape. ¡Totalmente limpia!' },
      { text: 'Un coche grande', art: 'suv', group: 1, why: 'Un coche grande gasta mucha gasolina y ensucia el aire.' },
      { text: 'Andar', art: 'walk', group: 0, why: 'Andar es lo más limpio de todo.' },
      { text: 'Volar', art: 'plane', group: 1, why: 'Un avión echa muchísimo CO₂.' },
      { text: 'El tren', art: 'train', group: 0, why: 'El tren funciona con electricidad y lleva a mucha gente a la vez.' },
      { text: 'Un coche de gasolina', art: 'car', group: 1, why: 'Del tubo de escape salen gases que calientan la Tierra.' },
      { text: 'Un coche eléctrico con electricidad del sol', art: 'ecar', group: 0, why: 'Con energía del sol va sin ensuciar el aire.' },
      { text: 'Una moto de gasolina', art: 'scooter', group: 1, why: 'Una moto de gasolina ensucia el aire y hace mucho ruido.' },
      { text: 'Ir al cole en bus', art: 'bus', group: 0, why: 'En un bus caben muchos niños. Así hay muchos menos coches.' },
    ],
  },
  {
    name: '¿Listo o no tan listo?',
    topic: 'energy',
    sides: [{ label: 'Listo para el clima', art: 'leaf' }, { label: 'Se puede mejorar', art: 'thermometer' }],
    cards: [
      { text: 'Ponerte un suéter en vez de subir la calefacción', art: 'sweater', group: 0, why: 'Así la calefacción no tiene que trabajar tanto.' },
      { text: 'Dejar el grifo abierto mientras te lavas los dientes', art: 'tap', group: 1, why: 'Así el agua limpia se va por el desagüe para nada.' },
      { text: 'Apagar la luz al salir', art: 'lamp', group: 0, why: 'Una lámpara en una habitación vacía malgasta electricidad.' },
      { text: 'Ir en coche a la panadería de la esquina', art: 'car', group: 1, why: 'Un trayecto corto es fácil de hacer andando o en bici.' },
      { text: 'Arreglar un juguete roto', art: 'hamer', group: 0, why: 'Arreglar las cosas es mejor que comprar otras nuevas.' },
      { text: 'Una bolsa de plástico nueva cada vez', art: 'bag', group: 1, why: 'Trae una bolsa de casa. La puedes usar muchas veces.' },
      { text: 'Comer verduras de cerca', art: 'veg', group: 0, why: 'No tienen que venir de lejos.' },
      { text: 'Dejar el cargador enchufado', art: 'charger', group: 1, why: 'Aunque no haya móvil, gasta un poquito de electricidad.' },
      { text: 'Darte duchas más cortas', art: 'water', group: 0, why: 'El agua caliente gasta mucha energía. Una ducha corta ahorra mucho.' },
      { text: 'La calefacción puesta con la ventana abierta', art: 'kachel', group: 1, why: 'Así el calor se escapa directo a la calle.' },
    ],
  },
  {
    name: 'La basura',
    topic: 'waste',
    sides: [{ label: 'Se puede volver a usar', art: 'recycle' }, { label: 'Resto', art: 'bin-rest' }],
    cards: [
      { text: 'Una botella vacía', art: 'bottle', group: 0, why: 'Con las botellas de plástico se hacen cosas nuevas.' },
      { text: 'Un periódico viejo', art: 'newspaper', group: 0, why: 'Con el papel viejo se hace papel nuevo.' },
      { text: 'Una taza rota', art: 'mug', group: 1, why: 'Una taza rota va al contenedor del resto.' },
      { text: 'Una lata vacía', art: 'can', group: 0, why: 'Una lata se puede fundir y convertir en algo nuevo.' },
      { text: 'Un cepillo de dientes usado', art: 'toothbrush', group: 1, why: 'Un cepillo de dientes va al contenedor del resto.' },
      { text: 'Una caja de cartón', art: 'box', group: 0, why: 'El cartón va con el papel.' },
      { text: 'Un globo pinchado', art: 'balloon', group: 1, why: 'Un globo va al contenedor del resto.' },
      { text: 'Una cáscara de plátano', art: 'banana', group: 0, why: 'En el contenedor orgánico, una cáscara se convierte en tierra nueva.' },
    ],
  },
];

/**
 * "In order": put the steps in the right order. Every visit picks a few sets; `steps` are
 * in the right order here (the game shuffles them). `done` is what Bo says when it is right.
 */
export const orders: { name: string; topic: Topic; steps: { art: string; text: string }[]; done: string }[] = [
  {
    name: 'Electricidad del sol',
    topic: 'energy',
    steps: [
      { art: 'sun', text: 'El sol brilla' },
      { art: 'paneel', text: 'El panel solar atrapa la luz' },
      { art: 'house', text: 'La electricidad llega a la casa' },
      { art: 'lamp', text: 'La lámpara se enciende' },
    ],
    done: 'Así se hace electricidad con la luz del sol. ¡Nunca se acaba!',
  },
  {
    name: 'Electricidad del viento',
    topic: 'energy',
    steps: [
      { art: 'wind', text: 'Sopla el viento' },
      { art: 'part-blades', text: 'Las aspas empiezan a girar' },
      { art: 'part-motor', text: 'La dinamo hace electricidad' },
      { art: 'laptop', text: 'El portátil se carga' },
    ],
    done: 'Un molino de viento hace electricidad limpia con el viento.',
  },
  {
    name: 'De botella a botella',
    topic: 'waste',
    steps: [
      { art: 'juice', text: 'Te terminas la bebida' },
      { art: 'bin-pmd', text: 'La botella va al contenedor de plásticos' },
      { art: 'recycle', text: 'En la fábrica se funde' },
      { art: 'bottle', text: 'Sale una botella nueva' },
    ],
    done: 'Así el plástico viejo se convierte en algo nuevo.',
  },
  {
    name: 'De la semilla al pastel de manzana',
    topic: 'food',
    steps: [
      { art: 'seeds', text: 'Una semilla va a la tierra' },
      { art: 'g-sprout', text: 'Sale una plantita' },
      { art: 'tree', text: 'Crece y se hace un manzano' },
      { art: 'g-apple', text: 'Le salen manzanas' },
      { art: 'appeltaart', text: 'Se hacen un pastel de manzana' },
    ],
    done: 'Un manzano también quita CO₂ del aire. ¡Rico y bueno!',
  },
  {
    name: 'Del grano al bocadillo',
    topic: 'food',
    steps: [
      { art: 'g-wheat', text: 'El grano crece en el campo' },
      { art: 'meel', text: 'El molino lo muele y se hace harina' },
      { art: 'brood', text: 'El panadero hornea pan' },
      { art: 'boterham', text: 'Te comes un bocadillo' },
    ],
    done: 'El pan hecho con grano de cerca no tiene que viajar lejos.',
  },
  {
    name: 'El viaje de una gota de lluvia',
    topic: 'weather',
    steps: [
      { art: 'sun', text: 'El sol calienta el agua' },
      { art: 'wx-cloudy', text: 'Crecen las nubes' },
      { art: 'wx-rain', text: 'Empieza a llover' },
      { art: 'water', text: 'El agua vuelve al mar' },
    ],
    done: 'El agua da vueltas y vueltas: del mar a la nube y otra vez al mar.',
  },
  {
    name: 'De la cáscara a la tierra',
    topic: 'waste',
    steps: [
      { art: 'banana', text: 'Te comes un plátano' },
      { art: 'bin-gft', text: 'La cáscara va al contenedor orgánico' },
      { art: 'leaves', text: 'Se convierte en compost' },
      { art: 'g-tomato', text: 'En él crecen plantas nuevas' },
    ],
    done: 'Con los restos de fruta y verdura se hace tierra nueva.',
  },
];
