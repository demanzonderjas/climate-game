import type { P } from '../geo';
import type { ReefDef } from '../reef/types';
import { PLASTIC_MAP } from '../reef/plastic-map';
import { CLEAR_MAP } from '../reef/clear-map';
import { WARM_MAP } from '../reef/warm-map';
import { COAST_MAP } from '../reef/coast-map';
import { TURTLE_MAP } from '../reef/turtle-map';
import { JELLY_MAP } from '../reef/jelly-map';
import { ENDING_MAP } from '../reef/ending-map';
import { PLACES } from '../reef/places';

/** What the later jobs add to the map, one part each (src/world/reef/places.ts). */
const PARTS = [PLASTIC_MAP, CLEAR_MAP, WARM_MAP, COAST_MAP, TURTLE_MAP, JELLY_MAP, ENDING_MAP];
import type { IsleDef, ReefJob, ReefTask } from './types';

// Koraalzee: the last island, around a lagoon with a coral reef. Two threads run through it and stay apart:
// dirt (plastic, lost nets, dirty water) and warmth (white coral, a sour sea, a rising sea). The plan, job by
// job, is docs/koraalzee-plan.md; the engine is src/world/reef. Steps 1 and 2 of its build order are built:
// the map, swimming, the canoe and the dive, and jobs 1 (snorkel) and 2 (nets). The later jobs are listed so
// the island has its whole row, but cannot be done yet.
//
//                    the reef edge (the deep buoy)
//            ┌──────── the lagoon: coral under the water, ────────┐
//   harbour  │         the snorkel trail of five buoys            │   seagrass (later)
//   scales   └────────────────────────────────────────────────────┘
//          Kai's boathouse, the gear rack       Lani's reef lab        dive school
//   beach hut        village (later)                                   turtle beach
//                               pier · shop

const W = 2800;
const H = 2250;
const CX = 1400;
const CY = 1060;
const RX = 1290;
const RY = 1000;
const WOBBLE = [1, 1.02, 0.98, 1, 0.97, 1.02, 1, 0.98, 1.02, 1, 0.97, 1.03, 0.98, 1, 1.01, 0.99];
/** How wide the beach is, all round: the sand outside the grass. */
const BEACH = 110;

/** A wobbly oval around the middle of the island, `inset` in from the coast. */
function ring(inset: number): P[] {
  return WOBBLE.map((f, i) => {
    const a = (i / WOBBLE.length) * Math.PI * 2 - Math.PI / 2;
    return [Math.round(CX + Math.cos(a) * (RX - inset) * f), Math.round(CY + Math.sin(a) * (RY - inset * 0.9) * f)];
  });
}

/** A place on the beach, halfway between the water and the grass, at this angle (degrees, 0 = east, 90 = south). */
function beach(deg: number): P {
  const a = (deg * Math.PI) / 180;
  // The wobble at this angle, as `ring` has it.
  const t = ((a + Math.PI / 2) / (Math.PI * 2)) * WOBBLE.length;
  const i = Math.floor(((t % WOBBLE.length) + WOBBLE.length) % WOBBLE.length);
  const k = t - Math.floor(t);
  const f = WOBBLE[i] * (1 - k) + WOBBLE[(i + 1) % WOBBLE.length] * k;
  const inset = BEACH * 0.5;
  return [Math.round(CX + Math.cos(a) * (RX - inset) * f), Math.round(CY + Math.sin(a) * (RY - inset * 0.9) * f)];
}

const LAGOON = { x: 1400, y: 640, rx: 720, ry: 360 };
const PIER = { x: 1370, y: 2000, w: 60, h: 168 };

