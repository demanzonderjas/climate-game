import type { RainText } from '../../world/water/rainText';

// Spanish: catch the rain: the gutter run, rain barrels, the sedum roof, watering from what you saved.
// Short sentences: a child of six should be able to read them. Keep nl-rain.ts and es-rain.ts in step.

const text: RainText = {
  job: {
    title: 'Atrapa la lluvia',
    intro: ['La lluvia de los tejados va directa al desagüe. ¡Qué desperdicio!', 'Atrápala en [[regenton]] barriles, en tres casas.'],
    done: ['¡Los jardines recibieron agua de tus barriles!', 'Guardar lluvia para los días secos es muy listo.'],
    steps: [
      'Pon el canalón hasta el [[regenton]] barril de lluvia en tres casas ({n} de {of})',
      'Pon [[sedummat]] alfombras de sedum en el tejado del cobertizo de bicis ({n} de {of})',
      'Deja que la lluvia llene los barriles',
      'Riega los jardines secos con el agua de tus barriles ({n} de {of})',
    ],
    labels: ['Poner el canalón', 'Poner en el tejado', 'Mirar', 'Regar'],
  },
  labels: {
    gutter: 'Poner el canalón',
    gutterAgain: 'Mirar el canalón',
    mat: 'Coger una alfombra',
    roof: 'Poner en el tejado',
    fill: 'Llenar la regadera',
    water: 'Regar',
  },
  hints: {
    barrelIn: '¡El barril está puesto! Mira cómo se llena.',
    matTaken: 'Lleva la [[sedummat]] alfombra de sedum al cobertizo de bicis.',
    needMat: 'Coge una [[sedummat]] alfombra de sedum del montón.',
    roofMore: '¡Desenrollada! Faltan {n}.',
    roofDone: '¡El tejado está verde! Se bebe la lluvia.',
    rainComes: 'Aquí llega la lluvia. ¡Los barriles se llenan!',
    dryComes: 'Ahora hace calor y todo está seco. ¡Mira los jardines!',
    thirsty: '¡Los jardines están secos! Llena la [[watering-can]] regadera en un barril.',
    filled: 'Lleva el agua a un jardín seco.',
    needCan: 'Primero llena la [[watering-can]] regadera en un barril.',
    empty: 'Este barril está vacío. Prueba con otro.',
    allEmpty: 'Todos los barriles están vacíos. Espera a que llueva.',
    wateredMore: '¡El jardín está bebiendo! Faltan {n}.',
    wateredAll: 'Todos los jardines tienen agua. ¡Gracias a tu lluvia!',
  },
  gutter: {
    title: 'El recorrido del canalón',
    back: 'Atrás',
    intro: [
      'El agua de lluvia cae directa al desagüe. Arrastra canalones a la pared. El agua tiene que ir al barril. ¡Y lo que sobra tiene que ir al jardín!',
      'Aquí el barril está lejos. Necesitas más canalones. Ojo: el agua solo corre cuesta abajo.',
      'El tejadito manda el agua para el otro lado. Llévala al barril con canalones. ¡Y luego al jardín!',
    ],
    test: 'Que llueva',
    build: 'Seguir construyendo',
    done: 'Listo',
    running: 'Aquí llega la lluvia. ¡Mira adónde va el agua!',
    drain: 'Mira: el agua cae directa al desagüe y se pierde. ¡Cuelga canalones y atrápala!',
    street: '¡Plaf! El agua cae en la calle. Tiene que ir al barril. Mira dónde se sale del canalón.',
    past: 'El jardín recibe agua, pero el barril se queda vacío. Así no tienes nada para los días secos.',
    spill: 'El barril está lleno y se desborda hacia la calle. Lleva esa agua al jardín con un canalón.',
    right: '¡Lo lograste! El agua corre al barril. Y lo que sobra, el jardín se lo bebe.',
    way: 'Mira, los lugares amarillos muestran el camino. Ahí caben los canalones.',
    noFit: 'Este canalón no puede colgar ahí. Busca un lugar libre en la pared.',
    barrel: 'barril',
    garden: 'jardín',
    tray: 'Canalones',
  },
};

export default text;
