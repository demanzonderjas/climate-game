import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import type { Carry, Inter, Offer } from '../engine';
import { ReefBase, type DiveResult, type DiveSpec } from './base';
import { grade } from '../../state/age';

// Job 2 (nets): lost fishing nets keep on catching. See docs/koraalzee-plan.md.
//
// A layer of the Koraalzee's engine: it extends the base and overrides the hooks it needs, always calling
// `super`. Everything it adds is named after its task (members `net...`, ops 'nets.x', save part 'nets').
//
// What the child does: take the net scissors from Kai's rack (a tool: in your hands, put down like anything
// else). Cut three animals free on the beach (CutFree.tsx) and two under water, at two buoys of the snorkel
// trail (in the dive view). Then paddle the canoe to the three nets drifting in the lagoon, tow each to the
// harbour and weigh it on the scales (NetScale.tsx); the last one ends with the sum of all three.
//
// It counts eight things: five animals and three nets weighed.

/** What is saved. `beach`, `deep`: the animals freed. `hooked`: nets taken out of the lagoon. `towing`: the net behind the canoe now (-1: none). `kilos`: what each net weighed (0: not yet). */
type NetSave = { beach: boolean[]; deep: boolean[]; hooked: boolean[]; towing: number; kilos: number[] };

/** The two buoys of the trail where an animal is caught in a net on the reef, and which animal. */
const DEEP_NETS: { buoy: number; art: string }[] = [{ buoy: 1, art: 'schildpad-zij' }, { buoy: 3, art: 'vis-zij' }];
const SCISSORS = 'nets:-1:scissors';
const ANIMAL_H = 54;
const NET_H = 44;
const HOOK_REACH = 130;
/** How near the harbour's jetty the canoe has to be to hand the net over. */
const HARBOUR_REACH = 190;

/** What the scales screen needs: which net (0-2), its weight, the ones weighed before, and the player's grade. */
export type ScaleSpec = { net: number; kilos: number; before: number[]; grade: number };
/** What the cut-free screen needs: which animal, and how many strands hold it. */
export type CutSpec = { art: string; strands: number; seed: number; under: boolean };

export class NetLayer extends ReefBase {
  private net: NetSave;
  private netFresh = (done = false): NetSave => ({
    beach: this.rd.beachNets.map(() => done),
    deep: DEEP_NETS.map(() => done),
    hooked: this.rd.drift.map(() => done),
    towing: -1,
    kilos: this.rd.drift.map((_, i) => (done ? this.netKilos(i) : 0)),
  });
  /** The beach animal whose screen is open. */
  private cutAt = -1;
  /** Animals just freed, on their way back to the sea: from where, and since when. */
  private freeing: { art: string; x: number; y: number; t0: number }[] = [];

  constructor(...args: ConstructorParameters<typeof ReefBase>) {
    super(...args);
    this.net = this.part('nets', this.netFresh());
    this.load(['schildpad', 'krab', 'zeester', 'havenschaal-l', 'netbak']);
  }

  /** What each net weighs: round numbers for the youngest, harder ones for older children. */
  private netKilos(i: number): number {
    const young = [5, 10, 15];
    const old = [7, 12, 16];
    return (grade() <= 1 ? young : old)[i] ?? 10;
  }

  private holdsScissors(): boolean {
    const c = this.s.carry;
    return c?.kind === 'thing' && c.tag === SCISSORS;
  }

  protected override isTool(item: Carry): boolean {
    return (item.kind === 'thing' && item.tag === SCISSORS) || super.isTool(item);
  }

  protected override afloat(op: string): boolean {
    return op === 'nets.hook' || op === 'nets.weigh' || super.afloat(op);
  }

  // ---------- what you can do ----------

