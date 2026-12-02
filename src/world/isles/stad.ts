import { ring, SEA } from './shape';
import type { IsleDef } from './types';

// Stadseiland: a busy town with too many cars and houses that waste power.
// Bikes, a school bus, saving energy at home and solar panels clear the air.
//
// It is bigger than the other islands: streets in a grid run over it, with cars that really drive
// (see traffic.ts). Junction 4 in the middle has traffic lights; there are zebra crossings, and one
// crossing with lights and a button for walkers, between the school and the houses.
//
//        0 ──────── 1 ──────── 2         streets are 0-9 (edges), junctions 0-7 (nodes)
//   lab  │   school │  houses  │
//        3 ──────── 4 ──────── 5
//        │   busdepot, Mo, shop│
//        6 ─────────┴───────── 7
//                  pier

const WOBBLE = [1, 0.97, 1.02, 0.96, 1, 0.98, 1.03, 1, 1.02, 0.97, 1, 0.96, 1.02, 0.98];
const PIER = { x: 1370, y: 1924, w: 60, h: 168 };

export const STAD: IsleDef = {
  id: 'stad',
  geo: {
    w: 2800,
    h: 2250,
    start: { x: 1400, y: 1852 },
    sand: ring(1400, 1000, 1300, 980, WOBBLE),
    grass: ring(1400, 986, 1204, 896, WOBBLE),
    ponds: [],
    patches: [
      { x: 1400, y: 1265, rx: 160, ry: 70, colour: ['#9aa48a', '#7fcf5e'] },
      { x: 440, y: 950, rx: 210, ry: 300, colour: ['#9aa48a', '#7fcf5e'] },
    ],
    // Only the footpath from the pier to the street; the streets themselves are in `roads`.
    paths: [[[1400, 1935], [1400, 1760], [1400, 1600]]],
    pier: PIER,
    boat: { x: PIER.x + 120, y: PIER.y + 158 },
    shop: { x: 1590, y: 1300 },
    animals: [
      { id: 'duif', art: 'duif', x: 1420, y: 330, at: 12, fly: true },
      { id: 'kat', art: 'kat', x: 610, y: 1350, at: 35 },
      { id: 'mus', art: 'mus', x: 2260, y: 1010, at: 60, fly: true },
      { id: 'parkeekhoorn', art: 'g-squirrel', x: 360, y: 1120, at: 85 },
    ],
    theme: {
      sea: SEA,
      sand: ['#bdb8a8', '#f3e3b0'],
      grass: ['#9aa08a', '#8fd46a'],
      grassEdge: ['#858b78', '#74c152'],
      tuft: ['#8a907c', '#6cba4c'],
      // Pavement instead of sand paths.
      pathEdge: ['#8a8d93', '#a9aeb6'],
      path: ['#a7a9ae', '#d4d7dc'],
      pond: ['#7e8f86', '#5cc8f4'],
      pondEdge: ['#9a9a94', '#cfd3d8'],
      haze: [112, 110, 116],
      hazeMax: 0.36,
      smog: true,
      // A sick city has smog; once it is clean the sun comes through.
      weather: { sick: { smog: 5, cloudy: 2, rain: 2 }, well: { sun: 3, partly: 3, cloudy: 2, rain: 2, fog: 1 } },
    },
  },
  roads: {
    nodes: [[760, 540], [1400, 540], [2040, 540], [760, 1040], [1400, 1040], [2040, 1040], [760, 1500], [2040, 1500]],
    edges: [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5], [3, 6], [5, 7], [6, 7]],
    lights: [4],
    zebras: [
      { edge: 9, at: 1400 }, // from the pier into town
      { edge: 5, at: 1080 }, // to the school
      { edge: 2, at: 790 }, // from the park
      { edge: 6, at: 1720 }, // from the shop to the houses
      { edge: 0, at: 1080 }, // to the flats
      { edge: 1, at: 1720 }, // to the flats on the right
      { edge: 4, at: 790 }, // to the houses on the right side
      { edge: 8, at: 1270 }, // from the solar shop to the right side
      { edge: 7, at: 1270 }, // from the bus garage to the park
    ],
    walks: [{ edge: 3, at: 790 }], // between the school and the houses
    fleet: [
      { kinds: ['car', 'suv', 'car', 'taxi', 'suv', 'car', 'suv', 'taxi', 'bike'] },
      { after: 'bus', kinds: ['bus', 'car', 'suv', 'taxi', 'car', 'ecar', 'bike', 'bike'] },
      { after: 'zon', kinds: ['bus', 'ecar', 'car', 'taxi', 'ecar', 'bike', 'bike'] },
      { after: 'stoplicht', kinds: ['bus', 'ecar', 'ecar', 'bike', 'bike', 'bike'] },
    ],
  },
  props: [
    { art: 'flat', x: 900, y: 340, h: 205, r: 62, room: { game: 'kriskras', topics: ['travel', 'energy', 'waste'] } },
    { art: 'flat', x: 1900, y: 340, h: 205, r: 62, room: { game: 'woordmix', topics: ['energy', 'waste', 'travel'] } },
    { art: 'school', x: 1080, y: 850, h: 175, r: 55, room: { game: 'quiz', topics: ['nature', 'weather', 'travel'] } },
    // Houses that get solar panels on their roofs (job 'zon').
    { art: 'huis-a', x: 1420, y: 330, h: 205, r: 54, base: 0.1 },
    { art: 'huis-b', x: 1650, y: 1720, h: 170, r: 66, base: 0.1 },
    { art: 'huis-c', x: 2460, y: 1010, h: 190, r: 62, base: 0.1 },
    { art: 'tree', x: 370, y: 740, h: 132, r: 15 },
    { art: 'tree', x: 430, y: 1310, h: 132, r: 15 },
    { art: 'tree', x: 1180, y: 250, h: 132, r: 15 },
    { art: 'tree', x: 1640, y: 240, h: 132, r: 15 },
    { art: 'tree', x: 2420, y: 650, h: 132, r: 15 },
    { art: 'tree', x: 2330, y: 1290, h: 132, r: 15 },
    { art: 'tree', x: 920, y: 1720, h: 132, r: 15 },
    { art: 'tree', x: 1880, y: 1730, h: 132, r: 15 },
  ],
  npcs: [
    { id: 'mo', x: 1290, y: 1215, face: 'kid-1', look: { skin: '#d99a66', hair: '#2b1d14', shirt: '#ff9a3d', pants: '#3b4f7a', shoes: '#ffffff', cut: 'curly', body: 'adult', bottom: 'overalls' } },
    { id: 'juf', x: 1235, y: 850, face: 'kid-3', look: { skin: '#ffd9bd', hair: '#b0483a', shirt: '#9b6fd6', pants: '#55698a', shoes: '#2b1d14', cut: 'long', glasses: true, body: 'adult', top: 'stripes', bottom: 'skirt' } },
  ],
  jobs: [
    {
      id: 'fietsen',
      kind: 'tend',
      heal: 16,
      points: 1,
      spots: [[480, 640], [540, 1110], [1260, 330], [2250, 600], [2240, 1160], [1150, 1700]],
      stages: [{ kind: 'work', tool: 'pomp', taps: 3, anim: 'dig' }],
      stations: [],
      giver: 'mo',
      ride: true,
      looks: [{ art: 'bike', h: 78, rot: 1.2 }, { art: 'bike', h: 92 }],
    },
    {
      id: 'bus',
      kind: 'craft',
      heal: 16,
      points: 4,
      doors: [{ art: 'busdepot', x: 1040, y: 1300, h: 170, r: 58 }],
      puzzles: [
        { kind: 'route', rows: ['S..o', '..o.', '.#.G'], max: 9, mover: 'bus', stop: 'kid-1', riders: ['kid-1', 'kid-2', 'kid-3'], goal: 'school', wall: 'house' },
        { kind: 'route', rows: ['S.o.', '.#..', 'o..G'], max: 11, mover: 'bus', stop: 'kid-1', riders: ['kid-1', 'kid-2', 'kid-3'], goal: 'school', wall: 'house' },
        { kind: 'route', rows: ['S#.#', '..o.', 'o#..', '...G'], max: 12, mover: 'bus', stop: 'kid-1', riders: ['kid-1', 'kid-2', 'kid-3'], goal: 'school', wall: 'house' },
        { kind: 'route', rows: ['S#.o.', '.#...', '.o..o', '#...G'], max: 13, mover: 'bus', stop: 'kid-1', riders: ['kid-1', 'kid-2', 'kid-3'], goal: 'school', wall: 'house' },
        { kind: 'route', rows: ['S....', '.#..o', '....#', 'o.#oG'], max: 16, mover: 'bus', stop: 'kid-1', riders: ['kid-1', 'kid-2', 'kid-3'], goal: 'school', wall: 'house' },
        { kind: 'route', rows: ['S#..o', '.#...', '.oo.#', '#...o', '....G'], max: 15, mover: 'bus', stop: 'kid-1', riders: ['kid-1', 'kid-2', 'kid-3'], goal: 'school', wall: 'house' },
        { kind: 'route', rows: ['So....', '...#o.', '..o..#', 'o.#...', '#.#.#G'], max: 17, mover: 'bus', stop: 'kid-1', riders: ['kid-1', 'kid-2', 'kid-3'], goal: 'school', wall: 'house' },
      ],
    },
    {
      id: 'energie',
      kind: 'craft',
      heal: 20,
      points: 4,
      doors: [
        { art: 'house', x: 1600, y: 790, h: 150, r: 52, base: 0.12, room: { game: 'ijsje', topics: ['energy', 'weather'] } },
        { art: 'house', x: 1840, y: 790, h: 150, r: 52, base: 0.12, room: { game: 'groepen', topics: ['energy', 'travel'] } },
        { art: 'house', x: 2330, y: 830, h: 150, r: 52, base: 0.12, room: { game: 'memory' } },
      ],
      puzzles: [
        { kind: 'switches', things: [{ art: 'lamp' }, { art: 'tv' }, { art: 'koelkast', keep: true }, { art: 'radio' }] },
        { kind: 'switches', things: [{ art: 'tv' }, { art: 'koelkast', keep: true }, { art: 'charger' }, { art: 'console' }, { art: 'kachel' }, { art: 'lamp' }] },
        {
          kind: 'switches',
          things: [
            { art: 'laptop' }, { art: 'koelkast', keep: true }, { art: 'tap' }, { art: 'radio' },
            { art: 'kachel' }, { art: 'charger' }, { art: 'tv' }, { art: 'lamp' },
          ],
        },
      ],
    },
    {
      id: 'zon',
      kind: 'craft',
      heal: 16,
      points: 4,
      // No game room of its own: once done, the splitting levels can be played again here.
      doors: [{ art: 'zonnewinkel', x: 1810, y: 1300, h: 170, r: 58 }],
      puzzles: [
        // Not the cables of the workshop on Kanjereiland: here you split numbers (12 = 6 + 6).
        // Checked: whichever exact split a child picks first, the other devices can still be done.
        { kind: 'split', devices: [{ art: 'lamp', need: 5 }], panels: [1, 2, 3, 4] },
        { kind: 'split', devices: [{ art: 'tv', need: 8 }, { art: 'radio', need: 4 }], panels: [6, 2, 5, 3, 4, 1, 2] },
        { kind: 'split', devices: [{ art: 'koelkast', need: 12 }, { art: 'laptop', need: 6 }], panels: [6, 5, 4, 6, 3, 2, 1] },
      ],
      kit: 'paneel',
      // On the roofs of three houses that stand there just for this (see the props).
      sites: [[1420, 330], [1650, 1720], [2460, 1010]],
      roofs: [{ art: 'huis-a-zon', h: 205 }, { art: 'huis-b-zon', h: 170 }, { art: 'huis-c-zon', h: 190 }],
    },
    {
      id: 'veilig',
      kind: 'escort',
      heal: 16,
      points: 4,
      goal: { x: 1080, y: 905 },
      play: [[925, 760], [1240, 700], [930, 900]],
      kids: [
        { id: 'noor', x: 540, y: 820, face: 'kid-2', look: { skin: '#ffe0c7', hair: '#f2c94c', shirt: '#4ec3ff', pants: '#3b4f7a', shoes: '#ff6b5e', cut: 'tails' } },
        { id: 'sem', x: 1180, y: 1240, face: 'kid-1', look: { skin: '#a8714a', hair: '#1f1611', shirt: '#7bd389', pants: '#55698a', shoes: '#ffffff', cut: 'short', cap: '#ff6b5e' } },
        { id: 'lina', x: 1720, y: 880, face: 'kid-3', look: { skin: '#e8b48a', hair: '#5a3825', shirt: '#ffd23f', pants: '#6b4f9a', shoes: '#2b1d14', cut: 'bun' } },
      ],
    },
    {
      // The climate lab in the park: the greenhouse experiment (src/games/Lab.tsx). Once done,
      // the whole lab with its questions can be played again in there.
      id: 'lab',
      kind: 'craft',
      heal: 8,
      points: 4,
      doors: [{ art: 'klimaatlab', x: 470, y: 1000, h: 175, r: 58, room: { game: 'lab' } }],
      puzzles: [{ kind: 'lab' }],
    },
    { id: 'stoplicht', kind: 'switch', heal: 8, points: 8, x: 1500, y: 1195, pulls: 3 },
  ],
};
