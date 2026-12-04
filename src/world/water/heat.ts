import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { drawPerson } from '../doll';
import { ellipse, INK, type Look } from '../draw';
import type { Circle, Inter, Offer, Poke } from '../engine';
import type { P } from '../geo';
import { randomLook } from '../walkers';
import { poseOf, walkPose } from '../wander';
import { clamp } from '../waterland';
import { fadeOf, type Wx } from '../weather';
import { DuneEngine } from './dune';
import {
  HEAT_ART, HEAT_BANDS, HEAT_BOARD, HEAT_BOARD_H, HEAT_BOWL_H, HEAT_BOWLS, HEAT_CART, HEAT_CART_H, HEAT_DARK_HOUSE, HEAT_KIDS,
  HEAT_NEED, HEAT_OLD_TREE, HEAT_PLACE_IDS, HEAT_PLAYGROUND, HEAT_POST_H, HEAT_POSTS, HEAT_READS, HEAT_SLIDE, HEAT_SLIDE_H, HEAT_SPARROWS, HEAT_SPOTS, HEAT_STAND,
  HEAT_STAND_H, HEAT_THINGS, HEAT_TREE_H, HEAT_TREES, heatBand, heatRgb, type HeatPlaceId,
} from './heatMap';
import type { HeatText } from './heatText';
import * as RAIN from './rainMap';
import * as SPONGE from './spongeMap';
import { s, sp, W_MARSH, W_SQUARE } from './spread';

// Job 8: a hot day: the heat goggles and the heat map, shade trees, the shade sail, opa Koos's cool day. See docs/waterland-plan.md.
//
// A layer of Waterland's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its task (members `heat...`, ops 'heat.x', save
// part 'heat'), so the layers never clash.
//
// The heat itself is a system of the island, not only of the job. Every bit of ground has a temperature
// (`heatAt`): what it is made of says how hot it gets on a hot day (stone and dark roofs hot, grass in between,
// shade cool, water coolest), and the weather says how much of that shows today. The heat goggles from Sami's
// weather station lay those temperatures over the island in colours. And on a hot day the school children, opa
// Koos's cat, the sparrows and the island's animals make for the nearest shade or water bowl: before the job
// there is hardly any near the school, afterwards they stand under the trees and the sail you put there.
//
// The job: fetch the goggles, measure six places, colour the heat map on the board (HeatMapScreen.tsx), plant
// five shade trees along the street to the school, hang the shade sail over the playground and put out three
// water bowls (all from the cart), and then plan opa Koos's hot day (HeatDay.tsx).

/**
 * What is saved for this job. `called`: the hot day was called up when the job began. `goggles`: you took them
 * from the stand; `on`: you wear them. `read`: what each place read when you measured it (0: not yet), in the
 * order of HEAT_PLACE_IDS. `map`: the heat map is coloured. `trees`, `bowls`: which stand where they belong.
 * `sail`: it hangs. `shown`: the hot day came back to show what the shade does. `day`: opa Koos's day is planned.
 * `back`: the goggles went back to the stand when the job was done (you can take them again whenever you like).
 */
type HeatSave = { called: boolean; goggles: boolean; on: boolean; read: number[]; map: boolean; trees: boolean[]; sail: boolean; bowls: boolean[]; shown: boolean; day: boolean; back: boolean };
const heatFresh = (): HeatSave => ({
  called: false, goggles: false, on: false, read: HEAT_PLACE_IDS.map(() => 0), map: false,
  trees: HEAT_TREES.map(() => false), sail: false, bowls: HEAT_BOWLS.map(() => false), shown: false, day: false, back: false,
});

/** An oval on the heat map, and a picture standing on it (`place`: one of the six you measured). */
export type HeatMapOval = { kind: 'pond' | 'square' | 'yard' | 'playground'; x: number; y: number; rx: number; ry: number };
export type HeatMapProp = { art: string; x: number; y: number; h: number; place?: HeatPlaceId };
/**
 * What the heat map screen needs: each place with what it read and where it lies, whether the map was coloured
 * before, and whether the shade is there already (`cooled`). And the village to draw the map from: the part of
 * the island it shows (`box`), its paths, waterways, ovals and pictures, and how hot every bit of it gets on a
 * hot day (`field`: rows of cells).
 */
export type HeatMapSpec = {
  places: { id: HeatPlaceId; deg: number; at: P }[];
  again: boolean;
  cooled: boolean;
  box: { x: number; y: number; w: number; h: number };
  paths: P[][];
  waters: { line: P[]; half: number }[];
  ovals: HeatMapOval[];
  props: HeatMapProp[];
  field: { cols: number; rows: number; cell: number; deg: number[] };
};
/** The part of the island the heat map shows: the village, from the square to the marsh pool. */
const MAP_BOX = { x: s(1196), y: s(436), w: s(1180), h: s(690) };
/** What opa Koos's day needs: whether it was planned before. */
export type HeatDaySpec = { again: boolean };

/** The things from the cart: what they are called in a tag, and their pictures. */
type HeatItem = 'tree' | 'sail' | 'bowl';
const ITEM_ART: Record<HeatItem, string> = { tree: 'jonge-boom', sail: 'schaduwdoek', bowl: 'drinkbak' };
const tagOf = (what: HeatItem) => `heat:-1:${what}`;

/** How hot each kind of ground gets on a hot day, in degrees. The air itself is 30 then. */
const HOT = { sea: 21, water: 22, shade: 27, marsh: 28, planted: 28, sail: 31, grass: 34, greenRoof: HEAT_READS.greenRoof, field: 37, sand: 41, path: 44, yard: 45, tiles: 46, square: HEAT_READS.square, roof: 52, playground: HEAT_READS.slide, darkRoof: HEAT_READS.dark };
const AIR = 30;
/** What each kind of weather makes of that: how warm the air is, and how much of the sun's work shows (0-1). */
const WX_HEAT: Record<Wx, [air: number, sun: number]> = {
  heat: [AIR, 1], sun: [24, 0.7], partly: [21, 0.5], wind: [18, 0.4], smog: [20, 0.3], cloudy: [18, 0.25], fog: [14, 0.12], drizzle: [17, 0.15], rain: [16, 0.08], storm: [14, 0.04], snow: [0, 0.1],
};
const heatCss = (deg: number) => `rgb(${heatRgb(deg).map(Math.round).join(',')})`;

/** The heat is kept on a grid of cells this big (world units). */
const CELL = 20;
/** How strongly the goggles colour the ground and the things on it. */
const OVER_GROUND = 0.6;
const OVER_THING = 0.66;
/** The orange of the goggles. */
const GOGGLES = '#ff8a1f';
/** How big shade is: under an old tree, under a young one. */
const SHADE_OLD = { rx: 66, ry: 34 };
const SHADE_YOUNG = { rx: 48, ry: 24 };
/** From how far somebody walks to shade on a hot day, and a bird flies to a bowl. */
const SHADE_FAR = 285;
/** The school children stay nearer: without shade at school they stand in the sun. */
const KID_FAR = 150;
const BOWL_FAR = 420;
/** Opa Koos's cat, one of the island's animals; on a hot day she makes for a water bowl, walking to one this near her. */
const CAT = 'poes';
const CAT_BOWL = 900;
/** How small the school children are drawn next to you. */
const KID_SCALE = 0.84;
/** How `passerby` knows a school child: this and its number among the folk. */
const HEAT_KID = 'heat-kid:';
/** Which buildings have a dark roof, and which pictures are trees. */
const DARK_ROOFS = new Set(['huis-a', 'huis-c']);
const TREES = new Set(['tree', 'knotwilg']);
/** The things of this layer that always stand in the way (the shade trees only once they are planted). */
const FIXED = HEAT_THINGS.filter((t) => t.r > 0 && !t.n.includes('shade tree'));

/** Somebody of this layer who looks for shade: a school child, opa Koos's cat, a sparrow. */
type Folk = { kind: 'kid' | 'bird'; x: number; y: number; home: P; look?: Look; to: P | null; rest: number; flip: boolean; moving: boolean; cool: boolean; drinks: boolean; seed: number };
type Shade = { x: number; y: number; rx: number; ry: number };

const far = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

export class HeatEngine extends DuneEngine {
  protected heatText: HeatText;
  private heatSv: HeatSave;
  /** The hot-day temperature of every cell, and what the island looked like when it was worked out. */
  private heatField: Float32Array | null = null;
  private heatCols = 0;
  private heatRows = 0;
  private heatSig = '';
  private heatCheck = 0;
  /** The picture of the heat the goggles lay over the ground (one pixel per cell), and the weather it was painted for. */
  private heatPic: HTMLCanvasElement | null = null;
  private heatPicKey = '';
  /** How far the goggles' colours have faded in (0-1). */
  private heatFade = 0;
  /** Pictures coloured in for the goggles, by picture and colours. */
  private heatTints = new Map<string, HTMLCanvasElement>();
  /** Your own hat, kept while the goggles sit on your head. */
  private heatHat: { hat: Look['hat']; cap: Look['cap'] } | null = null;
  /** When a tree was planted, a bowl put down, the sail hung, a place measured: for the little pop each gives. */
  private heatAt0 = new Map<string, number>();
  private heatFolk: Folk[] = [];

