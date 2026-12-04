// De rit met de hondenslee over het sledepad van IJseiland (src/world/SledRun.tsx). Nederlands is de bron:
// en-sledrun.ts moet dezelfde vorm hebben.

export const sledrun = {
  title: 'Het sledepad',
  back: 'Terug',
  /** Olaf vertelt dit voor de eerste rit. */
  story: 'Olaf: "Mijn honden rennen zonder benzine. Hup, naar het kamp!"',
  /** Boven elk groepje dingen op het pad: wat je ermee doet. */
  groups: { jump: 'Spring over', steer: 'Stuur langs', grab: 'Pak' },
  /** Alleen als het eiland warm is. */
  melt: 'Het eiland is warm: veel smeltwater!',
  start: 'Hup, honden!',
  go: 'Hup!',
  jump: 'Spring',
  /** Wat er even in beeld springt als je ergens tegenaan botst. */
  bump: ['Au, een steen!', 'Boem!', 'Oeps!', 'Pas op!'],
  splash: 'Plons! Smeltwater.',
  fish: 'Lekker! Extra snel!',
  /** De onderdelen van het pad, voor wie het voorleest. */
  things: { rock: 'Steen', stump: 'Boomstronk', melt: 'Smeltwater', tree: 'Boom', ice: 'IJsblok', fox: 'Poolvos', deer: 'Rendier', fish: 'Visje' },
  result: {
    title: 'Je bent in het kamp!',
    time: 'Tijd: {t} seconden',
    best: 'Je beste tijd: {t} seconden',
    newBest: 'Je snelste rit ooit!',
    fish: 'Visjes: {n}',
    bumps: 'Gebotst: {n} keer',
    noBumps: 'Nergens tegenaan gebotst!',
    /** Wat Olaf erover zegt, een andere regel elke rit. */
    olaf: [
      'In Groenland rijden jagers met hondensleeën over het zee-ijs. Maar het ijs ligt er elk jaar korter, omdat de aarde warmer wordt.',
      'Een sneeuwscooter rijdt op benzine. Mijn honden lopen op vis en een aai over hun kop!',
      'Hoe kouder het eiland, hoe minder smeltwater op het pad. Jouw werk helpt dus ook mijn honden.',
    ],
    again: 'Nog een keer',
    done: 'Uitstappen',
  },
};

export type SledRunText = typeof sledrun;
