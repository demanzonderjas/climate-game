import { fmt, type Strings } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import { ellipse, INK, mix, type Look, type Pose } from './draw';
import { drawPerson, faceOf } from './doll';
import { bubbles, dist, type Circle, type Held, type Hud, type Inter, type Offer, type Place, type Poke } from './engine';
import { IsleEngine } from './isle';
import { freshJob } from './isles/progress';
import type { FarmDef, FarmJob, FarmTask, FarmText, IsleDef, Pen } from './isles/types';
import type { Style } from './looks';
import { randomLook } from './walkers';

// The farm on Boereneiland. Everything here keeps going by itself, like the traffic on Stadseiland:
//
//   beds       every bed is hard and dry, ploughed (the tractor), or ploughed with compost. Something sown
//              grows only while it has water: it dries out over time, the rain fills it up, a can of
//              water from the rain barrel too. Compost makes it grow faster; aphids and a bird on the
//              seeds slow it down. Ripe crops are picked and go to the market crates (wheat to the mill
//              first, the flour to Anna's kitchen, which gives bread). After that the bed can be sown again.
//   tractor    once Bram gave you the key you can drive it anywhere; over a hard bed it ploughs it.
//   animals    hens walk about the coop and lay eggs, sheep graze in the meadow, the cows stand in the
//              stable until you lead them out with a bucket of clover. Cows burp (methane).
//   market     on market day customers come to the stall: they want things, and you work out the price.
//
// The jobs (FarmJob) only count; what they count is decided here. What the farm looks like is saved in
// IsleState.farm, so the beds keep growing where you left them.

/** A crop: what grows in the bed, what you pick, how tall it gets and how long it takes (seconds with water). */
export const CROPS: Record<string, { plant: string; item: string; h: number; secs: number }> = {
  wortel: { plant: 'veld-wortel', item: 'carrot', h: 54, secs: 45 },
  sla: { plant: 'veld-sla', item: 'sla', h: 40, secs: 35 },
  tomaat: { plant: 'veld-tomaat', item: 'tomaat', h: 76, secs: 60 },
  aardappel: { plant: 'veld-aardappel', item: 'aardappel', h: 62, secs: 50 },
  bonen: { plant: 'veld-bonen', item: 'bonen', h: 84, secs: 55 },
  tarwe: { plant: 'g-wheat', item: 'schoof', h: 72, secs: 50 },
  pompoen: { plant: 'g-pumpkin', item: 'pompoen', h: 58, secs: 70 },
  aardbei: { plant: 'g-strawberry', item: 'aardbeien', h: 46, secs: 45 },
};

/** What things cost at the market, in coins. */
export const PRICES: Record<string, number> = {
  carrot: 1, sla: 2, tomaat: 1, aardappel: 1, bonen: 2, pompoen: 3, aardbeien: 3, ei: 1, melk: 2, kaas: 4, brood: 3,
};
/** Always for sale: from the hens and the cows. */
const BASICS = ['ei', 'melk', 'kaas'];

/** A bed is this big; its three plants stand this far apart. */
const BED = { w: 122, h: 66, gap: 36 };
/** How long a bed stays wet after watering, and how much faster compost makes things grow. */
const DRY_SECS = 70;
const COMPOST = 1.7;
/** A can of water is enough for this many beds. */
const CAN = 3;
/** The heap: four loads in, three turns, then it gives compost forever. */
const LOADS = 4;
const TURNS = 3;
const MILL_SECS = 3.5;
/** The seat of the tractor, from the middle of its wheels on the ground (measured on `trekker` at 92 tall). */
const SEAT: [number, number] = [19, -50];
const BAKE_SECS = 4;

type Bed = { soil: number; crop: string | null; grow: number; water: number; bugs: boolean; counted?: boolean };
type FarmSave = {
  beds: Bed[];
  /** What lies in the market crates, by picture. */
  stock: Record<string, number>;
  key: boolean;
  heap: number;
  /** Cows out in the meadow. */
  cows: number;
  served: number;
  tractor: [number, number];
  /** Eggs lying in the coop. */
  eggs: [number, number][];
  /** Flour waiting at the mill, bread waiting at the kitchen. */
  flour: number;
  bread: number;
  /** The aphids came already. */
  pests: boolean;
};

type Walker = { x: number; y: number; tx: number; ty: number; wait: number; flip: boolean; peck: number };
type Cow = Walker & { trail: [number, number][] };
type Bird = { bed: number; t0: number; leave: number; flee: number };
type Puff = { x: number; y: number; age: number; vx: number; big: number };
export type Deal = {
  name: string;
  look: Look;
  items: { art: string; n: number; price: number }[];
  /** With change: the customer pays with this, you give back the rest. */
  pays?: number;
  coins: number[];
  level: number;
};
type Customer = { x: number; y: number; look: Look; name: string; path: [number, number][]; state: 'come' | 'wait' | 'go'; deal: Deal | null; phase: number; flip: boolean; happy: number };

const fresh = (def: FarmDef): FarmSave => ({
  beds: def.beds.map(() => ({ soil: 0, crop: null, grow: 0, water: 0, bugs: false })),
  stock: {},
  key: false,
  heap: 0,
  cows: 0,
  served: 0,
  tractor: [...def.tractor] as [number, number],
  eggs: [],
  flour: 0,
  bread: 0,
  pests: false,
});

const inPen = (pen: Pen, x: number, y: number, pad = 0) => x > pen.x + pad && x < pen.x + pen.w - pad && y > pen.y + pad && y < pen.y + pen.h - pad;
const somewhere = (pen: Pen, pad = 30): [number, number] => [pen.x + pad + Math.random() * (pen.w - pad * 2), pen.y + pad + Math.random() * (pen.h - pad * 2)];
const tagOf = (what: string) => `farm:-1:${what}`;
/** Ops you can do from the tractor seat; anything else and you climb off first. */
const SEATED = new Set(['park', 'plough', 'sow', 'water', 'fill', 'pick', 'crate', 'packet', 'mill', 'flour', 'spread', 'scoop', 'free', 'egg', 'shoo', 'bread', 'bake', 'heap', 'peels', 'manure', 'turn', 'ladybugs']);

export class FarmEngine extends IsleEngine {
  private fd: FarmDef;
  private f: FarmSave;
  private ft: FarmText;
  private driving = false;
  private hens: Walker[] = [];
  private sheep: Walker[] = [];
  private grazing: Walker[] = [];
  private following: Cow[] = [];
  private birds: Bird[] = [];
  private methane: Puff[] = [];
  private customers: Customer[] = [];
  private nextCustomer = 4;
  private nextEgg = 12;
  private nextBird = 15;
  private nextPuff = 0;
  private sails = 0;
  private grinding = -9;
  private baking = -9;
  private burpAt = -9;
  private burpSay = '';
  /** The customer at the counter while the market screen is open. */
  private serving: Customer | null = null;
  private fieldGlow = 0;

  constructor(
    canvas: HTMLCanvasElement, t: Strings, style: Style, onHud: (hud: Hud) => void, onPlace: (place: Place, animal?: string) => void,
    def: IsleDef, index: number,
  ) {
    super(canvas, t, style, onHud, onPlace, def, index);
    this.fd = def.farm!;
    // A language that has no farm texts yet speaks Dutch here, rather than break.
    const nl = NL[def.id];
    this.txt = { ...nl, ...this.txt, jobs: { ...nl.jobs, ...this.txt.jobs }, farm: this.txt.farm ?? nl.farm };
    this.ft = this.txt.farm!;
    const saved = this.st.farm as FarmSave | undefined;
    // A save from the old Boereneiland (before the farm) counted other jobs: start the farm afresh.
    if (!saved) this.st.jobs = def.jobs.map((job) => freshJob(job));
    this.f = { ...fresh(this.fd), ...(saved ?? {}) };
    if (this.f.beds.length !== this.fd.beds.length) this.f.beds = fresh(this.fd).beds;
    this.st.farm = this.f;
    const fd = this.fd;
    for (let i = 0; i < 5; i++) {
      const [x, y] = somewhere(fd.coop);
      this.hens.push({ x, y, tx: x, ty: y, wait: Math.random() * 2, flip: false, peck: 0 });
    }
    for (let i = 0; i < 3; i++) {
      const [x, y] = somewhere(fd.meadow, 60);
      this.sheep.push({ x, y, tx: x, ty: y, wait: Math.random() * 4, flip: false, peck: 0 });
    }
    this.placeCows();
    this.load([
      ...Object.values(CROPS).flatMap((c) => [c.plant, c.item]),
      'g-sprout', 'seeds', 'watering-can', 'regenton', 'composthoop', 'trekker', 'molen', 'molen-wieken', 'stal', 'stal-vol', 'kippenhok',
      'marktkraam', 'vrachtwagen', 'kist', 'ei', 'melk', 'kaas', 'brood', 'meel', 'schillen', 'mest', 'compost', 'emmer-klaver', 'luizen',
      'gifspuit', 'lieveheersbeestjes', 'g-ladybug', 'bijenhotel', 'soja', 'sleutel', 'kip', 'schaap', 'koe', 'g-bird', 'tree', 'g-apple', 'bee', 'munt',
    ]);
  }

  // ---------- helpers ----------

