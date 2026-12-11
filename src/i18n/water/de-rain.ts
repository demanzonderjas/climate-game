import type { RainText } from '../../world/water/rainText';

// German: catch the rain: the gutter run, rain barrels, the sedum roof, watering from what you saved.
// Short sentences: a child of six should be able to read them. Keep nl-rain.ts and de-rain.ts in step.

const text: RainText = {
  job: {
    title: 'Fang den Regen auf',
    intro: ['Der Regen von den Dächern läuft direkt in den Abfluss. Was für eine Verschwendung!', 'Fang ihn bei drei Häusern in [[regenton]] Tonnen auf.'],
    done: ['Die Gärten haben Wasser aus deinen Tonnen bekommen!', 'Regen für trockene Tage aufzusparen ist schlau.'],
    steps: [
      'Leg bei drei Häusern die Dachrinne zur [[regenton]] Regentonne ({n} von {of})',
      'Leg [[sedummat]] Fetthennen-Matten auf das Dach des Fahrradschuppens ({n} von {of})',
      'Lass den Regen die Tonnen füllen',
      'Gieß die trockenen Gärten mit Wasser aus deinen Tonnen ({n} von {of})',
    ],
    labels: ['Rinne legen', 'Aufs Dach legen', 'Ansehen', 'Gießen'],
  },
  labels: {
    gutter: 'Rinne legen',
    gutterAgain: 'Rinne ansehen',
    mat: 'Eine Matte nehmen',
    roof: 'Aufs Dach legen',
    fill: 'Kanne füllen',
    water: 'Gießen',
  },
  hints: {
    barrelIn: 'Die Tonne steht! Schau, wie sie sich füllt.',
    matTaken: 'Bring die [[sedummat]] Fetthennen-Matte zum Fahrradschuppen.',
    needMat: 'Hol eine [[sedummat]] Fetthennen-Matte vom Stapel.',
    roofMore: 'Ausgerollt! Noch {n}.',
    roofDone: 'Das Dach ist grün! Es trinkt den Regen auf.',
    rainComes: 'Da kommt der Regen. Die Tonnen füllen sich!',
    dryComes: 'Jetzt wird es heiß und trocken. Schau auf die Gärten!',
    thirsty: 'Die Gärten sind trocken! Füll die [[watering-can]] Gießkanne an einer Tonne.',
    filled: 'Bring das Wasser zu einem trockenen Garten.',
    needCan: 'Füll erst die [[watering-can]] Gießkanne an einer Tonne.',
    empty: 'Diese Tonne ist leer. Probier eine andere.',
    allEmpty: 'Alle Tonnen sind leer. Warte auf Regen.',
    wateredMore: 'Der Garten trinkt! Noch {n}.',
    wateredAll: 'Alle Gärten haben Wasser. Dank deines Regens!',
  },
  gutter: {
    title: 'Der Rinnenlauf',
    back: 'Zurück',
    intro: [
      'Das Regenwasser fällt direkt in den Abfluss. Zieh Rinnen an die Wand. Das Wasser muss in die Tonne. Und was zu viel ist, muss in den Garten!',
      'Hier ist die Tonne weit weg. Du brauchst mehr Rinnen. Achtung: Wasser läuft nur bergab.',
      'Das kleine Dach schickt das Wasser in die falsche Richtung. Bring es mit Rinnen zur Tonne. Und dann weiter in den Garten!',
    ],
    test: 'Es regnen lassen',
    build: 'Weiterbauen',
    done: 'Fertig',
    running: 'Da kommt der Regen. Schau, wohin das Wasser fließt!',
    drain: 'Schau: Das Wasser fällt direkt in den Abfluss und ist weg. Häng Rinnen auf und fang es auf!',
    street: 'Platsch! Das Wasser fällt auf die Straße. Es muss in die Tonne. Schau, wo es von der Rinne tropft.',
    past: 'Der Garten bekommt Wasser, aber die Tonne bleibt leer. So hast du nichts für trockene Tage.',
    spill: 'Die Tonne ist voll und läuft über, auf die Straße. Leite dieses Wasser mit einer Rinne in den Garten.',
    right: 'Geschafft! Das Wasser läuft in die Tonne. Und was zu viel ist, trinkt der Garten.',
    way: 'Schau, die gelben Stellen zeigen den Weg. Dort passen die Rinnen hin.',
    noFit: 'Diese Rinne kann dort nicht hängen. Such einen freien Platz an der Wand.',
    barrel: 'Tonne',
    garden: 'Garten',
    tray: 'Rinnen',
  },
};

export default text;
