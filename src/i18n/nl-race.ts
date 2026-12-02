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
    'Poolvos: "Ik ben klein en snel in de bochten. Kun jij me bijhouden?"',
    'Zeehond: "Op mijn buik glij ik het hardst. Op rechte stukken haal je me nooit in!"',
    'IJsbeer: "Ik ben groot en sterk. Kom niet te dichtbij, dan duw ik je opzij!"',
    'IJsbeer: "De grote finale! Wie wint, krijgt de beker."',
  ],
  /** Het verhaal voor de eerste race. */
  story: [
    'Vroeger kon je in Nederland bijna elke winter op natuurijs schaatsen.',
    'Er was zelfs een tocht van 200 kilometer langs elf steden: de Elfstedentocht.',
    'Maar de winters zijn te warm geworden. Sinds 1997 is hij niet meer gereden.',
    'Hier is het ijs nog dik genoeg. Zullen we racen?',
  ],
  how: {
    steer: 'Sleep of wijs waar je heen wilt.',
    auto: 'Je schaatst vanzelf. Jij stuurt!',
    items: 'Rij door een ijsblok en kijk wat erin zit.',
  },
  thin: {
    few: 'Het eiland is mooi koud: er is maar weinig dun ijs.',
    many: 'Pas op: het eiland is warm geworden, er is veel dun ijs.',
  },
  start: 'Start!',
  /** Na het verhaal: naar het kiezen van een baan. */
  toTracks: 'Kies een baan',
  go: 'Ga!',
  lap: 'Ronde {n} van {of}',
  last: 'Laatste ronde!',
  places: ['1e', '2e', '3e', '4e'],
  use: 'Gebruik',
  items: {
    flake: 'Sneeuwvlok: even supersnel!',
    ball: 'Sneeuwbal: rol hem naar wie voor je rijdt.',
    wind: 'Koude wind blaast je vooruit.',
    fish: 'Vis! Een zeehond of ijsbeer stopt om hem op te eten.',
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