  private jobOf(task: FarmTask): number {
    return this.def.jobs.findIndex((job) => job.kind === 'farm' && job.task === task);
  }

  /** The job for this task is the one at hand, or done already. */
  private reachedTask(task: FarmTask): boolean {
    const a = this.active();
    const k = this.jobOf(task);
    return k >= 0 && (a < 0 || a >= k);
  }

  private task(): FarmTask | null {
    const job = this.def.jobs[this.active()];
    return job?.kind === 'farm' ? job.task : null;
  }

  /** Counts one more for the job of this task, if it is the one at hand. */
  private count(task: FarmTask, x: number, y: number): boolean {
    const j = this.active();
    const job = this.def.jobs[j];
    if (job?.kind !== 'farm' || job.task !== task) return false;
    this.st.jobs[j][0] += 1;
    this.reward(j, x, y);
    this.save();
    return true;
  }

  private holding(): string | null {
    const c = this.carried();
    return c?.kind === 'farm' ? c.id : null;
  }

  private take(what: string, art: string, x: number, y: number) {
    this.pickUp({ kind: 'thing', art, tag: tagOf(what) }, x, y);
  }

  /** Lets go of what you carry: it flies to (x, y) and is gone. */
  private give(key: string, x: number, y: number, then: () => void) {
    this.putDown(key, x, y, then);
  }

  private cowsInside(): number {
    return this.fd.cows - this.f.cows - this.following.length;
  }

  private placeCows() {
    this.grazing = [];
    for (let i = 0; i < this.f.cows; i++) {
      const [x, y] = somewhere(this.fd.meadow, 70);
      this.grazing.push({ x, y, tx: x, ty: y, wait: Math.random() * 5, flip: false, peck: 0 });
    }
  }

  private bedPlants(i: number): [number, number][] {
    const [x, y] = this.fd.beds[i];
    return [[x - BED.gap, y], [x, y], [x + BED.gap, y]];
  }

  private nearestOf<T extends { x: number; y: number }>(list: T[]): T | null {
    return this.nearest(list);
  }

  private bedsWhere(test: (b: Bed, i: number) => boolean): { x: number; y: number; i: number }[] {
    return this.f.beds.flatMap((b, i) => (test(b, i) ? [{ x: this.fd.beds[i][0], y: this.fd.beds[i][1], i }] : []));
  }

  private ripe(b: Bed) {
    return b.crop !== null && b.grow >= 1;
  }

  private raining(): boolean {
    return this.wx === 'rain' || this.wx === 'storm';
  }

  private packetAt(k: number): [number, number] {
    const [x, y] = this.fd.seeds;
    const n = this.fd.crops.length;
    return [x - ((n - 1) * 42) / 2 + k * 42, y + 62];
  }

  private kitchenDoor(): [number, number] {
    const [x, y] = this.fd.kitchen;
    return [x + 70, y + 26];
  }

  private stableDoor(): [number, number] {
    const [x, y] = this.fd.stable;
    return [x, y + 22];
  }

  // ---------- the farm keeps going ----------

  protected override ambient(dt: number) {
    super.ambient(dt);
    const f = this.f;
    const fd = this.fd;
    const t = this.time;
    // The tractor stays on land: at the pier you climb off.
    if (this.driving && this.p.y > this.g.pier.y - 40) this.park();
    if (this.driving) {
      f.tractor = [this.p.x, this.p.y];
      // Over a hard bed: the plough turns it.
      const v = Math.hypot(this.vel.x, this.vel.y);
      if (v > 30) {
        f.beds.forEach((b, i) => {
          const [bx, by] = fd.beds[i];
          if (b.soil === 0 && Math.abs(this.p.x - bx) < BED.w / 2 + 6 && Math.abs(this.p.y - by) < BED.h / 2 + 10) {
            b.soil = 1;
            play('flip');
            this.burst(bx, by - 6, 12, '#8a5a34');
            if (!this.count('plough', bx, by - 30)) this.save();
          }
        });
      }
    }

    // The beds.
    const wet = this.raining();
    const hot = this.wx === 'heat' ? 2 : 1;
    f.beds.forEach((b, i) => {
      if (wet && b.soil > 0) b.water = 1;
      // Rain on freshly sown seeds counts as watering them.
      if (wet && b.crop && !b.counted) {
        b.counted = true;
        if (!this.count('sow', fd.beds[i][0], fd.beds[i][1] - 40)) this.save();
      }
      b.water = Math.max(0, b.water - (dt / DRY_SECS) * hot);
      if (!b.crop || b.grow >= 1) return;
      const bird = this.birds.some((k) => k.bed === i && k.flee < 0);
      if (b.water <= 0.02 || bird) return;
      const crop = CROPS[b.crop];
      b.grow = Math.min(1, b.grow + (dt / crop.secs) * (b.soil === 2 ? COMPOST : 1) * (b.bugs ? 0.25 : 1));
      if (b.grow >= 1) this.burst(fd.beds[i][0], fd.beds[i][1] - 40, 6, '#ffd23f');
    });
    // Aphids come when it is time for them.
    if (this.task() === 'pests' && !f.pests) {
      f.pests = true;
      let sick = this.bedsWhere((b) => b.crop !== null).map((p) => p.i);
      if (sick.length < 4) {
        // Not enough grows: a bit of lettuce comes up by itself, so there is something to save.
        this.bedsWhere((b) => b.crop === null).slice(0, 4 - sick.length).forEach((p) => Object.assign(f.beds[p.i], { soil: Math.max(1, f.beds[p.i].soil), crop: 'sla', grow: 0.4, water: 1, counted: true }));
        sick = this.bedsWhere((b) => b.crop !== null).map((p) => p.i);
      }
      sick.slice(0, 4).forEach((i) => (f.beds[i].bugs = true));
      this.save();
    }

    // Birds come for freshly sown seeds; tap them and they fly off. They leave by themselves too.
    this.nextBird -= dt;
    if (this.nextBird <= 0) {
      this.nextBird = 14 + Math.random() * 14;
      const seedy = this.bedsWhere((b) => b.crop !== null && b.grow < 0.35).filter((p) => !this.birds.some((k) => k.bed === p.i));
      if (seedy.length && this.birds.length < 2) this.birds.push({ bed: seedy[Math.floor(Math.random() * seedy.length)].i, t0: t, leave: t + 16, flee: -1 });
    }
    this.birds = this.birds.filter((k) => {
      if (k.flee < 0 && t > k.leave) k.flee = t;
      return k.flee < 0 || t - k.flee < 1.2;
    });

    // The mill turns in the wind, and fast while it grinds.
    const grinding = t - this.grinding < MILL_SECS;
    this.sails += dt * (grinding ? 3.2 : this.wx === 'wind' || this.wx === 'storm' ? 1.4 : 0.55);
    if (this.grinding > 0 && !grinding && t - this.grinding < MILL_SECS + dt * 2) {
      f.flour += 1;
      this.grinding = -9;
      play('good');
      this.burst(fd.mill[0] + 40, fd.mill[1] - 20, 10, '#ffffff');
      this.save();
    }
    if (this.baking > 0 && t - this.baking > BAKE_SECS) {
      f.bread += 1;
      this.baking = -9;
      play('good');
      const [kx, ky] = this.kitchenDoor();
      this.burst(kx, ky - 40, 10, '#ffd23f');
      this.save();
    }

    // Hens potter about and peck; now and then one lays an egg.
    const potter = (w: Walker, pen: Pen, pad: number, sp: number) => {
      const d = dist(w.x, w.y, w.tx, w.ty);
      if (d < 4) {
        w.wait -= dt;
        w.peck = Math.max(0, w.peck - dt);
        if (w.wait <= 0) {
          [w.tx, w.ty] = somewhere(pen, pad);
          w.wait = 1.5 + Math.random() * 4;
          if (Math.random() < 0.5) w.peck = 1.2;
        }
        return;
      }
      const step = Math.min(d, sp * dt);
      w.flip = w.tx < w.x;
      w.x += ((w.tx - w.x) / d) * step;
      w.y += ((w.ty - w.y) / d) * step;
    };
    this.hens.forEach((h) => potter(h, fd.coop, 26, 50));
    this.sheep.forEach((s) => potter(s, fd.meadow, 60, 32));
    this.grazing.forEach((c) => potter(c, fd.meadow, 70, 22));
    this.nextEgg -= dt;
    if (this.nextEgg <= 0) {
      this.nextEgg = 22 + Math.random() * 18;
      if (f.eggs.length < 3 && this.reached(10)) {
        const h = this.hens[Math.floor(Math.random() * this.hens.length)];
        f.eggs.push([Math.round(h.x), Math.round(h.y + 4)]);
        play('tap');
      }
    }

    // Cows that follow you: over the trail you walked, a little apart. Inside the meadow they stay.
    const last = this.following[this.following.length - 1];
    this.following.forEach((c, k) => {
      const lead = k === 0 ? { x: this.p.x, y: this.p.y } : this.following[k - 1];
      const tail = c.trail[c.trail.length - 1] ?? [c.x, c.y];
      if (dist(lead.x, lead.y, tail[0], tail[1]) > 12) c.trail.push([lead.x, lead.y]);
      let budget = 200 * dt;
      while (budget > 0 && c.trail.length && dist(c.x, c.y, lead.x, lead.y) > 62) {
        const [tx, ty] = c.trail[0];
        const d = dist(c.x, c.y, tx, ty);
        c.flip = tx < c.x;
        if (d <= budget) {
          c.x = tx;
          c.y = ty;
          budget -= d;
          c.trail.shift();
        } else {
          c.x += ((tx - c.x) / d) * budget;
          c.y += ((ty - c.y) / d) * budget;
          budget = 0;
        }
      }
      if (inPen(fd.meadow, c.x, c.y, 40)) {
        this.following = this.following.filter((o) => o !== c);
        f.cows += 1;
        c.tx = c.x;
        c.ty = c.y;
        c.wait = 2;
        this.grazing.push(c);
        play('good');
        this.note(this.ft.hints.cowIn ?? '');
        if (!this.count('herd', c.x, c.y - 60)) this.save();
      }
    });
    void last;

    // Methane: cows burp. Many cows inside a stable on soy: lots of it. A few on the grass: a little.
    this.nextPuff -= dt;
    const inside = this.cowsInside();
    if (this.nextPuff <= 0) {
      this.nextPuff = inside > 0 ? 1.4 / Math.max(1, inside) : 6 + Math.random() * 6;
      const [sx, sy] = fd.stable;
      if (inside > 0) this.methane.push({ x: sx - 60 + Math.random() * 120, y: sy - 130, age: 0, vx: 8 + Math.random() * 10, big: 1 });
      else if (this.grazing.length) {
        const c = this.grazing[Math.floor(Math.random() * this.grazing.length)];
        this.methane.push({ x: c.x + (c.flip ? -30 : 30), y: c.y - 50, age: 0, vx: 6, big: 0.6 });
      }
      if (inside > 0 && t - this.burpAt > 9 && dist(this.p.x, this.p.y, sx, sy) < 420) {
        this.burpAt = t;
        const lines = this.ft.lines.burp ?? ['Boerrrp!'];
        this.burpSay = lines[Math.floor(Math.random() * lines.length)];
      }
    }
    this.methane.forEach((m) => {
      m.age += dt;
      m.x += m.vx * dt;
      m.y -= 18 * dt;
    });
    this.methane = this.methane.filter((m) => m.age < 3.5);

    this.marketOn(dt);
    this.fieldGlow = (this.fieldGlow + dt) % 10;
  }

