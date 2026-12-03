import { ring, SEA } from './shape';
import type { IsleDef } from './types';

// Boereneiland: a real farm. The land is dry and bare, the cows stand inside all day eating soy from far
// away, and the food in the shop comes by ship and lorry. You make it a farm that grows its own food again:
// drive the tractor, sow your own beds, make compost, keep the aphids off with ladybugs (no poison),
// harvest, bring the cows out onto the grass, learn what meat and dairy do, and sell it all on market day.
//
// It is as big as Stadseiland. The farm itself (beds that really grow, chickens that lay eggs, the
// tractor, the mill, the market) lives in farm.ts; this file only says where everything is.
//
//            orchard (trees, bees, duck pond)
//     mill        farmhouse   stable        meadow (cows, sheep, pond)
//                 seed cart   tractor      gate
//     field (12 beds)                        barn
//     sty   coop      market      shop
//                        pier                  harbour (quay, crane, ship)

const WOBBLE = [1, 0.98, 1.02, 0.97, 1, 0.99, 1.03, 1, 1.01, 0.97, 1, 0.98, 1.02, 0.99];
const PIER = { x: 1370, y: 1924, w: 60, h: 168 };

/** The beds in the field: four columns, three rows. */
const BEDS: [number, number][] = [];
for (const y of [880, 1000, 1120]) for (const x of [420, 565, 710, 855]) BEDS.push([x, y]);

