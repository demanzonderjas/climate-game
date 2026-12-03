import { ring, SEA } from './shape';
import type { IsleDef } from './types';
import { SPONGE_NEED } from '../water/spongeMap';
import { RAIN_NEED } from '../water/rainMap';
import { DIKE_NEED } from '../water/dikeMap';
import { RIVER_NEED } from '../water/riverMap';
import { DUNE_NEED } from '../water/duneMap';
import { HEAT_NEED } from '../water/heatMap';
import { DROUGHT_NEED } from '../water/droughtMap';
import { DRILL_NEED } from '../water/drillMap';

// Waterland: low land behind a dike. The earth is warming, so the showers are heavier, the sea is higher
// and the summers are hotter and drier. Here you do not stop that (the other islands do): you get the
// island ready for it. The storms and the hot days keep coming, but they stop doing harm.
//
// It is as big as Stadseiland, Boereneiland and IJseiland. The water itself (the river, the ditches, the
// puddles that grow and shrink with the weather) lives in waterland.ts; this file only says where everything is.
// The plan for the island, job by job, is docs/waterland-plan.md.
//
//          sea ── beach ── dunes
//     weather hut (Sami)                              marsh
//     polder: two fields in a ring  ║     school                          ║
//     of ditches                    ║  houses  ── the square ──  houses   ║  dike watch house (Jet)
//     pumping mill                  ║  opa Koos                           ║
//     ═══════════════ the dike canal ═════════════════════════════════════╝
//
// The punt goes on the double lines: the dike canal from the mill to the dike watch house, the Poldervaart north
// to the weather station and the Moerasvaart north to the marsh.
//     ═══════════════ the dike ══════════════════════════════════════
//          mound        floodplain                    floodplain
//     ≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈ the river (one bridge) ≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈
//                          shop     pier

const WOBBLE = [1, 0.98, 1.02, 0.97, 1, 0.99, 1.03, 1, 1.01, 0.97, 1, 0.98, 1.02, 0.99];
const PIER = { x: 1370, y: 1924, w: 60, h: 168 };
/** The square in the middle of the town. */
const SQUARE = { x: 1400, y: 980 };
/** How far south the canal lies: the ditch along the foot of the dike that the punt goes on. */
const CANAL = 1178;
/** How far east the two waterways to the north lie: to the weather station, and to the marsh. */
const POLDER = 1000;
const MARSH = 2440;