  constructor(...args: ConstructorParameters<typeof DuneEngine>) {
    super(...args);
    this.heatText = this.wt.parts.heat;
    this.load(HEAT_ART);
    this.load(['mus-fly1', 'mus-fly2']);
    this.heatSv = this.part('heat', heatFresh());
    this.dress();
    HEAT_KIDS.forEach(([x, y], i) => this.heatFolk.push({ kind: 'kid', x, y, home: [x, y], look: randomLook(311 + i * 17, 'kid'), to: null, rest: i, flip: false, moving: false, cool: false, drinks: false, seed: i }));
    HEAT_SPARROWS.forEach(([x, y], i) => this.heatFolk.push({ kind: 'bird', x, y, home: [x, y], to: null, rest: 1 + i, flip: i % 2 === 0, moving: false, cool: false, drinks: false, seed: 11 + i }));
  }

  // ---------- for the other layers ----------

  /** How warm the ground is at a place right now, in degrees. */
  heatAt(x: number, y: number): number {
    const [air, sun] = this.heatWx();
    return Math.round(air + (this.heatHot(x, y) - AIR) * sun);
  }

  /** Whether the player wears the heat goggles. */
  heatGogglesOn(): boolean {
    return this.heatSv.on;
  }

  // ---------- the heat ----------

  /** Asks a layer below for something it may not have yet (a method that comes later). */
  private heatAsk<T>(name: string, ...args: unknown[]): T | undefined {
    const f = (this as unknown as Record<string, unknown>)[name];
    return typeof f === 'function' ? (f as (...a: unknown[]) => T).apply(this, args) : undefined;
  }

  /** The bike shed of the rain layer: where it stands, how tall, how much room it takes. */
  private heatShed(): { at: P; h: number; r: number } {
    const m = RAIN as { RAIN_SHED?: P; RAIN_SHED_H?: number; RAIN_SHED_R?: number };
    return { at: m.RAIN_SHED ?? sp(1494, 770), h: m.RAIN_SHED_H ?? 112, r: m.RAIN_SHED_R ?? 40 };
  }

  private heatRoofGreen(): boolean {
    return this.heatAsk<boolean>('rainRoofGreen') ?? false;
  }

  /** How warm today's air is and how much the sun does (0-1), gliding from the weather before. */
  private heatWx(): [number, number] {
    const now = WX_HEAT[this.wx ?? 'partly'];
    const before = this.wxPrev ? WX_HEAT[this.wxPrev] : now;
    const a = this.wx ? fadeOf(this.wxPrev, this.wx, this.time - this.wxAt) : 1;
    return [before[0] + (now[0] - before[0]) * a, before[1] + (now[1] - before[1]) * a];
  }

  /** It is a hot day (and the heat has had a moment to set in). */
  private heatIsHot(): boolean {
    return this.wx === 'heat' && this.time - this.wxAt > 2.5;
  }

  /** The shade there is now: under every tree, old and young, and under the sail once it hangs. */
  private heatShades(): Shade[] {
    const sv = this.heatSv;
    const list: Shade[] = [];
    for (const p of this.def.props) if (TREES.has(p.art)) list.push({ x: p.x, y: p.y + 4, ...SHADE_OLD });
    HEAT_TREES.forEach(([x, y], i) => sv.trees[i] && list.push({ x: x + 4, y: y + 4, ...SHADE_YOUNG }));
    if (sv.sail) list.push({ x: HEAT_PLAYGROUND.x, y: HEAT_PLAYGROUND.y + 4, rx: HEAT_PLAYGROUND.rx - 8, ry: HEAT_PLAYGROUND.ry - 4 });
    return list;
  }

  /** How hot a place gets on a hot day, worked out from what lies there. (Slow: `heatHot` looks it up.) */
  private heatSurface(x: number, y: number, shades: Shade[]): number {
    const inOval = (o: { x: number; y: number; rx: number; ry: number }) => ((x - o.x) / o.rx) ** 2 + ((y - o.y) / o.ry) ** 2 < 1;
    if (!this.probe.isPointInPath(this.sand, x, y)) return HOT.sea;
    if (this.waters.wet(x, y) || this.inPond(x, y, 0)) return HOT.water;
    // Roofs: where a building stands, you measure its roof.
    for (const p of this.def.props) {
      if (!p.r || TREES.has(p.art) || p.h < 140) continue;
      if (far(x, y, p.x, p.y - p.r * 0.5) < p.r) return DARK_ROOFS.has(p.art) ? HOT.darkRoof : HOT.roof;
    }
    const shed = this.heatShed();
    if (far(x, y, shed.at[0], shed.at[1] - shed.r * 0.5) < shed.r) return this.heatRoofGreen() ? HOT.greenRoof : HOT.darkRoof - 3;
    if (shades.some(inOval)) return inOval(HEAT_PLAYGROUND) ? HOT.sail : HOT.shade;
    if (inOval(HEAT_PLAYGROUND)) return HOT.playground;
    // The gardens of the sponge layer: tiled they are hot, planted they are cool.
    const gardens = (SPONGE as { SPONGE_GARDENS?: P[] }).SPONGE_GARDENS ?? [];
    const size = (SPONGE as { SPONGE_GARDEN_R?: { rx: number; ry: number } }).SPONGE_GARDEN_R ?? { rx: 58, ry: 32 };
    for (let i = 0; i < gardens.length; i++) {
      if (inOval({ x: gardens[i][0], y: gardens[i][1], ...size })) return this.heatAsk<boolean>('spongeGardenDone', i) ? HOT.planted : HOT.tiles;
    }
    // Stone: the square, the school yard and the brick paths.
    for (const patch of this.g.patches ?? []) if (patch.x === W_SQUARE.x && patch.y === W_SQUARE.y && inOval(patch)) return HOT.square;
    const yard = this.wd.basins.find((b) => b.id === 'schoolplein');
    if (yard && inOval(yard)) return HOT.yard;
    for (const [px, py] of this.heatPaths) if (Math.abs(px - x) < 26 && Math.abs(py - y) < 26 && far(x, y, px, py) < 24) return HOT.path;
    if (!this.probe.isPointInPath(this.grass, x, y)) return HOT.sand;
    if (this.wd.dunes.some(inOval)) return HOT.sand;
    if (this.inField(x, y)) return HOT.field;
    if (inOval(W_MARSH)) return HOT.marsh;
    return HOT.grass;
  }

  /** Points along the island's paths (not the water, which the base adds to `pathPts` to keep flowers out of it). */
  private heatPaths: P[] = [];

  /** Works the heat out again for the whole island: when a tree is planted, the sail hangs, a garden or a roof turns green. */
  private heatMake() {
    const g = this.g;
    if (!this.heatPaths.length) this.heatPaths = this.pathPts.filter(([x, y]) => !this.waters.wet(x, y, 4));
    this.heatCols = Math.ceil(g.w / CELL);
    this.heatRows = Math.ceil(g.h / CELL);
    const field = new Float32Array(this.heatCols * this.heatRows);
    const shades = this.heatShades();
    for (let r = 0; r < this.heatRows; r++) for (let c = 0; c < this.heatCols; c++) field[r * this.heatCols + c] = this.heatSurface((c + 0.5) * CELL, (r + 0.5) * CELL, shades);
    this.heatField = field;
    this.heatPicKey = '';
  }

  /** What changes the heat: seen from a short word, so it is only worked out again when that word changes. */
  private heatSigNow(): string {
    const sv = this.heatSv;
    const gardens = ((SPONGE as { SPONGE_GARDENS?: P[] }).SPONGE_GARDENS ?? []).map((_, i) => (this.heatAsk<boolean>('spongeGardenDone', i) ? 1 : 0)).join('');
    return `${sv.trees.map(Number).join('')}|${sv.sail}|${this.heatRoofGreen()}|${gardens}`;
  }

  /** How hot a place gets on a hot day. */
  private heatHot(x: number, y: number): number {
    if (!this.heatField) this.heatMake();
    const c = Math.min(this.heatCols - 1, Math.max(0, Math.floor(x / CELL)));
    const r = Math.min(this.heatRows - 1, Math.max(0, Math.floor(y / CELL)));
    return this.heatField![r * this.heatCols + c];
  }

  /** The picture the goggles lay over the ground: painted again when the heat or the weather changes. */
  private heatPaint(): HTMLCanvasElement | null {
    if (!this.heatField) this.heatMake();
    const [air, sun] = this.heatWx();
    const key = `${air.toFixed(1)}|${sun.toFixed(2)}`;
    if (this.heatPic && key === this.heatPicKey) return this.heatPic;
    const pic = this.heatPic ?? document.createElement('canvas');
    pic.width = this.heatCols;
    pic.height = this.heatRows;
    const ctx = pic.getContext('2d');
    if (!ctx) return null;
    const img = ctx.createImageData(this.heatCols, this.heatRows);
    const field = this.heatField!;
    for (let i = 0; i < field.length; i++) {
      const [r, g, b] = heatRgb(air + (field[i] - AIR) * sun);
      img.data[i * 4] = r;
      img.data[i * 4 + 1] = g;
      img.data[i * 4 + 2] = b;
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    this.heatPic = pic;
    this.heatPicKey = key;
    return pic;
  }

  /** A picture filled with one colour at the top and another at the bottom: how a thing looks through the goggles. */
  private heatTint(art: string, top: number, bottom: number): HTMLCanvasElement | null {
    const [air, sun] = this.heatWx();
    const now = (hot: number) => Math.round(air + (hot - AIR) * sun);
    const key = `${art}|${now(top)}|${now(bottom)}`;
    const had = this.heatTints.get(key);
    if (had) return had;
    const img = this.imgs.get(art);
    if (!img?.naturalWidth) return null;
    if (this.heatTints.size > 90) this.heatTints.clear();
    const pic = document.createElement('canvas');
    pic.width = img.naturalWidth;
    pic.height = img.naturalHeight;
    const ctx = pic.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    const fill = ctx.createLinearGradient(0, 0, 0, pic.height);
    fill.addColorStop(0, heatCss(now(top)));
    fill.addColorStop(0.45, heatCss(now(top)));
    fill.addColorStop(0.62, heatCss(now(bottom)));
    fill.addColorStop(1, heatCss(now(bottom)));
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, pic.width, pic.height);
    this.heatTints.set(key, pic);
    return pic;
  }

