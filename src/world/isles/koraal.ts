import { BASE, coast, cross } from './shape';
import type { IsleDef } from './types';

// Koraalzee: plastic in the sea and coral that lost its colour.
// Free the animals, clear the beach, dive for plastic and plant new coral.

export const KORAAL: IsleDef = {
  id: 'koraal',
  geo: {
    w: BASE.w,
    h: BASE.h,
    start: { x: 900, y: 1190 },
    ...coast([1, 1.03, 0.98, 1, 0.97, 1.02, 1, 0.98, 1.02, 1, 0.97, 1.03, 0.98, 1], 800, 592),
    // The lagoon.
    ponds: [{ x: 950, y: 440, rx: 262, ry: 140 }],
    patches: [],
    paths: cross(800, false),
    pier: BASE.pier,
    boat: BASE.boat,
    shop: { x: 1360, y: 1050 },
    animals: [
      { id: 'dolfijn', art: 'dolfijn', x: 1010, y: 530, at: 15, swim: true },
      { id: 'clownvis', art: 'clownvis', x: 1150, y: 498, at: 35, swim: true },
      { id: 'zeepaardje', art: 'zeepaardje', x: 760, y: 492, at: 55, swim: true },
      { id: 'pelikaan', art: 'pelikaan', x: 1500, y: 930, at: 75 },
    ],
    theme: {
      sea: ['#7fa3a0', '#2fc9e0'],
      sand: ['#d6ccb0', '#fff0bf'],
      grass: ['#a3a67c', '#5fcf6a'],
      grassEdge: ['#8f9470', '#4bb857'],
      tuft: ['#8d9270', '#46ad52'],
      pathEdge: ['#b5a986', '#e9d49b'],
      path: ['#cdbf9c', '#fbe9b4'],
      pond: ['#86a39b', '#55dbe6'],
      pondEdge: ['#b9ad8c', '#f3deaa'],
      haze: [120, 132, 112],
      hazeMax: 0.26,
      smog: false,
      // Too warm, there are heatwaves and storms; healthy, sunny days with a tropical shower.
      weather: { sick: { heat: 4, storm: 2, cloudy: 1 }, well: { sun: 5, partly: 3, drizzle: 1.5, rain: 2, wind: 1 } },
    },
  },
  props: [
    { art: 'palm', x: 335, y: 560, h: 150, r: 14 },
    { art: 'palm', x: 1565, y: 565, h: 150, r: 14 },
    { art: 'palm', x: 320, y: 960, h: 150, r: 14 },
    { art: 'palm', x: 1585, y: 985, h: 150, r: 14 },
    { art: 'palm', x: 760, y: 1010, h: 150, r: 14 },
    { art: 'afvoerpijp', x: 1600, y: 805, h: 92, r: 30 },
    // Coral in the lagoon: white while the sea is sick.
    { art: 'koraal-wit', x: 835, y: 395, h: 56, heal: 60, art2: 'koraal' },
    { art: 'koraal-wit', x: 965, y: 465, h: 56, heal: 45, art2: 'koraal' },
    { art: 'koraal-wit', x: 1085, y: 395, h: 56, heal: 75, art2: 'koraal' },
    { art: 'koraal-wit', x: 930, y: 345, h: 56, heal: 90, art2: 'koraal' },
  ],
  npcs: [
    { id: 'kai', x: 770, y: 1115, face: 'kid-1', look: { skin: '#a86a3d', hair: '#2b1d14', shirt: '#ffd23f', pants: '#d9483b', shoes: '#ffffff', cap: '#ff6b5e', body: 'adult', bottom: 'shorts' } },
    { id: 'lani', x: 1445, y: 665, face: 'kid-3', look: { skin: '#d99a66', hair: '#2b1d14', shirt: '#5cc46a', pants: '#2f6fd0', shoes: '#ffffff', cut: 'long', body: 'adult', top: 'stripes', bottom: 'shorts' } },
  ],
  jobs: [
    {
      id: 'bevrijd',
      kind: 'tend',
      heal: 20,
      points: 2,
      spots: [[560, 1205], [1320, 1210], [228, 830], [1672, 640], [640, 232]],
      stages: [{ kind: 'work', tool: 'schaar', taps: 3, anim: 'turn' }],
      stations: [],
      giver: 'kai',
      looks: [{ art: '$', h: 54 }, { art: '$', h: 56, lift: 3 }],
      spotArt: ['schildpad', 'krab', 'zeester', 'schildpad', 'krab'],
      cover: { art: 'net', h: 42 },
    },
    {
      id: 'plastic',
      kind: 'sort',
      heal: 18,
      points: 1,
      items: [
        { id: 'n1', art: 'net', x: 620, y: 1190, to: 'net' },
        { id: 'n2', art: 'net', x: 1265, y: 1195, to: 'net' },
        { id: 'p1', art: 'bottle', x: 240, y: 882, to: 'plastic' },
        { id: 'p2', art: 'rietje', x: 1640, y: 585, to: 'plastic' },
        { id: 'p3', art: 'zak', x: 425, y: 1120, to: 'plastic' },
        { id: 's1', art: 'slipper', x: 705, y: 255, to: 'rest' },
      ],
      bins: [
        { id: 'plastic', art: 'bin-pmd', x: 1030, y: 1020, h: 66 },
        { id: 'net', art: 'netbak', x: 1135, y: 1020, h: 64 },
        { id: 'rest', art: 'bin-rest', x: 1240, y: 1020, h: 66 },
      ],
    },
    {
      id: 'duik',
      kind: 'craft',
      heal: 26,
      points: 4,
      doors: [{ art: 'duikschool', x: 560, y: 640, h: 170, r: 58, room: { game: 'quiz', topics: ['sea', 'waste'] } }],
      puzzles: [
        { kind: 'route', rows: ['S.o.', '..#.', 'o..G'], max: 11, mover: 'duiker', stop: 'zak', goal: 'koraalstekje', wall: 'koraal-wit' },
        { kind: 'route', rows: ['S.o..', '..o##', '.....', '.o.#G'], max: 13, mover: 'duiker', stop: 'bottle', goal: 'koraalstekje', wall: 'koraal-wit' },
        { kind: 'route', rows: ['So...', '#..o#', 'o...#', '.o..#', '..#.G'], max: 15, mover: 'duiker', stop: 'net', goal: 'koraalstekje', wall: 'koraal-wit' },
      ],
      kit: 'koraalstekje',
      sites: [[832, 552], [950, 568], [1078, 550]],
      built: { art: 'koraal', h: 58 },
    },
    {
      id: 'zeeschool',
      kind: 'craft',
      heal: 26,
      points: 4,
      doors: [{ art: 'strandhut', x: 1350, y: 640, h: 165, r: 56, room: { game: 'search', topics: ['sea', 'waste', 'animals'] } }],
      puzzles: [
        { kind: 'order', items: ['newspaper', 'zak', 'bottle'] },
        { kind: 'order', items: ['apple', 'zak', 'can', 'bottle'] },
        { kind: 'order', items: ['newspaper', 'apple', 'zak', 'can', 'net'] },
      ],
    },
    { id: 'pijp', kind: 'switch', heal: 10, points: 8, x: 1530, y: 838, pulls: 3 },
  ],
};
