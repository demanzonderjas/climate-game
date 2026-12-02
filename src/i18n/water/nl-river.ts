import type { RiverText } from '../../world/water/riverText';

// Dutch (the source): room for the river: the sand table, the side channel, the sheep to the mound, the inlet.
// Short sentences: a child of six should be able to read them. Keep nl-river.ts and en-river.ts in step.

const text: RiverText = {
  job: {
    title: 'Geef de rivier de ruimte',
    intro: [
      'Een hogere dijk is niet altijd het beste.',
      'Geef het water ruimte. Dan blijft de rivier lager.',
      'Hoe dat werkt? Kijk bij de zandtafel, onder aan de dijk.',
    ],
    done: [
      'De rivier heeft ruimte!',
      'Het hoge water stroomt nu breed uit: door de geul en over het gras.',
      'Zo blijft de rivier bij het dorp lager.',
    ],
    steps: ['Test drie rivieren aan de zandtafel', 'Graaf de geul: {n} van {of}', 'Breng de schapen naar de terp', 'Zet de inlaat open'],
    labels: ['Test', 'Graaf', 'Kom mee', 'Zet open'],
  },
  labels: {
    table: 'Zandtafel',
    spade: 'Pak de schep',
    back: 'Zet terug',
    dig: 'Graaf',
    come: 'Kom mee',
    pet: 'Aai',
    inlet: 'Zet open',
    test: 'Hoog water',
  },
  hints: {
    tableFirst: 'Ga eerst naar de zandtafel. Daar zie je wat het beste werkt.',
    toSpade: 'Nu in het echt! Pak de schep bij de rivier en graaf een geul.',
    needSpade: 'Hier heb je de schep voor nodig. De pijl wijst waar hij is.',
    gotSpade: 'Graaf tussen de paaltjes. Acht stukken, van de rivier tot de rivier.',
    sod: 'Het gras is eraf. Graaf nog een keer, dan is dit stuk diep genoeg.',
    dug: 'Gegraven: {n} van {of} stukken. Ga zo door!',
    allDug: 'De geul is af! Breng nu de schapen naar de terp. Straks staat hier water.',
    allDugGate: 'De geul is af! Nu kan de inlaat open.',
    follow: 'De schapen lopen met je mee. Breng ze naar de terp. De pijl wijst de weg.',
    stay: 'De schapen blijven in het gras bij de rivier. Loop terug, dan komen ze weer mee.',
    onMound: 'De schapen staan op de terp. Daar blijven ze droog als de rivier hoog is.',
    wetSheep: 'De schapen krijgen natte poten! Op de terp is het droog.',
    digFirst: 'De geul is nog niet af. Graaf eerst alle acht stukken.',
    sheepFirst: 'Wacht! Eerst de schapen naar de terp. Straks staat hier water.',
    opened: 'De inlaat is open! Daar komt het hoge water. Kijk maar!',
    test: 'Daar komt het hoge water. Kijk maar wat de geul doet!',
    wadeChannel: 'Er staat water in de geul. Dat hoort zo: hier heeft de rivier ruimte.',
  },
  table: {
    title: 'De zandtafel',
    back: 'Terug',
    names: { narrow: 'Smal, met hoge dijken', plain: 'Breed', channel: 'Breed, met een geul' },
    seen: {
      narrow: 'Het water kan nergens heen. Het klimt tot boven aan de dijk... en loopt erover!',
      plain: 'Het water loopt breed uit over het land naast de rivier. Het blijft veel lager.',
      channel: 'Het water heeft ook nog een extra geul. Kijk hoe laag het blijft!',
    },
    guess: 'Drie rivieren van zand. Straks komt er heel veel water. Bij welke blijft het dorp het droogst? Zet je vlag erbij.',
    guessed: 'Jij denkt: {name}. Zou het kloppen? We gaan het testen!',
    test: 'Testen',
    pour: 'Sleep de gieter naar een rivier. Elke rivier krijgt even veel water.',
    pouring: 'Daar komt het water...',
    high: 'Nat: {n}',
    ask: 'Kijk naar de meetpalen bij de dorpen. Bij welke rivier bleef het water het laagst?',
    wrong: 'Kijk nog eens goed. Tel de natte strepen op de meetpaal.',
    show: 'Kijk, deze is het: hier zijn maar {n} strepen nat.',
    rightGuess: 'Ja! Je had het goed voorspeld. De rivier met de geul houdt het dorp het droogst.',
    otherGuess: 'Ja! Jij dacht eerst: {name}. Nu weet je het zeker: de geul werkt het best. Daar is een proef voor!',
    next: 'Verder',
    why: 'Hoge dijken persen de rivier smal. Dan moet het water omhoog. Geef je het ruimte, dan blijft het laag. En met een geul nog lager.',
    done: 'Klaar',
    flag: 'Jouw vlag',
    can: 'De gieter',
  },
};

export default text;
