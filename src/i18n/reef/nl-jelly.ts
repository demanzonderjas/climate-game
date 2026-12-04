import type { JobText } from '../../world/isles/types';
import type { JellyText } from '../../world/reef/jelly';

// De teksten van job kwal en het spel "Kwal of zak?" (Dutch is the source; English in en-jelly.ts).

export const jobs: Record<string, JobText> = {
  kwal: {
    title: 'Kwal of zak?',
    intro: ['Een schildpad eet kwallen. Maar een plastic zak lijkt op een kwal!', 'Ga naar de paal op het schildpaddenstrand. Zwem als schildpad door de zee.'],
    done: ['Je hebt het eerste stuk gezwommen!', 'Echte schildpadden denken soms dat een zak een kwal is. Dan eten ze plastic, en worden ze ziek.', 'Het spel blijft open. Zwem nog eens, of probeer een moeilijker stuk!'],
    steps: ['Zwem het eerste stuk als schildpad'],
    labels: ['Zwem'],
  },
};

export const text: JellyText = {
  title: 'Kwal of zak?',
  how: 'Jij bent een schildpad. Eet de kwallen. Laat het plastic liggen!',
  steer: 'Houd je vinger waar je heen wilt zwemmen.',
  fact: 'Echt waar: zeeschildpadden denken soms dat een plastic zak een kwal is.',
  stretches: ['Langs de kust', 'Open zee', 'De stroming'],
  news: ['Kwallen en zakken.', 'Nu ook doppen van flessen!', 'Nu ook netten. En het gaat snel!'],
  plastic: ['Er drijft heel veel plastic in zee.', 'Er drijft veel plastic in zee.', 'Er drijft minder plastic in zee.', 'Er drijft bijna geen plastic meer in zee.'],
  cleaner: 'Hoe minder plastic er van het land komt, hoe makkelijker het zwemmen.',
  again: 'Nog een keer',
  next: 'Verder: {name}',
  back: 'Terug naar het strand',
  eaten: 'Kwallen gegeten',
  breaths: 'Adem',
  yum: ['Lekker!', 'Wat een smulpaap!', 'Mmm, kwallen!', 'Goed gekeken!'],
  bag: 'Bah! Dat was een plastic zak. Die kan een schildpad niet eten.',
  cap: 'Au! Een dop van een fles. Plastic is geen eten.',
  net: 'Oei, een oud net! Je zit even vast.',
  tips: [
    'Kijk goed: een kwal knijpt zich samen om te zwemmen.',
    'Een zak zwemt niet. Hij waait alleen mee met het water.',
    'Een kwal heeft dunne draadjes. Een zak heeft hengsels.',
    'Twijfel je? Laat hem dan liggen.',
  ],
  rest: 'Even uitrusten',
  restWhy: 'De schildpad zwemt naar boven om adem te halen. Plastic in je buik is niet fijn.',
  swum: 'Je bent er!',
  score: 'Kwallen gegeten: {n}',
  left: 'Plastic laten liggen: {n}',
  best: 'Je beste: {n}',
  newBest: 'Dat is je beste score!',
  firstPoints: '+2 klimaatpunten: de eerste keer dit hele stuk!',
  betterPoint: '+1 klimaatpunt: beter dan ooit!',
  label: 'Kwal of zak?',
  after: 'Goed gezwommen! Hoe minder plastic, hoe beter voor de schildpadden.',
};