  protected override offers(offer: Offer) {
    super.offers(offer);
    if (!this.reachedTask('nets')) return;
    const L = this.rt.labels;
    const n = this.net;
    const rd = this.rd;
    const busy = this.task() === 'nets';
    // The net scissors hang on Kai's rack while there is something to cut.
    const toCut = n.beach.some((d) => !d) || n.deep.some((d) => !d);
    if (busy && toCut && !this.holdsScissors() && !this.canoeing) this.offerIsle(offer, rd.rack[0], rd.rack[1], 80, 'nets.scissors', L.scissors, 'netschaar', 96);
    // Animals caught in nets on the beach.
    rd.beachNets.forEach((b, k) => {
      if (!n.beach[k]) this.offerIsle(offer, b.x, b.y, 74, 'nets.cut', L.cut, b.art, ANIMAL_H, { i: k });
    });
    // From the canoe: hook a drifting net, and hand it over at the harbour.
    if (this.canoeing && n.towing < 0) {
      rd.drift.forEach(([x, y], i) => {
        if (!n.hooked[i]) this.offerIsle(offer, x, y, HOOK_REACH, 'nets.hook', L.hook, 'net', NET_H, { i });
      });
    }
    // Swimming up to a drifting net: too heavy to swim with, it needs the canoe.
    if (!this.canoeing) {
      rd.drift.forEach(([x, y], i) => {
        if (!n.hooked[i]) this.offerIsle(offer, x, y, HOOK_REACH, 'nets.heavy', L.hook, 'net', NET_H, { i });
      });
    }
    if (this.canoeing && n.towing >= 0) {
      const h = rd.harbour;
      // Used from the canoe at the end of the jetty, but what you point at is the scales on the quay: a frame
      // of thin parts (post, beam, hook), so all of the picture counts and not only the middle of the dial.
      const [sx, sy] = rd.scales;
      this.offerIsle(offer, h.x + h.w, h.y + h.h / 2, HARBOUR_REACH, 'nets.weigh', L.weigh, 'havenschaal-l', 120, { hit: { x: sx, y: sy, tall: 120, wide: this.artWide('havenschaal-l', 120), open: true } });
    }
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    const n = this.net;
    const H = this.rt.hints;
    switch (act.op) {
      case 'nets.scissors': {
        const [x, y] = this.rd.rack;
        this.face(x, y);
        if (this.s.carry) return this.hint(this.handsFull());
        // There is only one pair: one put down somewhere else comes back to the rack.
        if (this.s.dropped) this.s.dropped = this.s.dropped.filter((d) => !(d.isle === this.isleIndex && d.carry.kind === 'thing' && d.carry.tag === SCISSORS));
        this.pickUp({ kind: 'thing', art: 'netschaar', tag: SCISSORS }, x, y - 60);
        play('snip');
        this.note(H.scissors ?? '');
        return;
      }
      case 'nets.cut': {
        const k = act.i ?? -1;
        const b = this.rd.beachNets[k];
        if (!b || n.beach[k]) return;
        this.face(b.x, b.y);
        if (!this.holdsScissors()) return this.hint(H.needScissors ?? '');
        this.cutAt = k;
        return this.openScreen('cut');
      }
      case 'nets.hook': {
        const i = act.i ?? -1;
        if (!this.canoeing || n.hooked[i] || n.towing >= 0) return;
        n.hooked[i] = true;
        n.towing = i;
        play('clunk');
        play('splash', { at: 0.15, vol: 0.6 });
        this.note(H.hooked ?? '');
        this.save();
        return;
      }
      case 'nets.heavy': {
        const [x, y] = this.rd.drift[act.i ?? 0] ?? [this.p.x, this.p.y];
        this.face(x, y);
        play('slosh');
        return this.hint(H.netHeavy ?? '');
      }
      case 'nets.weigh': {
        if (n.towing < 0) return;
        const h = this.rd.harbour;
        if (Math.hypot(this.p.x - (h.x + h.w), this.p.y - (h.y + h.h / 2)) > HARBOUR_REACH) return this.hint(H.harbourCloser ?? '');
        return this.openScreen('scale');
      }
      default:
        return super.isleAct(a);
    }
  }

  // ---------- the screens ----------

  cutSpec(): CutSpec {
    const b = this.rd.beachNets[this.cutAt];
    return { art: b?.art ?? 'schildpad', strands: 5 + Math.min(4, grade()), seed: this.cutAt + 11, under: false };
  }

