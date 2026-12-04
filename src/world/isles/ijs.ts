import { ring } from './shape';
import type { IsleDef } from './types';
import type { P } from '../geo';

// IJseiland: it is getting too warm and the ice melts. A research camp sits in the middle of the island;
// from there you measure the ice, find out what makes it melt and help the camp itself run cleaner.
// In the bay to the east lies the sea ice, where the polar bear hunts and the seals rest (see ice.ts).
//
// It is as big as Stadseiland and Boereneiland.
//
//                    glacier (stakes, blankets)
//     wind ridge                                       owl cliff
//                       research camp                      ┐
//     generator ·  shed · station · lab tent              bay: sea ice floes,
//                                                         ┘    polar bear, seals
//     fox dens      lake                                 walrus beach
//                         meltwater          shop
//                               pier

const WOBBLE = [1, 0.98, 1.02, 0.97, 1, 0.99, 1.03, 1, 1.01, 0.97, 1, 0.98, 1.02, 0.99];
/** Mountains along the rim. They stand in a drift of snow (the relief) instead of on a shadow. */
const MOUNTAINS = [
  { art: 'berg-twee', x: 870, y: 250, h: 230 },
  { art: 'berg', x: 1120, y: 250, h: 240 },
  { art: 'berg-twee', x: 1380, y: 255, h: 245 },
  { art: 'berg', x: 1650, y: 250, h: 230 },
  { art: 'berg', x: 440, y: 560, h: 210 },
  { art: 'berg-twee', x: 310, y: 780, h: 180 },
  { art: 'berg', x: 2290, y: 430, h: 190 },
];
const PIER = { x: 1370, y: 1924, w: 60, h: 168 };

/** The wobbly oval of the island, with the east side cut away for the bay. */
function withBay(points: P[], bay: P[]): P[] {
  return [...points.slice(0, 3), ...bay, ...points.slice(5)];
}

