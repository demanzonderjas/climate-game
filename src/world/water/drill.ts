import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { drawPerson } from '../doll';
import { ellipse, INK, type Look } from '../draw';
import type { Circle, Inter, IsleAct, Offer } from '../engine';
import type { P } from '../geo';
import { clamp, type Levels } from '../waterland';
import type { Add, InView, JobCard, SeeThrough, Target, WaterFeature, WaterKit } from './feature';
import { DROUGHT_WEIRS, DROUGHT_WHEEL_H } from './droughtMap';
import { DUNE_GATE, DUNE_WHEEL, DUNE_WHEEL_H } from './duneMap';
import { RIVER_CHANNEL_HALF, RIVER_COURSE, RIVER_MOUND, RIVER_SHEEP } from './riverMap';
import { drillBand, drillHeights, type DrillGrid, type DrillHeights } from './drillHeight';
import {
  DRILL_ART, DRILL_BAGS_DOOR, DRILL_BELL, DRILL_DOORS, DRILL_GULLY, DRILL_H, DRILL_HEAP, DRILL_LOOKS, DRILL_NEIGHBOURS, DRILL_PANELS, DRILL_PIPE, DRILL_PUMP,
  DRILL_TABLE, DRILL_THINGS,
} from './drillMap';
import type { MapSprite } from './drillDraw';
import type { DrillText } from './drillText';
import { s } from './spread';

// Job 10: the big storm drill: the storm plan on the map, then the storm itself. See docs/waterland-plan.md.
//
// A feature of Waterland's engine (feature.ts): it keeps its own state and its part of the save ('drill'),
// its ops are 'drill.x', and it reaches the game through its kit `k`. The engine has it as `drill`.
//
// How the job goes:
//   0. Jet tells Sami's forecast. On the table by her house lies the height map: there you make the storm plan
//      (DrillPlan.tsx). It can only be finished when it would work.
//   1. You ring the storm bell. The neighbours come out, everything of the plan is done (the gate shut, the weirs
//      open, the sheep on the mound, the pump on, two sandbags at each of the lowest doors), and the storm comes.
//   2. The storm is on until you say so: you walk to three places of the plan and look how each holds. Then Jet
//      gives the all-clear, the storm passes and everything goes back to how it was.
//
// The tide gate, the weirs and the sheep belong to the features of the earlier jobs (dune.ts, drought.ts,
// river.ts): this job only tells them what to do, through their "for the storm drill" methods (see
// `drillApply`), and reads where they are from their maps. When the drill comes up they are put as on an
// ordinary day (gate open, weirs holding water, sheep grazing by the river), so that the plan has work to do.

/** Which step of the job this is. */
const PLAN = 0;
const BELL = 1;
const STORM = 2;
const OVER = 3;

/** What is saved: the step, the places looked at in the storm, and whether the island was put as on an ordinary day when the drill came up. */
type DrillSave = { stage: number; seen: string[]; ready: boolean };
const FRESH: DrillSave = { stage: PLAN, seen: [], ready: false };

/** The pictures of the island's own props that are drawn on the plan's map (the houses and the mill are things of the plan itself). */
const MAP_SCENERY = ['tree', 'knotwilg', 'riet'];

/** The part of the island the plan's map shows (everything north of the river's south bank), and how big one square of it is. */
const MAP_BOX = { x: s(60), y: 0, w: s(2680), h: s(1620) };
const MAP_CELL = s(4);

/** What the plan screen needs: the height map, the doors (and which lie lowest), and where everything of the plan is. */
export type DrillPlanSpec = {
  again: boolean;
  grid: DrillGrid;
  doors: { id: string; art: string; at: P; low: boolean }[];
  gate: P;
  weirs: P[];
  /** The side channel of the river, once it is dug: its course and half its width. */
  channel: { line: P[]; half: number } | null;
  mill: P;
  pump: P;
  bell: P;
  mound: P;
  meadow: P;
  bridges: { x: number; y: number; w: number; h: number }[];
  /** The island's trees, pollard willows and reeds, and marram grass on the dunes: drawn on the map where they stand. */
  sprites: MapSprite[];
  names: Record<'sea' | 'dunes' | 'dike' | 'river' | 'mound' | 'polder', P>;
};

/** A place to look at while the storm is on: which measure it shows, where, and how tall the thing there is. */
/** `pic`: the picture is drawn plainly standing at `at`, so only the picture itself is pointed at and lit up (no ring on the ground). */
type Spot = { id: string; at: P; h: number; art: string; range: number; pic?: boolean };