  // ---------- market ----------

  private marketOn(dt: number) {
    const k = this.jobOf('market');
    const open = this.reachedTask('market');
    const done = k >= 0 && isDoneFarm(this.def.jobs[k] as FarmJob, this.st.jobs[k]);
    if (open) {
      this.nextCustomer -= dt;
      const room = done ? 1 : 2;
      if (this.nextCustomer <= 0 && this.customers.filter((c) => c.state !== 'go').length < room) {
        this.nextCustomer = done ? 25 + Math.random() * 20 : 5;
        const seed = Math.floor(Math.random() * 100000);
        const kind = (['kid', 'adult', 'old', 'adult'] as const)[seed % 4];
        const names = this.t.world.chatter.names[kind];
        const [sx, sy] = this.fd.stall;
        const spot = this.customers.filter((c) => c.state !== 'go').length;
        this.customers.push({
          x: 1400, y: 1900, look: randomLook(seed, kind), name: names[seed % names.length],
          path: [[1400, 1760], [sx + 60 + spot * 70, sy + 90 + spot * 20]], state: 'come', deal: null, phase: 0, flip: false, happy: 0,
        });
      }
    }
    for (const c of this.customers) {
      const goal = c.path[0];
      if (!goal) {
        if (c.state === 'come') c.state = 'wait';
        continue;
      }
      const d = dist(c.x, c.y, goal[0], goal[1]);
      const step = 95 * dt;
      c.flip = goal[0] < c.x;
      if (d <= step) {
        c.x = goal[0];
        c.y = goal[1];
        c.path.shift();
      } else {
        c.x += ((goal[0] - c.x) / d) * step;
        c.y += ((goal[1] - c.y) / d) * step;
      }
      c.phase += dt * 9;
    }
    this.customers = this.customers.filter((c) => !(c.state === 'go' && !c.path.length));
  }

  /** The customer the market screen is about, with what they want. */
  marketDeal(): Deal | null {
    return this.serving?.deal ?? null;
  }

  /** The market screen closed: `paid` when the sum was right. */
  marketDone(paid: boolean) {
    const c = this.serving;
    this.serving = null;
    if (!c || !paid || !c.deal) return;
    for (const it of c.deal.items) if (this.f.stock[it.art]) this.f.stock[it.art] = Math.max(0, this.f.stock[it.art] - it.n);
    this.f.served += 1;
    c.state = 'go';
    c.happy = this.time;
    c.path = [[1400, 1760], [1400, 1960]];
    // The next one steps up.
    this.customers.filter((o) => o.state !== 'go').forEach((o, k) => o.path.push([this.fd.stall[0] + 60 + k * 70, this.fd.stall[1] + 90 + k * 20]));
    const [sx, sy] = this.fd.stall;
    if (!this.count('market', sx, sy - 120)) {
      this.cheer(sx, sy - 100);
      this.earn(1, sx, sy - 120);
      this.save();
    }
  }

  /** Makes up what a customer wants, harder the more customers you helped. */
  private makeDeal(c: Customer): Deal {
    const served = this.f.served;
    const level = served < 2 ? 1 : served < 4 ? 2 : served < 5 ? 3 : 4 + (served % 2);
    // What there is: your own harvest first, and always eggs, milk and cheese.
    const grown = Object.entries(this.f.stock).filter(([art, n]) => n > 0 && PRICES[art]).map(([art]) => art);
    const pool = [...new Set([...grown, ...BASICS])];
    const pick = (cheap: number) => {
      const ok = pool.filter((art) => PRICES[art] <= cheap);
      const own = ok.filter((a) => grown.includes(a));
      const from = own.length && Math.random() < 0.7 ? own : ok;
      return from[Math.floor(Math.random() * from.length)];
    };
    const items: Deal['items'] = [];
    const add = (art: string, n: number) => items.push({ art, n, price: PRICES[art] });
    const max = level === 1 ? 6 : level === 2 ? 10 : level === 3 ? 18 : level === 4 ? 9 : 17;
    if (level === 1) {
      const art = pick(2);
      add(art, 2 + Math.floor(Math.random() * 2));
    } else {
      const kinds = level >= 3 ? 2 + Math.floor(Math.random() * 2) : 2;
      for (let k = 0; k < kinds && items.length < kinds; k++) {
        const art = pick(4);
        if (items.some((it) => it.art === art)) continue;
        add(art, 1 + Math.floor(Math.random() * (level >= 3 ? 3 : 2)));
      }
      if (items.length < 2) add(items[0]?.art === 'ei' ? 'melk' : 'ei', 1);
    }
    // Not more than the level can count to.
    let total = items.reduce((s, it) => s + it.n * it.price, 0);
    while (total > max) {
      const big = items.reduce((a, b) => (a.n * a.price >= b.n * b.price ? a : b));
      if (big.n > 1) big.n -= 1;
      else items.splice(items.indexOf(big), 1);
      total = items.reduce((s, it) => s + it.n * it.price, 0);
    }
    const pays = level >= 4 ? (total < 10 ? 10 : 20) : undefined;
    const coins = level === 1 ? [1, 2] : level === 2 ? [1, 2, 5] : [1, 2, 5, 10];
    return { name: c.name, look: c.look, items, pays, coins, level };
  }

  // ---------- the tractor ----------

  private park() {
    if (!this.driving) return;
    this.driving = false;
    this.f.tractor = [this.p.x, this.p.y];
    this.p.x += this.p.flip ? 64 : -64;
    if (!this.walkable(this.p.x, this.p.y)) this.p.x = this.f.tractor[0];
    this.p.y += 10;
    this.hopAt = this.time;
    play('flip');
    this.save();
  }

  protected override riding(): string | null {
    return this.driving ? 'tractor' : super.riding();
  }

  protected override speed(): number {
    return super.speed() * (this.driving ? 1.6 : 1);
  }

  protected override inertia(): number {
    return this.driving ? 3.2 : super.inertia();
  }

  protected override beforeAction(a: Inter) {
    const op = a.kind === 'isle' ? a.isle?.op : undefined;
    if (this.driving && (!op || !SEATED.has(op))) this.park();
    if (!this.driving) super.beforeAction(a);
  }

  /** The player on the tractor: the kid on the seat, the tractor over the legs. */
  protected override drawRider(x: number, gy: number, held?: () => void) {
    if (!this.driving) return super.drawRider(x, gy, held);
    this.drawTractor(x, gy, Math.cos(this.heading) < 0, true, held);
  }

