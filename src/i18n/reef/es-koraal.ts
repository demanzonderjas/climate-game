import type { IsleText, JobText } from '../../world/isles/types';
import type { ReefText } from '../../world/reef/types';
import * as Plastic from './es-plastic';
import * as Clear from './es-clear';
import * as Warm from './es-warm';
import * as Coast from './es-coast';
import * as Turtle from './es-turtle';
import * as Jelly from './es-jelly';
import * as Ending from './es-ending';

// The Coral Sea as it is being rebuilt (docs/koraalzee-plan.md). Dutch is the source: nl-koraal.ts.

export const intro: IsleText['intro'] = [
  '¡Bienvenido al Mar de Coral, {name}!',
  'Bajo el agua hay un arrecife de coral. Allí viven muchísimos peces.',
  'Pero el mar está enfermo. Flotan en él plástico y redes viejas.',
  'Y el agua está demasiado caliente. Eso vuelve blanco el coral.',
  'Suciedad y calor: dos cosas. ¡Vamos a resolver las dos!',
];

export const finish: IsleText['finish'] = {
  title: '¡Todas las islas vuelven a estar sanas!',
  body: 'El arrecife vuelve a estar vivo y todas las islas están sanas. Junto con todos, ayudaste a la Tierra, {name}. ¡Gracias, héroe del clima!',
};

export const jobs: Record<string, JobText> = {
  snorkel: {
    title: 'Snorkel en el arrecife',
    intro: ['Kai tiene equipo de buceo para ti. Cuelga en el [[duikrek]] soporte.', '¡Así podrás nadar y bucear en el arrecife!'],
    done: ['¡Contaste los animales del arrecife!', 'El coral es un animal. El coral blanco está enfermo.'],
    steps: ['Coge tu equipo de buceo del [[duikrek]] soporte', 'Bucea en las [[duikboei]] boyas del recorrido de snorkel ({n}/{of})', 'Cuenta los animales en el borde del arrecife'],
    labels: ['Coger', 'Bucear', 'Contar'],
  },
  netten: {
    title: 'Fuera las redes viejas',
    intro: ['Hay redes de pesca viejas a la deriva. ¡Los animales se quedan atrapados en ellas!', 'Trae las [[netschaar]] tijeras para redes del soporte de Kai.'],
    done: ['¡Todos los animales están libres y las redes fuera del mar!', 'Una red perdida sigue atrapando.'],
    steps: ['Trae las [[netschaar]] tijeras para redes del soporte', 'Libera a los animales cortando ({n}/{of})', 'Remolca las redes al puerto con la [[kano]] canoa ({n}/{of})'],
    labels: ['Coger', 'Cortar', 'Pesar'],
  },
  ...Plastic.jobs,
  ...Clear.jobs,
  ...Warm.jobs,
  ...Coast.jobs,
  ...Turtle.jobs,
  ...Jelly.jobs,
  ...Ending.jobs,
};

export const reef: ReefText = {
  labels: {
    gear: 'Equipo de buceo',
    board: 'Subir',
    out: 'Bajar',
    jumpIn: 'Saltar al agua',
    dive: 'Bucear',
    scissors: 'Tijeras para redes',
    cut: 'Liberar cortando',
    hook: 'Enganchar',
    weigh: 'Pesar',
  },
  hints: {
    gearOn: '¡Máscara puesta! Entra en la laguna.',
    noShore: 'Rema hasta la orilla para bajar.',
    trailLeft: '¡Encontrada! Faltan {n} boyas.',
    trailDone: '¡Listo! Ahora bucea en la [[duikboei]] boya del borde del arrecife.',
    firstCount: 'Lani guarda tu recuento.',
    scissors: '¡Libera a los animales cortando!',
    needScissors: 'Trae las [[netschaar]] tijeras para redes del soporte de Kai.',
    hooked: '¡Rema hasta el puerto!',
    harbourCloser: 'Rema más cerca del muelle.',
    netsLeft: '¡Pesada! Faltan {n} redes.',
    netsDone: '¡Todas las redes están fuera del agua!',
    animalsLeft: '¡Libre! Faltan {n}.',
    animalsDone: '¡Todos los animales están libres!',
    deepNet: 'Aquí hay un animal atrapado. ¡Bucea y libéralo cortando!',
    toCanoe: 'Trae las redes con la [[kano]] canoa.',
    netHeavy: '¡Pesa demasiado! Remólcala con la [[kano]] canoa.',
  },
  dive: {
    up: 'Subir',
    air: 'Aire',
    airOut: '¡Casi no te queda aire! Sube.',
    find: 'Aquí se esconde un animal. ¡Nada alrededor y encuéntralo!',
    count: 'Cuenta todos los animales. Toca cada animal una vez.',
    nets: 'Aquí hay un animal atrapado en una red. Nada hasta él y tócalo.',
    look: 'Echa un vistazo al arrecife.',
    closer: 'Primero nada un poco más cerca.',
    noScissors: 'No llevas las tijeras para redes. Cuelgan en el soporte de Kai.',
    next: '¡Encontrada! Sube y nada hasta la siguiente boya.',
    onward: 'Adelante',
    slate: 'La pizarra de Lani',
    counted: '¡Listo! Contaste {n} animales. Sube.',
    freed: '¡Libre! Vuelve a subir nadando.',
    how: 'Mantén el dedo donde quieras nadar.',
  },
  cut: {
    title: 'Corta la red',
    back: 'Atrás',
    how: 'Arrastra las tijeras a la red y suelta para cortar. ¡Solo pueden cortar {k} veces!',
    left: 'Hilos que quedan: {n}. Cortes que quedan: {k}.',
    blunt: '¡Ay, no, las tijeras no cortan más! Pista: donde dos hilos se cruzan, cortas los dos a la vez.',
    again: 'Intentar otra vez',
    free: '¡Libre!',
    why: 'Esta red se perdió. Seguía atrapando animales, incluso sin pescador.',
    done: 'Listo',
  },
  scale: {
    title: 'La balanza del puerto',
    back: 'Listo',
    read: '¿Cuántos kilos pesa esta red? Mira dónde está la aguja roja.',
    wrong: 'Mira otra vez con atención. Cada marca es un kilo.',
    right: '¡Sí! {n} kilos.',
    sum: '¿Cuánto pesaron juntas las tres redes? {a} + {b} + {c}',
    sumWrong: 'Todavía no. Suma {a} + {b} + {c} despacio.',
    sumRight: '¡Muy bien! {n} kilos de red, de una sola laguna.',
    more: 'Trae la siguiente red.',
    done: 'Toda esa red ya no atrapa nada.',
    kg: 'kilos',
  },
  creatures: {
    clownvis: { name: 'Pez payaso', fact: 'Un pez payaso vive en una anémona. ¡La anémona pica, pero al pez payaso no!' },
    papegaaivis: { name: 'Pez loro', fact: 'Un pez loro mordisquea las algas del coral. ¡Lo que sale de su caca se convierte en arena blanca!' },
    zeepaardje: { name: 'Caballito de mar', fact: 'En los caballitos de mar, el papá lleva los huevos en una bolsita de la barriga.' },
    rog: { name: 'Raya águila', fact: 'Una raya nada como si volara. Busca conchas en la arena.' },
    octopus: { name: 'Pulpo', fact: 'Un pulpo tiene ocho brazos y puede cambiar de color. Así se esconde.' },
  },
  plastic: Plastic.text,
  clear: Clear.text,
  warm: Warm.text,
  coast: Coast.text,
  turtle: Turtle.text,
  jelly: Jelly.text,
  ending: Ending.text,
};
