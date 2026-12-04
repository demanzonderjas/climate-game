import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { drawPerson } from '../doll';
import { ellipse, INK, type Look } from '../draw';
import type { Circle, Inter, Offer } from '../engine';
import type { P } from '../geo';
import type { IsleEngine } from '../isle';
import { clamp, type Levels } from '../waterland';
import { DroughtEngine } from './drought';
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
// A layer of Waterland's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its task (members `drill...`, ops 'drill.x', save
// part 'drill'), so the layers never clash.
//
// How the job goes:
//   0. Jet tells Sami's forecast. On the table by her house lies the height map: there you make the storm plan
//      (DrillPlan.tsx). It can only be finished when it would work.
//   1. You ring the storm bell. The neighbours come out, everything of the plan is done (the gate shut, the weirs
//      open, the sheep on the mound, the pump on, two sandbags at each of the lowest doors), and the storm comes.
//   2. The storm is on until you say so: you walk to three places of the plan and look how each holds. Then Jet
//      gives the all-clear, the storm passes and everything goes back to how it was.
//
// The tide gate, the weirs and the sheep belong to the layers of the earlier jobs (dune.ts, drought.ts,
// river.ts): this layer only tells them what to do, through their "for the storm drill" methods (see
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

export class DrillEngine extends DroughtEngine {
  protected drillText: DrillText;
  private drill: DrillSave;
  private drillHigh: DrillHeights;
  private drillMap: DrillGrid | null = null;
  /** The doors that lie lowest (their places in DRILL_DOORS): as many as the sandbags are enough for. */
  private drillLow: number[];
  /** When the bell rang (for the neighbours' walk), and when the pump may hum again. */
  private drillRang = -99;
  private drillHum = 0;
  private drillChecked = 0;
  private drillWasPumping = false;

  constructor(...args: ConstructorParameters<typeof DroughtEngine>) {
    super(...args);
    this.drillText = this.wt.parts.drill;
    this.load(DRILL_ART);
    this.drill = this.part('drill', structuredClone(FRESH));
    this.drillHigh = drillHeights(this.def);
    // The lowest doors, by the height of their doorstep on the map: six sandbags, two a door.
    const high = DRILL_DOORS.map((d) => this.drillHigh.at(d.door[0], d.door[1]));
    const lowest = Math.min(...high.map(drillBand));
    this.drillLow = DRILL_DOORS.map((_, i) => i).filter((i) => drillBand(high[i]) === lowest).sort((a, b) => high[a] - high[b]).slice(0, 3);
  }

  // ---------- the other layers ----------

  /**
   * What of everything built before helped in this storm, as Jet names it at the end: one short sentence each
   * (DrillText.helped), two to a speech bubble.
   */
  private drillHelped(): string[] {
    const H = this.drillText.helped;
    const said = [
      this.river.channelDug() && H.channel,
      this.dike.raised() && H.dike,
      ([0, 1, 2].some((i) => this.sponge.gardenDone(i)) || this.sponge.wadiDug()) && H.gardens,
      (this.rain.stored() > 0 || this.rain.roofGreen()) && H.barrels,
      this.guard('dune') >= 1 && H.dunes,
      this.droughtWeirsSet() && H.weirs,
    ].filter((line): line is string => !!line);
    const bubbles: string[] = [];
    for (let i = 0; i < said.length; i += 2) bubbles.push(said.slice(i, i + 2).join(' '));
    return bubbles;
  }

  /** The middle of the tide gate, in the river. */
  private drillGateAt(): P {
    return [DUNE_GATE.x, (DUNE_GATE.north + DUNE_GATE.south) / 2];
  }

  /**
   * Everything of the plan that other layers keep is done in the world (`on`: the tide gate shut, the weirs
   * open, the sheep sent to the mound), or put back as on an ordinary day (the gate open, the weirs holding
   * water for a dry spell, the sheep grazing by the river).
   */
  private drillApply(on: boolean) {
    this.dune.setGate(on);
    this.droughtSetWeirs(on);
    this.river.sheepToMound(on);
  }