export const WATER: IsleDef = {
  id: 'water',
  geo: {
    w: 2800,
    h: 2250,
    start: { x: 1400, y: 1852 },
    sand: ring(1400, 1000, 1300, 980, WOBBLE),
    grass: ring(1400, 986, 1204, 896, WOBBLE),
    // The pool in the marsh.
    ponds: [{ x: 2200, y: 520, rx: 150, ry: 66 }],
    patches: [
      // The marsh around its pool: dark and soggy.
      { x: 2200, y: 560, rx: 270, ry: 150, colour: ['#8f8f6b', '#79c267'] },
      // The floodplain between the dike and the river: rough grass that may get wet.
      { x: 1400, y: 1350, rx: 1040, ry: 82, colour: ['#a3a379', '#93dd62'] },
      // The mound in the floodplain: the one dry place when the river is high.
      { x: 640, y: 1345, rx: 115, ry: 52, colour: ['#b3b287', '#b4ee7c'] },
      // The square: paved from side to side.
      { x: SQUARE.x, y: SQUARE.y, rx: 190, ry: 96, colour: ['#a9a69d', '#d8d2c2'] },
    ],
    paths: [
      // From the pier over the bridge and the dike to the square.
      [[1400, 1935], [1400, 1760], [1400, 1600], [1400, 1300], [SQUARE.x, SQUARE.y]],
      // North: to the dunes and the sea.
      [[SQUARE.x, SQUARE.y], [1400, 760], [1400, 560], [1400, 420]],
      // West, then north past the polder to the weather hut.
      // (It keeps east of the Poldervaart and goes round its end.)
      [[SQUARE.x, SQUARE.y], [1240, 975], [1124, 950], [1124, 800], [1124, 700], [1068, 540], [930, 500]],
      // East to the dike watch house, and on to the marsh.
      [[SQUARE.x, SQUARE.y], [1650, 960], [1950, 980], [2150, 900]],
      [[2150, 900], [2190, 760], [2170, 660]],
    ],
    pier: PIER,
    boat: { x: PIER.x + 120, y: PIER.y + 158 },
    shop: { x: 1640, y: 1700 },
    animals: [
      { id: 'libel', art: 'libel', x: 1470, y: 1100, at: 10, fly: true },
      { id: 'ooievaar', art: 'ooievaar', x: 640, y: 1340, at: 30 },
      { id: 'grutto', art: 'grutto', x: 800, y: 780, at: 50 },
      { id: 'otter', art: 'otter', x: 1700, y: 1390, at: 65 },
      { id: 'lepelaar', art: 'lepelaar', x: 2030, y: 650, at: 85 },
    ],
    theme: {
      sea: SEA,
      sand: ['#c5b99a', '#f6e2a8'],
      // Soggy and dull while the island cannot cope, fresh green once it can.
      grass: ['#9da07a', '#7fd45c'],
      grassEdge: ['#888c6a', '#67c048'],
      tuft: ['#878b68', '#5eb644'],
      // Brick paths.
      pathEdge: ['#9a8f84', '#c9a48a'],
      path: ['#b7ada2', '#e8c9ae'],
      // The water here is not dirty: there is too much of it, or too little. So it stays blue, to stand out.
      pond: ['#6a9cc0', '#5cc8f4'],
      pondEdge: ['#9a987f', '#cfd9b0'],
      haze: [128, 134, 140],
      hazeMax: 0.24,
      smog: false,
      // Unlike on the other islands, the rough weather does not go away as the island heals: getting ready
      // for a storm does not stop the storm. It only comes a little less often.
      weather: { sick: { storm: 3, rain: 3, heat: 3, cloudy: 1.5 }, well: { sun: 3, partly: 3, drizzle: 2, rain: 2.5, wind: 2, storm: 1, heat: 1, cloudy: 1 } },
    },
  },
  water: {
    river: { line: [[100, 1480], [500, 1500], [900, 1488], [1400, 1495], [1900, 1503], [2300, 1485], [2720, 1500]], half: 60 },
    ditches: [
      // The canal along the inside foot of the dike: wide enough for the punt.
      [[500, CANAL], [2470, CANAL]],
      // The Poldervaart, along the east side of the polder to the weather station, and the Moerasvaart to the marsh.
      [[POLDER, 642], [POLDER, CANAL]],
      [[MARSH, 660], [MARSH, CANAL]],
      // The rest of the ring around the two fields of the polder, and the ditch between them.
      [[620, 640], [620, CANAL]],
      [[620, 640], [POLDER, 640]],
      [[620, 900], [POLDER, 900]],
    ],
    ditchHalf: 14,
    canal: { ditches: [0, 1, 2], half: 24 },
    pools: [
      // By the pumping mill, at the weather station, where the Moerasvaart leaves the dike canal, and in the marsh.
      { x: 545, y: 1168, rx: 85, ry: 40 },
      { x: 1020, y: 640, rx: 46, ry: 52 },
      { x: 2446, y: 1168, rx: 72, ry: 42 },
      { x: 2426, y: 660, rx: 52, ry: 56 },
    ],
    stages: [
      { x: 545, y: 1122 },
      { x: 1020, y: 582 },
      { x: 2366, y: 660, tall: true },
    ],
    drift: [[700, CANAL], [1150, CANAL], [1700, CANAL], [1950, CANAL], [POLDER, 840], [POLDER, 730], [MARSH, 940], [MARSH, 780]],
    crossings: [
      { over: 'river', x: 1364, y: 1420, w: 72, h: 150 },
      // Where the path from the square goes over the canal, and two more little bridges to the dike. All three
      // are drawbridges: down for walking, and up (with the lever beside them) to let the punt through.
      { over: 'ditch', x: 1370, y: CANAL - 31, w: 60, h: 62 },
      { over: 'ditch', x: 790, y: CANAL - 31, w: 44, h: 62 },
      { over: 'ditch', x: 2090, y: CANAL - 31, w: 44, h: 62 },
      // Into the fields: a drawbridge over the Poldervaart, and a plank from one field to the other.
      { over: 'ditch', x: POLDER - 32, y: 990, w: 64, h: 46 },
      { over: 'ditch', x: 790, y: 880, w: 50, h: 40 },
    ],
    dike: { line: [[330, 1250], [900, 1240], [1400, 1245], [1900, 1240], [2470, 1250]], half: 26 },
    dikePaths: [[1400, 1245]],
    basins: [
      // The paved places: rain has nowhere to go until the tiles are out and the gutters lead somewhere.
      { id: 'plein', x: SQUARE.x, y: SQUARE.y, rx: 150, ry: 68, from: 'rain', fix: 'sponge' },
      { id: 'schoolplein', x: 1640, y: 880, rx: 96, ry: 40, from: 'rain', fix: 'sponge' },
      { id: 'straat', x: 1400, y: 1110, rx: 60, ry: 44, from: 'rain', fix: 'rain' },
      // The floodplain: it fills whenever the river is high. That is what it is for.
      { id: 'uiterwaard-west', x: 1060, y: 1372, rx: 250, ry: 50, from: 'river', at: 0.55 },
      { id: 'uiterwaard-oost', x: 1880, y: 1375, rx: 330, ry: 52, from: 'river', at: 0.55 },
      // The low stretch of the dike: a very high river comes over it.
      { id: 'dijkgat', x: 1780, y: 1118, rx: 120, ry: 40, from: 'river', at: 0.86, fix: 'dike' },
      // The gap in the dunes: a storm drives the sea through it.
      { id: 'duinpan', x: 1400, y: 440, rx: 135, ry: 46, from: 'sea', at: 0.8, fix: 'dune' },
    ],
    fields: [
      { x: 644, y: 664, w: 332, h: 212 },
      { x: 644, y: 924, w: 332, h: 237 },
    ],
    dunes: [
      { x: 900, y: 300, rx: 210, ry: 78 },
      { x: 1160, y: 255, rx: 200, ry: 84 },
      { x: 1640, y: 255, rx: 200, ry: 84 },
      { x: 1920, y: 305, rx: 200, ry: 76 },
    ],
    gauge: [1466, 1462],
    // Job 1: life jackets at the dike watch house, the punt in the canal below them, and the ride to the square.
    // The punt lies east of the first drawbridge, so the ride begins with opening it.
    rack: [2332, 1128],
    mooring: 2290,
    // The landing is past the bridge in the town: that one opens for the punt too.
    landing: 1290,
    pole: [1300, 1040],
    // Job 2: Sami's weather station, and opa Koos's diary on the table by his house.
    rainGauge: [900, 440],
    hut: [830, 430],
    diary: [1340, 1118],
  },
  props: [
    // The town around the square. The school has a quiz inside.
    { art: 'school', x: 1640, y: 810, h: 175, r: 55, room: { game: 'quiz', topics: ['weather', 'nature'] } },
    { art: 'huis-a', x: 1210, y: 840, h: 205, r: 54, base: 0.1 },
    { art: 'huis-c', x: 1860, y: 830, h: 190, r: 62, base: 0.1 },
    { art: 'huis-b', x: 1610, y: 1105, h: 170, r: 66, base: 0.1 },
    // Opa Koos lives here.
    { art: 'house', x: 1195, y: 1105, h: 150, r: 52, base: 0.12 },
    // The dike watch house and the mill that pumps the polder dry. (The weather hut is the engine's: see `water.hut`.)
    { art: 'dijkhuis', x: 2180, y: 1080, h: 180, r: 58, base: 0.1 },
    { art: 'poldermolen', x: 480, y: 1080, h: 250, r: 52 },
    // Pollard willows along the ditches.
    { art: 'knotwilg', x: 555, y: 720, h: 128, r: 15 },
    { art: 'knotwilg', x: 555, y: 845, h: 128, r: 15 },
    { art: 'knotwilg', x: 690, y: 590, h: 128, r: 15 },
    { art: 'knotwilg', x: 1840, y: 1128, h: 128, r: 15 },
    { art: 'knotwilg', x: 2500, y: 1040, h: 128, r: 15 },
    { art: 'knotwilg', x: 2500, y: 840, h: 128, r: 15 },
    // Reeds in the marsh and on the river bank.
    { art: 'riet', x: 2030, y: 545, h: 84 },
    { art: 'riet', x: 2370, y: 560, h: 84 },
    { art: 'riet', x: 2260, y: 610, h: 76 },
    { art: 'riet', x: 760, y: 1418, h: 76 },
    { art: 'riet', x: 2140, y: 1418, h: 76 },
    { art: 'riet', x: 1230, y: 1568, h: 76 },
    { art: 'tree', x: 1000, y: 1690, h: 132, r: 15 },
    { art: 'tree', x: 1860, y: 1770, h: 132, r: 15 },
    { art: 'tree', x: 1170, y: 1800, h: 132, r: 15 },
    { art: 'tree', x: 1690, y: 600, h: 132, r: 15 },
    { art: 'tree', x: 1230, y: 560, h: 132, r: 15 },
    { art: 'tree', x: 2310, y: 850, h: 132, r: 15 },
  ],
  npcs: [
    // Jet the dike watcher, Sami at the weather hut, and opa Koos on his bench.
    { id: 'jet', x: 2246, y: 1134, face: 'kid-3', look: { skin: '#f3bd8c', hair: '#b0483a', shirt: '#ffd23f', pants: '#3b4f7a', shoes: '#2b1d14', cut: 'bun', body: 'adult', top: 'raincoat', bottom: 'wellies' } },
    { id: 'sami', x: 745, y: 470, face: 'kid-1', look: { skin: '#a8714a', hair: '#1f1611', shirt: '#4aa3e8', pants: '#55698a', shoes: '#ffffff', cut: 'curly', glasses: true, body: 'adult', top: 'hoodie' } },
    { id: 'koos', x: 1300, y: 1098, face: 'kid-2', look: { skin: '#ffd9bd', hair: '#e8e6e0', shirt: '#7bd389', pants: '#8a5a34', shoes: '#2b1d14', cut: 'short', cap: '#55698a', glasses: true, body: 'adult', top: 'stripes' } },
  ],
  // All ten jobs of the plan are here, so the island counts right from the start; the engine learns to
  // run them step by step (docs/waterland-plan.md, build order).
  jobs: [
    { id: 'punter', kind: 'water', task: 'punt', heal: 8, points: 2, need: 3 },
    { id: 'weer', kind: 'water', task: 'weather', heal: 8, points: 3, need: 4 },
    { id: 'spons', kind: 'water', task: 'sponge', heal: 12, points: 3, need: SPONGE_NEED },
    { id: 'regen', kind: 'water', task: 'rain', heal: 10, points: 3, need: RAIN_NEED },
    { id: 'dijk', kind: 'water', task: 'dike', heal: 12, points: 3, need: DIKE_NEED },
    { id: 'rivier', kind: 'water', task: 'river', heal: 12, points: 2, need: RIVER_NEED },
    { id: 'duin', kind: 'water', task: 'dune', heal: 10, points: 3, need: DUNE_NEED },
    { id: 'hitte', kind: 'water', task: 'heat', heal: 10, points: 2, need: HEAT_NEED },
    { id: 'droogte', kind: 'water', task: 'drought', heal: 8, points: 4, need: DROUGHT_NEED },
    { id: 'oefening', kind: 'water', task: 'drill', heal: 10, points: 5, need: DRILL_NEED },
  ],
};