export const KORAAL_REEF: ReefDef = {
  lagoon: LAGOON,
  // Coral heads seen through the water, around the buoys; each gets its colour back at its own health.
  coral: [
    { x: 880, y: 640, h: 60, at: 30 },
    { x: 960, y: 560, h: 52, at: 55 },
    { x: 1080, y: 520, h: 62, at: 40 },
    { x: 1160, y: 600, h: 50, at: 70 },
    { x: 1320, y: 600, h: 58, at: 35 },
    { x: 1430, y: 520, h: 54, at: 60 },
    { x: 1560, y: 520, h: 64, at: 45 },
    { x: 1680, y: 560, h: 52, at: 80 },
    { x: 1800, y: 600, h: 60, at: 50 },
    { x: 1900, y: 700, h: 54, at: 65 },
    { x: 1250, y: 380, h: 60, at: 75 },
    { x: 1400, y: 340, h: 66, at: 85 },
    { x: 1560, y: 380, h: 58, at: 90 },
    { x: 1100, y: 760, h: 50, at: 25 },
    { x: 1640, y: 760, h: 56, at: 55 },
  ],
  rack: [960, 1165],
  boathouse: [1100, 1150],
  canoe: [1330, 955],
  jetty: { x: 1236, y: 930, w: 44, h: 190 },
  lab: [1740, 1150],
  // The snorkel trail from west to east, then the deep buoy at the reef edge in the north.
  buoys: [[900, 700], [1110, 470], [1380, 680], [1640, 450], [1880, 650], [1400, 360]],
  // On the shore, the hook hanging out over the water: the canoe comes right up to it.
  scales: [664, 700],
  depot: [640, 805],
  harbour: { x: 664, y: 700, w: 50, h: 40 },
  beachNets: [
    { ...xy(beach(28)), art: 'schildpad' },
    { ...xy(beach(68)), art: 'krab' },
    { ...xy(beach(128)), art: 'zeester' },
  ],
  drift: [[1000, 860], [1760, 830], [1980, 520]],
};

/** The creek as water: small overlapping pools along its line. */
function creek() {
  const { line, width } = PLACES.creek;
  const out: { x: number; y: number; rx: number; ry: number }[] = [];
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i];
    const [bx, by] = line[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / (width * 1.2)));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push({ x: Math.round(ax + (bx - ax) * t), y: Math.round(ay + (by - ay) * t), rx: width, ry: Math.round(width * 0.8) });
    }
  }
  return out;
}

function xy([x, y]: P) {
  return { x, y };
}

/** The jobs in their order. Health shares add up to 100. */
const JOBS: [ReefTask, string, number, number, number][] = [
  // task, id, health share, points per step, steps
  ['snorkel', 'snorkel', 9, 1, 7],
  ['nets', 'netten', 9, 1, 8],
  ['source', 'bron', 10, 1, 5],
  ['crumbs', 'kruimels', 9, 1, 3],
  ['water', 'water', 9, 1, 8],
  ['warm', 'warm', 10, 1, 9],
  ['nursery', 'kweek', 10, 1, 11],
  ['coast', 'kust', 9, 1, 6],
  ['turtle', 'schildpad', 9, 1, 10],
  ['jelly', 'kwal', 6, 1, 1],
  ['count', 'telling', 10, 1, 8],
];