  // ---------- the job ----------

  /** Is the storm of the drill on? */
  private drillStorm(): boolean {
    return this.drill.stage === STORM;
  }

  /** The pump runs in the drill's storm, and after the drill by itself whenever the ditches are brim-full. */
  private drillPumping(): boolean {
    return this.drillStorm() || (this.drill.stage === OVER && (this.wx === 'storm' || this.wx === 'rain'));
  }

  /** The places to look at while the storm is on: one for each measure of the plan that has a place here. */
  private drillSpots(): Spot[] {
    // The sandbags at the lowest doors: each sandbag itself is what you look at.
    const spots: Spot[] = this.drillLow.flatMap((i) => Array.from({ length: DRILL_BAGS_DOOR }, (_, k): Spot => ({ id: 'doors', at: drillBagAt(DRILL_DOORS[i].door, k), h: DRILL_H.bag, art: 'zandzak', range: 80, pic: true })));
    spots.push({ id: 'pump', at: DRILL_PUMP, h: DRILL_H.pump, art: 'gemaalpomp', range: 84, pic: true });
    spots.push({ id: 'sheep', at: RIVER_MOUND, h: 54, art: 'schaap', range: 124 });
    // The tide gate and the weirs: at their wheels on the bank.
    spots.push({ id: 'gate', at: DUNE_WHEEL, h: DUNE_WHEEL_H, art: 'sluiswiel', range: 110, pic: true });
    for (const w of DROUGHT_WEIRS) spots.push({ id: 'weirs', at: w.wheel, h: DROUGHT_WHEEL_H, art: 'handwiel', range: 96 });
    return spots;
  }

  protected override offers(offer: Offer) {
    // While the storm is on, the weir wheels and the gate wheel are only places to look at: their own jobs'
    // actions (set the weirs, turn the gate) are not offered, or a tap would do those and not count as looking.
    const storm = this.drill.stage === STORM;
    super.offers(storm ? (kind, x, y, range, extra) => (extra?.isle?.op === 'drought.weir' || extra?.isle?.op === 'dune.wheel' ? undefined : offer(kind, x, y, range, extra)) : offer);
    // The neighbours who came out to help in the storm: say hello once they stand by the sandbags.
    if (storm) DRILL_NEIGHBOURS.forEach((_, k) => {
      const n = this.drillNeighbour(k);
      if (n && !n.moving) this.offerChat(offer, n.id, n.x, n.y, n.look, 1.18);
    });
    if (!this.reachedTask('drill') || this.punting) return;
    const L = this.drillText.labels;
    const d = this.drill;
    this.offerIsle(offer, DRILL_TABLE[0], DRILL_TABLE[1], 72, 'drill.table', d.stage === PLAN ? L.table : L.tableAgain, 'kaarttafel', DRILL_H.table, { pic: { art: 'kaarttafel', h: DRILL_H.table } });
    this.offerIsle(offer, DRILL_BELL[0], DRILL_BELL[1], 66, 'drill.bell', L.bell, 'stormbel', DRILL_H.bell);
    if (d.stage !== STORM) return;
    this.drillSpots().forEach((s, i) => {
      if (!d.seen.includes(s.id)) this.offerIsle(offer, s.at[0], s.at[1], s.range, 'drill.look', L.look, s.art, s.h, { id: s.id, i, ...(s.pic ? { pic: { art: s.art, h: s.h } } : {}) });
    });
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    const d = this.drill;
    const H = this.drillText.hints;
    switch (act.op) {
      case 'drill.table':
        this.face(DRILL_TABLE[0], DRILL_TABLE[1]);
        if (d.stage === STORM) return this.hint(H.tableStorm);
        return this.openScreen('drill.plan');
      case 'drill.bell':
        this.face(DRILL_BELL[0], DRILL_BELL[1]);
        if (d.stage === PLAN) return this.hint(H.planFirst);
        this.drillRing();
        if (d.stage === STORM) return this.note(H.bellBusy);
        if (d.stage === OVER) return this.note(H.bellFun);
        return this.drillBegin();
      case 'drill.look':
        return this.drillLook(act.id ?? '', a.x, a.y);
      case 'dune.wheel':
        // In the middle of the storm the tide gate stays as the plan has it.
        if (d.stage === STORM) return this.hint(H.gateStays);
        return super.isleAct(a);
      default:
        return super.isleAct(a);
    }
  }

