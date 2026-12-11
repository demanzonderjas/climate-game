import type { JobText } from '../../world/isles/types';
import type { EndingText } from '../../world/reef/ending';

// The texts of job telling (Spanish; Dutch is the source: nl-ending.ts).

export const jobs: Record<string, JobText> = {
  telling: {
    title: 'El gran recuento',
    intro: ['¿Recuerdas cuántos animales contaste en el borde del arrecife?', '¡Bucea allí una vez más y cuenta otra vez!'],
    done: ['Has contado dos veces. ¡El arrecife mejoró gracias a todos juntos!', '¡Gracias, héroe del clima!'],
    steps: ['Bucea en el borde del arrecife y cuenta otra vez', 'Haz las barras en el tablero de Lani', 'Dale a cada isla un trozo de [[taartpunt]] tarta ({n}/{of})', 'Haz una fiesta con Bo'],
    labels: ['Contar', 'Tablero', 'Tarta', 'Fiesta'],
  },
};

export const text: EndingText = {
  labels: { board: 'Tablero de recuento', slice: 'Trozo de tarta', greet: 'Tarta para {who}', party: '¡Disco!', discoOff: 'Apagar la disco', discoOn: 'Encender la disco' },
  hints: {
    counted: '¡Contado! Lleva la [[duiklei]] pizarra a Lani.',
    boardDone: '¡Qué diferencia! Mira, viene un barco.',
    boat: 'Llega gente de todas las islas. ¡Hay tarta!',
    toBo: '¡Toca a Bo para la fiesta!',
    toCake: 'Coge un trozo de [[taartpunt]] tarta y llévalo a una isla.',
    giveSlice: 'Dáselo a una isla sin tarta.',
    toLab: 'Ve con Lani al laboratorio del arrecife.',
    toBeach: '¡Vienen visitas! Ve al muelle.',
  },
  hello: {
    kanjer: '¡Mmm, tarta! ¡Venimos de la Isla de los Héroes!',
    stad: '¡Gracias! ¡Venimos de la Isla Ciudad!',
    boer: '¡Qué rica! ¡Venimos de la Isla Granja!',
    ijs: '¡Mmm! ¡Venimos de la Isla Hielo!',
    water: '¡Gracias! ¡Venimos de Waterland!',
  },
  told: {
    kanjer: 'Sam: Plantamos árboles y la central de carbón se apagó. Menos CO2, así que menos calor para el mar.',
    stad: 'Mo: En la Isla Ciudad vamos en bici y el sol nos da energía. Eso mantiene la Tierra y el mar menos calientes.',
    boer: 'Bruno: Comemos nuestras propias verduras y menos carne. Y ya no llega veneno al mar.',
    ijs: 'Nora: Medimos el hielo. Menos calor: así se derrite menos y el mar sube menos.',
    water: 'Julia: Recogemos la lluvia y mantenemos limpia el agua. El agua limpia es buena para el mar.',
  },
  board: {
    title: 'El tablero de recuento de Lani',
    back: 'Listo',
    first: 'Antes',
    now: 'Ahora',
    how: 'Mira la pizarra. Para cada animal, arrastra un bloque a la barra de "Ahora".',
    tooMany: 'No contaste tantos. Mira la pizarra otra vez.',
    built: '{n} {a}. ¡Igual que en la pizarra!',
    allBuilt: '¡Todas las barras están en el tablero!',
    most: '¿Qué animal volvió más? Tócalo.',
    mostWrong: 'Mira la diferencia entre las dos barras.',
    mostRight: '¡Sí! Lo que más volvió: {a}.',
    newKinds: '¿Qué animales no estaban la primera vez? Toca todos.',
    newWrong: 'Ese animal ya estaba la primera vez.',
    newRight: '¡Muy bien! Esos animales han vuelto, porque el arrecife está mejor.',
    sum: 'La primera vez contaste {a} animales. Ahora {b}. ¿Cuántos más son?',
    sumWrong: 'Cuenta desde {a} hasta {b}.',
    sumRight: '¡Sí, {n} animales más!',
    why: 'Contar muestra lo que ha cambiado. Y cambió gracias a todo junto: aquí menos suciedad, y menos calor gracias a todas las islas.',
    done: 'Listo',
  },
  names: {
    'vis-zij': 'peces de arrecife',
    clownvis: 'peces payaso',
    papegaaivis: 'peces loro',
    'schildpad-zij': 'tortugas',
    zeepaardje: 'caballitos de mar',
    rog: 'rayas',
    octopus: 'pulpos',
  },
};