/** Where the `k`-th sandbag lies at a doorstep (drawn there, and pointed at there in the storm). */
const drillBagAt = ([x, y]: P, k: number): P => [x - 14 + k * 28, y + 6 + (k % 2) * 3];

/** How long the neighbours take to walk from their own door to where they help. */
const NEIGHBOUR_SPEED = 150;

export class DrillFeature implements WaterFeature {
  protected text: DrillText;
  private sv: DrillSave;
  private high: DrillHeights;
  private map: DrillGrid | null = null;
  /** The doors that lie lowest (their places in DRILL_DOORS): as many as the sandbags are enough for. */
  private low: number[];
  /** When the bell rang (for the neighbours' walk), and when the pump may hum again. */
  private rang = -99;
  private hum = 0;
  private checked = 0;
  private wasPumping = false;

  constructor(private readonly k: WaterKit) {
    this.text = this.k.wt.parts.drill;
    this.k.load(DRILL_ART);
    this.sv = this.k.part('drill', structuredClone(FRESH));
    this.high = drillHeights(this.k.def);
    // The lowest doors, by the height of their doorstep on the map: six sandbags, two a door.
    const high = DRILL_DOORS.map((d) => this.high.at(d.door[0], d.door[1]));
    const lowest = Math.min(...high.map(drillBand));
    this.low = DRILL_DOORS.map((_, i) => i).filter((i) => drillBand(high[i]) === lowest).sort((a, b) => high[a] - high[b]).slice(0, 3);
  }

  // ---------- the other features ----------

  /**
   * What of everything built before helped in this storm, as Jet names it at the end: one short sentence each
   * (DrillText.helped), two to a speech bubble.
   */
  private helped(): string[] {
    const H = this.text.helped;
    const said = [
      this.k.river.channelDug() && H.channel,
      this.k.dike.raised() && H.dike,
      ([0, 1, 2].some((i) => this.k.sponge.gardenDone(i)) || this.k.sponge.wadiDug()) && H.gardens,
      (this.k.rain.stored() > 0 || this.k.rain.roofGreen()) && H.barrels,
      this.k.guard('dune') >= 1 && H.dunes,
      this.k.drought.weirsSet() && H.weirs,
    ].filter((line): line is string => !!line);
    const bubbles: string[] = [];
    for (let i = 0; i < said.length; i += 2) bubbles.push(said.slice(i, i + 2).join(' '));
    return bubbles;
  }

  /** The middle of the tide gate, in the river. */
  private gateAt(): P {
    return [DUNE_GATE.x, (DUNE_GATE.north + DUNE_GATE.south) / 2];
  }

  /**
   * Everything of the plan that other features keep is done in the world (`on`: the tide gate shut, the weirs
   * open, the sheep sent to the mound), or put back as on an ordinary day (the gate open, the weirs holding
   * water for a dry spell, the sheep grazing by the river).
   */
  private apply(on: boolean) {
    this.k.dune.setGate(on);
    this.k.drought.setWeirs(on);
    this.k.river.sheepToMound(on);
  }

  // ---------- the job ----------

  /** Is the storm of the drill on? */
  private storm(): boolean {
    return this.sv.stage === STORM;
  }

  /** The pump runs in the drill's storm, and after the drill by itself whenever the ditches are brim-full. */
  private pumping(): boolean {
    return this.storm() || (this.sv.stage === OVER && (this.k.wx === 'storm' || this.k.wx === 'rain'));
  }

  /** The places to look at while the storm is on: one for each measure of the plan that has a place here. */
  private spots(): Spot[] {
    // The sandbags at the lowest doors: each sandbag itself is what you look at.
    const spots: Spot[] = this.low.flatMap((i) => Array.from({ length: DRILL_BAGS_DOOR }, (_, k): Spot => ({ id: 'doors', at: drillBagAt(DRILL_DOORS[i].door, k), h: DRILL_H.bag, art: 'zandzak', range: 80, pic: true })));
    spots.push({ id: 'pump', at: DRILL_PUMP, h: DRILL_H.pump, art: 'gemaalpomp', range: 84, pic: true });
    spots.push({ id: 'sheep', at: RIVER_MOUND, h: 54, art: 'schaap', range: 124 });
    // The tide gate and the weirs: at their wheels on the bank.
    spots.push({ id: 'gate', at: DUNE_WHEEL, h: DUNE_WHEEL_H, art: 'sluiswiel', range: 110, pic: true });
    for (const w of DROUGHT_WEIRS) spots.push({ id: 'weirs', at: w.wheel, h: DROUGHT_WHEEL_H, art: 'handwiel', range: 96 });
    return spots;
  }