export const IJS: IsleDef = {
  id: 'ijs',
  geo: {
    w: 2800,
    h: 2250,
    start: { x: 1400, y: 1852 },
    sand: withBay(ring(1400, 1000, 1300, 980, WOBBLE), [[2560, 640], [2230, 760], [2040, 960], [2160, 1200], [2560, 1330]]),
    grass: withBay(ring(1400, 986, 1204, 896, WOBBLE), [[2470, 655], [2150, 790], [1955, 960], [2075, 1185], [2470, 1315]]),
    // The lake (it freezes once it is cold enough) and two pools of meltwater.
    ponds: [
      { x: 680, y: 1285, rx: 285, ry: 150 },
      { x: 1120, y: 1340, rx: 105, ry: 58 },
      { x: 1760, y: 1370, rx: 90, ry: 52 },
    ],
    patches: [
      // The camp: hard-trodden snow.
      { x: 1280, y: 930, rx: 380, ry: 175, colour: ['#b8bbb4', '#eef3f5'] },
    ],
    // Up north the glacier: ice on land, blue-white even on a warm day. It is raised ground (rise.ts): its top
    // stands high above the land, with a wall of ice in front, and a slope of snow where the path goes up onto it.
    // Around it rolling snow hills (the wind ridge under the turbines), bare ice and rocks.
    relief: {
      glacier: {
        outline: [[720, 330], [820, 190], [1050, 130], [1350, 110], [1650, 140], [1880, 230], [1960, 370], [1880, 480], [1700, 520], [1500, 560], [1300, 600], [1100, 590], [900, 540], [760, 450]],
        cap: [[900, 300], [1050, 190], [1350, 160], [1650, 190], [1800, 290], [1600, 320], [1350, 290], [1100, 320]],
        cracks: [
          [[990, 370], [1030, 392], [1065, 378], [1105, 402]],
          [[1290, 410], [1330, 432], [1370, 418], [1405, 438]],
          [[1580, 350], [1620, 374], [1665, 360], [1700, 384]],
          [[1500, 485], [1545, 503], [1585, 492]],
        ],
        high: 90,
        wall: 34,
        ramps: [{ x: 1345, w: 90, depth: 170 }],
      },
      drifts: MOUNTAINS.map((m) => ({ x: m.x + m.h * 0.04, y: m.y - m.h * 0.02, rx: m.h * 0.62, ry: m.h * 0.15 })),
      hills: [
        { x: 520, y: 740, rx: 270, ry: 135 },
        { x: 390, y: 540, rx: 140, ry: 80 },
        { x: 370, y: 1060, rx: 160, ry: 90 },
        { x: 560, y: 1610, rx: 190, ry: 95 },
        { x: 1050, y: 1790, rx: 160, ry: 70 },
        { x: 1880, y: 1660, rx: 200, ry: 95 },
        { x: 2170, y: 1530, rx: 120, ry: 62 },
        { x: 1960, y: 460, rx: 140, ry: 75 },
        { x: 2070, y: 340, rx: 130, ry: 75 },
      ],
      ice: [
        { x: 1600, y: 1690, rx: 95, ry: 40, tilt: -0.2 },
        { x: 300, y: 1310, rx: 85, ry: 36, tilt: 0.15 },
        { x: 1880, y: 860, rx: 75, ry: 32, tilt: -0.3 },
        { x: 830, y: 1410, rx: 60, ry: 26 },
        { x: 760, y: 250, rx: 70, ry: 30, tilt: 0.25 },
      ],
      rocks: [
        { x: 2070, y: 290, r: 34 },
        { x: 2175, y: 330, r: 26 },
        { x: 2040, y: 360, r: 20 },
        { x: 640, y: 830, r: 18 },
        { x: 1800, y: 1830, r: 26 },
        { x: 450, y: 1360, r: 20 },
      ],
    },
    paths: [
      // From the pier up to the camp, and on to the glacier.
      [[1400, 1935], [1400, 1500], [1350, 1150], [1335, 960], [1335, 720], [1350, 560]],
      // West: past the shed to the wind ridge.
      [[1350, 1150], [1050, 1160], [760, 1060], [560, 930]],
      // East: down to the shore of the bay.
      [[1350, 1150], [1650, 1180], [1880, 1090]],
      // South-west: to the dogs (by the lake).
      [[1400, 1560], [1150, 1620], [930, 1590]],
    ],
    pier: PIER,
    boat: { x: PIER.x + 120, y: PIER.y + 158 },
    shop: { x: 1640, y: 1560 },
    animals: [
      // The mothers of the young animals (the job 'jongen'): they live here from the start, and their young run back to them.
      { id: 'zeehond', art: 'zeehond', x: 1990, y: 1250, at: 0 },
      { id: 'ijsbeer', art: 'polarbear', x: 2010, y: 590, at: 0 },
      { id: 'poolvos', art: 'poolvos', x: 360, y: 860, at: 0 },
      { id: 'sneeuwuil', art: 'sneeuwuil', x: 2140, y: 330, at: 15, fly: true },
      { id: 'walrus', art: 'walrus', x: 2240, y: 1440, at: 35 },
      { id: 'rendier', art: 'rendier', x: 640, y: 560, at: 55 },
      { id: 'papegaaiduiker', art: 'papegaaiduiker', x: 2330, y: 520, at: 75, fly: true },
    ],
    theme: {
      sea: ['#7f97a3', '#3aa9e6'],
      // Grey slush when sick, white snow when healthy.
      sand: ['#b9c2c7', '#e6f5fc'],
      grass: ['#c2cbcf', '#f6fbfe'],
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
      // The land ends in a wall of ice above the sea; snow drifts and glints instead of grass.
      shelf: ['#7f949f', '#5fa9d8'],
      snow: true,
      // Too warm, it rains and thaws; healthy, it snows again.
      weather: { sick: { heat: 2, rain: 3, fog: 2, cloudy: 2 }, well: { snow: 5, partly: 2, wind: 2, fog: 1, sun: 1 } },
    },
  },
  props: [
    // Mountains along the rim: the glacier flows down out of the ones in the north.
    ...MOUNTAINS.map((m) => ({ ...m, r: Math.round(m.h * 0.34), shadow: false as const })),
    // Snowy pines along the coast, in little groves.
    { art: 'sneeuwden', x: 275, y: 990, h: 130, r: 16 }, { art: 'sneeuwden', x: 320, y: 1200, h: 140, r: 16 }, { art: 'sneeuwden', x: 385, y: 1330, h: 120, r: 16 }, { art: 'sneeuwden', x: 460, y: 1430, h: 135, r: 16 },
    { art: 'sneeuwden', x: 560, y: 1480, h: 120, r: 16 }, { art: 'sneeuwden', x: 930, y: 1760, h: 130, r: 16 }, { art: 'sneeuwden', x: 1010, y: 1790, h: 115, r: 16 }, { art: 'sneeuwden', x: 1680, y: 1810, h: 125, r: 16 },
    { art: 'sneeuwden', x: 1965, y: 1735, h: 145, r: 16 }, { art: 'sneeuwden', x: 1790, y: 1780, h: 115, r: 16 }, { art: 'sneeuwden', x: 2320, y: 1495, h: 140, r: 16 }, { art: 'sneeuwden', x: 2050, y: 1600, h: 115, r: 16 },
    { art: 'sneeuwden', x: 680, y: 325, h: 125, r: 16 }, { art: 'sneeuwden', x: 603, y: 370, h: 110, r: 16 },
    // And a few around the research camp.
    { art: 'sneeuwden', x: 780, y: 880, h: 130, r: 16 }, { art: 'sneeuwden', x: 700, y: 960, h: 115, r: 16 }, { art: 'sneeuwden', x: 1000, y: 680, h: 125, r: 16 }, { art: 'sneeuwden', x: 1700, y: 860, h: 135, r: 16 },
    { art: 'sneeuwden', x: 1780, y: 940, h: 115, r: 16 }, { art: 'sneeuwden', x: 1610, y: 770, h: 120, r: 16 }, { art: 'sneeuwden', x: 1560, y: 1075, h: 115, r: 16 },
    // Icebergs out at sea.
    { art: 'ijsberg', x: 150, y: 230, h: 170 },
    { art: 'ijsberg', x: 2700, y: 260, h: 150 },
    { art: 'ijsberg', x: 2690, y: 1760, h: 130 },
    // The camp: the shed for the sled, crates of gear, the weather mast.
    { art: 'schuur', x: 880, y: 960, h: 150, r: 50 },
    { art: 'poolkist-open', x: 1040, y: 1010, h: 54, r: 20 },
    { art: 'poolkist', x: 990, y: 1038, h: 48, r: 20 },
    // Across the path from the station, clear of its roof: pointing at one must never pick the other.
    { art: 'thermometer', x: 1405, y: 690, h: 80, r: 16, open: 'thermo' },
    { art: 'generator', x: 1600, y: 960, h: 88, r: 32 },
    // The research station: inside, a true-or-false game about the sea and the weather.
    { art: 'station', x: 1160, y: 860, h: 180, r: 58, room: { game: 'tf', topics: ['sea', 'weather'] } },
    // Olaf's sled dogs live here, far out on the north-east coast: the sled trail runs from here to the camp.
    { art: 'kennel', x: 2160, y: 585, h: 120, r: 58 },
    { art: 'ijsblok', x: 720, y: 640, h: 60, r: 22 },
    { art: 'ijsblok', x: 2120, y: 1520, h: 60, r: 22 },
  ],
  npcs: [
    { id: 'noor', x: 1250, y: 990, face: 'kid-3', look: { skin: '#ffd9bd', hair: '#f2c14e', shirt: '#ff6b5e', pants: '#3b4f7a', shoes: '#2b1d14', cut: 'tails', cap: '#ff6b5e', hat: 'beanie', body: 'adult', top: 'coat' } },
    { id: 'olaf', x: 2250, y: 735, face: 'kid-2', look: { skin: '#f3bd8c', hair: '#6b3f22', shirt: '#4aa3e8', pants: '#55698a', shoes: '#2b1d14', cap: '#4aa3e8', hat: 'beanie', glasses: true, body: 'adult', top: 'coat' } },
  ],
  // The plan (docs/ijseiland-plan.md) replaces the old jobs step by step: the sled, the power and the science are new.
  jobs: [
    // Harness Olaf's four dogs (4), then drive the sled up to the camp (1).
    { id: 'slee', kind: 'ice', task: 'sled', heal: 8, points: 2, need: 5 },
    // Three wind turbines and two solar panels from the ship (5), then the diesel off (1).
    { id: 'stroom', kind: 'ice', task: 'power', heal: 12, points: 3, need: 6 },
    // Read the five melt stakes on the glacier (5), then hang the notes on the board in the camp (1).
    { id: 'meten', kind: 'ice', task: 'measure', heal: 12, points: 3, need: 6 },
    // Drill three ice cores and look at the old air in them, in the freezer by the station.
    { id: 'boorkern', kind: 'ice', task: 'core', heal: 12, points: 3, need: 3 },
    // Light and dark: the cloth test in the experiment hut (1), cause and effect at the shore-power post (1),
    // the ship at the harbour onto shore power (1), and its soot swept off the snow (4).
    { id: 'wit', kind: 'ice', task: 'white', heal: 12, points: 3, need: 7 },
    // Ice on land raises the sea, ice in the sea doesn't: the ice-cube test (1), the little map (1), the ice
    // cave with its meltwater stream (1), and the photo wall's then and now (1).
    { id: 'glas', kind: 'ice', task: 'glass', heal: 12, points: 3, need: 4 },
    {
      id: 'jongen',
      kind: 'sort',
      heal: 12,
      points: 1,
      // The young run from you: a game of tag. Each goes to its mother, who walks about like every animal.
      catch: true,
      items: [
        { id: 'z1', art: 'zeehond', x: 2200, y: 1360, to: 'zeehond', h: 34 },
        { id: 'z2', art: 'zeehond', x: 1880, y: 1700, to: 'zeehond', h: 34 },
        { id: 'b1', art: 'polarbear', x: 560, y: 440, to: 'polarbear', h: 38 },
        { id: 'b2', art: 'polarbear', x: 1880, y: 330, to: 'polarbear', h: 38 },
        { id: 'f1', art: 'poolvos', x: 300, y: 1050, to: 'poolvos', h: 34 },
        { id: 'f2', art: 'poolvos', x: 640, y: 1580, to: 'poolvos', h: 34 },
      ],
      bins: [
        { id: 'zeehond', art: 'zeehond', x: 1990, y: 1250, h: 84, animal: 'zeehond' },
        { id: 'polarbear', art: 'polarbear', x: 2010, y: 590, h: 100, animal: 'ijsbeer' },
        { id: 'poolvos', art: 'poolvos', x: 360, y: 860, h: 78, animal: 'poolvos' },
      ],
    },
    // Skating: measure the lake ice (1), then win a race on it (1). The lake stays open at all times, so a child
    // who did this before the job came up has it done at once.
    { id: 'schaatsen', kind: 'ice', task: 'skate', heal: 10, points: 3, need: 2 },
    // The report: fill in Noor's logbook at the board (1), carry it to the radio post (1), and send it to the
    // other islands, tuning in to each in turn (1).
    { id: 'rapport', kind: 'ice', task: 'report', heal: 10, points: 4, need: 3 },
  ],
  ice: {
    // A row of three from the shore out to the bear's floe (they only join up once the island is cold again),
    // and four on their own around them, for the seals.
    floes: [
      { x: 2165, y: 985, r: 120 },
      { x: 2350, y: 975, r: 120 },
      { x: 2540, y: 995, r: 130 },
      { x: 2420, y: 790, r: 90 },
      { x: 2440, y: 1185, r: 95 },
      { x: 2700, y: 1230, r: 90 },
      { x: 2690, y: 770, r: 85 },
    ],
    bearFloe: 2,
    bearLand: [2010, 1660],
    camp: [1280, 930],
    kennel: [2160, 585],
    dogs: 4,
    sled: [2330, 675],
    trail: [[2330, 675], [2120, 720], [1930, 770], [1760, 810], [1655, 808], [1530, 788], [1400, 790]],
    cargo: [1560, 1800],
    turbines: [[400, 730], [540, 650], [670, 770]],
    panels: [[985, 815], [1050, 760]],
    generator: [1600, 960],
    meter: [1060, 935],
    // Each melted a different amount (1 to 5 stripes), so the board is a puzzle: the most at the low edge
    // near the camp and on the sunny east side, the least high up in the middle.
    stakes: [
      { x: 980, y: 330, now: 6, before: 3 },
      { x: 1240, y: 300, now: 4, before: 3 },
      { x: 1480, y: 310, now: 5, before: 3 },
      { x: 1700, y: 380, now: 6, before: 2 },
      { x: 1060, y: 520, now: 7, before: 2 },
    ],
    drill: [1420, 470],
    freezer: [1268, 900],
    board: [1420, 1010],
    hut: [1756, 1079],
    cave: [1640, 541],
    ship: [1870, 2085],
    post: [1715, 1893],
    quay: [1760, 1925],
    soot: [[1655, 1710], [1780, 1680], [1807, 1880], [1886, 1808]],
    photo: [1132, 1100],
    radio: [1500, 860],
    snowman: [1250, 1790],
  },
};