  /** Lays the goggles' colours over a picture that was drawn with `sprite(art, x, y, h)`. */
  private heatOver(art: string, x: number, y: number, h: number, top: number, bottom = top, alpha = 1) {
    const pic = this.heatTint(art, top, bottom);
    if (!pic) return;
    const ctx = this.ctx;
    const w = (h * pic.width) / pic.height;
    const sink = h * (this.foot.get(art) ?? 0);
    ctx.save();
    ctx.globalAlpha = OVER_THING * this.heatFade * alpha;
    ctx.drawImage(pic, x - w / 2, y + sink - h, w, h);
    ctx.restore();
  }

  // ---------- the six places ----------

  /** The six places as they are now: where you stand, where the reading hangs, and from how far you can measure. */
  private heatPlaces(): { id: HeatPlaceId; at: P; tag: P; up: number; range: number }[] {
    const shed = this.heatShed();
    return HEAT_PLACE_IDS.map((id) => {
      if (id === 'green') return { id, at: [shed.at[0], shed.at[1] + 14], tag: shed.at, up: shed.h * 0.86, range: 86 };
      // Once the sail hangs, the slide's reading stands in front of it and over it.
      if (id === 'slide' && this.heatSv.sail) return { id, at: HEAT_SPOTS.slide.at, tag: [HEAT_SLIDE[0], SAIL_FRONT + 2] as P, up: HEAT_POST_H + 14, range: 62 };
      return { id, ...HEAT_SPOTS[id], range: id === 'dark' ? 86 : 62 };
    });
  }

  /** What a place reads on a hot day, as it is now. */
  private heatRead(id: HeatPlaceId): number {
    if (id === 'green') return this.heatRoofGreen() ? HEAT_READS.greenRoof : HOT.darkRoof - 3;
    if (id === 'slide') return this.heatSv.sail ? HEAT_READS.slideShade : HEAT_READS.slide;
    return HEAT_READS[id];
  }

  private heatReadCount(): number {
    return this.heatSv.read.filter((d) => d > 0).length;
  }

  // ---------- the cart: young trees, the sail, the bowls ----------

  private heatHolding(): HeatItem | null {
    const c = this.carried();
    return c?.kind === 'heat' ? (c.id as HeatItem) : null;
  }

  /** How many of a thing are out of the cart but not in their place: in your hands or lying somewhere. */
  private heatOut(what: HeatItem): number {
    return (this.heatHolding() === what ? 1 : 0) + this.droppedHere().filter((d) => d.carry.kind === 'thing' && d.carry.tag === tagOf(what)).length;
  }

  private heatTreesDone(): number {
    return this.heatSv.trees.filter(Boolean).length;
  }

  private heatBowlsDone(): number {
    return this.heatSv.bowls.filter(Boolean).length;
  }

  /** What the cart still has: trees first, then the sail, then the bowls. */
  private heatCartNext(): HeatItem | null {
    const sv = this.heatSv;
    if (this.heatTreesDone() + this.heatOut('tree') < HEAT_TREES.length) return 'tree';
    if (!sv.sail && !this.heatOut('sail')) return 'sail';
    if (this.heatBowlsDone() + this.heatOut('bowl') < HEAT_BOWLS.length) return 'bowl';
    return null;
  }

  /** Shade and water outside are all done: opa Koos comes next. */
  private heatOutsideDone(): boolean {
    const sv = this.heatSv;
    return sv.trees.every(Boolean) && sv.sail && sv.bowls.every(Boolean);
  }

  /** Helping opa Koos through his day is the step at hand. */
  private heatKoosDue(): boolean {
    const sv = this.heatSv;
    return this.task() === 'heat' && sv.map && !sv.day && this.heatOutsideDone();
  }

  private heatKoos(): { x: number; y: number } {
    return this.def.npcs.find((n) => n.id === 'koos') ?? { x: s(1300), y: s(1098) };
  }

  /** A message once the one on screen has had its time (so two never push each other away). */
  private heatThen(text: string) {
    const at = Math.max(this.time, this.toast?.until ?? 0) + 0.2;
    this.later.push({ at, run: () => !this.dialog && this.note(text) });
  }

  // ---------- the goggles ----------

  /** The goggles sit on your head while you wear them, in place of your own hat. They are the island's. */
  protected override dress() {
    super.dress();
    // (The base dresses you once before this layer exists.)
    const on = this.heatSv?.on;
    if (on && !this.heatHat) this.heatHat = { hat: this.look.hat, cap: this.look.cap };
    if (!on && this.heatHat) {
      this.look = { ...this.look, hat: this.heatHat.hat, cap: this.heatHat.cap };
      this.heatHat = null;
    }
    // No hat under the goggles: their band goes round your head (drawn in `drawThings`).
    if (on) this.look = { ...this.look, hat: undefined, cap: undefined };
  }

  override setStyle(style: Parameters<DuneEngine['setStyle']>[0]) {
    this.heatHat = null;
    super.setStyle(style);
  }

  private heatWear(on: boolean) {
    const sv = this.heatSv;
    sv.on = on;
    this.dress();
    play(on ? 'power-up' : 'power-down', { vol: 0.5 });
    this.hopAt = this.time;
    this.save();
  }

  // ---------- what you can do ----------

  /** The same for the old tree: while its shade still has to be measured, a tap there measures, it does not shake the tree. */
  /** The school children: each has a name of its own. */
  protected override passerby(who: string): { name: string; look: Look; kind: 'kid' | 'adult' | 'old'; walker?: number } | null {
    if (!who.startsWith(HEAT_KID)) return super.passerby(who);
    const i = Number(who.slice(HEAT_KID.length));
    const f = this.heatFolk[i];
    if (f?.kind !== 'kid') return null;
    const names = this.t.world.chatter.names.kid;
    return { name: names[(i * 3 + 5) % names.length], look: f.look!, kind: 'kid' };
  }

  protected override scenery(poke: (p: Poke, range?: number) => void) {
    const sv = this.heatSv;
    const treeFirst = this.task() === 'heat' && sv.goggles && !sv.read[HEAT_PLACE_IDS.indexOf('tree')];
    const [tx, ty] = HEAT_OLD_TREE;
    super.scenery(treeFirst ? (p, range) => (p.verb === 'shake' && p.x === tx && p.y === ty ? undefined : poke(p, range)) : poke);
  }

