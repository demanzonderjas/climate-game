import type { JobText } from '../../world/isles/types';
import type { JellyText } from '../../world/reef/jelly';

// The texts of job kwal and the game "Jellyfish or bag?" (Spanish; Dutch is the source: nl-jelly.ts).

export const jobs: Record<string, JobText> = {
  kwal: {
    title: '¿Medusa o bolsa?',
    intro: ['¡Una bolsa de plástico parece una medusa!', 'Ve al poste [[kwalpaal]] de la playa y nada como una tortuga.'],
    done: ['¡Nadaste el primer tramo!', 'A veces las tortugas se comen una bolsa, porque parece una medusa.'],
    steps: ['Nada el primer tramo como una tortuga'],
    labels: ['Nadar'],
  },
};

export const text: JellyText = {
  title: '¿Medusa o bolsa?',
  how: 'Eres una tortuga. ¡Come las medusas. Deja el plástico en paz!',
  steer: 'Mantén el dedo donde quieras nadar.',
  fact: 'Es verdad: a veces las tortugas marinas creen que una bolsa de plástico es una medusa.',
  stretches: ['Por la costa', 'Mar abierto', 'La corriente'],
  news: ['Medusas y bolsas.', '¡Ahora también tapones de botella!', '¡Ahora también redes. Y es rápido!'],
  plastic: ['Hay muchísimo plástico en el mar.', 'Hay mucho plástico en el mar.', 'Hay menos plástico en el mar.', 'Casi no queda plástico en el mar.'],
  cleaner: 'Cuanto menos plástico llega de la tierra, más fácil es nadar.',
  again: 'Otra vez',
  next: 'Sigue: {name}',
  back: 'Volver a la playa',
  eaten: 'Medusas comidas',
  breaths: 'Aire',
  yum: ['¡Rico!', '¡Qué tortuga tan hambrienta!', '¡Mmm, medusa!', '¡Bien visto!'],
  bag: '¡Puaj! Eso era una bolsa de plástico. Una tortuga no puede comerla.',
  cap: '¡Ay! Un tapón de botella. El plástico no es comida.',
  net: '¡Ay, no, una red vieja! Te quedas atascada un momento.',
  tips: [
    'Mira bien: una medusa se encoge para nadar.',
    'Una bolsa no nada. Solo va a la deriva con el agua.',
    'Una medusa tiene hilitos finos. Una bolsa tiene asas.',
    '¿No estás segura? Entonces déjala en paz.',
  ],
  rest: 'Hora de descansar',
  restWhy: 'La tortuga sube a respirar. El plástico en la barriga no se siente bien.',
  swum: '¡Lo lograste!',
  score: 'Medusas comidas: {n}',
  left: 'Plástico que dejaste: {n}',
  best: 'Tu mejor marca: {n}',
  newBest: '¡Es tu mejor marca!',
  firstPoints: '+2 puntos del clima: ¡la primera vez que nadas todo este tramo!',
  betterPoint: '+1 punto del clima: ¡mejor que nunca!',
  label: '¿Medusa o bolsa?',
  after: '¡Bien nadado! Cuanto menos plástico, mejor para las tortugas.',
};
