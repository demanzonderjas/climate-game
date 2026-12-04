import { SEA } from './shape';
import type { P } from '../geo';
import { s, sp, W_CANAL, W_MARSH, W_RIVER, W_SQUARE } from '../water/spread';
import type { IsleDef } from './types';
import { SPONGE_NEED } from '../water/spongeMap';
import { RAIN_NEED } from '../water/rainMap';
import { DIKE_NEED } from '../water/dikeMap';
import { RIVER_NEED } from '../water/riverMap';
import { DUNE_NEED } from '../water/duneMap';
import { HEAT_CAT, HEAT_NEED } from '../water/heatMap';
import { DROUGHT_NEED } from '../water/droughtMap';
import { DRILL_NEED } from '../water/drillMap';

// Waterland: low land behind a dike. The earth is warming, so the showers are heavier, the sea is higher
// and the summers are hotter and drier. Here you do not stop that (the other islands do): you get the
// island ready for it. The storms and the hot days keep coming, but they stop doing harm.
//
// It is half as big again as Stadseiland, Boereneiland and IJseiland (../water/spread.ts), so the town has room. The water itself (the river, the ditches, the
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
//                          pier  (shop north of the bridge)

const WOBBLE = [1, 0.98, 1.02, 0.97, 1, 0.99, 1.03, 1, 1.01, 0.97, 1, 0.98, 1.02, 0.99];
/** How far south the coast lies: the beach starts just past the river, so there is no empty strip there. */
const SOUTH = 1820;
/** An oval coast whose south half is flatter than its north half, so the south coast lies close to the river. */
function coast(cx: number, cy: number, rx: number, north: number, south: number): P[] {
  return WOBBLE.map((f, i) => {
    const a = (i / WOBBLE.length) * Math.PI * 2 - Math.PI / 2;
    const ry = Math.sin(a) > 0 ? south : north;
    return [Math.round(cx + Math.cos(a) * rx * f), Math.round(cy + Math.sin(a) * ry * f)];
  });
}
// Every place below is in plan units (see ../water/spread.ts): the island is SPREAD times as big, the things on it are not.
/** The pier: from the land at the south coast out into the sea. */
const PIER = { x: s(1400) - 30, y: s(SOUTH) - 56, w: 60, h: 168 };
/** The square in the middle of the town. */
const SQUARE = W_SQUARE;
/** How far south the canal lies: the ditch along the foot of the dike that the punt goes on. */
const CANAL = W_CANAL;
/** How far east the two waterways to the north lie: to the weather station, and to the marsh. */
const POLDER = s(1000);
const MARSH = s(2440);
/** A bridge over a waterway, by its middle. */
const span = (over: 'river' | 'ditch', x: number, y: number, w: number, h: number) => ({ over, x: x - w / 2, y: y - h / 2, w, h });
/** Pools at the ends of waterways; landing stages beside them. */
const POOLS = [
  // By the pumping mill, at the weather station, where the Moerasvaart leaves the dike canal, and in the marsh.
  { x: s(545), y: CANAL - 10, rx: 85, ry: 40 },
  { x: s(1020), y: s(640), rx: 46, ry: 52 },
  { x: s(2446), y: CANAL - 10, rx: 72, ry: 42 },
  { x: MARSH - 14, y: s(660), rx: 52, ry: 56 },
  // A pond off the canal below the square, with the islet of the height pole in it: only the punt gets you there.
  { x: s(1950), y: CANAL - 70, rx: 170, ry: 95 },
];
/** The islet in that pond: the height pole stands on it, with water all round. */
const ISLET = { x: s(1950), y: CANAL - 72, rx: 80, ry: 36 };

