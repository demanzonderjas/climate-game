import type { JobText } from '../../world/isles/types';
import type { JellyText } from '../../world/reef/jelly';

// The texts of job kwal and the game "Jellyfish or bag?" (Italian; Dutch is the source: nl-jelly.ts).

export const jobs: Record<string, JobText> = {
  kwal: {
    title: 'Medusa o sacchetto?',
    intro: ['Un sacchetto di plastica sembra una medusa!', 'Vai al [[kwalpaal]] palo sulla spiaggia e nuota come una tartaruga.'],
    done: ['Hai nuotato il primo tratto!', 'A volte le tartarughe mangiano un sacchetto, perché sembra una medusa.'],
    steps: ['Nuota il primo tratto come una tartaruga'],
    labels: ['Nuota'],
  },
};

export const text: JellyText = {
  title: 'Medusa o sacchetto?',
  how: 'Sei una tartaruga. Mangia le meduse. Lascia stare la plastica!',
  steer: 'Tieni il dito dove vuoi nuotare.',
  fact: 'È vero: a volte le tartarughe marine scambiano un sacchetto di plastica per una medusa.',
  stretches: ['Lungo la costa', 'Mare aperto', 'La corrente'],
  news: ['Meduse e sacchetti.', 'Ora anche tappi di bottiglia!', 'Ora anche reti. E si va veloci!'],
  plastic: ['C’è tantissima plastica nel mare.', 'C’è molta plastica nel mare.', 'C’è meno plastica nel mare.', 'Nel mare è rimasta pochissima plastica.'],
  cleaner: 'Meno plastica arriva dalla terra, più facile è nuotare.',
  again: 'Ancora',
  next: 'Avanti con: {name}',
  back: 'Torna alla spiaggia',
  eaten: 'Meduse mangiate',
  breaths: 'Fiato',
  yum: ['Che buona!', 'Che tartaruga affamata!', 'Mmm, medusa!', 'Ben visto!'],
  bag: 'Bleah! Era un sacchetto di plastica. Una tartaruga non può mangiarlo.',
  cap: 'Ahi! Un tappo di bottiglia. La plastica non è cibo.',
  net: 'Oh no, una vecchia rete! Resti bloccata per un momento.',
  tips: [
    'Guarda bene: una medusa si stringe per nuotare.',
    'Un sacchetto non nuota. Va solo alla deriva con l’acqua.',
    'Una medusa ha fili sottili. Un sacchetto ha i manici.',
    'Non sei sicuro? Allora lascialo stare.',
  ],
  rest: 'È ora di riposare',
  restWhy: 'La tartaruga risale per respirare. La plastica nella pancia fa male.',
  swum: 'Ce l’hai fatta!',
  score: 'Meduse mangiate: {n}',
  left: 'Plastica lasciata stare: {n}',
  best: 'Il tuo record: {n}',
  newBest: 'È il tuo record!',
  firstPoints: '+2 punti clima: la prima volta che nuoti tutto questo tratto!',
  betterPoint: '+1 punto clima: meglio di sempre!',
  label: 'Medusa o sacchetto?',
  after: 'Bella nuotata! Meno plastica c’è, meglio è per le tartarughe.',
};