  /**
   * While the storm is on, the weir wheels and the gate wheel are only places to look at: their own jobs'
   * actions (set the weirs, turn the gate: in the middle of the storm it stays as the plan has it) are not
   * offered, or a tap would do those and not count as looking.
   */
  blocks(act: IsleAct): boolean {
    return this.sv.stage === STORM && (act.op === 'drought.weir' || act.op === 'dune.wheel');
  }

  offers(offer: Offer) {
    const storm = this.sv.stage === STORM;
    // The neighbours who came out to help in the storm: say hello once they stand by the sandbags.
    if (storm) DRILL_NEIGHBOURS.forEach((_, k) => {
      const n = this.neighbour(k);
      if (n && !n.moving) this.k.offerChat(offer, n.id, n.x, n.y, n.look, 1.18);
    });
    if (!this.k.reachedTask('drill') || this.k.punting) return;
    const L = this.text.labels;
    const d = this.sv;
    this.k.offerIsle(offer, DRILL_TABLE[0], DRILL_TABLE[1], 72, 'drill.table', d.stage === PLAN ? L.table : L.tableAgain, 'kaarttafel', DRILL_H.table, { pic: { art: 'kaarttafel', h: DRILL_H.table } });
    this.k.offerIsle(offer, DRILL_BELL[0], DRILL_BELL[1], 66, 'drill.bell', L.bell, 'stormbel', DRILL_H.bell);
    if (d.stage !== STORM) return;
    this.spots().forEach((s, i) => {
      if (!d.seen.includes(s.id)) this.k.offerIsle(offer, s.at[0], s.at[1], s.range, 'drill.look', L.look, s.art, s.h, { id: s.id, i, ...(s.pic ? { pic: { art: s.art, h: s.h } } : {}) });
    });
  }

  act(a: Inter): boolean {
    if (!a.isle!.op.startsWith('drill.')) return false;
    this.doAct(a);
    return true;
  }

  private doAct(a: Inter) {
    const act = a.isle!;
    const d = this.sv;
    const H = this.text.hints;
    switch (act.op) {
      case 'drill.table':
        this.k.face(DRILL_TABLE[0], DRILL_TABLE[1]);
        if (d.stage === STORM) return this.k.hint(H.tableStorm);
        return this.k.openScreen('drill.plan');
      case 'drill.bell':
        this.k.face(DRILL_BELL[0], DRILL_BELL[1]);
        if (d.stage === PLAN) return this.k.hint(H.planFirst);
        this.ring();
        if (d.stage === STORM) return this.k.note(H.bellBusy);
        if (d.stage === OVER) return this.k.note(H.bellFun);
        return this.begin();
      case 'drill.look':
        return this.look(act.id ?? '', a.x, a.y);
      default:
        return;
    }
  }

  private ring() {
    this.k.poked.set('drill-bell', { t0: this.k.time, how: 'shake' });
    play('bell');
    play('bell', { at: 0.45, vol: 0.8 });
    play('bell', { at: 0.9, vol: 0.6 });
  }

  /** The bell has rung: the plan is carried out and the storm comes. */
  private begin() {
    const d = this.sv;
    this.apply(true);
    d.stage = STORM;
    d.seen = [];
    this.rang = this.k.time;
    this.k.setWeather('storm');
    this.k.say('bo', this.text.begun);
    this.k.save();
  }

  /** A place of the plan, looked at in the storm: Bo tells what it does, and the first three count. */
  private look(id: string, x: number, y: number) {
    const d = this.sv;
    const lines = this.text.looks[id];
    if (d.stage !== STORM || !lines || d.seen.includes(id)) return;
    this.k.face(x, y);
    this.k.say('bo', lines, () => {
      d.seen.push(id);
      const n = d.seen.length;
      if (n > DRILL_LOOKS || !this.k.score('drill', x, y - 40)) this.k.save();
      if (n === DRILL_LOOKS) this.k.note(this.text.hints.toJet);
      else if (n < DRILL_LOOKS) this.k.note(this.text.hints.more);
    });
  }

