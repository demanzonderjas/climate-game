import { fmt } from '../../i18n';
import type { Look } from '../draw';
import type { Circle, Inter, Offer } from '../engine';
import type { Add, InView, JobCard, Target, WaterFeature, WaterKit } from './feature';
import { COURSES, DITCHES, ROW, ditchNo } from './jumpLogic';
import { JUMP_ART, JUMP_BOARD, JUMP_POST, JUMP_POST_H, JUMP_REACH, JUMP_THINGS } from './jumpMap';
import type { JumpText } from './jumpText';

// The pole-jump game (fierljeppen) over the ditches: open at all times, and also a job (jump the greppel, then the
// sloot, where you climb yourself). See docs/waterland-plan.md.
//
// A feature of Waterland's engine (feature.ts): it keeps its own state and its part of the save ('jump'),
// its ops are 'jump.x', and it reaches the game through its kit `k`. The engine has it as `jump`.
//
// In the world it is one thing: a rack of vault poles on the north bank of the polder's north ditch, with a
// take-off board at the water (jumpMap.ts). It is there from
// the first visit and never waits for the job: courses jumped before the job comes up count as soon as it does. The game itself is JumpGame.tsx (its rules are in jumpLogic.ts); this job tells it how well the island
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

export class JumpFeature implements WaterFeature {
  protected text: JumpText;
  private sv: JumpSave;

  constructor(private readonly k: WaterKit) {
    this.text = this.k.wt.parts.jump;
    this.k.load(JUMP_ART);
    this.sv = this.k.part('jump', FRESH());
    // A save from when the game had other courses.
    const fresh = FRESH();
    for (const k of ['won', 'dry', 'best'] as const) if (!Array.isArray(this.sv[k]) || this.sv[k].length !== fresh[k].length) (this.sv[k] as unknown[]) = fresh[k];
  }

  // ---------- in the world: the rack of poles ----------

  offers(offer: Offer) {
    const [x, y] = JUMP_POST;
    this.k.offerIsle(offer, x, y, JUMP_REACH, 'jump.go', this.text.labels.go ?? '', 'jump-paal', JUMP_POST_H, { pic: { art: 'jump-paal', h: JUMP_POST_H } });
  }

  act(a: Inter): boolean {
    if (a.isle!.op !== 'jump.go') return false;
    const [x, y] = JUMP_POST;
    this.k.face(x, y);
    this.k.poked.set('jump-post', { t0: this.k.time, how: 'bounce' });
    this.k.openScreen('jump.game');
    return true;
  }

  solids(): Circle[] {
    // In the punt nothing on the land is in the way.
    return this.k.punting ? [] : this.k.solidsOf(JUMP_THINGS);
  }

  /** The take-off board on the bank of the ditch, beside the rack: this is where they jump. */
  drawFlat(inView: InView) {
    const { x, y, w, h } = JUMP_BOARD;
    if (!inView(x, y, 60)) return;
    const ctx = this.k.ctx;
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

  drawThings(add: Add) {
    this.k.drawThing(add, 'jump-post', 'jump-paal', JUMP_POST, JUMP_POST_H);
  }

  // ---------- the job ----------

  /** How many steps of the job are done: the first course jumped, then the second (also from before it came up). */
  private have(): number {
    const won = this.sv.won;
    return won[0] ? (won[1] ? 2 : 1) : 0;
  }

  /** Counts what was jumped, while the job is the one at hand. */
  private check() {
    if (this.k.task() !== 'jump') return;
    const j = this.k.active();
    const [x, y] = JUMP_POST;
    while (this.k.active() === j && this.k.st.jobs[j][0] < this.have()) if (!this.k.score('jump', x, y - JUMP_POST_H)) break;
  }

  ambient() {
    // Jumped before the job came up: it counts as soon as it is the job at hand.
    this.check();
  }

  job(base: JobCard): JobCard | undefined {
    if (this.k.task() !== 'jump' || this.k.s.carry?.kind === 'seed') return undefined;
    const text = this.k.jt(this.k.def.jobs[this.k.active()]).steps;
    const won = this.sv.won;
    return { ...base, steps: [{ text: fmt(text[0] ?? '', {}), done: won[0] }, { text: fmt(text[1] ?? '', {}), done: won[0] && won[1] }] };
  }

  target(): Target | null | undefined {
    if (this.k.task() !== 'jump' || this.k.s.carry?.kind === 'seed') return undefined;
    const [x, y] = JUMP_POST;
    return { x, y, h: JUMP_POST_H };
  }

  // ---------- the game ----------

  spec(): JumpSpec {
    const sv = this.sv;
    const next = sv.won.findIndex((w) => !w);
    return {
      course: next < 0 ? COURSES - 1 : next,
      won: [...sv.won],
      dry: [...sv.dry],
      best: [...sv.best],
      coping: this.k.coping(),
      first: sv.plays === 0,
      look: this.k.look,
      // Jet, Sami and opa Koos come to watch.
      crowd: this.k.def.npcs.map((n) => n.look),
    };
  }

  /**
   * The game closed: every course tried during this visit. The furthest jump over each ditch is kept. A first
   * time across a course earns two climate points, a course jumped again with a longer best jump one.
   */
  done(results: JumpResult[]) {
    const sv = this.sv;
    const [x, y] = JUMP_POST;
    this.k.poked.set('jump-post', { t0: this.k.time, how: 'bounce' });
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
        this.k.earn(2, x, y - JUMP_POST_H);
      } else if (longer) this.k.earn(1, x, y - JUMP_POST_H);
    }
    this.k.save();
    this.check();
  }

  // ---------- testing ----------

  /** A start from the very first job forgets what was won; a jump past this job has its two courses won. */
  debugJob(to: number) {
    if (to === 0) this.sv = this.k.resetPart(this.sv, FRESH());
    else if (to > this.k.jobOf('jump')) this.sv.won[0] = this.sv.won[1] = true;
    this.k.save();
  }
}
