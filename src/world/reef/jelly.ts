import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { grade } from '../../state/age';
import type { Inter, Offer } from '../engine';
import type { ReefBase } from './base';
import { PLACES } from './places';
import { TurtleLayer } from './turtle';

// Job 10 (`kwal`) and the open game "Jellyfish or bag?" (docs/koraalzee-plan.md).
//
// A layer of the Koraalzee's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its part (members, ops 'jelly.x', save part 'jelly').
// Its screen is ./JellySwim.tsx (shown through ./jelly-screens.tsx), its texts src/i18n/reef/<nl|en>-jelly.ts.
//
// The game: you are a sea turtle in the open sea, seen from the side. Jellyfish drift past, and so do plastic
// bags that look almost the same: eat the jellyfish, leave the bags. Three stretches, each faster than the one
// before; bottle caps join in on the second, lost nets on the third. A wrong bite costs a breath; three and the
// turtle goes up to rest, then you try again. How much plastic drifts follows how many of the plastic's sources
// on land are closed (`sourcesClosed`): the cleaner the sea, the easier the swim.
//
// It is open at all times, from the post on the turtle beach (PLACES.turtlePost), also long before its job.
// A first full swim of a stretch earns 2 climate points, a better score on it 1 (as the skating race on
// IJseiland). Job 10 is "swim the first stretch": swum before the job came up, it counts at once.

/** The texts of this layer: `ReefText['jelly']`, in src/i18n/reef/<nl|en>-jelly.ts. */
export type JellyText = {
  /** The start: the title, what to do, how to swim, and the fact behind it. */
  title: string;
  how: string;
  steer: string;
  fact: string;
  /** The three stretches, and what is new on each. */
  stretches: string[];
  news: string[];
  /** How much plastic drifts, by how many sources are closed (0-3), and what closing them does. */
  plastic: string[];
  cleaner: string;
  /** The buttons. */
  again: string;
  next: string;
  back: string;
  /** In the game: the score, the breaths, said on a good bite and on each kind of wrong bite. */
  eaten: string;
  breaths: string;
  yum: string[];
  bag: string;
  cap: string;
  net: string;
  /** A tip now and then: how to tell a jellyfish from a bag. */
  tips: string[];
  /** Out of breath: up to rest. */
  rest: string;
  restWhy: string;
  /** The stretch swum: {n} jellyfish, {m} pieces of plastic left alone, the best so far, and the points. */
  swum: string;
  score: string;
  left: string;
  best: string;
  newBest: string;
  firstPoints: string;
  betterPoint: string;
  /** On the island: the post's label, and a note after a swim. */
  label: string;
  after: string;
};

/** What is saved: the best score on each stretch (null: never swum to its end), and whether it was swum whole. */
type JellySave = { best: (number | null)[]; swum: boolean[] };

/** How many stretches there are. */
export const STRETCHES = 3;
const POST_H = 92;
const POST_REACH = 110;

/** What the game screen needs: the stretch to start on, the best scores, the sources closed, the player's grade. */
export type JellySpec = { stretch: number; best: (number | null)[]; swum: boolean[]; closed: number; grade: number };
/** What one swim came to: the stretch, whether it was swum to its end, and the jellyfish eaten. */
export type JellyResult = { stretch: number; full: boolean; score: number };

export class JellyLayer extends TurtleLayer {
  private jelly: JellySave;
  private jellyFresh = (done = false): JellySave => ({
    best: Array.from({ length: STRETCHES }, (_, i) => (done && i === 0 ? 10 : null)),
    swum: Array.from({ length: STRETCHES }, (_, i) => done && i === 0),
  });

  constructor(...args: ConstructorParameters<typeof ReefBase>) {
    super(...args);
    this.jelly = this.part('jelly', this.jellyFresh());
    if (this.jelly.best.length !== STRETCHES || this.jelly.swum.length !== STRETCHES) this.resetPart(this.jelly, this.jellyFresh());
    this.load(['kwalpaal', 'schildpad-zij']);
  }

  // ---------- what you can do ----------

  protected override offers(offer: Offer) {
    super.offers(offer);
    if (this.canoeing) return;
    // The game is open at all times: before its job, during it and after.
    const [x, y] = PLACES.turtlePost;
    this.offerIsle(offer, x, y, POST_REACH, 'jelly.swim', this.rt.jelly.label, 'kwalpaal', POST_H);
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    if (act.op !== 'jelly.swim') return super.isleAct(a);
    const [x, y] = PLACES.turtlePost;
    this.face(x, y);
    this.poked.set('jelly-post', { t0: this.time, how: 'shake' });
    play('splash', { at: 0.1, vol: 0.6 });
    this.openScreen('jelly-swim');
  }

  // ---------- the game ----------

  jellySpec(): JellySpec {
    const j = this.jelly;
    const first = j.swum.findIndex((s) => !s);
    return { stretch: first < 0 ? STRETCHES - 1 : first, best: [...j.best], swum: [...j.swum], closed: this.sourcesClosed(), grade: grade() };
  }

  /**
   * One swim ended (the screen may send several before it closes). A first full swim of a stretch earns two
   * points, a better score on a stretch swum before one.
   */
  jellyDone(r: JellyResult): { points: number } {
    const j = this.jelly;
    const [x, y] = PLACES.turtlePost;
    let points = 0;
    if (r.full && r.stretch >= 0 && r.stretch < STRETCHES) {
      const before = j.best[r.stretch];
      if (!j.swum[r.stretch]) {
        j.swum[r.stretch] = true;
        points += 2;
      } else if (before === null || r.score > before) points += 1;
      if (before === null || r.score > before) j.best[r.stretch] = r.score;
    }
    if (points) this.earn(points, x, y - POST_H - 10);
    this.jellyJob();
    this.save();
    return { points };
  }

  /** The screen closed. */
  jellyClose() {
    this.screen = '';
    play('splash', { vol: 0.5 });
    if (this.jelly.swum.some(Boolean)) this.note(this.rt.jelly.after ?? '');
  }

  /** Job 10 is "swim the first stretch": also when it was swum before the job came up. */
  private jellyJob() {
    if (this.task() !== 'jelly' || !this.jelly.swum[0]) return;
    const [x, y] = PLACES.turtlePost;
    this.score('jelly', x, y - POST_H);
  }

  protected override ambient(dt: number) {
    super.ambient(dt);
    if (this.task() === 'jelly' && this.jelly.swum[0] && !this.screen) this.jellyJob();
  }

  // ---------- the job card and the arrow ----------

  protected override job(): ReturnType<TurtleLayer['job']> {
    const base = super.job();
    if (this.task() !== 'jelly' || this.s.carry?.kind === 'seed') return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const swum = this.jelly.swum.filter(Boolean).length;
    return { ...base, steps: [{ text: fmt(text[0] ?? '', { n: swum ? 1 : 0, of: 1 }), done: this.jelly.swum[0] }] };
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    if (this.task() !== 'jelly' || this.s.carry?.kind === 'seed') return super.target();
    const [x, y] = PLACES.turtlePost;
    return { x, y, h: POST_H };
  }

  // ---------- drawing ----------

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    const [x, y] = PLACES.turtlePost;
    add(x, y, () => {
      const w = this.wob('jelly-post');
      this.sprite('kwalpaal', x, y, POST_H, { rot: w.rot, lift: w.lift, scale: w.scale });
      // A tick once the first stretch is swum.
      if (this.jelly.swum[0]) this.drawTick(x + 26, y - POST_H + 10, pulse);
    });
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to === 'points') return;
    this.resetPart(this.jelly, this.jellyFresh(to > this.jobOf('jelly')));
    this.save();
  }
}
