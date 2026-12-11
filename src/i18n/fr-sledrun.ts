// The dog sled ride along the ice island's sled trail (src/world/SledRun.tsx). Dutch (nl-sledrun.ts) is the source.

import type { SledRunText } from './nl-sledrun';

export const sledrun: SledRunText = {
  title: 'La piste de traîneau',
  back: 'Retour',
  story: 'Olaf : « Mes chiens courent sans essence. En route pour le camp ! »',
  groups: { jump: 'Saute par-dessus', steer: 'Évite', grab: 'Attrape' },
  melt: 'L’île est chaude : il y a plein d’eau de fonte !',
  start: 'Allez, les chiens !',
  go: 'Partez !',
  jump: 'Saute',
  bump: ['Aïe, un rocher !', 'Boum !', 'Oups !', 'Attention !'],
  splash: 'Plouf ! De l’eau de fonte.',
  fish: 'Miam ! Encore plus vite !',
  things: { rock: 'Rocher', stump: 'Souche', melt: 'Eau de fonte', tree: 'Arbre', ice: 'Bloc de glace', fox: 'Renard polaire', deer: 'Renne', fish: 'Poisson' },
  result: {
    title: 'Tu as atteint le camp !',
    time: 'Temps : {t} secondes',
    best: 'Ton meilleur temps : {t} secondes',
    newBest: 'Ta course la plus rapide !',
    fish: 'Poissons : {n}',
    bumps: 'Chocs : {n} fois',
    noBumps: 'Tu n’as rien percuté !',
    olaf: [
      'Au Groenland, les chasseurs conduisent des traîneaux à chiens sur la glace de mer. Mais la glace reste moins longtemps chaque année, parce que la Terre se réchauffe.',
      'Une motoneige roule à l’essence. Mes chiens courent au poisson et aux caresses sur la tête !',
      'Plus l’île est froide, moins il y a d’eau de fonte sur la piste. Ton travail aide donc aussi mes chiens.',
    ],
    again: 'Encore',
    done: 'Descendre',
  },
};