export const BOER: IsleDef = {
  id: 'boer',
  geo: {
    w: 2800,
    h: 2250,
    start: { x: 1400, y: 1852 },
    sand: ring(1400, 1000, 1300, 980, WOBBLE),
    grass: ring(1400, 986, 1204, 896, WOBBLE),
    // The meadow pond, and the duck pond in front of the orchard.
    ponds: [{ x: 2200, y: 960, rx: 96, ry: 56 }, { x: 1420, y: 470, rx: 112, ry: 50 }],
    patches: [
      // The field: bare earth, whatever the weather (the beds are drawn on it by the farm).
      { x: 638, y: 1000, rx: 330, ry: 205, colour: ['#b29a6c', '#a88458'] },
      // The meadow: brown and trampled while the cows are inside, lush once they graze.
      { x: 2165, y: 910, rx: 250, ry: 280, colour: ['#b3a777', '#7fd65a'] },
      // The mill on its little hill.
      { x: 640, y: 500, rx: 170, ry: 110, colour: ['#b8ad80', '#97e36a'] },
      // The farmyard: hard earth.
      { x: 1400, y: 900, rx: 290, ry: 150, colour: ['#b9a985', '#d8c497'] },
      // Mud for the pigs.
      { x: 670, y: 1470, rx: 80, ry: 36, colour: ['#7d6145', '#8a6a48'] },
    ],
    paths: [
      [[1400, 1935], [1400, 1700], [1400, 1300], [1400, 900], [1400, 640]],
      [[1400, 1100], [1160, 1085], [960, 1060]],
      [[1400, 1100], [1660, 1075], [1880, 1010]],
      [[1400, 640], [1100, 580], [780, 560]],
      // Up to the cheese dairy, above the meadow.
      [[1400, 640], [1750, 610], [2060, 600]],
      // The road the lorries take from the harbour to the shop.
      [[1730, 1590], [1880, 1708], [1990, 1770]],
      // The farm lane to the slaughterhouse, below the coop.
      [[1400, 1760], [1160, 1775], [960, 1750]],
    ],
    pier: PIER,
    boat: { x: PIER.x + 120, y: PIER.y + 158 },
    shop: { x: 1640, y: 1530 },
    animals: [
      // Wild animals that come back when the farm works with nature. (The hens, sheep, pigs and cows
      // live on the farm from the start: they are kept, they do not "come back".)
      { id: 'vlinder', art: 'g-butterfly', x: 1050, y: 1490, at: 12, fly: true },
      { id: 'egel', art: 'g-hedgehog', x: 2080, y: 760, at: 30 },
      { id: 'kikker', art: 'g-frog', x: 2110, y: 1010, at: 45 },
      { id: 'honingbij', art: 'bee', x: 1310, y: 400, at: 55, fly: true },
      { id: 'haas', art: 'g-rabbit', x: 2310, y: 780, at: 75 },
    ],
    flowers: [
      { art: 'g-cornflower', x: 1150, y: 410, at: 40 },
      { art: 'g-poppy', x: 1230, y: 455, at: 50 },
      { art: 'g-sunflower', x: 1700, y: 430, at: 60 },
      { art: 'g-clover', x: 1790, y: 455, at: 70 },
      { art: 'g-daisy', x: 1100, y: 470, at: 80 },
    ],
    theme: {
      sea: SEA,
      sand: ['#cdbf98', '#ffe7a6'],
      // Dry and yellow when sick, lush when healthy.
      grass: ['#b9aa7a', '#86d45c'],
      grassEdge: ['#a39468', '#6cc447'],
      tuft: ['#a59667', '#62b945'],
      pathEdge: ['#9b8a66', '#c9a76e'],
      path: ['#b7a57f', '#e6c68c'],
      pond: ['#8f9477', '#5cc8f4'],
      pondEdge: ['#a99a74', '#d9c18a'],
      haze: [160, 128, 72],
      hazeMax: 0.26,
      smog: false,
      // A sick farm dries out in heat and wind; a healthy one gets sun and enough rain.
      weather: { sick: { heat: 3, cloudy: 2, wind: 2, rain: 1 }, well: { sun: 4, partly: 3, drizzle: 2, rain: 3, wind: 2 } },
    },
  },
  farm: {
    beds: BEDS,
    crops: ['wortel', 'sla', 'tomaat', 'aardappel', 'bonen', 'tarwe', 'pompoen', 'aardbei'],
    seeds: [1170, 1240],
    barrels: [[1040, 840], [330, 820]],
    heap: [975, 1265],
    tractor: [990, 950],
    mill: [640, 500],
    kitchen: [1180, 780],
    stable: [1650, 780],
    scraps: [
      { art: 'schillen', at: [1275, 925] }, // in the farmyard, in front of the farmhouse
      { art: 'mest', at: [1775, 830] }, // at the cow stable door: the cows inside make it
      { art: 'leaves', at: [1315, 335] }, // under the apple trees in the orchard
      { art: 'eggshell', at: [1170, 1365] }, // by the chicken coop
    ],
    bugs: [770, 1290],
    // The poison by the field, where a farmer would reach for it (the spray first), and the chemobox a few steps away.
    poisons: [
      { art: 'gifspuit', at: [870, 1215] },
      { art: 'onkruidgif', at: [905, 1240] },
      { art: 'gif-fles', at: [840, 1245] },
    ],
    chemo: [960, 1170],
    // The wheelbarrow by the field: three crops at a time to the market stall.
    barrow: [600, 1225],
    coop: { x: 900, y: 1390, w: 240, h: 190, gate: [1060, 1580] },
    meadow: { x: 1940, y: 650, w: 460, h: 520, gate: [1940, 1010] },
    sty: { x: 570, y: 1400, w: 230, h: 150, gate: [685, 1550] },
    orchard: [[1060, 330], [1230, 260], [1400, 230], [1570, 260], [1740, 330]],
    // The runner ducks: their house beside the pond in front of the orchard (job 'eenden').
    ducks: { house: [1590, 500], pond: [1420, 470] },
    stall: [1272, 1625],
    harbour: {
      quay: { x: 1900, y: 1690, w: 390, h: 160 },
      crane: [2170, 1775],
      // Between the crane's legs.
      stack: [2170, 1772],
      ship: [2410, 1840],
      road: [[1985, 1768], [1880, 1708], [1770, 1615]],
    },
    cows: 4,
    dairy: [2180, 560],
    // Below the sty and the coop: the slaughterhouse. Beside the market: the butcher's (the job 'slager').
    slaughter: [905, 1770],
    butcher: [1545, 1270],
  },
  props: [
    // The barn: a game inside, and the shelf with the poison spray.
    { art: 'schuur', x: 1840, y: 1410, h: 210, r: 72, room: { game: 'search', topics: ['farm'] } },
    // De Waag: weigh what a plate of beans, chicken, pork or beef costs in plants, water, land and CO2.
    { art: 'waag', x: 2270, y: 1330, h: 190, r: 64, room: { game: 'waag' } },
    // The cheese dairy, above the meadow: the milk goes in, you go in to make cheese (see farm.ts).
    { art: 'kaasmakerij', x: 2180, y: 560, h: 210, r: 70 },
    { art: 'vogelverschrikker', x: 470, y: 1265, h: 120, r: 14 },
    { art: 'tree', x: 420, y: 700, h: 132, r: 15 },
    { art: 'tree', x: 2440, y: 1230, h: 132, r: 15 },
    { art: 'tree', x: 2050, y: 1520, h: 132, r: 15 },
  ],
  npcs: [
    { id: 'bram', x: 1045, y: 1010, face: 'kid-2', look: { skin: '#f3bd8c', hair: '#f2c14e', shirt: '#4aa3e8', pants: '#8a5a34', shoes: '#2b1d14', cap: '#f3d27a', hat: 'straw', body: 'adult', bottom: 'overalls' } },
    { id: 'lotte', x: 1075, y: 1700, face: 'kid-3', look: { skin: '#ffd9bd', hair: '#b0483a', shirt: '#ffffff', pants: '#3b4f7a', shoes: '#2b1d14', cut: 'tails', cap: '#ffffff', hat: 'cap', body: 'adult', top: 'coat', bottom: 'wellies' } },
    { id: 'ruud', x: 1462, y: 1300, face: 'kid-1', look: { skin: '#d99a66', hair: '#2b1d14', shirt: '#ffffff', pants: '#3b4f7a', shoes: '#2b1d14', cut: 'curly', body: 'adult', top: 'stripes' } },
    { id: 'anna', x: 1345, y: 860, face: 'kid-3', look: { skin: '#a86a3d', hair: '#2b1d14', shirt: '#ff6b5e', pants: '#3b4f7a', shoes: '#ffffff', cut: 'bun', body: 'adult', top: 'stripes', bottom: 'wellies' } },
  ],
  jobs: [
    { id: 'ploegen', kind: 'farm', task: 'plough', heal: 6, points: 1, need: 12 },
    { id: 'compost', kind: 'farm', task: 'compost', heal: 10, points: 2, need: 12 },
    { id: 'zaaien', kind: 'farm', task: 'sow', heal: 10, points: 1, need: 12 },
    { id: 'beestjes', kind: 'farm', task: 'pests', heal: 10, points: 2, need: 7 }, // 4 beds, then 3 poisons in the chemobox
    // Slugs eat the orchard: open the duck house, bring the runner ducks to the trees, the slug hunt (Slakken.tsx).
    { id: 'eenden', kind: 'farm', task: 'ducks', heal: 6, points: 3, need: 3 },
    { id: 'oogst', kind: 'farm', task: 'harvest', heal: 8, points: 1, need: 8 },
    { id: 'koeien', kind: 'farm', task: 'herd', heal: 10, points: 3, need: 4 },
    // Milk the cows in the meadow, carry the milk to the cheese dairy and make cheese there (Kaas.tsx).
    { id: 'kaas', kind: 'farm', task: 'cheese', heal: 8, points: 6, need: 1 },
    // Lead a pig, then a hen, to the slaughterhouse; bring what comes out to Ruud the butcher (Slagerij.tsx).
    { id: 'slager', kind: 'farm', task: 'butcher', heal: 8, points: 3, need: 3 },
    // In De Waag: weigh what a plate of beans, chicken, pork or beef costs the earth (Waag.tsx).
    { id: 'waag', kind: 'farm', task: 'weigh', heal: 6, points: 4, need: 1 },
    {
      // In Anna's kitchen: what is on your plate, and what it does to the earth.
      id: 'bord',
      kind: 'craft',
      heal: 8,
      points: 4,
      doors: [{ art: 'boerderij', x: 1180, y: 780, h: 200, r: 70, base: 0.1, room: { game: 'quiz', topics: ['food', 'farm', 'animals'] } }],
      puzzles: [
        {
          kind: 'pick',
          things: [
            { art: 'carrot', good: true }, { art: 'burger', good: false }, { art: 'bonen', good: true },
            { art: 'aardappel', good: true }, { art: 'worst', good: false }, { art: 'brood', good: true },
          ],
        },
        {
          kind: 'pick',
          things: [
            { art: 'bonen', good: true }, { art: 'kaas', good: false }, { art: 'pompoen', good: true },
            { art: 'burger', good: false }, { art: 'sla', good: true }, { art: 'aardbeien', good: true },
            { art: 'worst', good: false }, { art: 'aardappel', good: true },
          ],
        },
      ],
    },
    { id: 'markt', kind: 'farm', task: 'market', heal: 10, points: 1, need: 6 },
  ],
};
