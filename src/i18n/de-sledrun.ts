// The dog sled ride along IJseiland's sled trail (src/world/SledRun.tsx). Dutch (nl-sledrun.ts) is the source.

import type { SledRunText } from './nl-sledrun';

export const sledrun: SledRunText = {
  title: 'Die Schlittenbahn',
  back: 'Zurück',
  story: 'Olaf: „Meine Hunde laufen ohne Benzin. Auf zum Lager!“',
  groups: { jump: 'Drüberspringen', steer: 'Ausweichen', grab: 'Schnappen' },
  melt: 'Die Insel ist warm: viel Schmelzwasser!',
  start: 'Los, Hunde!',
  go: 'Los!',
  jump: 'Springen',
  bump: ['Aua, ein Stein!', 'Bums!', 'Hoppla!', 'Pass auf!'],
  splash: 'Platsch! Schmelzwasser.',
  fish: 'Mmh! Extra schnell!',
  things: { rock: 'Stein', stump: 'Baumstumpf', melt: 'Schmelzwasser', tree: 'Baum', ice: 'Eisblock', fox: 'Polarfuchs', deer: 'Rentier', fish: 'Fisch' },
  result: {
    title: 'Du bist im Lager!',
    time: 'Zeit: {t} Sekunden',
    best: 'Deine beste Zeit: {t} Sekunden',
    newBest: 'Deine schnellste Fahrt bisher!',
    fish: 'Fische: {n}',
    bumps: 'Angestoßen: {n} Mal',
    noBumps: 'Du bist gegen nichts gestoßen!',
    olaf: [
      'In Grönland fahren Jäger mit Hundeschlitten über das Meereis. Aber das Eis bleibt jedes Jahr kürzer, weil die Erde wärmer wird.',
      'Ein Schneemobil fährt mit Benzin. Meine Hunde laufen mit Fisch und Streicheln!',
      'Je kälter die Insel, desto weniger Schmelzwasser auf der Bahn. Deine Arbeit hilft also auch meinen Hunden.',
    ],
    again: 'Nochmal',
    done: 'Absteigen',
  },
};
