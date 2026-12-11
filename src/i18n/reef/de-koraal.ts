import type { IsleText, JobText } from '../../world/isles/types';
import type { ReefText } from '../../world/reef/types';
import * as Plastic from './de-plastic';
import * as Clear from './de-clear';
import * as Warm from './de-warm';
import * as Coast from './de-coast';
import * as Turtle from './de-turtle';
import * as Jelly from './de-jelly';
import * as Ending from './de-ending';

// The Coral Sea as it is being rebuilt (docs/koraalzee-plan.md). Dutch is the source: nl-koraal.ts.

export const intro: IsleText['intro'] = [
  'Willkommen im Korallenmeer, {name}!',
  'Unter Wasser liegt ein Korallenriff. Dort leben ganz, ganz viele Fische.',
  'Aber das Meer ist krank. Plastik schwimmt darin, und alte Netze.',
  'Und das Wasser ist zu warm. Davon werden die Korallen weiß.',
  'Schmutz und Wärme: zwei Dinge. Wir packen beide an!',
];

export const finish: IsleText['finish'] = {
  title: 'Jede Insel ist wieder gesund!',
  body: 'Das Riff lebt wieder, und jede Insel ist gesund. Zusammen mit allen hast du der Erde geholfen, {name}. Danke, Klimaheld!',
};

