import type { JobText } from '../../world/isles/types';
import type { ClearText } from '../../world/reef/clear';

// The texts of job water (Spanish; Dutch is the source: nl-clear.ts).

export const jobs: Record<string, JobText> = {
  water: {
    title: 'Agua limpia para el arrecife',
    intro: ['El agua sucia del pueblo vuelve verde la laguna.', 'Primero haz una prueba en el laboratorio de Lani.'],
    done: ['¡Tu filtro limpia el agua. La laguna se queda clara!', 'El agua limpia mantiene fuerte el arrecife.'],
    steps: ['Haz la prueba del filtro en el laboratorio de Lani', 'Cava un hoyo junto al arroyo', 'Echa [[emmer-grind]] grava y [[emmer-zand]] arena ({n}/{of})', 'Planta las [[riet]] cañas ({n}/{of})', 'Pasa la [[pijpstuk]] tubería por el filtro'],
    labels: ['Probar', 'Cavar', 'Llenar', 'Plantar', 'Tubería'],
  },
};

export const text: ClearText = {
  labels: {
    test: 'Prueba del filtro',
    spade: 'Pala',
    dig: 'Cavar',
    gravel: 'Grava',
    sand: 'Arena',
    pour: 'Echar',
    reed: 'Caña',
    plant: 'Plantar',
    pipe: 'Tubería',
    fit: 'Colocarla',
  },
  hints: {
    spade: '¡Cava un hoyo en el campo!',
    needSpade: 'Para eso necesitas la [[graafschep]] pala.',
    digMore: '¡Bien! Cava unas veces más.',
    dug: '¡El hoyo está listo!',
    gravelFirst: 'Primero la [[emmer-grind]] grava y luego la [[emmer-zand]] arena.',
    gravelIn: 'La grava detiene la suciedad grande. ¡Ahora la [[emmer-zand]] arena!',
    sandFirst: 'Primero coge el [[emmer-zand]] cubo de arena.',
    sandIn: 'La arena detiene la suciedad fina. ¡Ahora las [[riet]] cañas!',
    reedFirst: 'Primero echa [[emmer-grind]] grava y [[emmer-zand]] arena en el hoyo.',
    planted: '¡La caña está puesta! Faltan {n}.',
    allPlanted: '¡El filtro está listo! Pasa la [[pijpstuk]] tubería por él.',
    pipeFirst: 'Primero recoge la [[pijpstuk]] tubería junto al campo.',
    pipeOn: 'Lleva la tubería al [[regenput]] desagüe junto al arroyo.',
    clearing: 'El agua pasa por el filtro. ¡Mira, la laguna se aclara!',
    clearNow: '¡La laguna está clara! Las algas han desaparecido.',
    toField: 'Ahora construye un filtro en el campo junto al arroyo.',
    testFirst: 'Primero haz la prueba del filtro con Lani.',
    putDown: 'Deja la [[graafschep]] pala para coger la grava.',
  },
  test: {
    title: 'La prueba del filtro',
    back: 'Listo',
    guess: 'Cuatro embudos: grava, arena, cañas y nada. ¿Cuál deja el agua más limpia? ¡Toca lo que piensas!',
    guessed: 'Tú piensas: {what}. ¡Vamos a probarlo!',
    pour: 'Arrastra la jarra de agua sucia a un embudo.',
    pouring: '¡Muy bien! Echa también en los otros embudos.',
    pick: '¿Qué frasco está más claro? Tócalo.',
    order: 'Toca los frascos, del más claro al más sucio.',
    orderNext: '¡Bien! ¿Y cuál sigue?',
    right: '¡Sí! La arena deja el agua más clara.',
    wrong: 'Mira otra vez con atención. ¿Qué agua está más clara?',
    guessRight: '¡Tu idea era correcta!',
    guessWrong: 'Pensaste {what}. ¡Menos mal que lo probamos!',
    why: 'La grava detiene los trozos grandes. La arena detiene también la suciedad fina. Y las cañas se comen con sus raíces la suciedad que no se ve. Esa suciedad es comida para las algas. ¡Juntas funcionan mejor!',
    build: 'Construir el filtro',
    names: { gravel: 'grava', sand: 'arena', reed: 'cañas', none: 'nada' },
  },
};