  /** Jet at the dike watch house: the forecast, a word during the storm, and at the end the all-clear. */
  talk(id: string, a: Inter): boolean {
    const d = this.sv;
    const T = this.text;
    if (id !== 'jet' || this.k.task() !== 'drill') return false;
    if (d.stage === PLAN) this.k.say('jet', T.forecast, () => this.k.openScreen('drill.plan'));
    else if (d.stage === BELL) this.k.say('jet', T.planned.slice(1));
    else if (d.stage === STORM && d.seen.length < DRILL_LOOKS) this.k.say('jet', T.waiting);
    else if (d.stage === STORM) this.k.say('jet', [T.over[0], ...this.helped(), ...T.over.slice(1)], () => this.end(a.x, a.y));
    else return false;
    return true;
  }

  /** The storm passes: everything goes back to how it was, and the job is done. */
  private end(x: number, y: number) {
    const d = this.sv;
    this.apply(false);
    d.stage = OVER;
    this.k.setWeather('partly');
    if (!this.k.score('drill', x, y - 90)) this.k.save();
  }

  // ---------- the plan screen ----------

  planSpec(): DrillPlanSpec {
    this.map ??= this.high.grid(MAP_BOX, MAP_CELL);
    const wd = this.k.wd;
    const mill = this.k.def.props.find((p) => p.art === 'poldermolen');
    const dune = wd.dunes[1] ?? wd.dunes[0];
    const river = wd.river.line;
    const field = wd.fields[0];
    const mound = RIVER_MOUND;
    const meadow: P = [RIVER_SHEEP.reduce((sum, p) => sum + p[0], 0) / RIVER_SHEEP.length, RIVER_SHEEP.reduce((sum, p) => sum + p[1], 0) / RIVER_SHEEP.length];
    return {
      again: this.sv.stage !== PLAN,
      grid: this.map,
      doors: DRILL_DOORS.map((door, i) => ({ id: door.id, art: door.art, at: door.at, low: this.low.includes(i) })),
      gate: this.gateAt(),
      weirs: DROUGHT_WEIRS.map((w) => w.at),
      channel: this.k.river.channelDug() ? { line: RIVER_COURSE, half: RIVER_CHANNEL_HALF } : null,
      mill: mill ? [mill.x, mill.y] : [DRILL_PUMP[0] + 48, DRILL_PUMP[1] - 96],
      pump: DRILL_PUMP,
      // On the map the bell stands beside Jet's house, not in front of it: there the sandbags have to go.
      bell: [DRILL_BELL[0] + s(300), DRILL_BELL[1] - s(120)],
      mound,
      meadow,
      bridges: wd.crossings.map((c) => ({ x: c.x, y: c.y, w: c.w, h: c.h })),
      sprites: [
        ...this.k.def.props.filter((p) => MAP_SCENERY.includes(p.art)).map((p): MapSprite => ({ art: p.art, at: [p.x, p.y], h: p.h })),
        // Marram grass on every dune: a ring of tufts and one on the top, always in the same places.
        ...wd.dunes.flatMap((d) =>
          [0, 1, 2, 3, 4, 5, 6].map((k): MapSprite => {
            const a = k * 0.9 + d.x * 0.01;
            const out = k === 6 ? 0 : 0.55 + 0.12 * Math.sin(k * 2.3);
            return { art: 'helmgras', at: [d.x + Math.cos(a) * d.rx * out, d.y + Math.sin(a) * d.ry * out + d.ry * 0.15], h: 72 };
          }),
        ),
      ],
      names: {
        sea: [MAP_BOX.x + s(250), MAP_BOX.y + s(120)],
        dunes: [dune.x, dune.y],
        dike: [s(1640), wd.dike.line[Math.floor(wd.dike.line.length / 2)][1]],
        river: [river[river.length - 3][0], river[river.length - 3][1]],
        mound: [mound[0], mound[1] + 66],
        polder: [field.x + field.w / 2, field.y + field.h / 2],
      },
    };
  }

  /** The plan screen closed: `ok` when the plan was tested and works. */
  planDone(ok: boolean) {
    const d = this.sv;
    this.k.poked.set('drill-table', { t0: this.k.time, how: 'bounce' });
    if (!ok || d.stage !== PLAN) return;
    d.stage = BELL;
    if (!this.k.score('drill', DRILL_TABLE[0], DRILL_TABLE[1] - DRILL_H.table)) this.k.save();
    this.k.say('jet', this.text.planned);
  }