  protected override offers(offer: Offer) {
    const sv = this.heatSv;
    // While the dark roof still has to be measured, the house under it is for measuring: knocking on its door
    // would get in the way (both are in reach where you stand to measure).
    const dark = HEAT_PLACE_IDS.indexOf('dark');
    const roofFirst = this.task() === 'heat' && sv.goggles && !sv.read[dark];
    const [hx, hy] = HEAT_SPOTS.dark.tag;
    // And once his day is the last thing left, a tap on opa Koos helps him: just talking would win
    // (somebody you point at talks first), and the help would never come.
    const koosFirst = this.heatKoosDue();
    super.offers(roofFirst || koosFirst ? (kind, x, y, range, extra) => {
      if (roofFirst && extra?.isle?.op === 'knock' && x === hx && y === hy) return;
      if (koosFirst && extra?.isle?.op === 'talk' && extra.isle.id === 'koos') return;
      offer(kind, x, y, range, extra);
    } : offer);
    if (this.punting) return;
    // The school children: say hello.
    this.heatFolk.forEach((f, i) => f.kind === 'kid' && this.offerChat(offer, `${HEAT_KID}${i}`, f.x, f.y, f.look!, KID_SCALE));
    const L = this.heatText.labels;
    const reached = this.reachedTask('heat');
    const hold = this.heatHolding();
    const [sx, sy] = HEAT_STAND;
    // The goggles: on the stand until the hot day, then yours to put on and off wherever you are (a tap on
    // yourself; its tiny reach only says how it ranks: anything else near you goes first).
    if (!sv.goggles) this.offerIsle(offer, sx, sy, 70, 'heat.goggles', L.goggles, 'hittebril', HEAT_STAND_H);
    else {
      this.offerIsle(offer, sx, sy, 62, 'heat.hang', L.hang, 'hittebril', HEAT_STAND_H);
      this.offerIsle(offer, this.p.x, this.p.y, 1, 'heat.wear', sv.on ? L.off : L.on, 'hittebril', 84, { wide: 0 }); // you, not the wide goggles picture: a ring the size of the kid
    }
    if (!reached) return;
    // The six places.
    if (sv.goggles) {
      this.heatPlaces().forEach((pl, i) => {
        this.offerIsle(offer, pl.at[0], pl.at[1], pl.range, 'heat.measure', L.measure, 'thermometer', 40, { i, hit: { x: pl.tag[0], y: pl.tag[1], tall: pl.up + 40 } });
      });
      const [bx, by] = HEAT_BOARD;
      this.offerIsle(offer, bx, by, 72, 'heat.map', sv.map ? L.mapAgain : L.map, 'hittekaartbord', HEAT_BOARD_H, { pic: { art: 'hittekaartbord', h: HEAT_BOARD_H } });
    }
    // The cart, and where its things go.
    const [cx, cy] = HEAT_CART;
    const next = this.heatCartNext();
    if (!this.heatOutsideDone() || this.task() === 'heat') this.offerIsle(offer, cx, cy, 62, 'heat.cart', next ? L[next] : L.cart, next ? ITEM_ART[next] : 'boomkar', HEAT_CART_H, { wide: this.artWide('boomkar', HEAT_CART_H) });
    if (hold === 'tree') HEAT_TREES.forEach(([x, y], i) => !sv.trees[i] && !this.landing(`heat-tree-${i}`) && this.offerIsle(offer, x, y, 72, 'heat.plant', L.plant, 'jonge-boom', 30, { i }));
    if (hold === 'sail' && !sv.sail) this.offerIsle(offer, HEAT_SLIDE[0], HEAT_SLIDE[1] + 14, 96, 'heat.sail', L.hangSail, 'schaduwdoek', HEAT_SLIDE_H, { wide: HEAT_PLAYGROUND.rx });
    if (hold === 'bowl') HEAT_BOWLS.forEach(([x, y], i) => !sv.bowls[i] && !this.landing(`heat-bowl-${i}`) && this.offerIsle(offer, x, y, 84, 'heat.bowl', L.putBowl, 'drinkbak', 24, { i }));
    // Opa Koos: only while his day is the step at hand (then in place of talking to him, see above).
    if (this.heatKoosDue()) {
      const k = this.heatKoos();
      // Pointed at like a person: on his picture, not the grass around him.
      this.offerIsle(offer, k.x, k.y, 66, 'heat.day', L.day, 'dag-glas', 104, { person: true });
    }
  }

  /** A sail or a bowl from the cart gets a sum first now and then (see Engine.sumGate). */
  protected override pickupArt(a: Inter): string | null {
    if (a.isle?.op !== 'heat.cart') return super.pickupArt(a);
    const next = this.s.carry || !this.heatSv.map ? null : this.heatCartNext();
    return next ? ITEM_ART[next] : null;
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    if (!act.op.startsWith('heat.')) return super.isleAct(a);
    const sv = this.heatSv;
    const H = this.heatText.hints;
    switch (act.op) {
      case 'heat.goggles': {
        const [x, y] = HEAT_STAND;
        this.face(x, y);
        this.poked.set('heat-stand', { t0: this.time, how: 'shake' });
        // They are for the hot day: until then they stay on their hook.
        if (!this.reachedTask('heat')) return this.hint(H.gogglesLater);
        sv.goggles = true;
        this.heatWear(true);
        play('click');
        this.burst(x, y - HEAT_STAND_H, 8, GOGGLES);
        this.note(H.gogglesOn);
        return;
      }
      case 'heat.hang': {
        const [x, y] = HEAT_STAND;
        this.face(x, y);
        this.poked.set('heat-stand', { t0: this.time, how: 'shake' });
        sv.goggles = false;
        this.heatWear(false);
        play('click');
        this.note(H.gogglesBack);
        return;
      }
      case 'heat.wear': {
        this.heatWear(!sv.on);
        if (sv.on) this.note(H.gogglesOn);
        else this.note(H.gogglesOff);
        return;
      }
      case 'heat.measure': {
        const i = act.i ?? 0;
        const pl = this.heatPlaces()[i];
        if (!pl) return;
        this.face(pl.tag[0], pl.tag[1]);
        if (!sv.on) return this.hint(H.wear);
        // Measuring is for a hot day: if the heat has gone, it comes back.
        const cool = this.wx !== 'heat';
        if (cool) this.setWeather('heat');
        const deg = this.heatRead(pl.id);
        const first = !sv.read[i];
        sv.read[i] = deg;
        this.heatAt0.set(`read${i}`, this.time);
        play('beep');
        play(heatBand(deg) >= 3 ? 'steam' : 'drip', { at: 0.12, vol: 0.5 });
        const R = this.heatText.reads;
        const key = pl.id === 'green' && !this.heatRoofGreen() ? 'greenBare' : pl.id === 'slide' && sv.sail ? 'slideShade' : pl.id;
        this.note(fmt(R[key] ?? '', { deg }));
        if (first) {
          const left = HEAT_PLACE_IDS.length - this.heatReadCount();
          if (this.task() === 'heat') this.heatThen(left ? fmt(H.next, { n: left }) : H.allRead);
          if (!this.score('heat', pl.tag[0], pl.tag[1] - pl.up)) this.save();
        } else this.save();
        if (cool) this.heatThen(H.hotAgain);
        return;
      }
      case 'heat.map': {
        const [x, y] = HEAT_BOARD;
        this.face(x, y);
        this.poked.set('heat-board', { t0: this.time, how: 'bounce' });
        const left = HEAT_PLACE_IDS.length - this.heatReadCount();
        if (left && !sv.map) return this.hint(fmt(H.mapFirst, { n: left }));
        return this.openScreen('heat.map');
      }
      case 'heat.cart': {
        const [x, y] = HEAT_CART;
        this.face(x, y);
        this.poked.set('heat-cart', { t0: this.time, how: 'shake' });
        if (!sv.map) return this.hint(H.cartLater);
        const hold = this.heatHolding();
        if (this.s.carry) return this.hint(hold ? fmt(H.handsFull, { thing: H[`hold-${hold}`] }) : this.handsFull());
        const next = this.heatCartNext();
        if (!next) return this.hint(this.heatOutsideDone() ? H.cartEmpty : H.cartOut);
        this.pickUp({ kind: 'thing', art: ITEM_ART[next], tag: tagOf(next) }, x, y - HEAT_CART_H * 0.6);
        if (next === 'sail') this.note(H.takeSail);
        if (next === 'bowl' && !this.heatBowlsDone()) this.note(H.takeBowl);
        return;
      }
      case 'heat.plant': {
        const i = act.i ?? 0;
        const [x, y] = HEAT_TREES[i];
        if (sv.trees[i]) return;
        this.face(x, y);
        this.putDown(`heat-tree-${i}`, x, y - 12, () => {
          sv.trees[i] = true;
          this.heatAt0.set(`tree${i}`, this.time);
          play('dig');
          play('grow', { at: 0.2 });
          this.burst(x, y - 20, 10, '#7fd45c');
          const left = HEAT_TREES.length - this.heatTreesDone();
          this.note(left ? fmt(H.planted, { n: left }) : H.treesDone);
          if (!this.score('heat', x, y - HEAT_TREE_H)) this.save();
          this.heatOutside();
        });
        return;
      }
      case 'heat.sail': {
        if (sv.sail) return;
        const [x, y] = HEAT_SLIDE;
        this.face(x, y);
        this.putDown('heat-sail', x, y - HEAT_POST_H, () => {
          sv.sail = true;
          this.heatAt0.set('sail', this.time);
          // The cloth snaps open between the posts.
          play('whoosh');
          play('flap', { at: 0.25 });
          play('good', { at: 0.5 });
          this.note(H.sailUp);
          // The slide's reading drops as the shade falls over it.
          const slide = HEAT_PLACE_IDS.indexOf('slide');
          if (sv.read[slide]) {
            sv.read[slide] = HEAT_READS.slideShade;
            this.heatAt0.set(`read${slide}`, this.time + 0.9);
          }
          if (!this.score('heat', x, y - HEAT_POST_H)) this.save();
          this.heatOutside();
        });
        return;
      }
      case 'heat.bowl': {
        const i = act.i ?? 0;
        const [x, y] = HEAT_BOWLS[i];
        if (sv.bowls[i]) return;
        this.face(x, y);
        this.putDown(`heat-bowl-${i}`, x, y - 8, () => {
          sv.bowls[i] = true;
          this.heatAt0.set(`bowl${i}`, this.time);
          play('clink');
          play('slosh', { at: 0.1, vol: 0.6 });
          this.burst(x, y - 10, 8, '#5cc8f4');
          const left = HEAT_BOWLS.length - this.heatBowlsDone();
          this.note(left ? fmt(H.bowlDown, { n: left }) : H.bowlsDone);
          if (!left) this.earn(1, x, y - 30);
          this.save();
          this.heatOutside();
        });
        return;
      }
      case 'heat.day': {
        const k = this.heatKoos();
        this.face(k.x, k.y);
        if (!sv.day && !this.heatOutsideDone()) return this.hint(H.koosLater);
        return this.openScreen('heat.day');
      }
      default:
        return super.isleAct(a);
    }
  }

