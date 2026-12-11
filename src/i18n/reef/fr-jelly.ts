import type { JobText } from '../../world/isles/types';
import type { JellyText } from '../../world/reef/jelly';

// The texts of job kwal and the game "Jellyfish or bag?" (French; Dutch is the source: nl-jelly.ts).

export const jobs: Record<string, JobText> = {
  kwal: {
    title: 'Méduse ou sac ?',
    intro: ['Un sac en plastique ressemble à une méduse !', 'Va au [[kwalpaal]] poteau sur la plage et nage comme une tortue.'],
    done: ['Tu as nagé le premier parcours !', 'Les tortues mangent parfois un sac, parce qu’il ressemble à une méduse.'],
    steps: ['Nage le premier parcours comme une tortue'],
    labels: ['Nager'],
  },
};

export const text: JellyText = {
  title: 'Méduse ou sac ?',
  how: 'Tu es une tortue. Mange les méduses. Ne touche pas au plastique !',
  steer: 'Garde ton doigt là où tu veux nager.',
  fact: 'C’est vrai : les tortues de mer prennent parfois un sac en plastique pour une méduse.',
  stretches: ['Le long de la côte', 'Le large', 'Le courant'],
  news: ['Des méduses et des sacs.', 'Maintenant des bouchons aussi !', 'Maintenant des filets aussi. Et ça va vite !'],
  plastic: ['Il y a énormément de plastique dans la mer.', 'Il y a beaucoup de plastique dans la mer.', 'Il y a moins de plastique dans la mer.', 'Il ne reste presque plus de plastique dans la mer.'],
  cleaner: 'Moins il y a de plastique qui vient de la terre, plus la nage est facile.',
  again: 'Encore',
  next: 'La suite : {name}',
  back: 'Retour à la plage',
  eaten: 'Méduses mangées',
  breaths: 'Souffle',
  yum: ['Miam !', 'Quelle tortue affamée !', 'Mmm, une méduse !', 'Bien vu !'],
  bag: 'Beurk ! C’était un sac en plastique. Une tortue ne peut pas le manger.',
  cap: 'Aïe ! Un bouchon. Le plastique, ce n’est pas de la nourriture.',
  net: 'Oh non, un vieux filet ! Tu es coincé un instant.',
  tips: [
    'Regarde bien : une méduse se serre pour nager.',
    'Un sac ne nage pas. Il se laisse juste porter par l’eau.',
    'Une méduse a de fins filaments. Un sac a des anses.',
    'Tu n’es pas sûr ? Alors n’y touche pas.',
  ],
  rest: 'C’est l’heure de se reposer',
  restWhy: 'La tortue remonte pour respirer. Du plastique dans le ventre, ça fait mal.',
  swum: 'Tu as réussi !',
  score: 'Méduses mangées : {n}',
  left: 'Plastiques laissés : {n}',
  best: 'Ton record : {n}',
  newBest: 'C’est ton meilleur score !',
  firstPoints: '+2 points climat : la première fois que tu nages tout ce parcours !',
  betterPoint: '+1 point climat : mieux que jamais !',
  label: 'Méduse ou sac ?',
  after: 'Bien nagé ! Moins il y a de plastique, mieux c’est pour les tortues.',
};
