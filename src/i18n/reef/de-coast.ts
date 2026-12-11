import type { JobText } from '../../world/isles/types';
import type { CoastText } from '../../world/reef/coast';

// The texts of job kust (German; Dutch is the source: nl-coast.ts).

export const jobs: Record<string, JobText> = {
  kust: {
    title: 'Mangroven und Seegras',
    intro: [
      'Die Küste ist kahl: Es gibt keine Mangroven und kein Seegras mehr.',
      'Nimm junge [[mangrove-bak]] Mangroven aus der Kiste. Pflanze sie bei Ebbe.',
    ],
    done: ['Die Küste ist wieder grün, über und unter Wasser!', 'Sie brechen die Wellen und halten Kohlenstoff im Schlamm fest.'],
    steps: ['Pflanze [[mangrove-bak]] Mangroven am Bach entlang ({n}/{of})', 'Pflanze Seegras in der Lagune', 'Finde die jungen Fische zwischen den Wurzeln', 'Grab etwas Schlamm aus'],
    labels: ['Pflanzen', 'Tauchen', 'Ansehen', 'Graben'],
  },
};

export const text: CoastText = {
  labels: {
    tray: 'Junge Mangroven',
    plant: 'Pflanzen',
    bank: 'Kahles Ufer',
    dive: 'Am Seegras tauchen',
    roots: 'Zwischen die Wurzeln schauen',
    spade: 'Spaten',
    dig: 'Graben',
  },
  hints: {
    tray: 'Pflanze sie bei Ebbe am Bach entlang.',
    needTray: 'Hol eine [[mangrove-bak]] Schale Mangroven aus der Kiste.',
    waitLow: 'Das Wasser steht hoch. Warte auf Ebbe.',
    waitHigh: 'Warte, bis das Wasser zurückkommt.',
    growing: 'Die Mangroven wachsen noch. Schau bald wieder nach!',
    planted: 'Gut gepflanzt! Noch {n}.',
    banksDone: 'Der Bach ist grün! Jetzt das Seegras.',
    meadowDone: 'Das Seegras ist zurück, und das Seepferdchen auch!',
    fishDone: 'Die Wurzeln sind eine Kinderstube für Fische!',
    spade: 'Grab bei Ebbe im Schlamm.',
    mudDone: 'Der Schlamm hält Kohlenstoff sehr, sehr lange fest!',
    toMeadow: 'Schwimm zur [[duikboei]] Boje am Seegras und tauche.',
    toRoots: 'Schau bei Flut zwischen die Wurzeln.',
  },
  plant: {
    title: 'Mangroven pflanzen',
    back: 'Fertig',
    how: 'Zieh die jungen Mangroven auf die Ufer. Auf beide Seiten!',
    dry: 'Zu trocken! Das Meer kommt nie bis hierher. Die Wurzeln brauchen Salzwasser.',
    deep: 'Zu tief! Im Wasser wird die kleine Pflanze weggespült.',
    full: 'Diese Seite hat genug. Pflanze den Rest auf der anderen Seite.',
    close: 'Zu nah an einer anderen kleinen Pflanze. Gib ihr etwas Platz.',
    good: 'Gut, im nassen Schlamm! Noch {n}.',
    tide: 'Alle sind drin! Schau, das Wasser kommt zurück.',
    why: 'Bei Flut stehen die Mangroven im Meer. Ihre Wurzeln halten den Schlamm fest und brechen die Wellen.',
  },
  meadow: {
    say: 'Hier war früher eine Wiese aus Seegras. Zieh die kleinen Pflanzen auf die Stellen im Sand.',
    where: 'Setz die kleine Pflanze auf eine Stelle im Sand.',
    good: 'Gepflanzt! Seegras hält den Sand fest.',
    done: 'Das Seegras ist zurück! Schau, da kommt das Seepferdchen. Es hält sich am Gras fest.',
  },
  roots: {
    title: 'Zwischen den Wurzeln',
    back: 'Fertig',
    how: 'Junge Fische verstecken sich zwischen den Wurzeln. Tippe jeden Fisch an, den du siehst!',
    found: 'Gefunden! {n} von {of}.',
    shark: 'Ein junger Hai! Auch Haie wachsen zwischen den Wurzeln auf.',
    done: 'Alle Fische gefunden! Große Fische passen nicht zwischen die Wurzeln. So sind die Kleinen sicher, bis sie groß genug für das Riff sind.',
  },
  mud: {
    title: 'Alter Schlamm',
    back: 'Fertig',
    how: 'Im Schlamm liegen alte Blätter. Wie alt ist jede Schicht? Zieh die Zeit zur richtigen Schicht.',
    wrong: 'Schau nochmal: Je tiefer, desto älter.',
    right: 'Gut gemacht!',
    ages: ['Von diesem Jahr', 'Aus der Zeit, als Opa klein war', 'Hunderte Jahre alt', 'Tausende Jahre alt'],
    agesYoung: ['Neu', 'Alt', 'Sehr, sehr alt'],
    done: 'An Land verrottet ein Blatt in einem Jahr. Aber der nasse Schlamm hält alte Blätter und den Kohlenstoff darin sehr, sehr lange fest.',
  },
};