  private drawTractor(x: number, gy: number, flip: boolean, driver: boolean, held?: () => void) {
    const ctx = this.ctx;
    const H = 92;
    const bump = driver && this.p.moving ? Math.sin(this.rideDist * 0.12) * 1.5 : 0;
    if (driver && this.f.beds.some((b) => b.soil === 0)) this.drawPlough(x, gy, flip);
    ctx.save();
    ctx.translate(x, gy);
    this.sprite('trekker', 0, bump * 0.4, H, { flip });
    if (driver) {
      // Sitting in the seat above the big back wheel (the left of the picture when it drives to the right),
      // in front of the backrest: the doll's riding pose has its hips 16 above its own (0, 0). The legs are
      // still (no pedals on a tractor).
      const sx = (flip ? 1 : -1) * SEAT[0];
      drawPerson(ctx, sx, SEAT[1] + 16 + bump, this.look, { facing: 'side', flip, phase: 1.2, moving: false, time: this.time, ride: true }, held);
      // The tractor once more, but only below the seat: the fender and the bonnet go over the legs,
      // so the driver sits down in it instead of dangling over the wheel.
      ctx.save();
      ctx.beginPath();
      ctx.rect(-H, SEAT[1] + 5 + bump, H * 2, H);
      ctx.clip();
      this.sprite('trekker', 0, bump * 0.4, H, { flip, shadow: false });
      ctx.restore();
    }
    ctx.restore();
    if (driver && this.p.moving && Math.random() < 0.08) {
      // A little cloud of dust behind the wheels.
      this.burst(x + (flip ? 40 : -40), gy - 6, 2, '#c9a76e');
    }
  }

  // ---------- talking ----------

  protected override talk(id: string, a: Inter) {
    const task = this.task();
    const j = this.active();
    const lines = this.ft.lines;
    if (id === 'bram' && task === 'plough' && !this.f.key) {
      play('tap');
      this.say('bram', lines.key ?? [], () => {
        this.f.key = true;
        play('good');
        this.flights.push({ t0: this.time, dur: 0.45, from: { x: a.x, y: a.y - 34 }, to: () => this.hands(), item: { kind: 'tool', art: 'sleutel' } });
        this.save();
      });
      return;
    }
    if (id === 'bram' && task === 'herd' && !this.st.tools.includes(j)) {
      play('tap');
      this.say('bram', lines.clover ?? [], () => {
        this.st.tools.push(j);
        play('good');
        this.flights.push({ t0: this.time, dur: 0.45, from: { x: a.x, y: a.y - 34 }, to: () => this.hands(), item: { kind: 'tool', art: 'emmer-klaver' } });
        this.catching = this.time + 0.45;
        this.save();
      });
      return;
    }
    super.talk(id, a);
  }

  protected override idleTool(): Held | null {
    const j = this.active();
    if (this.task() === 'herd' && this.st.tools.includes(j)) return { kind: 'tool', art: 'emmer-klaver' };
    return super.idleTool();
  }

  // ---------- what can be done ----------