  /** The cut-free screen closed: `ok` when the animal is free. */
  cutDone(ok: boolean) {
    const k = this.cutAt;
    this.cutAt = -1;
    this.screen = '';
    const b = this.rd.beachNets[k];
    if (!ok || !b || this.net.beach[k]) return;
    this.net.beach[k] = true;
    this.freeing.push({ art: b.art, x: b.x, y: b.y, t0: this.time });
    play('good');
    this.netNote();
    if (!this.score('nets', b.x, b.y - ANIMAL_H)) this.save();
  }

  scaleSpec(): ScaleSpec {
    const n = this.net;
    const i = Math.max(0, n.towing);
    return { net: n.kilos.filter((k) => k > 0).length, kilos: this.netKilos(i), before: n.kilos.filter((k) => k > 0), grade: grade() };
  }

  /** The scales screen closed: `ok` when the weight was read (and, for the last net, the sum made). */
  scaleDone(ok: boolean) {
    this.screen = '';
    const n = this.net;
    const i = n.towing;
    if (!ok || i < 0) return;
    n.kilos[i] = this.netKilos(i);
    n.towing = -1;
    this.poked.set('scales', { t0: this.time, how: 'bounce' });
    const [x, y] = this.rd.scales;
    const left = n.hooked.filter((h) => !h).length;
    this.note(left ? fmt(this.rt.hints.netsLeft ?? '', { n: left }) : (this.rt.hints.netsDone ?? ''));
    if (!this.score('nets', x, y - 120)) this.save();
  }

  /** How many animals are still caught, said after each one. */
  private netNote() {
    const n = this.net;
    const left = n.beach.filter((d) => !d).length + n.deep.filter((d) => !d).length;
    const H = this.rt.hints;
    this.note(left ? fmt(H.animalsLeft ?? '', { n: left }) : (H.animalsDone ?? ''));
  }

  // ---------- the dive ----------

  override diveSpec(): DiveSpec {
    const spec = super.diveSpec();
    if (!this.reachedTask('nets')) return spec;
    const k = DEEP_NETS.findIndex((d) => d.buoy === spec.buoy);
    if (k >= 0 && !this.net.deep[k]) {
      spec.nets = [DEEP_NETS[k].art];
      spec.scissors = this.holdsScissors();
    }
    return spec;
  }

  protected override dived(i: number, r: DiveResult) {
    super.dived(i, r);
    const k = DEEP_NETS.findIndex((d) => d.buoy === i);
    if (k < 0 || !r.freed || this.net.deep[k] || !this.reachedTask('nets')) return;
    this.net.deep[k] = true;
    const [x, y] = this.rd.buoys[i];
    this.netNote();
    if (!this.score('nets', x, y - 60)) this.save();
  }

  // ---------- the job card and the arrow ----------

  protected override job(): ReturnType<ReefBase['job']> {
    const base = super.job();
    if (this.task() !== 'nets' || this.s.carry?.kind === 'seed') return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const n = this.net;
    const freed = n.beach.filter(Boolean).length + n.deep.filter(Boolean).length;
    const all = n.beach.length + n.deep.length;
    const weighed = n.kilos.filter((k) => k > 0).length;
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    return {
      ...base,
      steps: [step(0, this.holdsScissors() || freed > 0), step(1, freed >= all, { n: freed, of: all }), step(2, weighed >= n.kilos.length, { n: weighed, of: n.kilos.length })],
    };
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    if (this.task() !== 'nets' || this.s.carry?.kind === 'seed') return super.target();
    const n = this.net;
    const rd = this.rd;
    const near = <T extends { x: number; y: number }>(list: T[]) => list.sort((a, b) => Math.hypot(a.x - this.p.x, a.y - this.p.y) - Math.hypot(b.x - this.p.x, b.y - this.p.y))[0];
    // In the canoe the nets come first; with a net behind it, the harbour.
    if (this.canoeing) {
      if (n.towing >= 0) return { x: rd.scales[0], y: rd.scales[1], h: 120 };
      const drift = rd.drift.map(([x, y], i) => ({ x, y, i })).filter((d) => !n.hooked[d.i]);
      if (drift.length) return { ...near(drift), h: NET_H };
    }
    const beach = rd.beachNets.map((b, k) => ({ x: b.x, y: b.y, k })).filter((b) => !n.beach[b.k]);
    const deep = DEEP_NETS.map((d, k) => ({ x: rd.buoys[d.buoy][0], y: rd.buoys[d.buoy][1], k })).filter((d) => !n.deep[d.k]);
    if ((beach.length || deep.length) && !this.holdsScissors()) return { x: rd.rack[0], y: rd.rack[1], h: 96 };
    if (beach.length) return { ...near(beach), h: ANIMAL_H };
    if (deep.length) return { ...near(deep), h: 60 };
    if (n.hooked.some((h) => !h)) return { x: this.sv.canoe[0], y: this.sv.canoe[1], h: 46 };
    return null;
  }

