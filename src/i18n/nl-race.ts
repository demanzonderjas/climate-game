// De schaatsrace op het bevroren meer van IJseiland (src/world/Race.tsx). Nederlands is de bron:
// en-race.ts moet dezelfde vorm hebben.

export const race = {
  title: 'Schaatsrace',
  back: 'Terug',
  /** De vier banen, van makkelijk naar moeilijk. */
  tracks: ['Het rondje', 'De boon', 'De haarspeld', 'De grote finale'],
  names: { kid: 'Jij', fox: 'Poolvos', seal: 'Zeehond', bear: 'IJsbeer' },
  /** De dieren midden in een zin. */
  the: { kid: 'Jij', fox: 'De poolvos', seal: 'De zeehond', bear: 'De ijsbeer' },
  /** Wat de dieren zeggen voor de start: één regel per baan, van de tegenstander die die baan wil winnen. */
  rivals: [
    'Poolvos: "Ik ben snel in de bochten!"',
    'Zeehond: "Op rechte stukken ben ik het snelst!"',
    'IJsbeer: "Kom niet te dichtbij, dan duw ik je!"',
    'IJsbeer: "De finale! Wie wint, krijgt de beker."',
  ],
  /** Het verhaal voor de eerste race. */
  story: [
    'Vroeger kon je in Nederland bijna elke winter op natuurijs schaatsen.',
    'Er was zelfs een tocht van 200 kilometer langs elf steden: de Elfstedentocht.',
    'Maar de winters zijn te warm geworden. Sinds 1997 is hij niet meer gereden.',
    'Hier is het ijs nog dik genoeg. Zullen we racen?',
  ],
  /** Alleen als het eiland warm is. */
  thin: 'Het eiland is warm: veel dun ijs!',
  /** Boven de dingen die in een ijsblok kunnen zitten. */
  inBlock: 'In de ijsblokken:',
  start: 'Start!',
  /** Na het verhaal: naar het kiezen van een baan. */
  toTracks: 'Kies een baan',
  go: 'Ga!',
  lap: 'Ronde {n} van {of}',
  last: 'Laatste ronde!',
  places: ['1e', '2e', '3e', '4e'],
  use: 'Gebruik',
  throwBack: 'Gooi naar achteren',
  /** Wat in een ijsblok kan zitten: wat het doet, zo kort mogelijk. */
  items: {
    flake: 'Supersnel!',
    ball: 'Gooi naar voren',
    wind: 'Duwt je vooruit',
    fish: 'Lokt de dieren',
  },
  /** Alleen de naam: dat zie je even als je iets oppakt. */
  itemNames: { flake: 'Sneeuwvlok!', ball: 'Sneeuwbal!', wind: 'Koude wind!', fish: 'Vis!' },
  pops: {
    boost: 'Zwart ijs: zoem!',
    crack: 'Krak!',
    sink: 'Plons! Dun ijs.',
    hitBy: '{name} raakte je met een sneeuwbal!',
    youHit: 'Raak! {name} tolt rond.',
    coming: 'Pas op, een sneeuwbal!',
    hit: 'Bonk!',
    eat: 'Smul!',
    bump: 'Duw!',
    slip: 'In de luwte!',
  },
  result: {
    win: 'Gewonnen! De beker is voor jou!',
    place: 'Je bent {place} geworden.',
    time: 'Tijd: {t} seconden',
    best: 'Je snelste tijd hier: {t} seconden',
    again: 'Nog een keer',
    next: 'Volgende baan',
    done: 'Klaar',
    /** Olaf moedigt je aan als je niet gewonnen hebt. */
    olaf: [
      'Olaf: "Goed geschaatst! Nog een keer? Ik weet zeker dat je ze inhaalt."',
      'Olaf: "Neem de bochten van binnen, dan ben je sneller. Probeer het nog eens!"',
      'Olaf: "Bijna! Pak de ijsblokken, die helpen je vooruit."',
    ],
    all: 'Je hebt alle banen gewonnen. Wat een kampioen!',
  },
};

export type RaceText = typeof race;