  private drillRing() {
    this.poked.set('drill-bell', { t0: this.time, how: 'shake' });
    play('bell');
    play('bell', { at: 0.45, vol: 0.8 });
    play('bell', { at: 0.9, vol: 0.6 });
  }

  /** The bell has rung: the plan is carried out and the storm comes. */
  private drillBegin() {
    const d = this.drill;
    this.drillApply(true);
    d.stage = STORM;
    d.seen = [];
    this.drillRang = this.time;
    this.setWeather('storm');
    this.say('bo', this.drillText.begun);
    this.save();
  }

  /** A place of the plan, looked at in the storm: Bo tells what it does, and the first three count. */
  private drillLook(id: string, x: number, y: number) {
    const d = this.drill;
    const lines = this.drillText.looks[id];
    if (d.stage !== STORM || !lines || d.seen.includes(id)) return;
    this.face(x, y);
    this.say('bo', lines, () => {
      d.seen.push(id);
      const n = d.seen.length;
      if (n > DRILL_LOOKS || !this.score('drill', x, y - 40)) this.save();
      if (n === DRILL_LOOKS) this.note(this.drillText.hints.toJet);
      else if (n < DRILL_LOOKS) this.note(this.drillText.hints.more);
    });
  }

  /** Jet at the dike watch house: the forecast, a word during the storm, and at the end the all-clear. */
  protected override talk(id: string, a: Inter) {
    const d = this.drill;
    const T = this.drillText;
    if (id !== 'jet' || this.task() !== 'drill') return super.talk(id, a);
    if (d.stage === PLAN) return this.say('jet', T.forecast, () => this.openScreen('drill.plan'));
    if (d.stage === BELL) return this.say('jet', T.planned.slice(1));
    if (d.stage === STORM && d.seen.length < DRILL_LOOKS) return this.say('jet', T.waiting);
    if (d.stage === STORM) return this.say('jet', [T.over[0], ...this.drillHelped(), ...T.over.slice(1)], () => this.drillEnd(a.x, a.y));
    return super.talk(id, a);
  }

  /** The storm passes: everything goes back to how it was, and the job is done. */
  private drillEnd(x: number, y: number) {
    const d = this.drill;
    this.drillApply(false);
    d.stage = OVER;
    this.setWeather('partly');
    if (!this.score('drill', x, y - 90)) this.save();
  }

  // ---------- the plan screen ----------