  /** Bo says where the job goes on when the arrow points somewhere that does not show it itself. */
  protected override tip(): { key: string; pages: readonly string[]; keep?: boolean } | null {
    const t = super.tip();
    if (t || this.task() !== 'nets' || this.canoeing) return t;
    const n = this.net;
    const H = this.rt.hints;
    // An animal caught under a buoy cannot be seen from above: say it is down there.
    if (this.holdsScissors() && n.beach.every(Boolean) && n.deep.some((d) => !d)) return { key: 'nets.deep', pages: [H.deepNet ?? ''], keep: true };
    // Every animal free: now the nets themselves, with the canoe.
    if (n.beach.every(Boolean) && n.deep.every(Boolean) && n.hooked.some((h) => !h) && n.towing < 0) return { key: 'nets.canoe', pages: [H.toCanoe ?? ''], keep: true };
    return null;
  }

  // ---------- drawing ----------

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    if (!this.reachedTask('nets')) return;
    const n = this.net;
    const rd = this.rd;
    const t = this.time;
    // Animals caught in nets on the beach: they wriggle.
    rd.beachNets.forEach((b, k) => {
      if (n.beach[k]) return;
      add(b.x, b.y, () => {
        const w = Math.sin(t * 6 + k) * 0.06;
        this.sprite(b.art, b.x, b.y, ANIMAL_H, { rot: w });
        this.sprite('net', b.x, b.y + 4, NET_H + 6, { alpha: 0.9, shadow: false, rot: -w });
      });
    });
    // Animals on their way back to the sea, getting smaller.
    this.freeing = this.freeing.filter((f) => t - f.t0 < 2.4);
    for (const f of this.freeing) {
      const q = (t - f.t0) / 2.4;
      const x = f.x + q * 60;
      const y = f.y + q * 90;
      add(x, y, () => this.sprite(f.art, x, y, ANIMAL_H * (1 - q * 0.5), { alpha: 1 - q * q }));
    }
    // Nets drifting in the lagoon, and the one behind the canoe.
    rd.drift.forEach(([x, y], i) => {
      if (n.hooked[i]) return;
      add(x, y, () => this.sprite('net', x, y + 10 + Math.sin(t * 1.6 + i) * 2, NET_H, { shadow: false, rot: Math.sin(t + i) * 0.05 }));
    });
    if (n.towing >= 0) {
      const [cx, cy] = this.canoeing ? [this.p.x, this.p.y] : this.sv.canoe;
      const back = this.p.flip ? 1 : -1;
      const x = cx + back * 90;
      const y = cy + 6;
      add(x, y - 1, () => {
        const ctx = this.ctx;
        ctx.strokeStyle = '#6b5a3a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + back * 50, cy - 4);
        ctx.lineTo(x, y);
        ctx.stroke();
        this.sprite('net', x, y + 10 + Math.sin(t * 2) * 2, NET_H, { shadow: false });
      });
    }
    // Nets that were weighed lie in the depot by the scales.
    const weighed = n.kilos.filter((k) => k > 0).length;
    if (weighed) {
      const [dx, dy] = rd.depot;
      add(dx + 40, dy + 6, () => {
        for (let k = 0; k < weighed; k++) this.sprite('net', dx + 30 + k * 18, dy + 8 - k * 6, 30, { shadow: false });
      });
    }
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to === 'points') return;
    this.resetPart(this.net, this.netFresh(to > this.jobOf('nets')));
    this.save();
  }
}
