import type { RiverText } from '../../world/water/riverText';

// Spanish: room for the river: the sand table, the side channel, the sheep to the mound, the inlet.
// Short sentences: a child of six should be able to read them. Keep nl-river.ts and es-river.ts in step.

const text: RiverText = {
  job: {
    title: 'Dale espacio al río',
    intro: ['Dale espacio al agua. Así el río se queda más bajo.', 'Primero mira la [[zandtafel]] mesa de arena, al pie del dique.'],
    done: ['¡El río tiene espacio!', 'El agua se extiende a lo ancho. Así se queda más baja junto al pueblo.'],
    steps: ['Prueba tres ríos en la [[zandtafel]] mesa de arena', 'Cava el canal: {n} de {of}', 'Lleva la [[schaap]] oveja al montículo', 'Abre la [[inlaat]] entrada de agua'],
    labels: ['Probar', 'Cavar', 'Venir', 'Abrir'],
  },
  labels: {
    table: 'Mesa de arena',
    spade: 'Coger la pala',
    back: 'Devolver',
    dig: 'Cavar',
    come: 'Venir',
    pet: 'Acariciar',
    inlet: 'Abrir',
    test: 'Agua alta',
  },
  hints: {
    tableFirst: 'Primero ve a la [[zandtafel]] mesa de arena.',
    toSpade: 'Coge la [[graafschep]] pala junto al río.',
    needSpade: 'Primero coge la [[graafschep]] pala. Sigue la flecha.',
    gotSpade: 'Cava entre las estacas.',
    sod: '¡Cava una vez más!',
    dug: '¡Cavado: {n} de {of}!',
    allDug: '¡El canal está listo! Lleva la [[schaap]] oveja al montículo.',
    allDugGate: '¡El canal está listo! Ahora se puede abrir la entrada de agua.',
    follow: 'Lleva la [[schaap]] oveja al montículo. Sigue la flecha.',
    stay: 'Vuelve y la oveja te seguirá otra vez.',
    onMound: 'Las ovejas están secas en el montículo.',
    wetSheep: '¡Pies mojados! Lleva la [[schaap]] oveja al montículo.',
    digFirst: 'Primero cava los ocho tramos.',
    sheepFirst: '¡Espera! Primero la oveja al montículo.',
    opened: '¡La entrada de agua está abierta! ¡Mira, aquí viene el agua!',
    test: 'Aquí llega el agua alta. ¡Mira el canal!',
    wadeChannel: 'Agua en el canal: aquí el río tiene espacio.',
  },
  table: {
    title: 'La mesa de arena',
    back: 'Atrás',
    names: { narrow: 'Estrecho, con diques altos', plain: 'Ancho', channel: 'Ancho, con un canal' },
    seen: {
      narrow: 'El agua no tiene adónde ir. Sube hasta arriba del dique... ¡y lo pasa por encima!',
      plain: 'El agua se extiende a lo ancho por la tierra junto al río. Se queda mucho más baja.',
      channel: 'El agua tiene además un canal extra. ¡Mira lo baja que se queda!',
    },
    guess: 'Tres ríos de arena. Enseguida viene mucha agua. ¿Cuál deja el pueblo más seco? Pon tu bandera ahí.',
    guessed: 'Tú piensas: {name}. ¿Será verdad? ¡Vamos a probarlo!',
    test: 'Probar',
    pour: 'Arrastra la regadera a un río. Cada río recibe la misma cantidad de agua.',
    pouring: 'Aquí viene el agua...',
    high: 'Mojado: {n}',
    ask: 'Mira los medidores junto a los pueblos. ¿En qué río se quedó el agua más baja?',
    wrong: 'Mira otra vez. Cuenta las rayas mojadas del medidor.',
    show: 'Mira, es este: aquí solo {n} rayas están mojadas.',
    rightGuess: '¡Sí! Tu idea era correcta. El río con el canal deja el pueblo más seco.',
    otherGuess: '¡Sí! Primero pensaste: {name}. Ahora lo sabes seguro: el canal funciona mejor. ¡Para eso sirve una prueba!',
    next: 'Siguiente',
    why: 'Los diques altos aprietan el río. Entonces el agua tiene que subir. Dale espacio y se queda baja. Con un canal, aún más baja.',
    done: 'Listo',
    flag: 'Tu bandera',
    can: 'La regadera',
  },
};

export default text;