  protected override offers(offer: Offer) {
    super.offers(offer);
    const f = this.f;
    const fd = this.fd;
    const L = this.ft.labels;
    const hold = this.holding();
    const busy = this.s.carry !== null;
    const isle = (x: number, y: number, range: number, op: string, label: string, art: string, tall: number, extra: { i?: number; id?: string; done?: number; of?: number } = {}) =>
      offer('isle', x, y, range, { isle: { op, job: this.active(), label, art, tall, ...extra } });

    // The tractor: get on once you have the key, get off anywhere.
    if (this.driving) offer('isle', this.p.x, this.p.y, 1, { isle: { op: 'park', job: this.active(), label: L.park, art: 'trekker', tall: 96 } });
    else if (f.key) isle(f.tractor[0], f.tractor[1], 70, 'drive', L.drive, 'trekker', 92);

    // Eggs in the coop.
    if (!busy) f.eggs.forEach(([x, y], i) => isle(x, y, 44, 'egg', L.egg, 'ei', 26, { i }));
    // Shoo a bird off the seeds.
    this.birds.forEach((k, i) => k.flee < 0 && isle(fd.beds[k.bed][0], fd.beds[k.bed][1], 64, 'shoo', L.shoo, 'g-bird', 50, { i }));

    // Sowing and watering: from the sowing job on, always.
    if (this.reachedTask('sow')) {
      if (!busy) fd.crops.forEach((crop, k) => {
        const [x, y] = this.packetAt(k);
        isle(x, y, 24, 'packet', fmt(L.packet, { crop: this.ft.crops[crop] }), CROPS[crop].item, 40, { id: crop });
      });
      if (hold?.startsWith('packet-')) {
        f.beds.forEach((b, i) => b.soil > 0 && !b.crop && isle(fd.beds[i][0], fd.beds[i][1], 70, 'sow', L.sow, 'seeds', 30, { i }));
      }
      const can = hold?.startsWith('can-') ? Number(hold.split('-')[1]) : 0;
      if (!busy || (hold?.startsWith('can-') && can < CAN)) fd.barrels.forEach(([x, y], i) => isle(x, y, 60, 'fill', L.fill, 'watering-can', 70, { i }));
      if (can > 0) f.beds.forEach((b, i) => b.crop && b.grow < 1 && (b.water < 0.6 || !b.counted) && isle(fd.beds[i][0], fd.beds[i][1], 70, 'water', L.water, 'watering-can', 40, { i, done: CAN - can, of: CAN }));
    }

    // Compost.
    if (this.reachedTask('compost')) {
      const [hx, hy] = fd.heap;
      const [kx, ky] = this.kitchenDoor();
      const [sx, sy] = this.stableDoor();
      if (f.heap < LOADS) {
        if (!busy) {
          isle(kx, ky, 56, 'peels', L.peels, 'schillen', 60);
          isle(sx, sy, 70, 'manure', L.manure, 'mest', 60);
        }
        if (hold === 'peels' || hold === 'manure') isle(hx, hy, 80, 'heap', L.heap, hold === 'peels' ? 'schillen' : 'mest', 100, { done: f.heap, of: LOADS });
      } else if (f.heap < LOADS + TURNS) {
        if (!busy) isle(hx, hy, 80, 'turn', L.turn, 'shovel', 100, { done: f.heap - LOADS, of: TURNS });
      } else {
        if (!busy) isle(hx, hy, 80, 'scoop', L.scoop, 'compost', 100);
        if (hold === 'compost') f.beds.forEach((b, i) => b.soil === 1 && isle(fd.beds[i][0], fd.beds[i][1], 70, 'spread', L.spread, 'compost', 30, { i }));
      }
    }

    // Aphids: the ladybugs, or the poison (which you are told not to use).
    if (this.reachedTask('pests') && f.beds.some((b) => b.bugs)) {
      const [bx, by] = fd.bugs;
      if (!busy) isle(bx, by, 60, 'ladybugs', L.ladybugs, 'lieveheersbeestjes', 80);
      if (!busy) isle(fd.poison[0], fd.poison[1], 50, 'poison', L.poison, 'gifspuit', 50);
      if (hold === 'ladybugs') f.beds.forEach((b, i) => b.bugs && isle(fd.beds[i][0], fd.beds[i][1], 70, 'free', L.free, 'lieveheersbeestjes', 40, { i }));
    }

    // Harvest, the mill, the kitchen, the crates.
    if (this.reachedTask('harvest')) {
      if (!busy) f.beds.forEach((b, i) => this.ripe(b) && isle(fd.beds[i][0], fd.beds[i][1], 70, 'pick', L.pick, CROPS[b.crop!].item, CROPS[b.crop!].h, { i }));
      const [mx, my] = fd.mill;
      if (hold === 'crop-schoof') isle(mx + 30, my, 90, 'mill', L.mill, 'schoof', 200);
      if (!busy && f.flour > 0) isle(mx + 30, my, 90, 'flour', L.flour, 'meel', 200);
      const [kx, ky] = this.kitchenDoor();
      if (hold === 'flour') isle(kx, ky, 60, 'bake', L.bake, 'meel', 80);
      if (!busy && f.bread > 0) isle(kx, ky, 60, 'bread', L.bread, 'brood', 80);
    }
    const sellable = hold === 'egg' || hold === 'bread' || (hold?.startsWith('crop-') && hold !== 'crop-schoof');
    if (sellable) {
      const [cx, cy] = fd.crates;
      isle(cx, cy, 80, 'crate', L.crate, this.s.carry?.kind === 'thing' ? this.s.carry.art : 'kist', 70);
    }

    // The cows.
    if (this.task() === 'herd' && this.st.tools.includes(this.active()) && this.cowsInside() > 0 && this.following.length < 2) {
      const [sx, sy] = this.stableDoor();
      if (!busy) isle(sx, sy, 80, 'call', L.call, 'koe', 120);
    }

    // The market stall.
    if (this.reachedTask('market')) {
      const waiting = this.customers.find((c) => c.state === 'wait');
      const [sx, sy] = fd.stall;
      if (waiting && !busy) isle(sx, sy, 90, 'serve', L.serve, faceOf(waiting.look), 150);
    }
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    const f = this.f;
    const fd = this.fd;
    const H = this.ft.hints;
    const s = this.s;
    switch (act.op) {
      case 'drive': {
        if (s.carry && this.holding() === null) return this.hint(this.handsFull());
        this.driving = true;
        this.p.x = f.tractor[0];
        this.p.y = f.tractor[1];
        this.p.facing = 'side';
        this.hopAt = this.time;
        play('good');
        if (this.task() === 'plough') this.note(H.plough ?? '');
        return;
      }
      case 'park':
        return this.park();
      case 'egg': {
        const [x, y] = f.eggs[act.i!];
        f.eggs.splice(act.i!, 1);
        this.take('egg', 'ei', x, y - 8);
        return;
      }
      case 'shoo': {
        const k = this.birds[act.i!];
        if (k) k.flee = this.time;
        play('flip');
        this.note(H.shoo ?? '');
        return;
      }
      case 'packet': {
        const crop = act.id!;
        const [x, y] = this.packetAt(fd.crops.indexOf(crop));
        this.take(`packet-${crop}`, CROPS[crop].item, x, y - 10);
        this.note(fmt(H.packet ?? '', { crop: this.ft.crops[crop] }));
        return;
      }
      case 'sow': {
        const crop = this.holding()!.slice('packet-'.length);
        const b = f.beds[act.i!];
        const [x, y] = fd.beds[act.i!];
        this.face(x, y);
        s.carry = null;
        Object.assign(b, { crop, grow: 0, bugs: false, counted: false });
        play('good');
        this.act('dig', 0.5, { kind: 'tool', art: 'seeds' });
        this.burst(x, y - 6, 8, '#8a5a34');
        this.note(H.sown ?? '');
        this.save();
        return;
      }
      case 'fill': {
        const [x, y] = fd.barrels[act.i!];
        const item = { kind: 'thing' as const, art: 'watering-can', tag: tagOf(`can-${CAN}`) };
        s.carry = item;
        this.face(x, y);
        play('flip');
        this.act('dip', 0.7, item, () => play('good'));
        this.burst(x, y - 40, 10, '#3aa0e6');
        return;
      }
      case 'water': {
        const b = f.beds[act.i!];
        const [x, y] = fd.beds[act.i!];
        const left = Number(this.holding()!.split('-')[1]) - 1;
        const item = s.carry!;
        this.face(x, y);
        play('tap');
        s.carry = null;
        this.act('pour', 0.9, item, () => {
          b.water = 1;
          this.burst(x, y - 10, 10, '#3aa0e6');
          if (left > 0) s.carry = { kind: 'thing', art: 'watering-can', tag: tagOf(`can-${left}`) };
          if (!b.counted && b.crop) {
            b.counted = true;
            if (this.count('sow', x, y - 40)) return;
          }
          play('good');
          this.save();
        });
        return;
      }
      case 'peels': {
        const [x, y] = this.kitchenDoor();
        this.take('peels', 'schillen', x, y - 30);
        return;
      }
      case 'manure': {
        const [x, y] = this.stableDoor();
        this.take('manure', 'mest', x, y - 30);
        this.note(H.manure ?? '');
        return;
      }
      case 'heap': {
        const [x, y] = fd.heap;
        this.give('heap', x, y - 50, () => {
          f.heap += 1;
          play('good');
          this.burst(x, y - 50, 8, '#6b4a2a');
          if (f.heap >= LOADS) this.note(H.full ?? '');
          this.save();
        });
        return;
      }
      case 'turn': {
        const [x, y] = fd.heap;
        f.heap += 1;
        this.face(x, y);
        this.act('dig', 0.42, { kind: 'tool', art: 'shovel' });
        this.burst(x, y - 30, 8, '#4a3220');
        play('tap');
        if (f.heap >= LOADS + TURNS) {
          play('good');
          this.say('bo', this.ft.lines.compostReady ?? []);
        }
        this.save();
        return;
      }
      case 'scoop': {
        const [x, y] = fd.heap;
        const item = { kind: 'thing' as const, art: 'compost', tag: tagOf('compost') };
        s.carry = item;
        this.face(x, y);
        this.act('dip', 0.6, item, () => play('good'));
        return;
      }
      case 'spread': {
        const b = f.beds[act.i!];
        const [x, y] = fd.beds[act.i!];
        this.face(x, y);
        this.give(`bed:${act.i}`, x, y - 10, () => {
          b.soil = 2;
          this.burst(x, y - 6, 12, '#3b2a1a');
          if (!this.count('compost', x, y - 40)) {
            play('good');
            this.save();
          }
        });
        return;
      }
      case 'ladybugs': {
        const [x, y] = fd.bugs;
        this.take('ladybugs', 'lieveheersbeestjes', x, y - 40);
        return;
      }
      case 'poison': {
        play('bad');
        this.face(fd.poison[0], fd.poison[1]);
        this.say('bo', this.ft.lines.poison ?? []);
        return;
      }
      case 'free': {
        const b = f.beds[act.i!];
        const [x, y] = fd.beds[act.i!];
        this.face(x, y);
        this.give(`bed:${act.i}`, x, y - 20, () => {
          b.bugs = false;
          this.burst(x, y - 30, 12, '#e8473b');
          if (!this.count('pests', x, y - 50)) {
            play('good');
            this.save();
          }
        });
        return;
      }
      case 'pick': {
        const b = f.beds[act.i!];
        const [x, y] = fd.beds[act.i!];
        const crop = CROPS[b.crop!];
        Object.assign(b, { crop: null, grow: 0, bugs: false, counted: false });
        this.take(`crop-${crop.item}`, crop.item, x, y - 20);
        this.burst(x, y - 10, 8, '#8a5a34');
        if (crop.item === 'schoof') this.note(H.wheat ?? '');
        this.save();
        return;
      }
      case 'mill': {
        const [x, y] = fd.mill;
        this.give('mill', x + 30, y - 30, () => {
          this.grinding = this.time;
          play('good');
          this.note(H.grinding ?? '');
          this.count('harvest', x, y - 200);
        });
        return;
      }
      case 'flour': {
        const [x, y] = fd.mill;
        f.flour -= 1;
        this.take('flour', 'meel', x + 30, y - 20);
        this.note(H.flour ?? '');
        return;
      }
      case 'bake': {
        const [x, y] = this.kitchenDoor();
        this.give('kitchen', x, y - 40, () => {
          this.baking = this.time;
          play('good');
          this.note(H.baking ?? '');
        });
        return;
      }
      case 'bread': {
        const [x, y] = this.kitchenDoor();
        f.bread -= 1;
        this.take('bread', 'brood', x, y - 30);
        return;
      }
      case 'crate': {
        const [x, y] = fd.crates;
        const art = s.carry?.kind === 'thing' ? s.carry.art : '';
        const hold = this.holding();
        this.give('crate', x, y - 40, () => {
          f.stock[art] = (f.stock[art] ?? 0) + 1;
          play('good');
          if (hold?.startsWith('crop-') && this.count('harvest', x, y - 70)) return;
          this.earn(1, x, y - 70);
          this.save();
        });
        return;
      }
      case 'call': {
        const [x, y] = this.stableDoor();
        const cow: Cow = { x, y: y + 10, tx: x, ty: y, wait: 0, flip: false, peck: 0, trail: [] };
        this.following.push(cow);
        play('good');
        this.hopAt = this.time;
        this.note(this.following.length > 1 ? H.twoCows ?? '' : H.follow ?? '');
        return;
      }
      case 'serve': {
        const c = this.customers.find((o) => o.state === 'wait');
        if (!c) return;
        if (!c.deal) c.deal = this.makeDeal(c);
        this.serving = c;
        this.face(c.x, c.y);
        play('tap');
        this.onPlace('market');
        return;
      }
    }
    super.isleAct(a);
  }

  // ---------- where to go ----------

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    const task = this.task();
    if (!task || this.s.carry?.kind === 'seed') return super.target();
    const f = this.f;
    const fd = this.fd;
    const hold = this.holding();
    const at = (p: [number, number] | null | undefined, h: number) => (p ? { x: p[0], y: p[1], h } : null);
    const bed = (test: (b: Bed) => boolean, h = 50) => {
      const p = this.nearestOf(this.bedsWhere(test));
      return p && { x: p.x, y: p.y, h };
    };
    const npc = (id: string) => {
      const n = this.def.npcs.find((o) => o.id === id)!;
      return { x: n.x, y: n.y, h: 84 };
    };
    // Things you carry go somewhere first, whatever the job.
    if (hold?.startsWith('packet-')) return bed((b) => b.soil > 0 && !b.crop);
    if (hold?.startsWith('can-')) return bed((b) => b.crop !== null && b.grow < 1 && b.water < 0.6 && !b.counted) ?? bed((b) => b.crop !== null && b.grow < 1 && b.water < 0.6);
    if (hold === 'peels' || hold === 'manure') return at(fd.heap, 110);
    if (hold === 'compost') return bed((b) => b.soil === 1 && b.crop !== null) ?? bed((b) => b.soil === 1);
    if (hold === 'ladybugs') return bed((b) => b.bugs, 60);
    if (hold === 'crop-schoof') return at([fd.mill[0] + 30, fd.mill[1]], 230);
    if (hold === 'flour') return at(this.kitchenDoor(), 90);
    if (hold === 'egg' || hold === 'bread' || hold?.startsWith('crop-')) return at(fd.crates, 80);