  /** Shade and water outside are done: the hot day comes back once, to show what they do. Then to opa Koos. */
  private heatOutside() {
    const sv = this.heatSv;
    if (sv.shown || !this.heatOutsideDone() || this.task() !== 'heat') return;
    sv.shown = true;
    if (this.wx !== 'heat') this.setWeather('heat');
    this.heatThen(H_JOIN(this.heatText.hints.coolTown, this.heatText.hints.toKoos));
    this.save();
  }

  // ---------- the learning screens ----------

  heatMapSpec(): HeatMapSpec {
    const sv = this.heatSv;
    const box = MAP_BOX;
    const inBox = (x: number, y: number, pad = 0) => x > box.x - pad && x < box.x + box.w + pad && y > box.y - pad && y < box.y + box.h + pad;
    const shed = this.heatShed();
    const yard = this.wd.basins.find((b) => b.id === 'schoolplein');
    const ovals: HeatMapOval[] = [
      ...this.g.ponds.filter((o) => inBox(o.x, o.y)).map((o) => ({ kind: 'pond' as const, x: o.x, y: o.y, rx: o.rx, ry: o.ry })),
      { kind: 'square', ...W_SQUARE },
      ...(yard ? [{ kind: 'yard' as const, x: yard.x, y: yard.y, rx: yard.rx, ry: yard.ry }] : []),
      { kind: 'playground', ...HEAT_PLAYGROUND },
    ];
    // The pictures: the buildings and the trees, and the things you measured.
    const same = (p: { x: number; y: number }, at: P) => p.x === at[0] && p.y === at[1];
    const props: HeatMapProp[] = [];
    for (const p of this.def.props) {
      if (!inBox(p.x, p.y - 10) || !(TREES.has(p.art) || (p.r && p.h >= 140))) continue;
      props.push({ art: p.art, x: p.x, y: p.y, h: p.h, place: same(p, HEAT_OLD_TREE) ? 'tree' : same(p, HEAT_DARK_HOUSE) ? 'dark' : undefined });
    }
    props.push({ art: this.heatRoofGreen() ? 'fietsenstalling-groen' : 'fietsenstalling', x: shed.at[0], y: shed.at[1], h: shed.h, place: 'green' });
    props.push({ art: 'glijbaan', x: HEAT_SLIDE[0], y: HEAT_SLIDE[1], h: HEAT_SLIDE_H, place: 'slide' });
    HEAT_TREES.forEach(([x, y], i) => sv.trees[i] && props.push({ art: 'jonge-boom', x, y, h: HEAT_TREE_H }));
    props.sort((a, b) => a.y - b.y);
    const cell = CELL;
    const cols = Math.ceil(box.w / cell);
    const rows = Math.ceil(box.h / cell);
    const deg: number[] = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) deg.push(this.heatHot(box.x + (c + 0.5) * cell, box.y + (r + 0.5) * cell));
    const wd = this.wd;
    const pond = this.g.ponds[0];
    const at: Record<HeatPlaceId, P> = {
      square: [W_SQUARE.x, W_SQUARE.y], tree: HEAT_OLD_TREE, pond: pond ? [pond.x, pond.y] : HEAT_SPOTS.pond.tag, dark: HEAT_DARK_HOUSE, green: shed.at, slide: HEAT_SLIDE,
    };
    return {
      places: HEAT_PLACE_IDS.map((id, i) => ({ id, deg: sv.read[i] || this.heatRead(id), at: at[id] })),
      again: sv.map,
      cooled: this.heatOutsideDone(),
      box,
      paths: this.g.paths.filter((line) => line.some(([x, y]) => inBox(x, y, 200))),
      waters: wd.ditches.map((line, i) => ({ line, half: wd.canal.ditches.includes(i) ? wd.canal.half : wd.ditchHalf })).filter((w) => w.line.some(([x, y]) => inBox(x, y, 400))),
      ovals,
      props,
      field: { cols, rows, cell, deg },
    };
  }

  /** The heat map closed: `ok` when all six places got their colour. */
  heatMapDone(ok: boolean) {
    const sv = this.heatSv;
    const [x, y] = HEAT_BOARD;
    this.poked.set('heat-board', { t0: this.time, how: 'bounce' });
    if (!ok || sv.map) return;
    sv.map = true;
    this.note(this.heatText.hints.mapDone);
    if (!this.score('heat', x, y - HEAT_BOARD_H)) this.save();
  }

  heatDaySpec(): HeatDaySpec {
    return { again: this.heatSv.day };
  }

  /** Opa Koos's day closed: `ok` when the whole day was planned. */
  heatDayDone(ok: boolean) {
    const sv = this.heatSv;
    const k = this.heatKoos();
    if (!ok || sv.day) return;
    sv.day = true;
    if (!this.score('heat', k.x, k.y - 100)) this.save();
  }

  // ---------- the job card and the arrow ----------

  protected override job(): ReturnType<DuneEngine['job']> {
    const base = super.job();
    if (this.task() !== 'heat' || this.s.carry?.kind === 'seed') return base;
    const text = this.heatText.job.steps;
    const sv = this.heatSv;
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    const read = this.heatReadCount();
    const trees = this.heatTreesDone();
    const rest = (sv.sail ? 1 : 0) + this.heatBowlsDone();
    return {
      ...base,
      steps: [
        step(0, sv.goggles || read > 0),
        step(1, read >= HEAT_PLACE_IDS.length, { n: read, of: HEAT_PLACE_IDS.length }),
        step(2, sv.map),
        step(3, trees >= HEAT_TREES.length, { n: trees, of: HEAT_TREES.length }),
        step(4, rest >= 1 + HEAT_BOWLS.length, { n: rest, of: 1 + HEAT_BOWLS.length }),
        step(5, sv.day),
      ],
    };
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    if (this.task() !== 'heat' || this.s.carry?.kind === 'seed') return super.target();
    const sv = this.heatSv;
    const p = this.p;
    const nearest = (list: P[]): P | null => list.reduce<P | null>((best, at) => (!best || far(p.x, p.y, at[0], at[1]) < far(p.x, p.y, best[0], best[1]) ? at : best), null);
    if (!sv.goggles) return { x: HEAT_STAND[0], y: HEAT_STAND[1], h: HEAT_STAND_H };
    if (this.heatReadCount() < HEAT_PLACE_IDS.length) {
      // The nearest place that is not measured yet.
      const open = this.heatPlaces().filter((_, i) => !sv.read[i]);
      const at = nearest(open.map((pl) => pl.at));
      const pl = open.find((o) => o.at === at);
      return pl ? { x: pl.tag[0], y: pl.tag[1], h: (pl.up < 40 ? STICK : pl.up) + 44 } : null;
    }
    if (!sv.map) return { x: HEAT_BOARD[0], y: HEAT_BOARD[1], h: HEAT_BOARD_H };
    const hold = this.heatHolding();
    if (hold === 'tree') {
      const at = nearest(HEAT_TREES.filter((_, i) => !sv.trees[i]));
      return at && { x: at[0], y: at[1], h: 40 };
    }
    if (hold === 'sail') return { x: HEAT_SLIDE[0], y: HEAT_SLIDE[1], h: HEAT_POST_H + 10 };
    if (hold === 'bowl') {
      const at = nearest(HEAT_BOWLS.filter((_, i) => !sv.bowls[i]));
      return at && { x: at[0], y: at[1], h: 40 };
    }
    if (!this.heatOutsideDone()) return this.heatCartNext() ? { x: HEAT_CART[0], y: HEAT_CART[1], h: HEAT_CART_H } : null;
    const k = this.heatKoos();
    return { x: k.x, y: k.y, h: 104 };
  }

  protected override solids(): Circle[] {
    const list = super.solids();
    if (this.punting) return list;
    list.push(...this.solidsOf(FIXED));
    const sv = this.heatSv;
    HEAT_TREES.forEach(([x, y], i) => sv.trees[i] && list.push({ x, y: y - 4, r: 10 }));
    for (const [x, y] of HEAT_POSTS) list.push({ x, y: y - 2, r: 5 });
    return list;
  }

  /** A young tree is a good armful. */
  protected override heldSize(item: Parameters<DuneEngine['heldSize']>[0]): number {
    if (item.kind === 'thing' && item.tag === tagOf('tree')) return 58;
    if (item.kind === 'thing' && item.tag === tagOf('bowl')) return 24;
    return super.heldSize(item);
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to === 'points') return;
    const sv = this.resetPart(this.heatSv, heatFresh());
    const s = this.s;
    if (s.dropped) s.dropped = s.dropped.filter((d) => !(d.isle === this.isleIndex && d.carry.kind === 'thing' && d.carry.tag.startsWith('heat:')));
    if (to > this.jobOf('heat')) {
      Object.assign(sv, { called: true, goggles: false, back: true, map: true, trees: HEAT_TREES.map(() => true), sail: true, bowls: HEAT_BOWLS.map(() => true), shown: true, day: true });
      sv.read = HEAT_PLACE_IDS.map((id) => this.heatRead(id));
    }
    this.heatAt0.clear();
    this.heatSig = '';
    for (const f of this.heatFolk) Object.assign(f, { x: f.home[0], y: f.home[1], to: null });
    this.dress();
    this.save();
  }

  // ---------- every frame ----------

  protected override ambient(dt: number) {
    super.ambient(dt);
    const sv = this.heatSv;
    // The job is a hot day: the heat comes when it begins, and stays until opa Koos is looked after.
    if (this.task() === 'heat' && this.wx && !this.dialog) {
      // (Coming back to the island in the middle of the job it is hot at once, whatever weather the island picked.)
      if (this.wx !== 'heat') this.setWeather('heat', this.time > 2);
      else this.wxWait = Math.max(this.wxWait, 6);
      if (!sv.called) {
        sv.called = true;
        this.note(this.heatText.hints.called);
        this.save();
      }
    }
    // The job is done and Bo has said so: the goggles hang at Sami's again, so their button does not follow you
    // through the later jobs. They are there to take whenever you want to look again.
    if (!sv.back && !this.dialog && this.guard('heat') >= 1) {
      sv.back = true;
      if (sv.goggles) {
        sv.goggles = false;
        this.heatWear(false);
        this.note(this.heatText.hints.gogglesBack);
      } else this.save();
    }
    // What changes the heat is looked at twice a second.
    if (this.time > this.heatCheck) {
      this.heatCheck = this.time + 0.5;
      const sig = this.heatSigNow();
      if (sig !== this.heatSig) {
        this.heatSig = sig;
        this.heatMake();
      }
    }
    this.heatFade = clamp(this.heatFade + (sv.on ? dt : -dt) / 0.35);
    this.heatFolkOn(dt);
  }

  /**
   * The school children, the cat and the sparrows. On a hot day each makes for the nearest shade (a sparrow
   * and the cat rather for a water bowl); otherwise they keep to their own spot and stroll around it.
   */
  private heatFolkOn(dt: number) {
    const hot = this.heatIsHot();
    const sv = this.heatSv;
    const shades = this.heatShades();
    const bowls = HEAT_BOWLS.filter((_, i) => sv.bowls[i]);
    const nearest = <T extends { x: number; y: number }>(f: Folk, list: T[], reach: number): T | null => {
      let best: T | null = null;
      for (const o of list) if (far(f.home[0], f.home[1], o.x, o.y) < reach && (!best || far(f.home[0], f.home[1], o.x, o.y) < far(f.home[0], f.home[1], best.x, best.y))) best = o;
      return best;
    };
    let solids: Circle[] | null = null;
    for (const [i, f] of this.heatFolk.entries()) {
      // Talking with you: stand still, facing you.
      if (f.kind === 'kid' && this.chattingWith(`${HEAT_KID}${i}`)) {
        f.to = null;
        f.moving = false;
        walkPose(f, 0, 0, dt);
        continue;
      }
      // Where they want to be now, and how far around it they stroll.
      let want = { x: f.home[0], y: f.home[1], r: f.kind === 'bird' ? 46 : 26 };
      f.drinks = false;
      const bowl = hot && f.kind !== 'kid' ? nearest(f, bowls.map(([x, y]) => ({ x, y })), f.kind === 'bird' ? BOWL_FAR : 200) : null;
      const shade = hot && !bowl ? nearest(f, shades, f.kind === 'bird' ? BOWL_FAR : f.kind === 'kid' ? KID_FAR : SHADE_FAR) : null;
      if (bowl) {
        want = { x: bowl.x + (f.seed % 2 ? 16 : -16), y: bowl.y + 5, r: 5 };
        f.drinks = true;
      } else if (shade) want = { x: shade.x, y: shade.y + 18, r: 18 }; // in front of the trunk, where there is room to stand
      const away = far(f.x, f.y, want.x, want.y);
      f.cool = !hot || (away < 44 && !!(bowl || shade));
      if (!f.to) {
        f.rest -= dt;
        if (away > want.r + 12 || f.rest <= 0) {
          const a = Math.random() * Math.PI * 2;
          const d = want.r * Math.sqrt(Math.random());
          const to: P = [want.x + Math.cos(a) * d, want.y + Math.sin(a) * d * 0.6];
          solids ??= this.solids();
          // A bird flies over anything; the others only go where they can stand.
          if (f.kind === 'bird' ? this.probe.isPointInPath(this.sand, to[0], to[1]) && !this.waters.wet(to[0], to[1], 6) : this.standable(to[0], to[1], 6, solids)) f.to = to;
          f.rest = f.drinks ? 2 + Math.random() * 3 : 1.5 + Math.random() * 4;
        }
      }
      if (!f.to) {
        f.moving = false;
        if (f.kind === 'kid') walkPose(f, 0, 0, dt);
        continue;
      }
      const dx = f.to[0] - f.x;
      const dy = f.to[1] - f.y;
      const left = Math.hypot(dx, dy);
      const hurry = left > 60;
      const speed = f.kind === 'bird' ? (hurry ? 190 : 46) : hurry ? 62 : 22;
      const step = speed * dt;
      if (left <= step) {
        f.x = f.to[0];
        f.y = f.to[1];
        f.to = null;
        f.moving = false;
        if (f.kind === 'kid') walkPose(f, 0, 0, dt);
        continue;
      }
      const nx = f.x + (dx / left) * step;
      const ny = f.y + (dy / left) * step;
      // Somebody on foot who cannot go on stays where they are and tries another way later.
      if (f.kind !== 'bird' && !this.walkable(nx, ny)) {
        f.to = null;
        f.moving = false;
        continue;
      }
      f.x = nx;
      f.y = ny;
      f.moving = true;
      if (Math.abs(dx) > 1) f.flip = dx < 0;
      if (f.kind === 'kid') walkPose(f, dx, dy, dt);
    }
  }

  /** On a hot day the island's own animals look for shade too, when there is some near them. */
  protected override roamNext(...args: Parameters<DuneEngine['roamNext']>): ReturnType<DuneEngine['roamNext']> {
    const [a, r, solids] = args;
    // Opa Koos's cat would rather have a drink: to a water bowl near her, and she stays by it.
    if (a.id === CAT && this.heatIsHot() && !r.then) {
      const { tx: x, ty: y } = r;
      const bowls = HEAT_BOWLS.filter((_, i) => this.heatSv.bowls[i]).sort((p, q) => far(x, y, p[0], p[1]) - far(x, y, q[0], q[1]));
      // Beside a bowl she can walk to in a straight line, the nearest first.
      for (const [bx, by] of bowls) {
        if (far(x, y, bx, by) > CAT_BOWL) break;
        for (const side of Math.random() < 0.5 ? [18, -18] : [-18, 18]) {
          if (this.animalWay(x, y, bx + side, by + 5, solids)) return { x: bx + side, y: by + 5 };
        }
      }
      // Something in the way: a step that brings her nearer to the nearest bowl, round it.
      const near = bowls[0];
      if (near && far(x, y, near[0], near[1]) > 30) {
        const now = far(x, y, near[0], near[1]);
        for (let k = 0; k < 16; k++) {
          const ang = Math.random() * Math.PI * 2;
          const len = 50 + Math.random() * 110;
          const nx = x + Math.cos(ang) * len;
          const ny = y + Math.sin(ang) * len * 0.75;
          if (far(nx, ny, near[0], near[1]) < now - 25 && this.animalWay(x, y, nx, ny, solids)) return { x: nx, y: ny };
        }
      }
    }
    if (!this.heatIsHot() || a.fly || r.then || Math.random() < 0.3) return super.roamNext(...args);
    const { tx: x, ty: y } = r;
    let best: Shade | null = null;
    for (const s of this.heatShades()) if (far(x, y, s.x, s.y) < 460 && (!best || far(x, y, s.x, s.y) < far(x, y, best.x, best.y))) best = s;
    if (!best) return super.roamNext(...args);
    for (let k = 0; k < 6; k++) {
      const ang = Math.random() * Math.PI * 2;
      const nx = best.x + Math.cos(ang) * best.rx * 0.6 * Math.random();
      const ny = best.y + 6 + Math.sin(ang) * best.ry * 0.6 * Math.random();
      if (!this.animalGround(nx, ny, solids) || !this.animalMay(nx, ny)) continue;
      const flight = far(x, y, nx, ny) > 90;
      if (flight || this.animalWay(x, y, nx, ny, solids)) return { x: nx, y: ny, flight };
    }
    return super.roamNext(...args);
  }

  // ---------- drawing ----------

  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    const ctx = this.ctx;
    const sv = this.heatSv;
    const t = this.time;
    const hold = this.heatHolding();
    const reached = this.reachedTask('heat');
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';

    // The playground: dark rubber tiles, hot in the sun.
    const pg = HEAT_PLAYGROUND;
    if (inView(pg.x, pg.y, pg.rx + 40)) {
      ctx.fillStyle = '#5d6470';
      ellipse(ctx, pg.x, pg.y + 3, pg.rx + 3, pg.ry + 3);
      ctx.fill();
      ctx.fillStyle = '#7b8494';
      ellipse(ctx, pg.x, pg.y, pg.rx, pg.ry);
      ctx.fill();
      ctx.save();
      ellipse(ctx, pg.x, pg.y, pg.rx, pg.ry);
      ctx.clip();
      ctx.strokeStyle = 'rgba(40,48,62,.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = pg.x - pg.rx; x <= pg.x + pg.rx; x += 22) { ctx.moveTo(x, pg.y - pg.ry); ctx.lineTo(x, pg.y + pg.ry); }
      for (let y = pg.y - pg.ry; y <= pg.y + pg.ry; y += 16) { ctx.moveTo(pg.x - pg.rx, y); ctx.lineTo(pg.x + pg.rx, y); }
      ctx.stroke();
      ctx.restore();
      // The shadow of the sail, as far as it is open.
      const q = this.heatSailOpen();
      if (q > 0) {
        const [a, b, c, d] = HEAT_POSTS;
        const mixP = (from: P, to: P): P => [from[0] + (to[0] - from[0]) * q, from[1] + (to[1] - from[1]) * q];
        const fl = mixP(a, c);
        const fr = mixP(b, d);
        ctx.fillStyle = 'rgba(20,34,60,.26)';
        ctx.beginPath();
        ctx.moveTo(a[0] + 6, a[1] + 6);
        ctx.lineTo(b[0] - 6, b[1] + 6);
        ctx.lineTo(fr[0] - 6, fr[1]);
        ctx.lineTo(fl[0] + 6, fl[1]);
        ctx.closePath();
        ctx.fill();
      }
    }

    // The shade of the young trees.
    HEAT_TREES.forEach(([x, y], i) => {
      if (!inView(x, y, 80)) return;
      if (sv.trees[i]) {
        const grow = Math.min(1, this.pop(this.heatAt0.get(`tree${i}`) ?? -9));
        ctx.fillStyle = 'rgba(20,40,60,.2)';
        ellipse(ctx, x + 4, y + 4, SHADE_YOUNG.rx * grow, SHADE_YOUNG.ry * grow);
        ctx.fill();
        return;
      }
      // A place for a tree: a hole dug ready, once the map says where shade is needed.
      if (!reached || !sv.map) return;
      ctx.fillStyle = '#8a6a48';
      ellipse(ctx, x, y, 19, 9);
      ctx.fill();
      ctx.fillStyle = '#5f4630';
      ellipse(ctx, x, y + 1.5, 13, 5.5);
      ctx.fill();
      if (hold === 'tree') {
        ctx.strokeStyle = `rgba(255,255,255,${0.55 + pulse * 0.4})`;
        ctx.lineWidth = 4;
        ellipse(ctx, x, y, 30 + pulse * 4, 13 + pulse * 2);
        ctx.stroke();
      }
    });
    // Where a bowl goes: a blue ring, while you carry one.
    if (hold === 'bowl') {
      HEAT_BOWLS.forEach(([x, y], i) => {
        if (sv.bowls[i] || !inView(x, y, 60)) return;
        ctx.strokeStyle = `rgba(92,200,244,${0.7 + pulse * 0.3})`;
        ctx.lineWidth = 4;
        ellipse(ctx, x, y, 24 + pulse * 3, 11 + pulse * 1.5);
        ctx.stroke();
      });
    }
    // The places still to measure: a ring on the ground where you stand.
    if (this.task() === 'heat' && sv.goggles) {
      this.heatPlaces().forEach((pl, i) => {
        if (sv.read[i] || !inView(pl.at[0], pl.at[1], 80)) return;
        ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.4})`;
        ctx.lineWidth = 3.5;
        ctx.setLineDash([9, 7]);
        ctx.lineDashOffset = -t * 14;
        ellipse(ctx, pl.at[0], pl.at[1], 26 + pulse * 3, 11 + pulse * 1.5);
        ctx.stroke();
        ctx.setLineDash([]);
      });
    }

    // Through the goggles: the heat of the ground, in colours.
    if (this.heatFade > 0.01) {
      const pic = this.heatPaint();
      if (pic) {
        ctx.save();
        ctx.globalAlpha = OVER_GROUND * this.heatFade;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(pic, 0, 0, this.heatCols * CELL, this.heatRows * CELL);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  /** How far the sail is open (0-1): it snaps open in a second once it is hung. */
  private heatSailOpen(): number {
    if (!this.heatSv.sail) return 0;
    const q = clamp((this.time - (this.heatAt0.get('sail') ?? -9)) / 0.9);
    return q * q * (3 - 2 * q);
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    const ctx = this.ctx;
    const sv = this.heatSv;
    const t = this.time;
    const goggles = this.heatFade > 0.02;
    const task = this.task() === 'heat';

    // The stand at Sami's, with the goggles on its hook until you take them.
    const [sx, sy] = HEAT_STAND;
    add(sx, sy, () => {
      const w = this.wob('heat-stand');
      this.sprite('brilrek', sx, sy, HEAT_STAND_H, { rot: w.rot });
      if (!sv.goggles) this.sprite('hittebril', sx + 2, sy - HEAT_STAND_H * 0.5 + Math.sin(t * 2) * 1, 18, { shadow: false, rot: w.rot * 2 + 0.06 });
    });
    // The cart: once its trees are all out, only the cart is left.
    const [cx, cy] = HEAT_CART;
    add(cx, cy, () => {
      const w = this.wob('heat-cart');
      const empty = this.heatTreesDone() + this.heatOut('tree') >= HEAT_TREES.length;
      this.sprite('boomkar', cx, cy, HEAT_CART_H, { rot: w.rot, crop: empty ? 0.47 : 0 });
    });
    this.drawThing(add, 'heat-board', 'hittekaartbord', HEAT_BOARD, HEAT_BOARD_H, task && sv.map);

    // The slide, and through the goggles how hot its steel is.
    const [lx, ly] = HEAT_SLIDE;
    add(lx, ly, () => {
      this.sprite('glijbaan', lx, ly, HEAT_SLIDE_H);
      if (goggles) this.heatOver('glijbaan', lx, ly, HEAT_SLIDE_H, sv.sail ? HOT.sail : HOT.playground);
    });
    // The four posts of the sail, and the sail itself (it hangs in front of everything under it).
    HEAT_POSTS.forEach(([x, y]) => add(x, y, () => this.heatPost(x, y)));
    if (sv.sail) add(HEAT_PLAYGROUND.x, SAIL_FRONT + 1, () => this.heatSail());

    // The shade trees.
    HEAT_TREES.forEach(([x, y], i) => {
      if (!sv.trees[i]) return;
      add(x, y, () => {
        const scale = this.pop(this.heatAt0.get(`tree${i}`) ?? -9);
        this.sprite('jonge-boom', x, y + 5, HEAT_TREE_H, { scale, shadow: false, rot: Math.sin(t * 1.3 + i) * 0.012, alpha: seeThrough(x, y, HEAT_TREE_H) });
        if (goggles && scale === 1) this.heatOver('jonge-boom', x, y + 5, HEAT_TREE_H, HOT.shade, HOT.shade, seeThrough(x, y, HEAT_TREE_H));
      });
    });
    // The water bowls.
    HEAT_BOWLS.forEach(([x, y], i) => {
      if (!sv.bowls[i]) return;
      add(x, y, () => this.sprite('drinkbak', x, y + 5, HEAT_BOWL_H * 0.6, { scale: this.pop(this.heatAt0.get(`bowl${i}`) ?? -9) }));
    });

    // Through the goggles: the roofs and the trees of the island.
    if (goggles) {
      for (const p of this.def.props) {
        // (As see-through as the thing itself, when you stand behind it.)
        if (TREES.has(p.art)) add(p.x, p.y + 0.5, () => this.heatOver(p.art, p.x, p.y, p.h, HOT.shade, HOT.shade, seeThrough(p.x, p.y, p.h)));
        else if (p.r && p.h >= 140) add(p.x, p.y + 0.5, () => this.heatOver(p.art, p.x, p.y, p.h, DARK_ROOFS.has(p.art) ? HOT.darkRoof : HOT.roof, 38, seeThrough(p.x, p.y, p.h)));
      }
      // And the bike shed: its roof, bare or green, over the shade the bikes stand in.
      const shed = this.heatShed();
      const green = this.heatRoofGreen();
      add(shed.at[0], shed.at[1] + 0.5, () => this.heatOver(green ? 'fietsenstalling-groen' : 'fietsenstalling', shed.at[0], shed.at[1], shed.h, green ? HOT.greenRoof : HOT.darkRoof - 3, HOT.shade + 3, seeThrough(shed.at[0], shed.at[1], shed.h)));
    }

    // The readings: a tag at every place you measured, and a thermometer bobbing over the ones still to do.
    if (task || goggles) {
      this.heatPlaces().forEach((pl, i) => {
        const [x, y] = pl.tag;
        const deg = sv.read[i];
        if (!deg && !(task && sv.goggles)) return;
        // In front of the thing it belongs to.
        add(x, y + 2, () => {
          // A place on the ground gets its reading on a stick, clear of your head; a thing has it floating above it.
          const stick = pl.up < 40;
          const up = stick ? STICK : pl.up;
          if (!deg) return this.sprite('thermometer', x, y - up - 6 + Math.sin(t * 3 + i) * 4, 40, { shadow: false });
          if (stick) this.heatStick(x, y, up);
          this.heatTag(x, y - up - 12, deg, this.pop(this.heatAt0.get(`read${i}`) ?? -9, 3));
        });
      });
    }

    // Opa Koos's cat is one of the island's animals (the engine draws her): too hot, away from water or shade, she sweats.
    const hot = this.heatIsHot();
    const catAt = this.g.animals.findIndex((a) => a.id === CAT);
    if (hot && catAt >= 0 && this.visible(CAT, 0)) {
      const cat = this.animalAt(this.g.animals[catAt], catAt);
      const cool = [...HEAT_BOWLS.filter((_, i) => sv.bowls[i]).map(([x, y]) => ({ x, y })), ...this.heatShades()].some((o) => far(cat.x, cat.y, o.x, o.y) < 60);
      if (!cool) add(cat.x, cat.y + 0.5, () => this.heatSweat(cat.x, cat.y - cat.lift - 40, 7));
    }

    // The school children and the sparrows.
    for (const f of this.heatFolk) {
      add(f.x, f.y, () => {
        if (f.kind === 'kid') {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.scale(KID_SCALE, KID_SCALE);
          drawPerson(ctx, 0, 0, f.look!, poseOf(f, t));
          ctx.restore();
          // Too hot, and no shade: drops of sweat.
          if (hot && !f.cool) this.heatSweat(f.x, f.y - 70 * KID_SCALE, f.seed);
          return;
        }
        // A sparrow: it hops about, and flies when it has far to go.
        const flying = f.moving && !!f.to && far(f.x, f.y, f.to[0], f.to[1]) > 26;
        const lift = flying ? 16 + Math.sin(t * 9 + f.seed) * 4 : f.moving ? Math.abs(Math.sin(t * 13 + f.seed)) * 5 : 0;
        const peck = !f.moving ? Math.max(0, Math.sin(t * (f.drinks ? 6 : 2.2) + f.seed * 1.9)) ** 3 * 0.5 : 0;
        const art = flying ? (Math.floor(t * 12) % 2 ? 'mus-fly1' : 'mus-fly2') : 'mus';
        this.sprite(art, f.x, f.y, flying ? 26 : 20, { flip: !f.flip, lift, rot: (f.flip ? -1 : 1) * peck, shadow: !flying });
      });
    }

    // The goggles on your own face: an orange band with a dark glass. (Not in the punt: there you are drawn elsewhere.)
    // (And not in the first moment, while the painted kid itself is still loading.)
    if (sv.on && !this.punting && this.time > 1.2) add(this.p.x, this.p.y + 0.01, () => this.heatFace());
  }

  /** A post of the shade sail. */
  private heatPost(x: number, y: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(20,40,60,.18)';
    ellipse(ctx, x, y, 9, 4);
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#b98652';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x - 4, y - HEAT_POST_H, 8, HEAT_POST_H, 3);
    ctx.fill();
    ctx.stroke();
    // A ring at the top, where the sail hooks on.
    ctx.fillStyle = '#d7dde6';
    ellipse(ctx, x, y - HEAT_POST_H - 2, 5, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /** The shade sail between the tops of its four posts: orange and cream stripes, sagging a little in the middle. */
  private heatSail() {
    const ctx = this.ctx;
    const q = this.heatSailOpen();
    if (q <= 0) return;
    const top = ([x, y]: P): P => [x, y - HEAT_POST_H - 2];
    const [a, b, c, d] = HEAT_POSTS.map(top);
    const lerp = (from: P, to: P, k: number): P => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
    // It opens from the two back posts to the two front ones.
    const fl = lerp(a, c, q);
    const fr = lerp(b, d, q);
    const sag = 7 * q + Math.sin(this.time * 1.7) * 1.2;
    const strip = (u0: number, u1: number, colour: string) => {
      const p0 = lerp(a, b, u0), p1 = lerp(a, b, u1), p2 = lerp(fl, fr, u1), p3 = lerp(fl, fr, u0);
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1] + sag * Math.sin(u0 * Math.PI) * 0.5);
      ctx.lineTo(p1[0], p1[1] + sag * Math.sin(u1 * Math.PI) * 0.5);
      ctx.lineTo(p2[0], p2[1] + sag * Math.sin(u1 * Math.PI));
      ctx.lineTo(p3[0], p3[1] + sag * Math.sin(u0 * Math.PI));
      ctx.closePath();
      ctx.fill();
    };
    ctx.save();
    ctx.globalAlpha = 0.94;
    const N = 8;
    for (let k = 0; k < N; k++) strip(k / N, (k + 1) / N, k % 2 ? '#fff3d6' : '#ff9a3d');
    ctx.globalAlpha = 1;
    // Its edge, hanging a little between the posts.
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag, b[0], b[1]);
    ctx.lineTo(fr[0], fr[1]);
    ctx.quadraticCurveTo((fl[0] + fr[0]) / 2, (fl[1] + fr[1]) / 2 + sag * 2, fl[0], fl[1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  /** The stick a reading on the ground stands on. */
  private heatStick(x: number, y: number, up: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(20,40,60,.18)';
    ellipse(ctx, x, y, 7, 3);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - up);
    ctx.stroke();
    ctx.strokeStyle = '#d7dde6';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  /** A reading: a white tag with the colour of the legend and the degrees. */
  private heatTag(x: number, y: number, deg: number, scale: number) {
    const ctx = this.ctx;
    const text = `${deg}°`;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.font = "700 17px 'Fredoka Variable', sans-serif";
    const w = ctx.measureText(text).width + 36;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.roundRect(-w / 2, -14, w, 28, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = HEAT_BANDS[heatBand(deg)].colour;
    ellipse(ctx, -w / 2 + 15, 0, 8, 8);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, -w / 2 + 27, 1);
    ctx.restore();
  }

  /** Drops of sweat beside somebody's head. */
  private heatSweat(x: number, y: number, seed: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = '#7fd0f7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    for (const side of [-1, 1]) {
      const q = (this.time * 0.9 + seed * 0.37 + (side > 0 ? 0.5 : 0)) % 1;
      const dx = side * (19 + q * 7);
      const dy = q * 22;
      ctx.globalAlpha = Math.min(1, (1 - q) * 2.5);
      ctx.beginPath();
      ctx.moveTo(x + dx, y + dy - 8);
      ctx.quadraticCurveTo(x + dx + 7, y + dy + 3, x + dx, y + dy + 6);
      ctx.quadraticCurveTo(x + dx - 7, y + dy + 3, x + dx, y + dy - 8);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  /** The goggles on the player's head, drawn over the painted kid: seen from the front, the side, or only the strap from behind. */
  private heatFace() {
    const ctx = this.ctx;
    const p = this.p;
    const t = this.time;
    const hop = (t - this.hopAt) / 0.28;
    const lift = (hop >= 0 && hop < 1 ? Math.sin(Math.PI * hop) * 7 : 0) + this.playerLift();
    const bob = p.moving ? Math.abs(Math.cos(p.phase)) * 2.5 : Math.sin(t * 2.2) * 0.6;
    const y = p.y - lift - bob - (p.facing === 'side' ? GOGGLES_Y_SIDE : GOGGLES_Y);
    ctx.save();
    ctx.translate(p.x, y);
    if (p.flip) ctx.scale(-1, 1);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    const band = (x: number, w: number, h: number) => {
      ctx.fillStyle = GOGGLES;
      ctx.beginPath();
      ctx.roundRect(x, -h / 2, w, h, h / 2);
      ctx.fill();
      ctx.stroke();
    };
    if (p.facing === 'up') {
      // From behind: the strap.
      ctx.fillStyle = '#8b93a3';
      ctx.beginPath();
      ctx.roundRect(-15, -7, 30, 6, 3);
      ctx.fill();
      ctx.stroke();
    } else if (p.facing === 'side') {
      ctx.fillStyle = '#8b93a3';
      ctx.beginPath();
      ctx.roundRect(-13, -3, 20, 6, 3);
      ctx.fill();
      ctx.stroke();
      band(3, 15, 13);
      const glass = ctx.createLinearGradient(6, 0, 16, 0);
      glass.addColorStop(0, '#3f7fe8');
      glass.addColorStop(0.5, '#ffd23f');
      glass.addColorStop(1, '#e8483f');
      ctx.fillStyle = glass;
      ctx.beginPath();
      ctx.roundRect(7, -4, 9, 8, 4);
      ctx.fill();
    } else {
      band(-17, 34, 14);
      const glass = ctx.createLinearGradient(-13, 0, 13, 0);
      glass.addColorStop(0, '#3f7fe8');
      glass.addColorStop(0.35, '#46bf6a');
      glass.addColorStop(0.65, '#ffd23f');
      glass.addColorStop(1, '#e8483f');
      ctx.fillStyle = glass;
      ctx.beginPath();
      ctx.roundRect(-13, -4.5, 26, 9, 4.5);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** How far to the front the sail comes: its two front posts. */
const SAIL_FRONT = Math.max(HEAT_POSTS[2][1], HEAT_POSTS[3][1]);
/** How high a reading on the ground stands on its stick. */
const STICK = 92;
/**
 * How high above the feet the goggles sit on the painted kid: on its eyes (the eye spots in ../face.ts,
 * 293.5 and 284.5 picture pixels, on a kid 485 pixels and 80 units tall with its feet at 626.5).
 */
const GOGGLES_Y = 55;
const GOGGLES_Y_SIDE = 56.5;
/** Two short messages as one. */
const H_JOIN = (a: string, b: string) => `${a} ${b}`;

// The count of the job (HEAT_NEED) is: six places + the map + five trees + the sail + opa Koos's day.
void HEAT_NEED;
