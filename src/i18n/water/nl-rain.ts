import type { RainText } from '../../world/water/rainText';

// Dutch (the source): catch the rain: the gutter run, rain barrels, the sedum roof, watering from what you saved.
// Short sentences: a child of six should be able to read them. Keep nl-rain.ts and en-rain.ts in step.

const text: RainText = {
  job: {
    title: 'Vang de regen op',
    intro: ['Regen van de daken loopt zo de put in. Zonde!', 'Vang hem op in [[regenton]] tonnen, bij drie huizen.'],
    done: ['De tuinen kregen water uit jouw tonnen!', 'Regen bewaren voor droge dagen is slim.'],
    steps: [
      'Leg bij drie huizen de goot naar de [[regenton]] regenton ({n} van {of})',
      'Leg [[sedummat]] sedummatten op het dak van de fietsenstalling ({n} van {of})',
      'Laat de regen de tonnen vullen',
      'Geef de droge tuinen water uit je tonnen ({n} van {of})',
    ],
    labels: ['Leg de goot', 'Leg op het dak', 'Kijk', 'Geef water'],
  },
  labels: {
    gutter: 'Leg de goot',
    gutterAgain: 'Bekijk de goot',
    mat: 'Pak een mat',
    roof: 'Leg op het dak',
    fill: 'Vul de gieter',
    water: 'Geef water',
  },
  hints: {
    barrelIn: 'De ton staat! Kijk hoe hij volloopt.',
    matTaken: 'Breng de [[sedummat]] sedummat naar de fietsenstalling.',
    needMat: 'Haal een [[sedummat]] sedummat bij de stapel.',
    roofMore: 'Uitgerold! Nog {n}.',
    roofDone: 'Het dak is groen! Het drinkt de regen op.',
    rainComes: 'Daar komt de regen. De tonnen lopen vol!',
    dryComes: 'Nu wordt het heet en droog. Kijk naar de tuinen!',
    thirsty: 'De tuinen zijn droog! Vul de [[watering-can]] gieter bij een ton.',
    filled: 'Breng het water naar een droge tuin.',
    needCan: 'Vul eerst de [[watering-can]] gieter bij een ton.',
    empty: 'Deze ton is leeg. Probeer een andere.',
    allEmpty: 'Alle tonnen zijn leeg. Wacht op regen.',
    wateredMore: 'De tuin drinkt! Nog {n}.',
    wateredAll: 'Alle tuinen hebben water. Dankzij jouw regen!',
  },
  gutter: {
    title: 'De gotenbaan',
    back: 'Terug',
    intro: [
      'Het regenwater valt zo de put in. Sleep goten naar de muur. Het water moet in de ton. En wat te veel is, moet naar de tuin!',
      'Hier staat de ton ver weg. Je hebt meer goten nodig. Let op: water loopt alleen naar beneden.',
      'Het afdakje stuurt het water de verkeerde kant op. Breng het met goten naar de ton. En daarna naar de tuin!',
    ],
    test: 'Laat het regenen',
    build: 'Bouw verder',
    done: 'Klaar',
    running: 'Daar komt de regen. Kijk waar het water heen loopt!',
    drain: 'Kijk: het water valt zo de put in en is weg. Hang goten op en vang het op!',
    street: 'Plons! Het water valt op de straat. Het moet in de ton. Kijk waar het van de goot af valt.',
    past: 'De tuin krijgt water, maar de ton blijft leeg. Zo heb je niets voor droge dagen.',
    spill: 'De ton is vol en loopt over, zo de straat op. Leid dat water met een goot naar de tuin.',
    right: 'Gelukt! Het water loopt in de ton. En wat te veel is, drinkt de tuin op.',
    way: 'Kijk, de gele plekken wijzen de weg. Daar passen de goten.',
    noFit: 'Daar kan deze goot niet hangen. Zoek een vrije plek op de muur.',
    barrel: 'ton',
    garden: 'tuin',
    tray: 'Goten',
  },
};

export default text;