  drillPlanSpec(): DrillPlanSpec {
    this.drillMap ??= this.drillHigh.grid(MAP_BOX, MAP_CELL);
    const wd = this.wd;
    const mill = this.def.props.find((p) => p.art === 'poldermolen');
    const dune = wd.dunes[1] ?? wd.dunes[0];
    const river = wd.river.line;
    const field = wd.fields[0];
    const mound = RIVER_MOUND;
    const meadow: P = [RIVER_SHEEP.reduce((sum, p) => sum + p[0], 0) / RIVER_SHEEP.length, RIVER_SHEEP.reduce((sum, p) => sum + p[1], 0) / RIVER_SHEEP.length];
    return {
      again: this.drill.stage !== PLAN,
      grid: this.drillMap,
      doors: DRILL_DOORS.map((door, i) => ({ id: door.id, art: door.art, at: door.at, low: this.drillLow.includes(i) })),
      gate: this.drillGateAt(),
      weirs: DROUGHT_WEIRS.map((w) => w.at),
      channel: this.river.channelDug() ? { line: RIVER_COURSE, half: RIVER_CHANNEL_HALF } : null,
      mill: mill ? [mill.x, mill.y] : [DRILL_PUMP[0] + 48, DRILL_PUMP[1] - 96],
      pump: DRILL_PUMP,
      // On the map the bell stands beside Jet's house, not in front of it: there the sandbags have to go.
      bell: [DRILL_BELL[0] + s(300), DRILL_BELL[1] - s(120)],
      mound,
      meadow,
      bridges: wd.crossings.map((c) => ({ x: c.x, y: c.y, w: c.w, h: c.h })),
      sprites: [
        ...this.def.props.filter((p) => MAP_SCENERY.includes(p.art)).map((p): MapSprite => ({ art: p.art, at: [p.x, p.y], h: p.h })),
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
  drillPlanDone(ok: boolean) {
    const d = this.drill;
    this.poked.set('drill-table', { t0: this.time, how: 'bounce' });
    if (!ok || d.stage !== PLAN) return;
    d.stage = BELL;
    if (!this.score('drill', DRILL_TABLE[0], DRILL_TABLE[1] - DRILL_H.table)) this.save();
    this.say('jet', this.drillText.planned);
  }

  // ---------- the job card and the arrow ----------

  protected override job(): ReturnType<IsleEngine['job']> {
    const base = super.job();
    if (this.task() !== 'drill' || this.s.carry?.kind === 'seed') return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const d = this.drill;
    const seen = Math.min(DRILL_LOOKS, d.seen.length);
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    return { ...base, steps: [step(0, d.stage > PLAN), step(1, d.stage > BELL), step(2, d.stage > STORM || seen >= DRILL_LOOKS, { n: seen, of: DRILL_LOOKS }), step(3, d.stage > STORM)] };
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    if (this.task() !== 'drill' || this.s.carry?.kind === 'seed') return super.target();
    const d = this.drill;
    if (d.stage === PLAN) return { x: DRILL_TABLE[0], y: DRILL_TABLE[1], h: DRILL_H.table };
    if (d.stage === BELL) return { x: DRILL_BELL[0], y: DRILL_BELL[1], h: DRILL_H.bell };
    const jet = this.def.npcs.find((n) => n.id === 'jet');
    if (d.stage === STORM && d.seen.length < DRILL_LOOKS) {
      // The nearest place that was not looked at yet.
      const left = this.drillSpots().filter((s) => !d.seen.includes(s.id));
      const near = left.sort((a, b) => Math.hypot(a.at[0] - this.p.x, a.at[1] - this.p.y) - Math.hypot(b.at[0] - this.p.x, b.at[1] - this.p.y))[0];
      // (At a door the arrow points at the middle of its two sandbags.)
      if (near?.id === 'doors') {
        const door = this.drillLow.map((i) => DRILL_DOORS[i].door).find((p) => Math.abs(drillBagAt(p, 0)[0] - near.at[0]) + Math.abs(drillBagAt(p, 0)[1] - near.at[1]) < 1 || Math.abs(drillBagAt(p, 1)[0] - near.at[0]) + Math.abs(drillBagAt(p, 1)[1] - near.at[1]) < 1);
        if (door) return { x: door[0], y: door[1] + 4, h: 0 };
      }
      if (near) return { x: near.at[0], y: near.at[1], h: near.h };
    }
    return jet ? { x: jet.x, y: jet.y, h: 96 } : null;
  }

  protected override solids(): Circle[] {
    const list = super.solids();
    if (!this.punting) list.push(...this.solidsOf(DRILL_THINGS));
    return list;
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    const storm = this.drillStorm();
    super.debugJob(to);
    if (to === 'points') return;
    if (storm) this.drillApply(false);
    this.resetPart(this.drill, FRESH);
    if (to > this.jobOf('drill')) Object.assign(this.drill, { stage: OVER, ready: true });
    this.save();
  }

  // ---------- the storm ----------

  /** With the pump on, the ditches do not stay brim-full: it lifts the water over the dike. */
  protected override wanted(): Levels {
    const want = super.wanted();
    if (this.drillPumping()) want.ditch = Math.min(want.ditch, 0.84);
    return want;
  }

  protected override ambient(dt: number) {
    super.ambient(dt);
    const d = this.drill;
    // The drill comes up: an ordinary day first, so the plan has something to do.
    if (!d.ready && d.stage === PLAN && this.task() === 'drill') {
      d.ready = true;
      this.drillApply(false);
      this.save();
    }
    // The storm has been forecast and is still on its way: grey skies until the bell rings, not a storm of its own.
    if (d.stage < STORM && this.task() === 'drill' && this.wx && this.wx !== 'cloudy') this.setWeather('cloudy');
    if (d.stage === STORM) {
      // The storm of the drill stays until Jet gives the all-clear.
      if (this.wx && this.wx !== 'storm') this.setWeather('storm');
      // Nobody opens the gate or shuts the weirs in the middle of it.
      if (this.time > this.drillChecked) {
        this.drillChecked = this.time + 2;
        if (!this.dune.gateShut() || !this.droughtWeirsOpen()) this.drillApply(true);
      }
    }
    // The pump hums and splutters when you are near.
    const pumping = this.drillPumping();
    if (pumping && !this.drillWasPumping && d.stage === OVER && this.hears(DRILL_PUMP[0], DRILL_PUMP[1], 420) > 0) this.note(this.drillText.hints.pumpOn);
    this.drillWasPumping = pumping;
    if (pumping && this.time > this.drillHum) {
      this.drillHum = this.time + 1.1;
      this.sfx('whir', DRILL_PUMP[0], DRILL_PUMP[1], 520, { vol: 0.5, dur: 1.1 });
      this.sfx('gurgle', DRILL_PIPE[DRILL_PIPE.length - 1][0], DRILL_PIPE[DRILL_PIPE.length - 1][1], 420, { vol: 0.4 });
    }
  }

  // ---------- drawing ----------

  /** A line over the ground: where it goes over the dike it goes up and down with it. */
  private drillTrace(line: P[]) {
    const ctx = this.ctx;
    ctx.beginPath();
    line.forEach(([x, y], i) => {
      if (!i) return ctx.moveTo(x, y - this.groundLift(x, y));
      const [ax, ay] = line[i - 1];
      const n = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / 6));
      for (let k = 1; k <= n; k++) {
        const [px, py] = [ax + ((x - ax) * k) / n, ay + ((y - ay) * k) / n];
        ctx.lineTo(px, py - this.groundLift(px, py));
      }
    });
  }

  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    const ctx = this.ctx;
    const t = this.time;
    const pumping = this.drillPumping();
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const mouth = DRILL_PIPE[DRILL_PIPE.length - 1];
    if (inView(mouth[0], mouth[1], 320)) {
      // The gully from the pipe's mouth to the river: a muddy bed, with water in it while the pump runs.
      this.drillTrace(DRILL_GULLY);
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
      this.drillTrace(DRILL_PIPE);
      ctx.lineWidth = 15;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#9aa3ad';
      ctx.stroke();
      ctx.save();
      ctx.translate(-2.5, -1);
      this.drillTrace(DRILL_PIPE);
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
    if (this.drillStorm()) {
      // In the storm a thin sheet of water lies in the lowest street: up to the sandbags and no further.
      for (const i of this.drillLow) {
        const [x, y] = DRILL_DOORS[i].stand;
        if (!inView(x, y, 160)) continue;
        const grow = clamp((t - this.drillRang) / 12);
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
  private drillNeighbour(k: number): { id: string; x: number; y: number; look: Look; moving: boolean; flip: boolean; phase: number } | null {
    // The people of the houses that lie higher (and of one low house) come to the low doors.
    const from = [DRILL_DOORS.find((d) => d.id === 'a'), DRILL_DOORS.find((d) => d.id === 'b'), DRILL_DOORS.find((d) => d.id === 'c')][k];
    const prop = this.def.props.findIndex((p) => p.art === from?.art);
    const who = prop >= 0 ? this.passerby(`home:${prop}`) : null;
    if (!from || !who) return null;
    const [tx, ty] = DRILL_NEIGHBOURS[k];
    const [fx, fy] = from.stand;
    const far = Math.hypot(tx - fx, ty - fy);
    const q = clamp(((this.time - this.drillRang) * NEIGHBOUR_SPEED) / (far || 1));
    return {
      // They are the people of that house: a chat with them is a chat at its door (see IsleEngine.passerby).
      id: `home:${prop}`,
      x: fx + (tx - fx) * q,
      y: fy + (ty - fy) * q,
      look: { skin: who.look.skin, hair: who.look.hair, shirt: who.look.shirt, pants: who.look.pants, shoes: who.look.shoes, cut: who.look.cut, glasses: who.look.glasses, body: 'adult', top: 'raincoat', bottom: 'wellies' },
      moving: q < 1,
      flip: q < 1 ? tx < fx : tx > DRILL_DOORS[this.drillLow[k] ?? 0].door[0],
      phase: (this.time * 7) % (Math.PI * 2),
    };
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    const ctx = this.ctx;
    const t = this.time;
    const d = this.drill;
    const storm = this.drillStorm();
    const reached = this.reachedTask('drill');
    this.drawThing(add, 'drill-table', 'kaarttafel', DRILL_TABLE, DRILL_H.table, reached && d.stage > PLAN);
    this.drawThing(add, 'drill-heap', 'zandzakken', DRILL_HEAP, DRILL_H.heap);
    DRILL_PANELS.forEach((at, i) => this.drawThing(add, `drill-panel${i}`, 'paneel', at, DRILL_H.panel));

    // The bell swings on its post while it rings.
    const [bx, by] = DRILL_BELL;
    add(bx, by, () => {
      const w = this.wob('drill-bell');
      this.sprite('stormbel', bx, by, DRILL_H.bell, { rot: w.rot * 0.6, lift: w.lift, scale: w.scale });
    });

    // The pump: it trembles while it runs, and its lamp is on.
    const [px, py] = DRILL_PUMP;
    const pumping = this.drillPumping();
    add(px, py, () => {
      const w = this.wob('drill-pump');
      this.sprite('gemaalpomp', px + (pumping ? Math.sin(t * 46) * 0.8 : 0), py, DRILL_H.pump, { rot: w.rot, lift: w.lift, scale: w.scale * (pumping ? 1 + Math.sin(t * 23) * 0.012 : 1) });
      if (pumping) {
        ctx.save();
        ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 6);
        ctx.fillStyle = '#b8ff9a';
        ellipse(ctx, px - DRILL_H.pump * 0.17, py - DRILL_H.pump * 0.86, 9, 9);
        ctx.fill();
        ctx.restore();
      }
      if (storm && d.seen.includes('pump')) this.drawTick(px + 22, py - DRILL_H.pump - 4, 0);
    });

    if (!storm) return;
    // Two sandbags at each of the lowest doors (drawn just in front of the house).
    for (const i of this.drillLow) {
      const door = DRILL_DOORS[i];
      const [x, y] = door.door;
      add(x, Math.max(y + 10, door.at[1]) + 2, () => {
        for (let k = 0; k < DRILL_BAGS_DOOR; k++) {
          const [bx, by] = drillBagAt(door.door, k);
          this.sprite('zandzak', bx, by, DRILL_H.bag, { shadow: true });
        }
        if (d.seen.includes('doors')) this.drawTick(x + 48, y - DRILL_H.bag, 0);
      });
    }
    // The neighbours.
    DRILL_NEIGHBOURS.forEach((_, k) => {
      const n = this.drillNeighbour(k);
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
    if (d.seen.includes('sheep')) add(mx, my + 30, () => this.drawTick(mx, my - 70, 0));
  }
}
