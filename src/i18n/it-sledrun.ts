// The dog sled ride along IJseiland's sled trail (src/world/SledRun.tsx). Dutch (nl-sledrun.ts) is the source.

import type { SledRunText } from './nl-sledrun';

export const sledrun: SledRunText = {
  title: 'Il sentiero delle slitte',
  back: 'Indietro',
  story: 'Olaf: "I miei cani corrono senza benzina. Verso l’accampamento!"',
  groups: { jump: 'Salta sopra', steer: 'Scansa', grab: 'Prendi' },
  melt: 'L’isola è calda: tanta acqua di disgelo!',
  start: 'Via, cani!',
  go: 'Vai!',
  jump: 'Salta',
  bump: ['Ahi, un sasso!', 'Bum!', 'Ops!', 'Attento!'],
  splash: 'Splash! Acqua di disgelo.',
  fish: 'Gnam! Extra veloce!',
  things: { rock: 'Sasso', stump: 'Tronco', melt: 'Acqua di disgelo', tree: 'Albero', ice: 'Blocco di ghiaccio', fox: 'Volpe polare', deer: 'Renna', fish: 'Pesce' },
  result: {
    title: 'Sei arrivato all’accampamento!',
    time: 'Tempo: {t} secondi',
    best: 'Il tuo tempo migliore: {t} secondi',
    newBest: 'La tua corsa più veloce di sempre!',
    fish: 'Pesci: {n}',
    bumps: 'Urti: {n} volte',
    noBumps: 'Non hai urtato niente!',
    olaf: [
      'In Groenlandia i cacciatori vanno con le slitte trainate dai cani sul ghiaccio del mare. Ma ogni anno il ghiaccio resta meno tempo, perché la Terra si sta scaldando.',
      'Una motoslitta va a benzina. I miei cani vanno a pesce e a carezze sulla testa!',
      'Più l’isola è fredda, meno acqua di disgelo c’è sul sentiero. Quindi il tuo lavoro aiuta anche i miei cani.',
    ],
    again: 'Ancora',
    done: 'Scendi',
  },
};
