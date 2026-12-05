import type { RiverText } from '../../world/water/riverText';

// Dutch (the source): room for the river: the sand table, the side channel, the sheep to the mound, the inlet.
// Short sentences: a child of six should be able to read them. Keep nl-river.ts and en-river.ts in step.

const text: RiverText = {
  job: {
    title: 'Geef de rivier de ruimte',
    intro: ['Geef het water ruimte. Dan blijft de rivier lager.', 'Kijk eerst bij de [[zandtafel]] zandtafel, onder aan de dijk.'],
    done: ['De rivier heeft ruimte!', 'Het water stroomt breed uit. Zo blijft het bij het dorp lager.'],
    steps: ['Test drie rivieren aan de [[zandtafel]] zandtafel', 'Graaf de geul: {n} van {of}', 'Breng de [[schaap]] schapen naar de terp', 'Zet de [[inlaat]] inlaat open'],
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
    tableFirst: 'Ga eerst naar de [[zandtafel]] zandtafel.',
    toSpade: 'Pak de [[graafschep]] schep bij de rivier.',
    needSpade: 'Pak eerst de [[graafschep]] schep. Volg de pijl.',
    gotSpade: 'Graaf tussen de paaltjes.',
    sod: 'Nog een keer graven!',
    dug: 'Gegraven: {n} van {of}!',
    allDug: 'De geul is af! Breng de [[schaap]] schapen naar de terp.',
    allDugGate: 'De geul is af! Nu kan de inlaat open.',
    follow: 'Breng de [[schaap]] schapen naar de terp. Volg de pijl.',
    stay: 'Loop terug, dan komen de schapen weer mee.',
    onMound: 'De schapen staan droog op de terp.',
    wetSheep: 'Natte poten! Breng de [[schaap]] schapen naar de terp.',
    digFirst: 'Graaf eerst alle acht stukken.',
    sheepFirst: 'Wacht! Eerst de schapen naar de terp.',
    opened: 'De inlaat is open! Kijk, daar komt het water!',
    test: 'Daar komt het hoge water. Kijk naar de geul!',
    wadeChannel: 'Water in de geul: hier heeft de rivier ruimte.',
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