export const KORAAL: IsleDef = {
  id: 'koraal',
  geo: {
    w: W,
    h: H,
    start: { x: 1400, y: 1940 },
    sand: ring(0),
    grass: ring(BEACH),
    // The lagoon, the creek (a string of small pools along its line, so it reads as a stream) and what the parts add.
    ponds: [LAGOON, ...creek(), ...PARTS.flatMap((m) => m.ponds)],
    patches: [],
    paths: [
      // From the pier north to the lagoon.
      [[1400, 2010], [1400, 1650], [1400, 1300]],
      // Along the south shore of the lagoon: the boathouse in the west, the reef lab in the east.
      [[1400, 1300], [1200, 1230], [980, 1220]],
      [[1400, 1300], [1600, 1240], [1800, 1240]],
      // On to the harbour in the west and the dive school in the east.
      [[980, 1220], [760, 1090], [640, 880]],
      [[1800, 1240], [2050, 1150], [2200, 1090]],
      // To the beach hut in the south-west.
      [[1400, 1650], [1000, 1640], [720, 1590]],
      ...PARTS.flatMap((m) => m.paths),
    ],
    pier: PIER,
    boat: { x: PIER.x + 120, y: PIER.y + 160 },
    shop: { x: 1610, y: 1820 },
    animals: [
      { id: 'dolfijn', art: 'dolfijn-zij', x: 1500, y: 560, at: 15, swim: true, leap: true },
      { id: 'clownvis', art: 'clownvis', x: 1200, y: 700, at: 35, swim: true },
      { id: 'zeepaardje', art: 'zeepaardje', x: 1880, y: 470, at: 55, swim: true },
      { id: 'pelikaan', art: 'pelikaan', x: 2150, y: 1500, at: 75 },
    ],
    theme: {
      sea: ['#5fa3c4', '#2fc9e0'],
      sand: ['#d6ccb0', '#fff0bf'],
      grass: ['#a3a67c', '#5fcf6a'],
      grassEdge: ['#8f9470', '#4bb857'],
      tuft: ['#8d9270', '#46ad52'],
      pathEdge: ['#b5a986', '#e9d49b'],
      path: ['#cdbf9c', '#fbe9b4'],
      // The lagoon: blue all along (warmth whitens the coral, not the water), a little dull while the sea is ill,
      // clear turquoise once it is well; a sandy rim.
      pond: ['#4f9cc2', '#45d0e2'],
      pondEdge: ['#d2c39c', '#f3deaa'],
      haze: [120, 132, 112],
      hazeMax: 0.26,
      smog: false,
      // Too warm, there are heatwaves and storms; healthy, sunny days with a tropical shower.
      weather: { sick: { heat: 4, storm: 2, cloudy: 1 }, well: { sun: 5, partly: 3, drizzle: 1.5, rain: 2, wind: 1 } },
    },
  },
  props: [
    { art: 'palm', x: 520, y: 1100, h: 150, r: 14 },
    { art: 'palm', x: 950, y: 1390, h: 150, r: 14 },
    { art: 'palm', x: 2000, y: 1420, h: 150, r: 14 },
    { art: 'palm', x: 2380, y: 760, h: 150, r: 14 },
    { art: 'palm', x: 400, y: 640, h: 150, r: 14 },
    { art: 'palm', x: 1150, y: 1740, h: 150, r: 14 },
    { art: 'palm', x: 1900, y: 1700, h: 150, r: 14 },
    { art: 'palm', x: 2250, y: 1300, h: 150, r: 14 },
    { art: 'boothuis', x: 1100, y: 1150, h: 150, r: 46 },
    { art: 'riflab', x: 1740, y: 1150, h: 150, r: 50 },
    { art: 'havenschaal-l', x: 664, y: 700, h: 120, r: 20 },
    { art: 'netbak', x: 640, y: 805, h: 64, r: 22 },
    // The two old learning rooms stay: a quiz in the dive school, a word search in the beach hut.
    { art: 'duikschool', x: 2300, y: 930, h: 170, r: 58, room: { game: 'quiz', topics: ['sea', 'waste'] } },
    { art: 'strandhut', x: 560, y: 1530, h: 165, r: 56, room: { game: 'search', topics: ['sea', 'waste', 'animals'] } },
    ...PARTS.flatMap((m) => m.props),
  ],
  npcs: [
    { id: 'kai', x: 1200, y: 1160, face: 'kid-1', look: { skin: '#a86a3d', hair: '#2b1d14', shirt: '#ffd23f', pants: '#d9483b', shoes: '#ffffff', cap: '#ff6b5e', body: 'adult', bottom: 'shorts' } },
    { id: 'lani', x: 1630, y: 1195, face: 'kid-3', look: { skin: '#d99a66', hair: '#2b1d14', shirt: '#5cc46a', pants: '#2f6fd0', shoes: '#ffffff', cut: 'long', body: 'adult', top: 'stripes', bottom: 'shorts' } },
    ...PARTS.flatMap((m) => m.npcs),
  ],
  jobs: JOBS.map(([task, id, heal, points, need]): ReefJob => ({ id, kind: 'reef', task, heal, points, need })),
  reef: KORAAL_REEF,
};