  // ---------- the job card and the arrow ----------

  job(base: JobCard): JobCard | undefined {
    if (this.k.task() !== 'drill' || this.k.s.carry?.kind === 'seed') return undefined;
    const text = this.k.jt(this.k.def.jobs[this.k.active()]).steps;
    const d = this.sv;
    const seen = Math.min(DRILL_LOOKS, d.seen.length);
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    return { ...base, steps: [step(0, d.stage > PLAN), step(1, d.stage > BELL), step(2, d.stage > STORM || seen >= DRILL_LOOKS, { n: seen, of: DRILL_LOOKS }), step(3, d.stage > STORM)] };
  }

  target(): Target | null | undefined {
    if (this.k.task() !== 'drill' || this.k.s.carry?.kind === 'seed') return undefined;
    const d = this.sv;
    if (d.stage === PLAN) return { x: DRILL_TABLE[0], y: DRILL_TABLE[1], h: DRILL_H.table };
    if (d.stage === BELL) return { x: DRILL_BELL[0], y: DRILL_BELL[1], h: DRILL_H.bell };
    const jet = this.k.def.npcs.find((n) => n.id === 'jet');
    if (d.stage === STORM && d.seen.length < DRILL_LOOKS) {
      // The nearest place that was not looked at yet.
      const left = this.spots().filter((s) => !d.seen.includes(s.id));
      const near = left.sort((a, b) => Math.hypot(a.at[0] - this.k.p.x, a.at[1] - this.k.p.y) - Math.hypot(b.at[0] - this.k.p.x, b.at[1] - this.k.p.y))[0];
      // (At a door the arrow points at the middle of its two sandbags.)
      if (near?.id === 'doors') {
        const door = this.low.map((i) => DRILL_DOORS[i].door).find((p) => Math.abs(drillBagAt(p, 0)[0] - near.at[0]) + Math.abs(drillBagAt(p, 0)[1] - near.at[1]) < 1 || Math.abs(drillBagAt(p, 1)[0] - near.at[0]) + Math.abs(drillBagAt(p, 1)[1] - near.at[1]) < 1);
        if (door) return { x: door[0], y: door[1] + 4, h: 0 };
      }
      if (near) return { x: near.at[0], y: near.at[1], h: near.h };
    }
    return jet ? { x: jet.x, y: jet.y, h: 96 } : null;
  }

  solids(): Circle[] {
    return this.k.punting ? [] : this.k.solidsOf(DRILL_THINGS);
  }

  // ---------- testing ----------

  debugJob(to: number) {
    if (this.storm()) this.apply(false);
    this.k.resetPart(this.sv, FRESH);
    if (to > this.k.jobOf('drill')) Object.assign(this.sv, { stage: OVER, ready: true });
    this.k.save();
  }

  // ---------- the storm ----------

  /** With the pump on, the ditches do not stay brim-full: it lifts the water over the dike. */
  wanted(want: Levels) {
    if (this.pumping()) want.ditch = Math.min(want.ditch, 0.84);
  }

  ambient(_dt: number) {
    const d = this.sv;
    // The drill comes up: an ordinary day first, so the plan has something to do.
    if (!d.ready && d.stage === PLAN && this.k.task() === 'drill') {
      d.ready = true;
      this.apply(false);
      this.k.save();
    }
    // The storm has been forecast and is still on its way: grey skies until the bell rings, not a storm of its own.
    if (d.stage < STORM && this.k.task() === 'drill' && this.k.wx && this.k.wx !== 'cloudy') this.k.setWeather('cloudy');
    if (d.stage === STORM) {
      // The storm of the drill stays until Jet gives the all-clear.
      if (this.k.wx && this.k.wx !== 'storm') this.k.setWeather('storm');
      // Nobody opens the gate or shuts the weirs in the middle of it.
      if (this.k.time > this.checked) {
        this.checked = this.k.time + 2;
        if (!this.k.dune.gateShut() || !this.k.drought.weirsOpen()) this.apply(true);
      }
    }
    // The pump hums and splutters when you are near.
    const pumping = this.pumping();
    if (pumping && !this.wasPumping && d.stage === OVER && this.k.hears(DRILL_PUMP[0], DRILL_PUMP[1], 420) > 0) this.k.note(this.text.hints.pumpOn);
    this.wasPumping = pumping;
    if (pumping && this.k.time > this.hum) {
      this.hum = this.k.time + 1.1;
      this.k.sfx('whir', DRILL_PUMP[0], DRILL_PUMP[1], 520, { vol: 0.5, dur: 1.1 });
      this.k.sfx('gurgle', DRILL_PIPE[DRILL_PIPE.length - 1][0], DRILL_PIPE[DRILL_PIPE.length - 1][1], 420, { vol: 0.4 });
    }
  }

