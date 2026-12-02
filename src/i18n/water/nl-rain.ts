import type { RainText } from '../../world/water/rainText';

// Dutch (the source): catch the rain: the gutter run, rain barrels, the sedum roof, watering from what you saved.
// Short sentences: a child of six should be able to read them. Keep nl-rain.ts and en-rain.ts in step.

const text: RainText = {
  job: {
    title: 'Vang de regen op',
    intro: ['De regen van de daken loopt zo de put in. Weg is hij! Zonde.', 'Vang hem op in tonnen. Dan heb je water voor droge dagen.', 'Bij drie huizen eindigt de regenpijp boven een putje. Begin daar!'],
    done: ['Het regende niet, en toch kregen de tuinen water. Uit jouw tonnen!', 'Regen bewaren voor droge dagen: dat is slim.', 'Een ton is wel een keer leeg. Wees dus zuinig met water.'],
    steps: [
      'Leg bij drie huizen de goot naar de regenton ({n} van {of})',
      'Leg sedummatten op het dak van de fietsenstalling ({n} van {of})',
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
    barrelIn: 'De ton staat er! Daar komt de regen. Kijk maar hoe hij volloopt.',
    matTaken: 'Een mat vol sedum: plantjes die op een dak kunnen groeien. Breng hem naar de fietsenstalling.',
    needMat: 'Haal eerst een sedummat. De stapel ligt langs het pad naar de duinen.',
    roofMore: 'Uitgerold! Nog {n}.',
    roofDone: 'Het dak is groen! Daar komt de regen. Het dak drinkt hem op, net als een spons.',
    rainComes: 'Daar komt de regen. Kijk maar: de tonnen lopen vol!',
    dryComes: 'De tonnen zijn vol. En nu? Het wordt heet en droog. Kijk naar de tuinen!',
    thirsty: 'De tuinen zijn kurkdroog! Vul de gieter bij een regenton.',
    filled: 'De gieter is vol. Breng het water naar een droge tuin.',
    needCan: 'Vul eerst de gieter bij een regenton.',
    empty: 'Deze ton is leeg. Kijk bij een andere ton.',
    allEmpty: 'Alle tonnen zijn leeg. Wacht op de regen: dan lopen ze weer vol.',
    wateredMore: 'De tuin drinkt! Nog {n}.',
    wateredAll: 'Alle tuinen hebben water. Dankzij de regen die jij bewaarde!',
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