export const WATER: IsleDef = {
  id: 'water',
  geo: {
    w: s(2800),
    h: s(SOUTH + 270),
    start: { x: s(1400), y: s(SOUTH) - 128 },
    // The beach is as wide as on the other islands; the green inside it is SPREAD times as big.
    sand: coast(s(1400), s(1000), s(1300), s(980), s(SOUTH - 1000)),
    grass: coast(s(1400), s(986), s(1300) - 96, s(980) - 84, s(SOUTH - 986) - 84),
    // The pool in the marsh.
    ponds: [{ x: W_MARSH.x, y: W_MARSH.y - s(40), rx: s(150), ry: s(66) }],
    patches: [
      // The marsh around its pool: dark and soggy.
      { ...W_MARSH, colour: ['#8f8f6b', '#79c267'] },
      // The floodplain between the dike and the river: rough grass that may get wet.
      { x: s(1400), y: s(1350), rx: s(1040), ry: s(82), colour: ['#a3a379', '#93dd62'] },
      // The terp in the floodplain: the one dry place when the river is high. Raised ground (rise.ts).
      { x: s(640), y: s(1345), rx: s(138), ry: s(64), colour: ['#b3b287', '#b4ee7c'], rise: 48 },
      // The square: paved from side to side.
      { ...SQUARE, colour: ['#a9a69d', '#d8d2c2'] },
    ],
    paths: [
      // From the pier over the bridge and the dike to the square.
      [[s(1400), s(SOUTH) - 70], sp(1400, 1300), [SQUARE.x, SQUARE.y]],
      // North: to the dunes and the sea.
      [[SQUARE.x, SQUARE.y], sp(1400, 760), sp(1400, 560), sp(1400, 420)],
      // West, then north past the polder to the weather hut.
      // (It keeps east of the Poldervaart and goes round its end.)
      [[SQUARE.x, SQUARE.y], sp(1240, 975), sp(1124, 950), sp(1124, 800), sp(1124, 700), sp(1068, 540), sp(930, 500)],
      // East to the dike watch house, and on to the marsh.
      [[SQUARE.x, SQUARE.y], sp(1650, 960), sp(1950, 980), sp(2150, 900)],
      [sp(2150, 900), sp(2190, 760), sp(2170, 660)],
    ],
    // Lanes to the doors, so every house stands on a street and not loose in the grass.
    lanes: [
      // Huis-a and huis-c: from the front of the garden (between its two beds runs a tile path of its own to the door) down to the road.
      [[s(1210) + 5, s(840) + 108], [s(1210) + 5, s(840) + 170], [s(1210) + 5, s(980) - 10]],
      [[s(1860), s(830) + 117], [s(1860), s(830) + 170], [s(1860), s(980) - 18]],
      // The school: from its door across the school yard to the road, between two of the shade trees of the hot day.
      [[s(1640), s(810) + 30], [s(1640) - 20, s(880)], [s(1640) - 33, s(917)], [s(1640) - 40, s(962)]],
      // Behind the dike: a little street from opa Koos's door past huis-b, over the road from the bridge.
      [[s(1195) - 15, s(1105) + 10], [s(1195) - 12, s(1105) + 68], [s(1400), s(1105) + 68], [s(1610) - 60, s(1105) + 54], [s(1610) - 44, s(1105) + 36]],
      // The dike watch house: round its west side up to the road to the marsh.
      [[s(2180) + 16, s(1080) + 40], [s(2180) - 120, s(1080) + 30], [s(2180) - 125, s(960)], [s(2150) - 40, s(900) + 10]],
    ],
    pier: PIER,
    boat: { x: PIER.x + 120, y: PIER.y + 158 },
    // The shop stands on the floodplain, just north of the river bridge.
    shop: { x: s(1650), y: s(1405) },
    animals: [
      // Opa Koos's cat: there from the start. On a hot day she goes looking for a water bowl (see ../water/heat.ts).
      // Her id is not 'kat': names and greetings are kept by id, and Stadseiland has a cat of its own.
      { id: 'poes', art: 'kat', x: HEAT_CAT[0], y: HEAT_CAT[1], at: 0 },
      { id: 'libel', art: 'libel', x: s(1470), y: s(1100), at: 10, fly: true },
      // The heron fishes in the ring ditch of the polder.
      { id: 'reiger', art: 'reiger', x: s(590), y: s(905), at: 20 },
      { id: 'ooievaar', art: 'ooievaar', x: s(640), y: s(1340), at: 30 },
      // The lapwing nests in the lower field of the polder, the godwit in the upper one.
      { id: 'kievit', art: 'kievit', x: s(800), y: s(1040), at: 40, fly: true },
      { id: 'grutto', art: 'grutto', x: s(800), y: s(780), at: 50 },
      // The coot paddles in the pond round the islet of the height pole.
      { id: 'meerkoet', art: 'meerkoet', x: s(1950) + 118, y: CANAL - 62, at: 58, swim: true },
      { id: 'otter', art: 'otter', x: s(2060), y: s(1400), at: 65 },
      // The kingfisher by the pollard willow on the canal: it needs clear water to see its fish.
      { id: 'ijsvogel', art: 'ijsvogel', x: s(1810) - 40, y: CANAL - 100, at: 72, fly: true },
      // The beaver in the marsh, between the willows along the Moerasvaart.
      { id: 'bever', art: 'bever', x: MARSH + 70, y: s(950), at: 78 },
      { id: 'lepelaar', art: 'lepelaar', x: s(2030), y: s(650), at: 85 },
      // The avocet wades on the wet floodplain by the river.
      { id: 'kluut', art: 'kluut', x: s(1180), y: s(1395), at: 92 },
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
    river: { line: [sp(100, 1480), sp(500, 1500), sp(900, 1488), sp(1400, 1495), sp(1900, 1503), sp(2300, 1485), sp(2720, 1500)], half: 60 },
    ditches: [
      // The canal along the inside foot of the dike: wide enough for the punt.
      // It begins in the pool by the mill and ends in the one where the Moerasvaart leaves it.
      [[POOLS[0].x - 45, CANAL], [POOLS[2].x + 24, CANAL]],
      // The Poldervaart, along the east side of the polder to the weather station, and the Moerasvaart to the marsh.
      [[POLDER, s(642)], [POLDER, CANAL]],
      [[MARSH, s(660)], [MARSH, CANAL]],
      // The rest of the ring around the two fields of the polder, and the ditch between them.
      [sp(620, 640), [s(620), CANAL]],
      [sp(620, 640), [POLDER, s(640)]],
      [sp(620, 900), [POLDER, s(900)]],
    ],
    ditchHalf: 14,
    canal: { ditches: [0, 1, 2], half: 24 },
    pools: POOLS,
    stages: [
      { x: POOLS[0].x, y: POOLS[0].y - 46 },
      { x: POOLS[1].x, y: POOLS[1].y - 58 },
      { x: POOLS[3].x - 60, y: POOLS[3].y, tall: true },
    ],
    drift: [[s(700), CANAL], [s(1150), CANAL], [s(1700), CANAL], [s(1880), CANAL], [POLDER, s(840)], [POLDER, s(730)], [MARSH, s(940)], [MARSH, s(780)]],
    crossings: [
      span('river', s(1400), W_RIVER, 72, 150),
      // Where the path from the square goes over the canal, and two more little bridges to the dike. All three
      // are drawbridges: down for walking, and up (with the lever beside them) to let the punt through.
      span('ditch', s(1400), CANAL, 60, 62),
      span('ditch', s(812), CANAL, 44, 62),
      span('ditch', s(2112), CANAL, 44, 62),
      // Into the fields: a drawbridge over the Poldervaart, and a plank from one field to the other.
      span('ditch', POLDER, s(1013), 64, 46),
      span('ditch', s(815), s(900), 50, 40),
    ],
    dike: { line: [sp(330, 1250), sp(900, 1240), sp(1400, 1245), sp(1900, 1240), sp(2470, 1250)], half: 26 },
    dikePaths: [sp(1400, 1245)],
    basins: [
      // The paved places: rain has nowhere to go until the tiles are out and the gutters lead somewhere.
      { id: 'plein', x: SQUARE.x, y: SQUARE.y, rx: s(150), ry: s(68), from: 'rain', fix: 'sponge' },
      { id: 'schoolplein', x: s(1640), y: s(880), rx: 96, ry: 40, from: 'rain', fix: 'sponge' },
      { id: 'straat', x: s(1400), y: s(1110), rx: 60, ry: 44, from: 'rain', fix: 'rain' },
      // The floodplain: it fills whenever the river is high. That is what it is for.
      { id: 'uiterwaard-west', x: s(1060), y: s(1372), rx: s(250), ry: 60, from: 'river', at: 0.55 },
      { id: 'uiterwaard-oost', x: s(2010), y: s(1375), rx: s(250), ry: 62, from: 'river', at: 0.55 },
      // The low stretch of the dike: a very high river comes over it.
      { id: 'dijkgat', x: s(1720), y: CANAL - 60, rx: s(75), ry: 40, from: 'river', at: 0.86, fix: 'dike' },
      // The gap in the dunes: a storm drives the sea through it.
      { id: 'duinpan', x: s(1400), y: s(440), rx: s(135), ry: s(46), from: 'sea', at: 0.8, fix: 'dune' },
    ],
    fields: [
      { x: s(644), y: s(664), w: s(332), h: s(212) },
      { x: s(644), y: s(924), w: s(332), h: s(237) },
    ],
    dunes: [
      { x: s(900), y: s(300), rx: s(210), ry: s(78) },
      { x: s(1160), y: s(255), rx: s(200), ry: s(84) },
      { x: s(1640), y: s(255), rx: s(200), ry: s(84) },
      { x: s(1920), y: s(305), rx: s(200), ry: s(76) },
    ],
    gauge: [s(1400) + 66, W_RIVER - 33],
    // Job 1: life jackets at the dike watch house, the punt in the canal below them, and the ride to the islet
    // with the height pole. The punt lies east of the first drawbridge, so the ride begins with opening it.
    rack: [s(2332), CANAL - 50],
    mooring: s(2290),
    // The landing is the jetty of the islet, just below the square.
    landing: ISLET.x,
    islet: ISLET,
    pole: [ISLET.x + 20, ISLET.y + 4],
    // Job 2: Sami's weather station, and opa Koos's diary on the table by his house.
    rainGauge: sp(900, 440),
    hut: sp(830, 430),
    diary: sp(1340, 1118),
  },
  // Bikes to ride from the start: one by the pier where you arrive, and two in town (the square, the school).
  bikes: [
    [s(1400) + 72, s(SOUTH) - 150],
    [SQUARE.x - 150, SQUARE.y + 40],
    [s(1640) + 90, s(880) - 20],
  ],
  props: [
    // The town around the square. The school has a quiz inside.
    { art: 'school', x: s(1640), y: s(810), h: 175, r: 55, room: { game: 'quiz', topics: ['weather', 'nature'] } },
    { art: 'huis-a', x: s(1210), y: s(840), h: 205, r: 54, base: 0.1 },
    { art: 'huis-c', x: s(1860), y: s(830), h: 190, r: 62, base: 0.1 },
    { art: 'huis-b', x: s(1610), y: s(1105), h: 170, r: 66, base: 0.1 },
    // Opa Koos lives here.
    { art: 'house', x: s(1195), y: s(1105), h: 150, r: 52, base: 0.12 },
    // The dike watch house and the mill that pumps the polder dry. (The weather hut is the engine's: see `water.hut`.)
    { art: 'dijkhuis', x: s(2180), y: s(1080), h: 180, r: 58, base: 0.1 },
    { art: 'poldermolen', x: s(545) - 65, y: POOLS[0].y - 88, h: 250, r: 52 },
    // Pollard willows along the ditches.
    { art: 'knotwilg', x: s(620) - 65, y: s(720), h: 128, r: 15 },
    { art: 'knotwilg', x: s(620) - 65, y: s(845), h: 128, r: 15 },
    { art: 'knotwilg', x: s(690), y: s(640) - 50, h: 128, r: 15 },
    { art: 'knotwilg', x: s(1810), y: CANAL - 112, h: 128, r: 15 },
    { art: 'knotwilg', x: MARSH + 60, y: s(1040), h: 128, r: 15 },
    { art: 'knotwilg', x: MARSH + 60, y: s(840), h: 128, r: 15 },
    // Reeds in the marsh and on the river bank.
    { art: 'riet', x: s(2030), y: s(545), h: 84 },
    { art: 'riet', x: s(2370), y: s(560), h: 84 },
    { art: 'riet', x: s(2260), y: s(610), h: 76 },
    { art: 'riet', x: s(760), y: W_RIVER - 77, h: 76 },
    { art: 'riet', x: s(2140), y: W_RIVER - 77, h: 76 },
    { art: 'riet', x: s(1230), y: W_RIVER + 73, h: 76 },
    // Reeds on the islet of the height pole.
    { art: 'riet', x: s(1950) - 44, y: CANAL - 60, h: 58 },
    { art: 'tree', x: s(1080), y: s(1640), h: 132, r: 15 },
    { art: 'tree', x: s(1760), y: s(1650), h: 132, r: 15 },
    { art: 'tree', x: s(1690), y: s(600), h: 132, r: 15 },
    { art: 'tree', x: s(1230), y: s(560), h: 132, r: 15 },
    { art: 'tree', x: s(2310), y: s(850), h: 132, r: 15 },
  ],
  npcs: [
    // Jet the dike watcher, Sami at the weather hut, and opa Koos on his bench.
    { id: 'jet', x: s(2246), y: s(1134), face: 'kid-3', look: { skin: '#f3bd8c', hair: '#b0483a', shirt: '#ffd23f', pants: '#3b4f7a', shoes: '#2b1d14', cut: 'bun', body: 'adult', top: 'raincoat', bottom: 'wellies' } },
    { id: 'sami', x: s(745), y: s(470), face: 'kid-1', look: { skin: '#a8714a', hair: '#1f1611', shirt: '#4aa3e8', pants: '#55698a', shoes: '#ffffff', cut: 'curly', glasses: true, body: 'adult', top: 'hoodie' } },
    { id: 'koos', x: s(1300), y: s(1098), face: 'kid-2', look: { skin: '#ffd9bd', hair: '#e8e6e0', shirt: '#7bd389', pants: '#8a5a34', shoes: '#2b1d14', cut: 'short', cap: '#55698a', glasses: true, body: 'adult', top: 'stripes' } },
  ],
  // All ten jobs of the plan are here, so the island counts right from the start; the engine learns to
  // run them step by step (docs/waterland-plan.md, build order).
  jobs: [
    { id: 'punter', kind: 'water', task: 'punt', heal: 8, points: 2, need: 3 },
    { id: 'weer', kind: 'water', task: 'weather', heal: 8, points: 3, need: 4 },
    { id: 'spons', kind: 'water', task: 'sponge', heal: 10, points: 3, need: SPONGE_NEED },
    { id: 'regen', kind: 'water', task: 'rain', heal: 10, points: 3, need: RAIN_NEED },
    { id: 'dijk', kind: 'water', task: 'dike', heal: 10, points: 3, need: DIKE_NEED },
    { id: 'rivier', kind: 'water', task: 'river', heal: 10, points: 2, need: RIVER_NEED },
    { id: 'duin', kind: 'water', task: 'dune', heal: 10, points: 3, need: DUNE_NEED },
    { id: 'hitte', kind: 'water', task: 'heat', heal: 10, points: 2, need: HEAT_NEED },
    { id: 'droogte', kind: 'water', task: 'drought', heal: 8, points: 4, need: DROUGHT_NEED },
    // Fierljeppen: jump the greppel (1), then the sloot, where you climb yourself (1). The game stays open at all
    // times, so courses jumped before the job came up count at once.
    { id: 'springen', kind: 'water', task: 'jump', heal: 8, points: 3, need: 2 },
    { id: 'oefening', kind: 'water', task: 'drill', heal: 8, points: 5, need: DRILL_NEED },
  ],
};