export const jobs: Record<string, JobText> = {
  snorkel: {
    title: 'Schnorcheln am Riff',
    intro: ['Kai hat Taucherausrüstung für dich. Sie hängt am [[duikrek]] Gestell.', 'Dann kannst du am Riff schwimmen und tauchen!'],
    done: ['Du hast die Tiere am Riff gezählt!', 'Koralle ist ein Tier. Weiße Koralle ist krank.'],
    steps: ['Nimm deine Taucherausrüstung vom [[duikrek]] Gestell', 'Tauche an den [[duikboei]] Bojen des Schnorchelpfads ({n}/{of})', 'Zähle die Tiere am Riffrand'],
    labels: ['Nehmen', 'Tauchen', 'Zählen'],
  },
  netten: {
    title: 'Weg mit den alten Netzen',
    intro: ['Alte Fischernetze treiben herum. Tiere verfangen sich darin!', 'Hol die [[netschaar]] Netzschere von Kais Gestell.'],
    done: ['Alle Tiere sind frei und die Netze sind aus dem Meer!', 'Ein verlorenes Netz fängt immer weiter.'],
    steps: ['Hol die [[netschaar]] Netzschere vom Gestell', 'Schneide die Tiere frei ({n}/{of})', 'Zieh die Netze mit dem [[kano]] Kanu zum Hafen ({n}/{of})'],
    labels: ['Nehmen', 'Schneiden', 'Wiegen'],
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
    gear: 'Taucherausrüstung',
    board: 'Einsteigen',
    out: 'Aussteigen',
    jumpIn: 'Hineinspringen',
    dive: 'Tauchen',
    scissors: 'Netzschere',
    cut: 'Freischneiden',
    hook: 'Einhaken',
    weigh: 'Wiegen',
  },
  hints: {
    gearOn: 'Maske auf! Geh in die Lagune.',
    noShore: 'Paddle ans Ufer, um auszusteigen.',
    trailLeft: 'Gefunden! Noch {n} Bojen.',
    trailDone: 'Geschafft! Tauche jetzt an der [[duikboei]] Boje am Riffrand.',
    firstCount: 'Lani schreibt deine Zählung auf.',
    scissors: 'Schneide die Tiere frei!',
    needScissors: 'Hol die [[netschaar]] Netzschere von Kais Gestell.',
    hooked: 'Paddle zum Hafen!',
    harbourCloser: 'Paddle näher an den Steg.',
    netsLeft: 'Gewogen! Noch {n} Netze.',
    netsDone: 'Alle Netze sind aus dem Wasser!',
    animalsLeft: 'Frei! Noch {n}.',
    animalsDone: 'Alle Tiere sind frei!',
    deepNet: 'Hier hat sich ein Tier verfangen. Tauche und schneide es frei!',
    toCanoe: 'Hol die Netze mit dem [[kano]] Kanu.',
    netHeavy: 'Zu schwer! Zieh es mit dem [[kano]] Kanu.',
  },
  dive: {
    up: 'Auftauchen',
    air: 'Luft',
    airOut: 'Deine Luft ist fast weg! Tauch auf.',
    find: 'Hier versteckt sich ein Tier. Schwimm herum und finde es!',
    count: 'Zähle alle Tiere. Tippe jedes Tier einmal an.',
    nets: 'Hier hat sich ein Tier in einem Netz verfangen. Schwimm hin und tippe es an.',
    look: 'Schau dich am Riff um.',
    closer: 'Schwimm erst ein Stück näher.',
    noScissors: 'Du hast die Netzschere nicht dabei. Sie hängt an Kais Gestell.',
    next: 'Gefunden! Tauch auf und schwimm zur nächsten Boje.',
    onward: 'Weiter',
    slate: 'Lanis Schiefertafel',
    counted: 'Fertig! Du hast {n} Tiere gezählt. Auf nach oben.',
    freed: 'Frei! Schwimm wieder nach oben.',
    how: 'Halte deinen Finger dorthin, wo du hinschwimmen willst.',
  },
  cut: {
    title: 'Das Netz zerschneiden',
    back: 'Zurück',
    how: 'Zieh die Schere zum Netz und lass los, um zu schneiden. Sie kann nur {k} Mal schneiden!',
    left: 'Übrige Fäden: {n}. Übrige Schnitte: {k}.',
    blunt: 'Oje, die Schere ist stumpf! Tipp: Wo sich zwei Fäden kreuzen, schneidest du beide auf einmal.',
    again: 'Nochmal versuchen',
    free: 'Frei!',
    why: 'Dieses Netz war verloren. Es hat immer weiter Tiere gefangen, auch ohne Fischer.',
    done: 'Fertig',
  },
  scale: {
    title: 'Die Hafenwaage',
    back: 'Fertig',
    read: 'Wie viele Kilo wiegt dieses Netz? Schau, wo der rote Zeiger steht.',
    wrong: 'Schau nochmal genau hin. Jeder Strich ist ein Kilo.',
    right: 'Ja! {n} Kilo.',
    sum: 'Wie viel haben die drei Netze zusammen gewogen? {a} + {b} + {c}',
    sumWrong: 'Noch nicht. Rechne {a} + {b} + {c} langsam.',
    sumRight: 'Gut gemacht! {n} Kilo Netz, aus nur einer Lagune.',
    more: 'Hol das nächste Netz.',
    done: 'All das Netz fängt nichts mehr.',
    kg: 'Kilo',
  },
  creatures: {
    clownvis: { name: 'Clownfisch', fact: 'Ein Clownfisch lebt in einer Anemone. Die Anemone brennt, aber nicht den Clownfisch!' },
    papegaaivis: { name: 'Papageienfisch', fact: 'Ein Papageienfisch knabbert Algen von der Koralle. Was er ausscheidet, wird zu weißem Sand!' },
    zeepaardje: { name: 'Seepferdchen', fact: 'Bei Seepferdchen trägt der Vater die Eier, in einer Tasche am Bauch.' },
    rog: { name: 'Adlerrochen', fact: 'Ein Rochen schwimmt, als würde er fliegen. Er sucht im Sand nach Muscheln.' },
    octopus: { name: 'Krake', fact: 'Eine Krake hat acht Arme und kann die Farbe wechseln. So versteckt sie sich.' },
  },
  plastic: Plastic.text,
  clear: Clear.text,
  warm: Warm.text,
  coast: Coast.text,
  turtle: Turtle.text,
  jelly: Jelly.text,
  ending: Ending.text,
};