    switch (task) {
      case 'plough':
        if (!f.key) return npc('bram');
        if (!this.driving) return at(f.tractor, 96);
        return bed((b) => b.soil === 0, 30);
      case 'sow': {
        const thirsty = this.bedsWhere((b) => b.crop !== null && !b.counted);
        if (thirsty.length) {
          const barrel = this.nearestOf(fd.barrels.map(([x, y]) => ({ x, y })));
          return barrel && { x: barrel.x, y: barrel.y, h: 80 };
        }
        const [x, y] = fd.seeds;
        return { x, y: y + 60, h: 110, wide: true };
      }
      case 'compost':
        if (f.heap < LOADS) return f.heap % 2 === 0 ? at(this.kitchenDoor(), 90) : at(this.stableDoor(), 130);
        return at(fd.heap, 110);
      case 'pests':
        return at(fd.bugs, 90);
      case 'harvest': {
        if (f.flour > 0) return at([fd.mill[0] + 30, fd.mill[1]], 230);
        if (f.bread > 0) return at(this.kitchenDoor(), 90);
        const ripe = bed((b) => this.ripe(b), 70);
        if (ripe) return ripe;
        const dry = bed((b) => b.crop !== null && b.water < 0.05);
        if (dry) {
          const barrel = this.nearestOf(fd.barrels.map(([x, y]) => ({ x, y })));
          return barrel && { x: barrel.x, y: barrel.y, h: 80 };
        }
        if (!f.beds.some((b) => b.crop)) {
          const [x, y] = fd.seeds;
          return { x, y: y + 60, h: 110, wide: true };
        }
        return null;
      }
      case 'herd':
        if (!this.st.tools.includes(this.active())) return npc('bram');
        if (this.following.length) {
          const gate = fd.meadow.gate!;
          return dist(this.p.x, this.p.y, gate[0], gate[1]) < 80 || inPen(fd.meadow, this.p.x, this.p.y)
            ? { x: fd.meadow.x + fd.meadow.w / 2, y: fd.meadow.y + fd.meadow.h / 2, h: 60 }
            : { x: gate[0], y: gate[1], h: 70 };
        }
        return at(this.stableDoor(), 150);
      case 'market':
        return this.customers.some((c) => c.state === 'wait') ? at(fd.stall, 160) : null;
    }
  }

  // ---------- the checklist ----------

  protected override job(): ReturnType<IsleEngine['job']> {
    const base = super.job();
    const task = this.task();
    if (!task) return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const f = this.f;
    const hold = this.holding();
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    let steps: Hud['steps'] = [];
    switch (task) {
      case 'plough':
        steps = [step(0, f.key), step(1, this.driving), step(2, false)];
        break;
      case 'sow': {
        const sown = hold?.startsWith('can-') || f.beds.some((b) => b.crop && !b.counted);
        steps = [step(0, !!hold?.startsWith('packet-') || !!sown), step(1, !!sown), step(2, !!hold?.startsWith('can-')), step(3, false)];
        break;
      }
      case 'compost':
        steps = [step(0, f.heap >= LOADS, { n: Math.min(f.heap, LOADS), of: LOADS }), step(1, f.heap >= LOADS + TURNS), step(2, hold === 'compost'), step(3, false)];
        break;
      case 'pests':
        steps = [step(0, hold === 'ladybugs'), step(1, false)];
        break;
      case 'harvest':
        steps = [step(0, !!hold?.startsWith('crop-')), step(1, false)];
        if (f.beds.some((b) => b.crop === 'tarwe') || hold === 'crop-schoof' || f.flour > 0) steps.push(step(2, false));
        break;
      case 'herd':
        steps = [step(0, this.st.tools.includes(this.active())), step(1, this.following.length > 0), step(2, false)];
        break;
      case 'market':
        steps = [step(0, false)];
        break;
    }
    return { ...base, steps };
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to === 'points') return;
    const f = fresh(this.fd);
    const past = (task: FarmTask) => to > this.jobOf(task);
    const at = (task: FarmTask) => to >= this.jobOf(task);
    const crops = this.fd.crops;
    if (past('plough')) {
      f.key = true;
      f.beds.slice(0, 8).forEach((b) => (b.soil = 1));
    }
    if (past('sow')) f.beds.slice(0, 8).forEach((b, i) => Object.assign(b, { crop: crops[i % crops.length], grow: 0.3, water: 1, counted: true }));
    if (past('compost')) {
      f.heap = LOADS + TURNS;
      f.beds.slice(0, 4).forEach((b) => (b.soil = 2));
    }
    if (past('pests')) f.pests = true;
    if (at('harvest')) f.beds.forEach((b) => b.crop && (b.grow = 1));
    if (past('harvest')) {
      f.beds.forEach((b) => Object.assign(b, { crop: null, grow: 0 }));
      f.stock = { carrot: 2, sla: 1, tomaat: 2, aardappel: 1, bonen: 1, brood: 1 };
    }
    if (past('herd')) f.cows = this.fd.cows;
    this.driving = false;
    this.following = [];
    this.birds = [];
    this.customers = [];
    this.serving = null;
    this.f = f;
    this.st.farm = f;
    this.placeCows();
    this.save();
  }

  // ---------- bumping into things ----------

  private fences(): { pen: Pen; posts: [number, number][] }[] {
    return [this.fd.meadow, this.fd.coop, this.fd.sty].map((pen) => {
      const posts: [number, number][] = [];
      const gate = pen.gate;
      const edge = (ax: number, ay: number, bx: number, by: number) => {
        const len = Math.hypot(bx - ax, by - ay);
        const n = Math.max(1, Math.round(len / 34));
        for (let k = 0; k < n; k++) {
          const x = ax + ((bx - ax) * k) / n;
          const y = ay + ((by - ay) * k) / n;
          if (gate && dist(x, y, gate[0], gate[1]) < 44) continue;
          posts.push([x, y]);
        }
      };
      const { x, y, w, h } = pen;
      edge(x, y, x + w, y);
      edge(x + w, y, x + w, y + h);
      edge(x + w, y + h, x, y + h);
      edge(x, y + h, x, y);
      return { pen, posts };
    });
  }

  protected override solids(): Circle[] {
    const list = super.solids();
    const fd = this.fd;
    for (const { posts } of this.fences()) for (const [x, y] of posts) list.push({ x, y, r: 16 });
    const [sx, sy] = fd.stable;
    list.push({ x: sx - 70, y: sy - 40, r: 50 }, { x: sx + 70, y: sy - 40, r: 50 });
    list.push({ x: fd.mill[0], y: fd.mill[1] - 30, r: 52 });
    list.push({ x: fd.heap[0], y: fd.heap[1] - 20, r: 36 });
    fd.barrels.forEach(([x, y]) => list.push({ x, y: y - 8, r: 18 }));
    list.push({ x: fd.seeds[0], y: fd.seeds[1] - 20, r: 40 });
    list.push({ x: fd.stall[0], y: fd.stall[1] - 20, r: 60 });
    list.push({ x: fd.crates[0], y: fd.crates[1] - 10, r: 34 });
    const [cx, cy] = [fd.coop.x + 70, fd.coop.y + 60];
    list.push({ x: cx, y: cy - 10, r: 40 });
    fd.orchard.forEach(([x, y]) => list.push({ x, y: y - 6, r: 16 }));
    list.push({ x: fd.bugs[0], y: fd.bugs[1] - 6, r: 16 });
    if (!this.lorryGone()) list.push({ x: fd.lorry[0], y: fd.lorry[1] - 30, r: 70 }, { x: fd.lorry[0] - 80, y: fd.lorry[1] - 30, r: 50 }, { x: fd.lorry[0] + 80, y: fd.lorry[1] - 30, r: 50 });
    if (!this.driving) list.push({ x: this.f.tractor[0], y: this.f.tractor[1] - 10, r: 34 });
    this.grazing.forEach((c) => list.push({ x: c.x, y: c.y - 6, r: 24 }));
    return list;
  }

  protected override blocked(): [number, number, number][] {
    const list = super.blocked();
    const fd = this.fd;
    fd.beds.forEach(([x, y]) => list.push([x, y, 80]));
    for (const pen of [fd.meadow, fd.coop, fd.sty]) list.push([pen.x + pen.w / 2, pen.y + pen.h / 2, Math.max(pen.w, pen.h) / 2 + 30]);
    for (const p of [fd.stable, fd.mill, fd.heap, fd.seeds, fd.stall, fd.crates, fd.lorry, fd.bugs, fd.poison, ...fd.barrels, ...fd.orchard]) list.push([p[0], p[1], 90]);
    return list;
  }

  private lorryGone(): boolean {
    const k = this.jobOf('market');
    return k >= 0 && isDoneFarm(this.def.jobs[k] as FarmJob, this.st.jobs[k]);
  }

  /** Things to poke at on the farm. */
  protected override scenery(poke: (p: Poke, range?: number) => void) {
    super.scenery(poke);
    const fd = this.fd;
    const look = (key: string, x: number, y: number, tall: number, art: string, range = 60, how: Poke['how'] = 'bounce') =>
      poke({ key, x, y, tall, art, say: art, verb: 'look', how, colour: '#ffffff' }, range);
    look('mill', fd.mill[0], fd.mill[1], 260, 'molen', 90);
    look('stable', fd.stable[0], fd.stable[1], 170, this.cowsInside() > 0 ? 'stal-vol' : 'stal', 110);
    look('heap', fd.heap[0], fd.heap[1], 100, 'composthoop', 70);
    look('coop', fd.coop.x + 70, fd.coop.y + 60, 110, 'kippenhok', 70);
    look('stall', fd.stall[0], fd.stall[1], 150, 'marktkraam', 80);
    fd.orchard.forEach(([x, y], i) => poke({ key: `orchard:${i}`, x, y, tall: 140, art: 'tree', say: 'tree', verb: 'shake', how: 'shake', colour: '#5cc46a' }, 50));
    if (!this.lorryGone()) look('lorry', fd.lorry[0], fd.lorry[1], 150, 'vrachtwagen', 110);
    if (!this.driving && !this.f.key) look('tractor', this.f.tractor[0], this.f.tractor[1], 92, 'trekker', 60);
    if (this.cowsInside() > 0) look('soja', fd.stable[0] + 150, fd.stable[1] + 30, 70, 'soja', 50);
  }

  // ---------- drawing ----------

  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    const ctx = this.ctx;
    const fd = this.fd;
    const task = this.task();
    const hold = this.holding();
    this.drawField(inView);
    this.f.beds.forEach((b, i) => {
      const [x, y] = fd.beds[i];
      if (!inView(x, y, 100)) return;
      // Hard and cracked, ploughed (dark, with furrows), or rich with compost (darker still). Wet earth shines.
      const base = b.soil === 0 ? '#c2a77a' : b.soil === 1 ? '#8a5f3c' : '#5e3f27';
      ctx.save();
      ctx.fillStyle = mix(base, '#3e2a1a', b.soil > 0 ? b.water * 0.35 : 0);
      ctx.strokeStyle = b.soil === 0 ? '#a88d62' : '#4a3220';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x - BED.w / 2, y - BED.h / 2, BED.w, BED.h, 18);
      ctx.fill();
      ctx.stroke();
      ctx.clip();
      if (b.soil === 0) {
        // Cracks in the dry ground.
        ctx.strokeStyle = 'rgba(120,90,50,.55)';
        ctx.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
          const cx = x - 40 + k * 27 + ((i * 13) % 9);
          ctx.beginPath();
          ctx.moveTo(cx, y - 24);
          ctx.lineTo(cx + 7, y - 6);
          ctx.lineTo(cx - 4, y + 8);
          ctx.lineTo(cx + 5, y + 24);
          ctx.stroke();
        }
      } else {
        // Furrows along the bed.
        ctx.strokeStyle = 'rgba(40,25,12,.35)';
        ctx.lineWidth = 3;
        for (const dy of [-18, 0, 18]) {
          ctx.beginPath();
          ctx.moveTo(x - BED.w / 2 + 8, y + dy);
          ctx.lineTo(x + BED.w / 2 - 8, y + dy);
          ctx.stroke();
        }
        if (b.water > 0.3) {
          ctx.fillStyle = `rgba(160,210,255,${(b.water - 0.3) * 0.25})`;
          ctx.fillRect(x - BED.w / 2, y - BED.h / 2, BED.w, BED.h);
        }
      }
      ctx.restore();
      // Rings on the beds you can do something with now.
      const glow =
        (task === 'plough' && b.soil === 0) ||
        (hold?.startsWith('packet-') && b.soil > 0 && !b.crop) ||
        (hold === 'compost' && b.soil === 1) ||
        (hold?.startsWith('can-') && b.crop && b.grow < 1 && b.water < 0.6);
      if (glow) {
        ctx.strokeStyle = `rgba(255,255,255,${0.45 + pulse * 0.4})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(x - BED.w / 2 - 6 - pulse * 3, y - BED.h / 2 - 6 - pulse * 2, BED.w + 12 + pulse * 6, BED.h + 12 + pulse * 4, 22);
        ctx.stroke();
      }
    });
    // Mud in the sty, water in the meadow trough.
    void INK;
  }

  /** The whole field: one big plot of earth with a wooden edge, so you see at once where the farmland is. */
  private drawField(inView: (x: number, y: number, pad?: number) => boolean) {
    const ctx = this.ctx;
    const xs = this.fd.beds.map(([x]) => x);
    const ys = this.fd.beds.map(([, y]) => y);
    const x0 = Math.min(...xs) - BED.w / 2 - 34;
    const x1 = Math.max(...xs) + BED.w / 2 + 34;
    const y0 = Math.min(...ys) - BED.h / 2 - 34;
    const y1 = Math.max(...ys) + BED.h / 2 + 30;
    if (!inView((x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0, y1 - y0))) return;
    const h = Math.min(1, this.shown / 100);
    ctx.save();
    // The earth between the beds: dusty when the island is dry, darker and richer once it is healthy.
    ctx.fillStyle = mix('#b48c5c', '#9a6e44', h);
    ctx.strokeStyle = '#6e4a2a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 30);
    ctx.fill();
    ctx.stroke();
    // A low wooden edge: planks along the top and the sides, with posts at the corners.
    ctx.strokeStyle = '#8a5a34';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.roundRect(x0 + 6, y0 + 6, x1 - x0 - 12, y1 - y0 - 12, 26);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,230,180,.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x0 + 6, y0 + 4, x1 - x0 - 12, y1 - y0 - 12, 26);
    ctx.stroke();
    ctx.restore();
  }

  /** The plough behind the tractor: a frame with three curved blades in the earth. */
  private drawPlough(x: number, gy: number, flip: boolean) {
    const ctx = this.ctx;
    const d = flip ? 1 : -1;
    ctx.save();
    ctx.translate(x, gy);
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // The bar from the back of the tractor.
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(d * 38, -22);
    ctx.lineTo(d * 62, -14);
    ctx.lineTo(d * 98, -14);
    ctx.stroke();
    ctx.strokeStyle = '#8f99a6';
    ctx.lineWidth = 4;
    ctx.stroke();
    for (const k of [0, 1, 2]) {
      const bx = d * (66 + k * 15);
      ctx.fillStyle = '#c2cad4';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(bx, -14);
      ctx.quadraticCurveTo(bx + d * 10, -6, bx + d * 4, 2);
      ctx.lineTo(bx - d * 6, 0);
      ctx.quadraticCurveTo(bx - d * 2, -8, bx, -14);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    const ctx = this.ctx;
    const fd = this.fd;
    const f = this.f;
    const t = this.time;
    const hold = this.holding();

    // Crops in the beds: seeds, a sprout, a young plant, the ripe plant.
    f.beds.forEach((b, i) => {
      if (!b.crop) return;
      const crop = CROPS[b.crop];
      const thirsty = b.water <= 0.02 && b.grow < 1;
      this.bedPlants(i).forEach(([x, y], k) => {
        add(x, y + 6, () => {
          const sway = Math.sin(t * 1.6 + i + k) * 0.04;
          if (b.grow < 0.12) {
            // Just sown: little dots of seed in the earth.
            ctx.fillStyle = '#f3e3b0';
            for (let d = 0; d < 3; d++) {
              ellipse(ctx, x - 8 + d * 8, y + 2 - (d % 2) * 3, 2.4, 1.8);
              ctx.fill();
            }
          } else if (b.grow < 0.4) {
            this.sprite('g-sprout', x, y + 6, 18 + b.grow * 40, { rot: sway, shadow: false });
          } else {
            const h = crop.h * (0.45 + 0.55 * Math.min(1, (b.grow - 0.4) / 0.6));
            this.sprite(crop.plant, x, y + 6, h, { rot: sway, shadow: false, alpha: thirsty ? 0.85 : 1 });
          }
          if (b.bugs && b.grow >= 0.12) this.sprite('luizen', x + 8, y - 8, 22, { shadow: false, rot: 0.3 });
        });
      });
      const [x, y] = fd.beds[i];
      if (thirsty) add(x, y + 40, () => this.drawDrop(x + BED.w / 2 - 6, y - 30 - pulse * 4));
      if (this.ripe(b) && this.reachedTask('harvest')) add(x, y + 40, () => this.drawSparkle(x + BED.w / 2 - 8, y - crop.h - 4, pulse));
    });

    // Birds on the seeds.
    this.birds.forEach((k) => {
      const [x, y] = this.fd.beds[k.bed];
      const away = k.flee > 0 ? (t - k.flee) / 1.2 : 0;
      const land = Math.min(1, (t - k.t0) / 0.8);
      const bx = x + 20 + away * 300;
      const by = y - (1 - land) * 160 - away * 260 - Math.abs(Math.sin(t * 6)) * 4;
      add(x, y + 10, () => this.sprite('g-bird', bx, by, 36, { flip: away > 0, shadow: away === 0 && land === 1 }));
    });

    // The rain barrels: how full they are (rain fills them).
    fd.barrels.forEach(([x, y]) => add(x, y, () => this.sprite('regenton', x, y, 74)));

    // The seed cart with its packets in front.
    add(fd.seeds[0], fd.seeds[1], () => this.sprite('zaadkraam', fd.seeds[0], fd.seeds[1], 110));
    if (this.reachedTask('sow')) {
      fd.crops.forEach((crop, k) => {
        const [x, y] = this.packetAt(k);
        add(x, y, () => {
          this.sprite('seeds', x, y, 34, { rot: ((k % 3) - 1) * 0.08 });
          this.sprite(CROPS[crop].item, x + 6, y - 12, 18, { shadow: false });
        });
      });
    }

    // The compost heap: emptier at first, a proper heap once full.
    add(fd.heap[0], fd.heap[1], () => {
      const full = Math.min(1, f.heap / LOADS);
      this.sprite('composthoop', fd.heap[0], fd.heap[1], 96, { ...this.wob('heap') });
      if (f.heap >= LOADS + TURNS && this.reachedTask('compost')) this.drawSparkle(fd.heap[0] + 40, fd.heap[1] - 100, pulse);
      void full;
    });
    // The insect hotel and the poison on the barn shelf.
    add(fd.bugs[0], fd.bugs[1], () => this.sprite('bijenhotel', fd.bugs[0], fd.bugs[1], 86));
    if (this.reachedTask('pests')) add(fd.poison[0], fd.poison[1], () => this.sprite('gifspuit', fd.poison[0], fd.poison[1], 46));

    // The mill, its sails turning.
    add(fd.mill[0], fd.mill[1], () => {
      const [x, y] = fd.mill;
      const H = 270;
      this.sprite('molen', x, y, H, { alpha: seeThrough(x, y, H), ...this.wob('mill') });
      const img = this.imgs.get('molen-wieken');
      if (img?.naturalWidth) {
        ctx.save();
        ctx.globalAlpha = seeThrough(x, y, H);
        ctx.translate(x, y - H * 0.8);
        ctx.rotate(this.sails);
        const S = H * 0.95;
        ctx.drawImage(img, -S / 2, -S / 2, S, S);
        ctx.restore();
      }
      if (f.flour > 0) this.sprite('meel', x + 54, y + 8, 40);
    });

    // The farmhouse kitchen: bread waiting at the door.
    if (f.bread > 0) {
      const [kx, ky] = this.kitchenDoor();
      add(kx, ky, () => this.sprite('brood', kx + 12, ky, 30));
    }

    // The stable: full of cows at first, with sacks of soy from far away. Methane goes up.
    add(fd.stable[0], fd.stable[1], () => {
      const [x, y] = fd.stable;
      this.sprite(this.cowsInside() > 0 ? 'stal-vol' : 'stal', x, y, 175, { alpha: seeThrough(x, y, 175), ...this.wob('stable') });
    });
    if (this.cowsInside() > 0) {
      add(fd.stable[0] + 150, fd.stable[1] + 30, () => {
        this.sprite('soja', fd.stable[0] + 150, fd.stable[1] + 30, 64, this.wob('soja'));
        this.sprite('soja', fd.stable[0] + 196, fd.stable[1] + 38, 56);
      });
    }
    if (this.burpSay && t - this.burpAt < 2.2) add(fd.stable[0], fd.stable[1] + 1, () => this.bubble(this.burpSay, fd.stable[0], fd.stable[1] - 180));
    this.methane.forEach((m) =>
      add(m.x, m.y + 400, () => {
        const a = Math.min(1, m.age * 2) * (1 - m.age / 3.5) * 0.55;
        ctx.fillStyle = `rgba(150,160,120,${a})`;
        const r = (12 + m.age * 10) * m.big;
        for (const [dx, dy] of [[0, 0], [r * 0.7, 3], [-r * 0.6, 4]]) {
          ellipse(ctx, m.x + dx, m.y + dy, r * 0.7, r * 0.55);
          ctx.fill();
        }
      }),
    );

    // The coop with its hens and eggs.
    const [cx, cy] = [fd.coop.x + 70, fd.coop.y + 60];
    add(cx, cy, () => this.sprite('kippenhok', cx, cy, 120, this.wob('coop')));
    this.hens.forEach((h) => add(h.x, h.y, () => this.sprite('kip', h.x, h.y, 34, { flip: !h.flip, rot: h.peck > 0 ? Math.sin(t * 14) * 0.15 + 0.25 * (h.flip ? -1 : 1) : 0 })));
    f.eggs.forEach(([x, y]) => add(x, y, () => {
      ctx.fillStyle = '#fffaf0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ellipse(ctx, x, y - 7, 6, 8);
      ctx.fill();
      ctx.stroke();
    }));

    // Sheep and cows in the meadow; cows that follow you.
    this.sheep.forEach((s) => add(s.x, s.y, () => this.sprite('schaap', s.x, s.y, 50, { flip: !s.flip })));
    this.grazing.forEach((c) => add(c.x, c.y, () => this.sprite('koe', c.x, c.y, 74, { flip: !c.flip, rot: c.peck > 0 ? 0.06 : 0 })));
    this.following.forEach((c) => add(c.x, c.y, () => this.sprite('koe', c.x, c.y - Math.abs(Math.sin(t * 7)) * 3, 74, { flip: !c.flip })));

    // Fences.
    for (const { pen, posts } of this.fences()) {
      const gate = pen.gate;
      posts.forEach(([x, y], k) => {
        const next = posts[(k + 1) % posts.length];
        const joined = next && dist(x, y, next[0], next[1]) < 40;
        add(x, y, () => {
          ctx.strokeStyle = '#7a5230';
          ctx.lineCap = 'round';
          if (joined) {
            ctx.lineWidth = 5;
            for (const up of [16, 30]) {
              ctx.beginPath();
              ctx.moveTo(x, y - up);
              ctx.lineTo(next[0], next[1] - up);
              ctx.stroke();
            }
          }
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y - 38);
          ctx.stroke();
        });
      });
      void gate;
    }

    // The orchard: apple trees.
    fd.orchard.forEach(([x, y], i) => add(x, y, () => this.sprite('tree', x, y, 140, { alpha: seeThrough(x, y, 140), ...this.wob(`orchard:${i}`) })));
    // Bees fly between the trees and the flowers once the island is greener.
    if (this.reached(40)) {
      for (let k = 0; k < 4; k++) {
        const q = (t * 0.12 + k * 0.25) % 1;
        const [ax, ay] = fd.orchard[k % fd.orchard.length];
        const bx = 1150 + k * 160;
        const by = 420;
        const s = Math.sin(q * Math.PI);
        const x = ax + (bx - ax) * s;
        const y = ay - 60 + (by - ay) * s + Math.sin(t * 9 + k) * 6;
        add(x, y + 80, () => this.sprite('bee', x, y, 18, { shadow: false, flip: Math.cos(q * Math.PI) < 0 }));
      }
    }

    // The tractor, when nobody drives it.
    if (!this.driving) add(f.tractor[0], f.tractor[1], () => this.drawTractor(f.tractor[0], f.tractor[1], false, false));

    // The market: the stall, the crates with what you brought, the lorry with food from far away.
    add(fd.stall[0], fd.stall[1], () => this.sprite('marktkraam', fd.stall[0], fd.stall[1], 150, { alpha: seeThrough(fd.stall[0], fd.stall[1], 150), ...this.wob('stall') }));
    add(fd.crates[0], fd.crates[1], () => {
      const [x, y] = fd.crates;
      const kinds = Object.entries(f.stock).filter(([, n]) => n > 0);
      for (let k = 0; k < 3; k++) {
        const kx = x - 44 + k * 44;
        this.sprite('kist', kx, y + (k % 2) * 6, 50);
        const fill = kinds[k];
        if (fill) for (let n = 0; n < Math.min(3, fill[1]); n++) this.sprite(fill[0], kx - 10 + n * 10, y - 22 + (k % 2) * 6 - (n % 2) * 4, 22, { shadow: false });
      }
    });
    if (hold && (hold === 'egg' || hold === 'bread' || (hold.startsWith('crop-') && hold !== 'crop-schoof'))) {
      add(fd.crates[0], fd.crates[1] - 1, () => {
        ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.4})`;
        ctx.lineWidth = 4;
        ellipse(ctx, fd.crates[0], fd.crates[1] + 4, 80 + pulse * 4, 20 + pulse * 2);
        ctx.stroke();
      });
    }
    if (!this.lorryGone()) add(fd.lorry[0], fd.lorry[1], () => this.sprite('vrachtwagen', fd.lorry[0], fd.lorry[1], 150, { alpha: seeThrough(fd.lorry[0], fd.lorry[1], 150), ...this.wob('lorry') }));

    // Customers.
    this.customers.forEach((c) =>
      add(c.x, c.y, () => {
        const moving = c.path.length > 0;
        const pose: Pose = { facing: moving ? 'side' : 'up', flip: c.flip, phase: c.phase, moving, time: t + c.x };
        drawPerson(ctx, c.x, c.y, c.look, pose);
        if (c.state === 'wait' && !this.serving) this.drawWant(c.x, c.y - 100, pulse);
        if (c.happy && t - c.happy < 2) this.bubble(this.ft.market.thanks[Math.floor(c.happy) % this.ft.market.thanks.length], c.x, c.y - 96);
      }),
    );
  }

  /** A drop of water above a bed that is thirsty. */
  private drawDrop(x: number, y: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = '#4ec3ff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 14);
    ctx.quadraticCurveTo(x + 10, y, x + 7, y + 4);
    ctx.arc(x, y + 3, 7, 0.15, Math.PI - 0.15);
    ctx.quadraticCurveTo(x - 10, y, x, y - 14);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawSparkle(x: number, y: number, pulse: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.time * 0.8);
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    const r = 9 + pulse * 3;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const rr = k % 2 ? r * 0.42 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /** A coin above a customer: they want something. */
  private drawWant(x: number, y: number, pulse: number) {
    this.sprite('munt', x, y - pulse * 5, 30, { shadow: false });
  }

  override start() {
    super.start();
    void bubbles;
  }
}

function isDoneFarm(job: FarmJob, done: number[]) {
  return done[0] >= job.need;
}
