import { BASE, coast, cross, SEA } from './shape';
import type { IsleDef } from './types';

// IJseiland: it is getting too warm and the ice melts.
// Bring lost young animals home, measure the ice, cover it and learn what cools the earth.

export const IJS: IsleDef = {
  id: 'ijs',
  geo: {
    w: BASE.w,
    h: BASE.h,
    start: { x: 900, y: 1190 },
    ...coast([0.98, 1.02, 0.97, 1, 1.03, 0.98, 1, 1.02, 1, 0.96, 1.02, 0.98, 1, 1.03]),
    // Pools of meltwater.
    ponds: [{ x: 610, y: 440, rx: 120, ry: 74 }, { x: 1265, y: 965, rx: 108, ry: 66 }],
    patches: [],
    paths: cross(),
    pier: BASE.pier,
    boat: BASE.boat,
    shop: { x: 1110, y: 1150 },
    animals: [
      { id: 'sneeuwuil', art: 'sneeuwuil', x: 1010, y: 395, at: 15, fly: true },
      { id: 'walrus', art: 'walrus', x: 300, y: 690, at: 35 },
      { id: 'rendier', art: 'rendier', x: 1330, y: 1100, at: 55 },
      { id: 'papegaaiduiker', art: 'papegaaiduiker', x: 1520, y: 725, at: 75, fly: true },
    ],
    theme: {
      sea: ['#7f97a3', '#3aa9e6'],
      // Grey slush when sick, white snow when healthy.
      sand: ['#b9c2c7', '#e6f5fc'],
      grass: ['#c2cbcf', '#ffffff'],
      grassEdge: ['#a9b5bb', '#cfe8f5'],
      tuft: ['#aab6bd', '#d3e9f5'],
      pathEdge: ['#9fb0b8', '#c3def0'],
      path: ['#b6c5cc', '#def0fa'],
      pond: ['#6d8b99', '#59c4f0'],
      pondEdge: ['#9fb0b8', '#cfe8f5'],
      // Too warm: an orange glow.
      haze: [255, 168, 88],
      hazeMax: 0.2,
      smog: false,
      // Too warm, it rains and thaws; healthy, it snows again.
      weather: { sick: { heat: 2, rain: 3, fog: 2, cloudy: 2 }, well: { snow: 5, partly: 2, wind: 2, fog: 1, sun: 1 } },
    },
  },
  props: [
    { art: 'ijsberg', x: 120, y: 270, h: 170 },
    { art: 'ijsberg', x: 1800, y: 1180, h: 150 },
    { art: 'ijsberg', x: 1760, y: 250, h: 120 },
    { art: 'snowman', x: 765, y: 885, h: 84, r: 22 },
    { art: 'generator', x: 1075, y: 548, h: 88, r: 32 },
    { art: 'ijsblok', x: 350, y: 565, h: 60, r: 22 },
    { art: 'ijsblok', x: 1560, y: 900, h: 60, r: 22 },
  ],
  npcs: [
    { id: 'noor', x: 800, y: 1015, face: 'kid-3', look: { skin: '#ffd9bd', hair: '#f2c14e', shirt: '#ff6b5e', pants: '#3b4f7a', shoes: '#2b1d14', cut: 'tails', cap: '#ff6b5e', hat: 'beanie', body: 'adult', top: 'coat' } },
    { id: 'olaf', x: 1225, y: 640, face: 'kid-2', look: { skin: '#f3bd8c', hair: '#6b3f22', shirt: '#4aa3e8', pants: '#55698a', shoes: '#2b1d14', cap: '#4aa3e8', hat: 'beanie', glasses: true, body: 'adult', top: 'coat' } },
  ],
  jobs: [
    {
      id: 'jongen',
      kind: 'sort',
      heal: 18,
      points: 1,
      items: [
        { id: 'z1', art: 'zeehond', x: 232, y: 560, to: 'zeehond', h: 34 },
        { id: 'z2', art: 'zeehond', x: 1330, y: 1212, to: 'zeehond', h: 34 },
        { id: 'b1', art: 'polarbear', x: 218, y: 880, to: 'polarbear', h: 38 },
        { id: 'b2', art: 'polarbear', x: 1688, y: 880, to: 'polarbear', h: 38 },
        { id: 'f1', art: 'poolvos', x: 562, y: 1212, to: 'poolvos', h: 34 },
        { id: 'f2', art: 'poolvos', x: 1660, y: 540, to: 'poolvos', h: 34 },
      ],
      bins: [
        { id: 'zeehond', art: 'zeehond', x: 1400, y: 475, h: 84 },
        { id: 'polarbear', art: 'polarbear', x: 430, y: 955, h: 100 },
        { id: 'poolvos', art: 'poolvos', x: 1185, y: 335, h: 78 },
      ],
    },
    {
      id: 'station',
      kind: 'craft',
      heal: 24,
      points: 4,
      doors: [{ art: 'station', x: 690, y: 1075, h: 180, r: 58, room: { game: 'tf', topics: ['sea', 'weather'] } }],
      puzzles: [
        { kind: 'slide', rows: ['S..#', '....', '.#.G', '....'], mover: 'polarbear', goal: 'vis', wall: 'ijsblok' },
        { kind: 'slide', rows: ['S#.#.', '....#', '..G..', '.#...', '.....'], mover: 'polarbear', goal: 'vis', wall: 'ijsblok' },
        { kind: 'slide', rows: ['S..#..', '.#....', '......', '..##..', '#..G..', '..#...'], mover: 'polarbear', goal: 'vis', wall: 'ijsblok' },
      ],
      kit: 'meetpaal',
      sites: [[500, 590], [1125, 445], [1445, 885]],
      built: { art: 'meetpaal', h: 100 },
    },
    {
      id: 'deken',
      kind: 'tend',
      heal: 24,
      points: 2,
      spots: [[405, 575], [795, 480], [1100, 615], [1435, 1065], [640, 895]],
      stages: [
        { kind: 'bring', item: 'deken', from: 'stapel', anim: 'put' },
        { kind: 'work', tool: 'hamer', taps: 2, anim: 'dig' },
      ],
      stations: [{ id: 'stapel', art: 'deken', x: 555, y: 1085, h: 62, r: 26 }],
      giver: 'noor',
      looks: [{ art: 'smeltplek', h: 52 }, { art: 'deken', h: 36 }, { art: 'deken-plat', h: 54 }],
    },
    {
      id: 'lab',
      kind: 'craft',
      heal: 24,
      points: 4,
      doors: [{ art: 'labtent', x: 1315, y: 620, h: 150, r: 56, room: { game: 'search', topics: ['weather', 'sea', 'animals'] } }],
      puzzles: [
        { kind: 'pick', things: [{ art: 'bike', good: true }, { art: 'car', good: false }, { art: 'tree', good: true }, { art: 'factory', good: false }, { art: 'paneel', good: true }, { art: 'plane', good: false }] },
        { kind: 'pick', things: [{ art: 'train', good: true }, { art: 'suv', good: false }, { art: 'wind', good: true }, { art: 'helicopter', good: false }, { art: 'sweater', good: true }, { art: 'kachel', good: false }] },
        {
          kind: 'pick',
          things: [
            { art: 'bus', good: true }, { art: 'plane', good: false }, { art: 'walk', good: true }, { art: 'generator', good: false },
            { art: 'veg', good: true }, { art: 'car', good: false }, { art: 'g-pine', good: true }, { art: 'factory', good: false },
          ],
        },
      ],
    },
    { id: 'motor', kind: 'switch', heal: 10, points: 8, x: 1005, y: 566, pulls: 3 },
  ],
};