  // ---------- drawing ----------

  /** A line over the ground: where it goes over the dike it goes up and down with it. */
  private trace(line: P[]) {
    const ctx = this.k.ctx;
    ctx.beginPath();
    line.forEach(([x, y], i) => {
      if (!i) return ctx.moveTo(x, y - this.k.groundLift(x, y));
      const [ax, ay] = line[i - 1];
      const n = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / 6));
      for (let k = 1; k <= n; k++) {
        const [px, py] = [ax + ((x - ax) * k) / n, ay + ((y - ay) * k) / n];
        ctx.lineTo(px, py - this.k.groundLift(px, py));
      }
    });
  }

  drawFlat(inView: InView, _pulse: number) {
    const ctx = this.k.ctx;
    const t = this.k.time;
    const pumping = this.pumping();
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const mouth = DRILL_PIPE[DRILL_PIPE.length - 1];
    if (inView(mouth[0], mouth[1], 320)) {
      // The gully from the pipe's mouth to the river: a muddy bed, with water in it while the pump runs.
      this.trace(DRILL_GULLY);
      ctx.lineWidth = 16;
      ctx.strokeStyle = '#8a7a5c';
      ctx.stroke();
      ctx.lineWidth = 11;
      ctx.strokeStyle = '#a58d68';
      ctx.stroke();
      if (pumping) {
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#5cb8ea';
        ctx.stroke();
        ctx.setLineDash([10, 22]);
        ctx.lineDashOffset = -t * 60;
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(255,255,255,.7)';
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // The pipe: out of the pool, through the pump, over the dike.
      this.trace(DRILL_PIPE);
      ctx.lineWidth = 15;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#9aa3ad';
      ctx.stroke();
      ctx.save();
      ctx.translate(-2.5, -1);
      this.trace(DRILL_PIPE);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#c9d1d9';
      ctx.stroke();
      ctx.restore();
      if (pumping) {
        // The water gushes out and splashes into the gully.
        const [mx, my] = mouth;
        ctx.fillStyle = '#7fd0f7';
        ellipse(ctx, mx, my + 10, 15 + Math.sin(t * 9) * 2, 9);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.85)';
        ctx.lineWidth = 2.5;
        for (let k = 0; k < 3; k++) {
          const q = (t * 1.6 + k / 3) % 1;
          ellipse(ctx, mx, my + 12, 8 + 16 * q, 4 + 7 * q);
          ctx.globalAlpha = 1 - q;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    if (this.storm()) {
      // In the storm a thin sheet of water lies in the lowest street: up to the sandbags and no further.
      for (const i of this.low) {
        const [x, y] = DRILL_DOORS[i].stand;
        if (!inView(x, y, 160)) continue;
        const grow = clamp((t - this.rang) / 12);
        ctx.fillStyle = 'rgba(92,184,234,.42)';
        ellipse(ctx, x + 6, y + 2, 84 * grow, 15 * grow);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.55)';
        ctx.lineWidth = 2;
        for (const [ox, phase] of [[-36, 0], [22, 1.7], [52, 3.1]]) {
          const q = (t * 0.7 + phase) % 1;
          ctx.globalAlpha = (1 - q) * grow;
          ellipse(ctx, x + ox * grow, y + 2, (4 + 12 * q) * grow, (2 + 4 * q) * grow);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  /** A neighbour who came out to help: from their own door to a low door, then standing by the sandbags. */
  private neighbour(k: number): { id: string; x: number; y: number; look: Look; moving: boolean; flip: boolean; phase: number } | null {
    // The people of the houses that lie higher (and of one low house) come to the low doors.
    const from = [DRILL_DOORS.find((d) => d.id === 'a'), DRILL_DOORS.find((d) => d.id === 'b'), DRILL_DOORS.find((d) => d.id === 'c')][k];
    const prop = this.k.def.props.findIndex((p) => p.art === from?.art);
    const who = prop >= 0 ? this.k.passerby(`home:${prop}`) : null;
    if (!from || !who) return null;
    const [tx, ty] = DRILL_NEIGHBOURS[k];
    const [fx, fy] = from.stand;
    const far = Math.hypot(tx - fx, ty - fy);
    const q = clamp(((this.k.time - this.rang) * NEIGHBOUR_SPEED) / (far || 1));
    return {
      // They are the people of that house: a chat with them is a chat at its door (see IsleEngine.passerby).
      id: `home:${prop}`,
      x: fx + (tx - fx) * q,
      y: fy + (ty - fy) * q,
      look: { skin: who.look.skin, hair: who.look.hair, shirt: who.look.shirt, pants: who.look.pants, shoes: who.look.shoes, cut: who.look.cut, glasses: who.look.glasses, body: 'adult', top: 'raincoat', bottom: 'wellies' },
      moving: q < 1,
      flip: q < 1 ? tx < fx : tx > DRILL_DOORS[this.low[k] ?? 0].door[0],
      phase: (this.k.time * 7) % (Math.PI * 2),
    };
  }

  drawThings(add: Add, _seeThrough: SeeThrough, _pulse: number) {
    const ctx = this.k.ctx;
    const t = this.k.time;
    const d = this.sv;
    const storm = this.storm();
    const reached = this.k.reachedTask('drill');
    this.k.drawThing(add, 'drill-table', 'kaarttafel', DRILL_TABLE, DRILL_H.table, reached && d.stage > PLAN);
    this.k.drawThing(add, 'drill-heap', 'zandzakken', DRILL_HEAP, DRILL_H.heap);
    DRILL_PANELS.forEach((at, i) => this.k.drawThing(add, `drill-panel${i}`, 'paneel', at, DRILL_H.panel));

    // The bell swings on its post while it rings.
    const [bx, by] = DRILL_BELL;
    add(bx, by, () => {
      const w = this.k.wob('drill-bell');
      this.k.sprite('stormbel', bx, by, DRILL_H.bell, { rot: w.rot * 0.6, lift: w.lift, scale: w.scale });
    });

    // The pump: it trembles while it runs, and its lamp is on.
    const [px, py] = DRILL_PUMP;
    const pumping = this.pumping();
    add(px, py, () => {
      const w = this.k.wob('drill-pump');
      this.k.sprite('gemaalpomp', px + (pumping ? Math.sin(t * 46) * 0.8 : 0), py, DRILL_H.pump, { rot: w.rot, lift: w.lift, scale: w.scale * (pumping ? 1 + Math.sin(t * 23) * 0.012 : 1) });
      if (pumping) {
        ctx.save();
        ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 6);
        ctx.fillStyle = '#b8ff9a';
        ellipse(ctx, px - DRILL_H.pump * 0.17, py - DRILL_H.pump * 0.86, 9, 9);
        ctx.fill();
        ctx.restore();
      }
      if (storm && d.seen.includes('pump')) this.k.drawTick(px + 22, py - DRILL_H.pump - 4, 0);
    });

    if (!storm) return;
    // Two sandbags at each of the lowest doors (drawn just in front of the house).
    for (const i of this.low) {
      const door = DRILL_DOORS[i];
      const [x, y] = door.door;
      add(x, Math.max(y + 10, door.at[1]) + 2, () => {
        for (let k = 0; k < DRILL_BAGS_DOOR; k++) {
          const [bx, by] = drillBagAt(door.door, k);
          this.k.sprite('zandzak', bx, by, DRILL_H.bag, { shadow: true });
        }
        if (d.seen.includes('doors')) this.k.drawTick(x + 48, y - DRILL_H.bag, 0);
      });
    }
    // The neighbours.
    DRILL_NEIGHBOURS.forEach((_, k) => {
      const n = this.neighbour(k);
      if (!n) return;
      add(n.x, n.y, () => {
        ctx.save();
        ctx.translate(n.x, n.y);
        ctx.scale(1.18, 1.18);
        drawPerson(ctx, 0, 0, n.look, { facing: n.moving ? 'side' : 'down', flip: n.flip, phase: n.moving ? n.phase : 0, moving: n.moving, time: t });
        ctx.restore();
      });
    });
    const [mx, my] = RIVER_MOUND;
    if (d.seen.includes('sheep')) add(mx, my + 30, () => this.k.drawTick(mx, my - 70, 0));
  }
}
