import type { Look } from '../draw';
import type { Circle, Inter, Offer } from '../engine';
import { DrillEngine } from './drill';
import { COURSES, DITCHES, ROW, ditchNo } from './jumpLogic';
import { JUMP_ART, JUMP_BOARD, JUMP_POST, JUMP_POST_H, JUMP_REACH, JUMP_THINGS } from './jumpMap';
import type { JumpText } from './jumpText';

// Not a job: the pole-jump game (fierljeppen) over the ditches: open at all times, not a job. See docs/waterland-plan.md.
//
// A layer of Waterland's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its task (members `jump...`, ops 'jump.x', save
// part 'jump'), so the layers never clash.
//
// In the world it is one thing: a rack of vault poles on the north bank of the polder's north ditch, with a
// take-off board at the water (jumpMap.ts). It is there from
// the first visit and it is never a step of a job, so it is not on the job card and the arrow never points at
// it. The game itself is JumpGame.tsx (its rules are in jumpLogic.ts); this layer tells it how well the island
// copes, and keeps what was won.

/**
 * What is saved of the game: which courses were jumped (`won`), which of them without getting wet (`dry`), the
 * furthest jump over each ditch in metres (`best`, 0: none yet; in the order of jumpLogic's `ditchNo`), and how
 * often the game was played (the first time it tells what fierljeppen is).
 */
type JumpSave = { won: boolean[]; dry: boolean[]; best: number[]; plays: number };
const FRESH = (): JumpSave => ({ won: Array(COURSES).fill(false), dry: Array(COURSES).fill(false), best: Array(DITCHES).fill(0), plays: 0 });

/** What the game needs: the course to start on, what was won before, how well the island copes (0-1), and who jumps and who watches. */
export type JumpSpec = { course: number; won: boolean[]; dry: boolean[]; best: number[]; coping: number; first: boolean; look: Look; crowd: Look[] };
/**
 * One course tried during a visit: how far each jump over its ditches was, in order (metres; fewer than the
 * course has ditches when it was left half-way), how often you got wet, and whether you got across them all.
 */
export type JumpResult = { course: number; jumps: number[]; wet: number; done: boolean };

export class JumpEngine extends DrillEngine {
  protected jumpText: JumpText;
  private jumpSv: JumpSave;

  constructor(...args: ConstructorParameters<typeof DrillEngine>) {
    super(...args);
    this.jumpText = this.wt.parts.jump;
    this.load(JUMP_ART);
    this.jumpSv = this.part('jump', FRESH());
    // A save from when the game had other courses.
    const fresh = FRESH();
    for (const k of ['won', 'dry', 'best'] as const) if (!Array.isArray(this.jumpSv[k]) || this.jumpSv[k].length !== fresh[k].length) (this.jumpSv[k] as unknown[]) = fresh[k];
  }

  // ---------- in the world: the rack of poles ----------

  protected override offers(offer: Offer) {
    super.offers(offer);
    const [x, y] = JUMP_POST;
    this.offerIsle(offer, x, y, JUMP_REACH, 'jump.go', this.jumpText.labels.go ?? '', 'jump-paal', JUMP_POST_H);
  }

  protected override isleAct(a: Inter) {
    if (a.isle!.op !== 'jump.go') return super.isleAct(a);
    const [x, y] = JUMP_POST;
    this.face(x, y);
    this.poked.set('jump-post', { t0: this.time, how: 'bounce' });
    this.openScreen('jump.game');
  }

  protected override solids(): Circle[] {
    const list = super.solids();
    // In the punt nothing on the land is in the way.
    return this.punting ? list : [...list, ...this.solidsOf(JUMP_THINGS)];
  }

  /** The take-off board on the bank of the ditch, beside the rack: this is where they jump. */
  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    const { x, y, w, h } = JUMP_BOARD;
    if (!inView(x, y, 60)) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#c6935c';
    ctx.strokeStyle = '#1f3350';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 3);
    ctx.fill();
    ctx.stroke();
    // Its planks lie across the way you run, and the last one, at the water, is painted white.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 2, y + h - 6, w - 4, 4);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let k = 7; k < h - 3; k += 7) {
      ctx.moveTo(x + 2, y + k);
      ctx.lineTo(x + w - 2, y + k);
    }
    ctx.stroke();
    ctx.restore();
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    this.drawThing(add, 'jump-post', 'jump-paal', JUMP_POST, JUMP_POST_H);
  }

  // ---------- the game ----------

  jumpSpec(): JumpSpec {
    const sv = this.jumpSv;
    const next = sv.won.findIndex((w) => !w);
    return {
      course: next < 0 ? COURSES - 1 : next,
      won: [...sv.won],
      dry: [...sv.dry],
      best: [...sv.best],
      coping: this.coping(),
      first: sv.plays === 0,
      look: this.look,
      // Jet, Sami and opa Koos come to watch.
      crowd: this.def.npcs.map((n) => n.look),
    };
  }

  /**
   * The game closed: every course tried during this visit. The furthest jump over each ditch is kept. A first
   * time across a course earns two climate points, a course jumped again with a longer best jump one.
   */
  jumpDone(results: JumpResult[]) {
    const sv = this.jumpSv;
    const [x, y] = JUMP_POST;
    this.poked.set('jump-post', { t0: this.time, how: 'bounce' });
    if (results.length) sv.plays += 1;
    for (const r of results) {
      if (r.course < 0 || r.course >= COURSES) continue;
      let longer = false;
      r.jumps.slice(0, ROW[r.course]).forEach((m, k) => {
        const n = ditchNo(r.course, k);
        const far = Math.round(m * 10) / 10;
        if (!(far > sv.best[n])) return;
        if (sv.best[n] > 0) longer = true;
        sv.best[n] = far;
      });
      if (!r.done) continue;
      if (r.wet === 0) sv.dry[r.course] = true;
      if (!sv.won[r.course]) {
        sv.won[r.course] = true;
        this.earn(2, x, y - JUMP_POST_H);
      } else if (longer) this.earn(1, x, y - JUMP_POST_H);
    }
    this.save();
  }

  // ---------- testing ----------

  /** Not a job, so the jumps between jobs leave it alone; only a start from the very first job forgets what was won. */
  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to !== 0) return;
    this.jumpSv = this.resetPart(this.jumpSv, FRESH());
    this.save();
  }
}
