import type { JobText } from '../../world/isles/types';
import type { ClearText } from '../../world/reef/clear';

// The texts of job water (German; Dutch is the source: nl-clear.ts).

export const jobs: Record<string, JobText> = {
  water: {
    title: 'Sauberes Wasser für das Riff',
    intro: ['Schmutziges Wasser aus dem Dorf färbt die Lagune grün.', 'Mach zuerst einen Test in Lanis Labor.'],
    done: ['Dein Filter macht das Wasser sauber. Die Lagune wird klar!', 'Sauberes Wasser hält das Riff stark.'],
    steps: ['Mach den Filtertest in Lanis Labor', 'Grab eine Grube am Bach', 'Füll [[emmer-grind]] Kies und [[emmer-zand]] Sand ein ({n}/{of})', 'Pflanze das [[riet]] Schilf ({n}/{of})', 'Leite das [[pijpstuk]] Rohr durch den Filter'],
    labels: ['Test', 'Graben', 'Füllen', 'Pflanzen', 'Rohr'],
  },
};

export const text: ClearText = {
  labels: {
    test: 'Filtertest',
    spade: 'Spaten',
    dig: 'Graben',
    gravel: 'Kies',
    sand: 'Sand',
    pour: 'Einkippen',
    reed: 'Schilf',
    plant: 'Pflanzen',
    pipe: 'Rohr',
    fit: 'Einsetzen',
  },
  hints: {
    spade: 'Grab eine Grube im Feld!',
    needSpade: 'Dafür brauchst du den [[graafschep]] Spaten.',
    digMore: 'Gut! Grab noch ein paar Mal.',
    dug: 'Die Grube ist fertig!',
    gravelFirst: 'Erst den [[emmer-grind]] Kies, dann den [[emmer-zand]] Sand.',
    gravelIn: 'Kies hält groben Schmutz auf. Jetzt den [[emmer-zand]] Sand!',
    sandFirst: 'Hol erst den [[emmer-zand]] Eimer Sand.',
    sandIn: 'Sand hält feinen Schmutz auf. Jetzt das [[riet]] Schilf!',
    reedFirst: 'Füll erst [[emmer-grind]] Kies und [[emmer-zand]] Sand in die Grube.',
    planted: 'Das Schilf ist drin! Noch {n}.',
    allPlanted: 'Der Filter ist fertig! Leite das [[pijpstuk]] Rohr hindurch.',
    pipeFirst: 'Heb erst das [[pijpstuk]] Rohr am Feld auf.',
    pipeOn: 'Bring das Rohr zum [[regenput]] Abfluss am Bach.',
    clearing: 'Das Wasser läuft durch den Filter. Schau, die Lagune wird klar!',
    clearNow: 'Die Lagune ist klar! Die Algen sind weg.',
    toField: 'Bau jetzt einen Filter im Feld am Bach.',
    testFirst: 'Mach erst den Filtertest mit Lani.',
    putDown: 'Leg den [[graafschep]] Spaten für den Kies hin.',
  },
  test: {
    title: 'Der Filtertest',
    back: 'Fertig',
    guess: 'Vier Trichter: Kies, Sand, Schilf und nichts. Welcher macht das Wasser am saubersten? Tippe auf deinen Tipp!',
    guessed: 'Du meinst: {what}. Lass es uns testen!',
    pour: 'Zieh die Kanne mit schmutzigem Wasser zu einem Trichter.',
    pouring: 'Gut gemacht! Gieß auch in die anderen Trichter.',
    pick: 'Welches Glas ist am klarsten? Tippe darauf.',
    order: 'Tippe die Gläser an, von klar bis schmutzig.',
    orderNext: 'Gut! Und welches kommt als Nächstes?',
    right: 'Ja! Sand macht das Wasser am klarsten.',
    wrong: 'Schau nochmal genau hin. Welches Wasser ist am klarsten?',
    guessRight: 'Dein Tipp war richtig!',
    guessWrong: 'Du dachtest: {what}. Gut, dass wir es getestet haben!',
    why: 'Kies hält große Stücke auf. Sand hält auch den feinen Schmutz auf. Und Schilf frisst mit den Wurzeln Schmutz, den man nicht sieht. Dieser Schmutz ist Futter für Algen. Zusammen wirken sie am besten!',
    build: 'Filter bauen',
    names: { gravel: 'Kies', sand: 'Sand', reed: 'Schilf', none: 'nichts' },
  },
};
