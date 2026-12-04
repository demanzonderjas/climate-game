import { fmt } from '../../i18n';
import { discoBeat, holdDisco } from '../../lib/disco';
import { play } from '../../lib/sound';
import { grade } from '../../state/age';
import { dollTall, drawPerson, faceOf, lookEmote } from '../doll';
import type { Look, Pose } from '../draw';
import type { Circle, Inter, Offer } from '../engine';
import type { Animal, P } from '../geo';
import type { Npc } from '../isles/types';
import { walkPose } from '../wander';
import { danceMove, danceSeed } from '../sim/dance';
import { COUNT_KINDS, EDGE, type DiveResult, type DiveSpec } from './base';
import { GAP, GROUPS, HOSTS, LANDING, MEET } from './ending-map';
import { JellyLayer } from './jelly';

// Job 11 (`telling`): the big count, and the meeting of all islands that ends the game. See docs/koraalzee-plan.md.
//
// What the child does:
//   1. Dive once more at the reef edge (the last buoy) and count again on Lani's slate, as in job 1. The reef is
//      healthier now, so there are more animals, and kinds that were not there the first time (a seahorse, a
//      ray, an octopus) as the island's health is higher. The second count is kept apart from the first.
//   2. In Lani's reef lab, build the second count's bars on her board next to the first's, block by block, and
//      compare them (EndBoard.tsx): counting shows what changed, and it changed because of everything together.
//   3. The islanders of every island come to the beach by boat: they get off at the pier and stand in a ring
//      around a big cake with Bo standing on top; Kai and Lani come too. Take a slice of the cake and bring it to
//      each island: each says hello and tells what they did there that helps the sea (less warming, or less dirt).
//   4. Then Bo is ready: tap him and the party starts, a disco with a mirror ball, lights and music. That is the
//      end of the job, and so of the game: Bo says the job's last lines and the island's finish follows.
//      Everybody stays on the beach afterwards, and the disco goes on whenever you come back.
//
// It counts eight things: the count, the board, the five islands given cake, and Bo.

/** The texts of this layer: `ReefText['ending']`, in src/i18n/reef/<nl|en>-ending.ts. */
export type EndingText = {
  /** `discoOff`/`discoOn`: the mirror ball's button, which switches the disco off and on again. */
  labels: { board: string; slice: string; greet: string; party: string; discoOff: string; discoOn: string };
  hints: {
    /** After the second dive, after the board, the boat coming in, and all greeted. */
    counted: string;
    boardDone: string;
    boat: string;
    toBo: string;
    /** Take a slice of the cake (hands empty, islands still waiting), and give the slice you hold to an island. */
    toCake: string;
    giveSlice: string;
    /** Tips above the goal: go to the lab, go to the beach. */
    toLab: string;
    toBeach: string;
  };
  /** What each island says when you greet it (by GROUPS' `isle`), short (a bubble), and what they did (a note). */
  hello: Record<string, string>;
  told: Record<string, string>;
  /** The animals of the counts, by their pictures (more than one: the bars are about how many). */
  names: Record<string, string>;
  /** The count board (EndBoard.tsx). */
  board: {
    title: string;
    back: string;
    /** The legend of the two bars. */
    first: string;
    now: string;
    how: string;
    tooMany: string;
    built: string;
    allBuilt: string;
    /** Which animal came back the most; `{a}` is its name. */
    most: string;
    mostWrong: string;
    mostRight: string;
    /** Which animals were not there the first time. */
    newKinds: string;
    newWrong: string;
    newRight: string;
    /** How many animals more in all: the first time {a}, now {b}. */
    sum: string;
    sumWrong: string;
    sumRight: string;
    /** The lesson, and the button under it. */
    why: string;
    done: string;
  };
};

/**
 * What is saved. `second`: the second count (null until made). `board`: the bars are built. `came`: the islanders are
 * on the beach. `met`: which islands were given cake. `party`: Bo was tapped, the game is over. `off`: the disco was
 * switched off with a tap on the mirror ball (tap it again and it goes on).
 */
type EndSave = { second: Record<string, number> | null; board: boolean; came: boolean; met: boolean[]; party: boolean; off?: boolean };

/** What the board screen needs: the kinds of animal, both counts, and the player's grade. */
export type BoardSpec = { kinds: string[]; first: number[]; second: number[]; grade: number };

/** Someone walking in to the meeting, or standing in it. `path`: the way still to go; `at`: when they set off. */
type Walker = { id: string; look: Look; group: number; x: number; y: number; path: P[]; at: number; npc?: Npc; hop: number };

/** How fast the islanders walk in, how far apart they get off the boat (seconds), and how near the meeting you have to come for the boat. */
const WALK = 120;
const APART = 0.45;
const COME_NEAR = 560;
const BO_H = 92;
const BUOY_H = 60;
const LAB_H = 150;
/** The cake in the middle; Bo stands on its flat top (that part of its height above the ground). */
const CAKE_H = 150;
const CAKE_TOP = CAKE_H * 0.85;
/** A slice of the cake in your hands. */
const SLICE = 'ending:slice';
/** The mirror ball over the party: how high its middle hangs above the ground, how big, and how long it takes to come down. */
const BALL_UP = 360;
const BALL_H = 78;
const BALL_DROP = 1.6;
/**
 * The animals of every island that come to the disco: from the beach on both sides they walk in and dance in a ring
 * around everybody (picture, height). Only for the party: nothing of it is saved but that the party is on.
 */
const ANIMALS: [string, number][] = [
  ['koe', 78], ['varken', 54], ['schaap', 58], ['kip', 38], ['g-rabbit', 38], ['g-hedgehog', 30], ['g-duck', 36],
  ['g-frog', 30], ['kat', 40], ['polarbear-happy', 84], ['poolvos', 46], ['walrus', 64], ['sledehond', 56],
  ['rendier', 84], ['zeehond', 44], ['otter', 42], ['bever', 42], ['ooievaar', 78], ['lepelaar', 64],
  ['krab', 32], ['schildpad-zij', 42], ['pelikaan', 72], ['heremietkreeft', 30],
];
/** Where the animals come from: over the grass from the west and from the east. */
const ANIMAL_FROM: P[] = [[620, 1820], [1800, 1760]];
/**
 * A pod of dolphins leaping in the sea just in front of the party (where you see it from the beach), to both sides of
 * the pier and the boat so they never jump through them (a leaper goes about 360 either way of its home; see sim/animals.ts). They come one by one.
 */
const POD: Animal[] = [
  [650, 2100], [950, 2130], [750, 2165], [980, 2200], [600, 2215], [850, 2245], [700, 2280],
  [2000, 2110], [2250, 2140], [1950, 2175], [2200, 2210], [2050, 2245], [2300, 2280],
].map(([x, y], i) => ({ id: `party-dolfijn-${i}`, art: 'dolfijn-zij', x, y, at: 0, swim: true, leap: true }));
/** How long after each other the dolphins of the pod come. */
const POD_APART = 0.7;
/** An animal at the party: where it is, where it dances, and when it sets off. */
type Dancer = { art: string; h: number; x: number; y: number; tx: number; ty: number; at: number; flip: boolean };
/** The disco's colours. */
const DISCO = ['#ff4fa3', '#45d0e2', '#ffd23f', '#7dff6b', '#b46bff', '#ff8a3d'];
/** Where Kai and Lani lived before they came to the beach (the module's npc objects are moved; see `hosts`). */
const homes = new WeakMap<Npc, P>();

export class EndLayer extends JellyLayer {
  private end: EndSave;
  private endFresh = (done = false): EndSave => ({
    second: done ? this.endSecond() : null,
    board: done,
    came: done,
    met: GROUPS.map(() => done),
    party: done,
  });
  /** Everybody at the meeting: the guests and Kai and Lani. */
  private endCrowd: Walker[] = [];
  /** When the party began (this session), for the confetti; and when Bo popped up. */
  private endPartyAt = -1;
  private endBoAt = -1;
  /** When the disco was switched off or on with the ball (this session), for the lights to fade. */
  private endLitAt = -9;
  /** The animals at the party. */
  private endAnimals: Dancer[] = [];
  /** A line in a bubble above a group just greeted: which group, until when. */
  private endSaid: { group: number; text: string; until: number } | null = null;

  constructor(...args: ConstructorParameters<typeof JellyLayer>) {
    super(...args);
    this.end = this.part('ending', this.endFresh());
    this.load(['bo-happy', 'vlaggetjes', 'duiklei', 'feesttaart', 'taartpunt', 'discobal', 'dolfijn-zij', ...ANIMALS.map(([art]) => art)]);
    this.endPlace();
  }

  // ---------- the second count ----------

  /**
   * The second count at the reef edge: at least as many of each kind as the first time, as the healthier reef
   * gives; and kinds that were not there before, more of them the healthier the island.
   */
  private endSecond(): Record<string, number> {
    const base = this.countSpec();
    const first = this.sv.first ?? {};
    const h = this.well();
    const out: Record<string, number> = {};
    for (const k of COUNT_KINDS) out[k] = Math.max(base[k] ?? 0, (first[k] ?? 0) + 1);
    if (h >= 0.4) out.zeepaardje = h >= 0.8 ? 2 : 1;
    if (h >= 0.6) out.rog = 1;
    if (h >= 0.75) out.octopus = 1;
    // One kind came back the most (the board asks which): the little reef fish, that come back first.
    const gain = () => Object.keys(out).map((k) => out[k] - (first[k] ?? 0));
    while (gain().filter((g) => g === Math.max(...gain())).length > 1) out['vis-zij'] += 1;
    return out;
  }

  override diveSpec(): DiveSpec {
    const spec = super.diveSpec();
    if (spec.buoy !== EDGE || !this.reachedTask('count') || !this.sv.first) return spec;
    // The saved second count, once made, so a dive afterwards shows the same healed reef.
    spec.count = this.end.second ?? this.endSecond();
    spec.seed = EDGE * 7 + 3 + 777 + (this.end.second ? Math.floor(Math.random() * 40) * 50 : 0);
    return spec;
  }

  protected override dived(i: number, r: DiveResult) {
    super.dived(i, r);
    if (i !== EDGE || !r.tally || this.end.second || this.task() !== 'count') return;
    this.end.second = r.tally;
    const [x, y] = this.rd.buoys[EDGE];
    this.note(this.rt.ending.hints.counted);
    if (!this.score('count', x, y - BUOY_H)) this.save();
  }

  // ---------- the board ----------

  /** Every kind of either count, the first count's kinds first. */
  endingBoardSpec(): BoardSpec {
    const first = this.sv.first ?? {};
    const second = this.end.second ?? this.endSecond();
    const kinds = [...Object.keys(first), ...Object.keys(second).filter((k) => !(k in first))];
    return { kinds, first: kinds.map((k) => first[k] ?? 0), second: kinds.map((k) => second[k] ?? 0), grade: grade() };
  }

  /** The board screen closed: `ok` when every bar is built and compared. */
  endingBoardDone(ok: boolean) {
    this.screen = '';
    if (!ok || this.end.board || this.task() !== 'count') return;
    this.end.board = true;
    const [x, y] = this.rd.lab;
    this.note(this.rt.ending.hints.boardDone);
    if (!this.score('count', x, y - LAB_H)) this.save();
  }

  // ---------- the meeting ----------

  /** Where somebody of a group stands: side by side around the group's place, the middle ones a little forward. */
  private endSpot(g: number, k: number): P {
    const grp = GROUPS[g];
    const n = grp.guests.length;
    const off = k - (n - 1) / 2;
    return [grp.at[0] + off * GAP, grp.at[1] + (Math.abs(off) < 1 ? 10 : 0) + (k % 2) * 6];
  }

  private endHost(id: 'kai' | 'lani'): Npc | undefined {
    const n = this.def.npcs.find((p) => p.id === id);
    if (n && !homes.has(n)) homes.set(n, [n.x, n.y]);
    return n;
  }

  /** Everybody where they belong now: at the meeting if they came, else Kai and Lani at home and no guests. */
  private endPlace() {
    const came = this.end.came && this.reachedTask('count');
    this.endCrowd = [];
    this.endAnimals = [];
    if (came && this.end.party) this.endJoin(true);
    for (const id of ['kai', 'lani'] as const) {
      const n = this.endHost(id);
      if (!n) continue;
      const [x, y] = came ? HOSTS[id] : homes.get(n)!;
      n.x = x;
      n.y = y;
    }
    if (!came) return;
    GROUPS.forEach((grp, g) =>
      grp.guests.forEach((guest, k) => {
        const [x, y] = this.endSpot(g, k);
        this.endCrowd.push({ id: guest.id, look: guest.look, group: g, x, y, path: [], at: 0, hop: -9 });
      }),
    );
  }

  /** The boat is in: everybody gets off one after the other and walks up the pier to their place; Kai and Lani come over. */
  private endArrive() {
    this.end.came = true;
    this.save();
    play('horn');
    play('cheer', { at: 1.2, vol: 0.5 });
    this.note(this.rt.ending.hints.boat);
    this.endCrowd = [];
    let k = 0;
    GROUPS.forEach((grp, g) =>
      grp.guests.forEach((guest, i) => {
        const [x, y] = LANDING[0];
        this.endCrowd.push({ id: guest.id, look: guest.look, group: g, x, y, path: [...LANDING.slice(1), this.endSpot(g, i)], at: this.time + 0.8 + k++ * APART, hop: -9 });
      }),
    );
    for (const id of ['kai', 'lani'] as const) {
      const n = this.endHost(id);
      if (n) this.endCrowd.push({ id, look: n.look, group: -1, x: n.x, y: n.y, path: [HOSTS[id]], at: this.time, npc: n, hop: -9 });
    }
  }

  /**
   * The animals come to the disco: each gets a place on a wide ring behind and beside everybody (the beach in front
   * is narrow, the sea right behind it) and walks there from the nearer side, one after the other. `now`: they are
   * simply there (after a reload).
   */
  private endJoin(now: boolean) {
    const [mx, my] = MEET;
    const n = ANIMALS.length;
    this.endAnimals = ANIMALS.map(([art, h], i) => {
      // From the west end of the ring, round the back, to the east end; every other one a little further out.
      const a = Math.PI * (0.96 + (i / (n - 1)) * 1.08);
      const out = i % 2 ? 1.14 : 1;
      const tx = mx + Math.cos(a) * 400 * out;
      const ty = my - 30 + Math.sin(a) * 230 * out;
      const [fx, fy] = ANIMAL_FROM[tx < mx ? 0 : 1];
      const order = tx < mx ? i : n - 1 - i;
      return now
        ? { art, h, x: tx, y: ty, tx, ty, at: 0, flip: tx > mx }
        : { art, h, x: fx, y: fy + (i % 3) * 14, tx, ty, at: this.time + 1.2 + order * 0.35, flip: fx > tx };
    });
  }

  /** Kai and Lani are at the meeting: they do not stroll back to their places. */
  protected override people() {
    const list = super.people();
    return this.end?.came && this.reachedTask('count') ? list.filter((n) => n.id !== 'kai' && n.id !== 'lani') : list;
  }

  /** Kai and Lani dance at the disco too, once they stand at the party. */
  protected override npcDance(n: Npc): { lift: number; dx: number; dy: number; tilt: number; flip: boolean } | null {
    if (!this.endDancing() || (n.id !== 'kai' && n.id !== 'lani') || this.endCrowd.some((w) => w.npc === n)) return null;
    const m = danceMove(danceSeed(n.id), discoBeat(this.time) * this.endBall());
    return { lift: m.lift, dx: m.dx, dy: m.dy, tilt: m.tilt, flip: m.turned };
  }

  /** Off the boat, and not walking any more. */
  private endHere(w: Walker): boolean {
    return w.at <= this.time && w.path.length === 0;
  }

  /** What an islander is called, from their own island's texts. */
  private endName(w: Walker): string {
    if (w.id === 'sam') return this.t.world.npc.sam.name;
    const isle = w.group < 0 ? this.def.id : GROUPS[w.group].isle;
    return this.t.isles[isle]?.npcs?.[w.id]?.name ?? w.id;
  }

  /** A slice of the cake is in your hands. */
  private endSlice(): boolean {
    const c = this.s.carry;
    return c?.kind === 'thing' && c.tag === SLICE;
  }

  /** No slice in your hands or on the ground any more (every island has cake). */
  private endNoSlices() {
    const s = this.s;
    if (this.endSlice()) s.carry = null;
    if (s.dropped) s.dropped = s.dropped.filter((d) => !(d.isle === this.isleIndex && d.carry.kind === 'thing' && d.carry.tag === SLICE));
  }

  // ---------- what you can do ----------

  protected override offers(offer: Offer) {
    super.offers(offer);
    const L = this.rt.ending.labels;
    // The mirror ball switches the disco off and on again (also long after the game is over): a distant action,
    // tapped from wherever you are, as it hangs high over the party.
    if (this.end.party && this.end.came && this.reachedTask('count') && !this.canoeing) {
      const off = !!this.end.off;
      this.offerIsle(offer, MEET[0], MEET[1] - BALL_UP, 0, 'ending.disco', off ? L.discoOn : L.discoOff, 'discobal', BALL_H, { pic: { art: 'discobal', h: BALL_H }, far: true });
    }
    if (this.task() !== 'count' || this.canoeing) return;
    const e = this.end;
    // The board in Lani's lab, once the second count is made.
    if (e.second && !e.board) {
      const [x, y] = this.rd.lab;
      this.offerIsle(offer, x, y, 120, 'ending.board', L.board, 'riflab', LAB_H);
    }
    if (e.came && !e.party) {
      const [mx, my] = MEET;
      // A slice of the cake, while an island still waits for one.
      if (!e.met.every(Boolean) && !this.endSlice()) this.offerIsle(offer, mx, my, 120, 'ending.slice', L.slice, 'taartpunt', CAKE_H, { pic: { art: 'taartpunt', h: 40 } });
      // Give the slice to an island: any of its people.
      if (this.endSlice()) {
        for (const w of this.endCrowd) {
          if (w.group < 0 || e.met[w.group] || !this.endHere(w)) continue;
          this.offerIsle(offer, w.x, w.y, 62, 'ending.greet', fmt(L.greet, { who: this.endName(w) }), faceOf(w.look), dollTall(w.look) + 8, { i: w.group, person: true });
        }
      }
      // Bo on the cake, once every island has cake.
      if (e.met.every(Boolean) && this.endBoAt >= 0 && this.time >= this.endBoAt) {
        this.offerIsle(offer, mx, my, 120, 'ending.party', L.party, 'bo-happy', CAKE_TOP + BO_H, { pic: { art: 'bo-happy', h: BO_H } });
      }
    }
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    const e = this.end;
    switch (act.op) {
      case 'ending.board':
        this.face(this.rd.lab[0], this.rd.lab[1]);
        return this.openScreen('ending-board');
      case 'ending.slice': {
        const [x, y] = MEET;
        this.face(x, y);
        if (this.s.carry) return this.hint(this.handsFull());
        // A slice someone put down is taken off the ground: there is only ever one going round.
        this.endNoSlices();
        this.pickUp({ kind: 'thing', art: 'taartpunt', tag: SLICE }, x, y - CAKE_H * 0.5);
        return this.note(this.rt.ending.hints.giveSlice);
      }
      case 'ending.disco': {
        if (!e.party) return;
        e.off = !e.off;
        this.endLitAt = this.time;
        play(e.off ? 'click' : 'sparkle');
        if (!e.off) for (const w of this.endCrowd) w.hop = this.time + Math.random() * 0.3;
        this.save();
        return;
      }
      case 'ending.greet': {
        const g = act.i ?? -1;
        if (g < 0 || e.met[g] || !this.endSlice()) return;
        const people = this.endCrowd.filter((w) => w.group === g);
        const first = people[0];
        if (!first) return;
        this.face(first.x, first.y);
        this.s.carry = null;
        e.met[g] = true;
        this.burst(first.x, first.y - dollTall(first.look) - 10, 10, '#ff8fc0');
        const isle = GROUPS[g].isle;
        for (const w of people) {
          w.hop = this.time + Math.random() * 0.2;
          lookEmote(w.look, 'joy', 2.5);
        }
        play('talk', { rate: 1.1 });
        play('cheer', { at: 0.25, vol: 0.6 });
        this.endSaid = { group: g, text: this.rt.ending.hello[isle] ?? '', until: this.time + 4 };
        this.note(this.rt.ending.told[isle] ?? '');
        if (e.met.every(Boolean)) {
          this.endNoSlices();
          this.endBoAt = this.time + 2.5;
          play('sparkle', { at: 2.5 });
        }
        if (!this.score('count', first.x, first.y - 90)) this.save();
        return;
      }
      case 'ending.party': {
        if (e.party || !e.met.every(Boolean)) return;
        const [x, y] = MEET;
        this.face(x, y);
        e.party = true;
        this.endPartyAt = this.time;
        this.endNoSlices();
        this.endJoin(false);
        play('cheer');
        play('sparkle', { at: 0.3 });
        for (const w of this.endCrowd) {
          w.hop = this.time + Math.random() * 0.3;
          lookEmote(w.look, 'joy', 4);
        }
        // The last step: Bo's lines and the island's finish (and so the game's) follow from `reward`.
        if (!this.score('count', x, y - BO_H)) this.save();
        return;
      }
      default:
        return super.isleAct(a);
    }
  }

  // ---------- every frame ----------

  protected override ambient(dt: number) {
    super.ambient(dt);
    const e = this.end;
    if (!this.reachedTask('count')) return;
    // The boat comes in once you come near the beach after the board.
    if (this.task() === 'count' && e.board && !e.came && Math.hypot(this.p.x - MEET[0], this.p.y - MEET[1]) < COME_NEAR) this.endArrive();
    for (const w of this.endCrowd) {
      if (w.at > this.time || !w.path.length) {
        if (w.npc) walkPose(w.npc, 0, 0, dt);
        continue;
      }
      const [tx, ty] = w.path[0];
      const dx = tx - w.x;
      const dy = ty - w.y;
      const d = Math.hypot(dx, dy);
      const step = WALK * dt;
      if (d > step) {
        w.x += (dx / d) * step;
        w.y += (dy / d) * step;
      } else {
        w.x = tx;
        w.y = ty;
        w.path.shift();
      }
      if (w.npc) {
        w.npc.x = w.x;
        w.npc.y = w.y;
        walkPose(w.npc, dx, dy, dt);
      }
    }
    // Kai and Lani: once there they are ordinary npcs again (drawn and talked to by the island), out of the crowd.
    this.endCrowd = this.endCrowd.filter((w) => !w.npc || w.path.length > 0);
    // Bo comes once everybody was greeted (after a reload: at once).
    if (e.came && e.met.every(Boolean) && this.endBoAt < 0) this.endBoAt = this.time;
    // The party: confetti for a while, and now and then somebody hops.
    if (this.endPartyAt >= 0 && this.time - this.endPartyAt < 12 && Math.random() < dt * 3) {
      const w = this.endCrowd[Math.floor(Math.random() * this.endCrowd.length)];
      if (w) {
        this.burst(w.x, w.y - 100, 10, ['#ffd23f', '#ff6b5e', '#45d0e2', '#5cc46a'][Math.floor(Math.random() * 4)]);
        w.hop = this.time;
      }
    }
    // The animals walk in to the disco.
    for (const d of this.endAnimals) {
      if (d.at > this.time) continue;
      const dx = d.tx - d.x;
      const dy = d.ty - d.y;
      const dist = Math.hypot(dx, dy);
      const step = 150 * dt;
      if (dist <= step) {
        d.x = d.tx;
        d.y = d.ty;
        // Once there they look in to the party.
        d.flip = d.tx > MEET[0];
      } else {
        d.x += (dx / dist) * step;
        d.y += (dy / dist) * step;
        d.flip = dx < 0;
      }
    }
    // The disco: music as long as you are near the party (it goes on after a reload too).
    if (this.endDancing()) {
      const far = Math.hypot(this.p.x - MEET[0], this.p.y - MEET[1]);
      if (far < 1100) holdDisco(Math.min(1, (1100 - far) / 500));
    }
  }

  protected override solids(): Circle[] {
    const list = super.solids();
    if (this.canoeing) return list;
    for (const w of this.endCrowd) if (this.endHere(w)) list.push({ x: w.x, y: w.y - 4, r: 13 });
    if (this.end.came && this.reachedTask('count')) list.push({ x: MEET[0], y: MEET[1] - 8, r: 52 });
    return list;
  }

  // ---------- the job card, the arrow and the tips ----------

  protected override job(): ReturnType<JellyLayer['job']> {
    const base = super.job();
    if (this.task() !== 'count' || this.s.carry?.kind === 'seed') return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const e = this.end;
    const met = e.met.filter(Boolean).length;
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    return {
      ...base,
      steps: [step(0, !!e.second), step(1, e.board), step(2, met >= GROUPS.length, { n: met, of: GROUPS.length }), step(3, e.party)],
    };
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    if (this.task() !== 'count' || this.s.carry?.kind === 'seed') return super.target();
    const e = this.end;
    const rd = this.rd;
    if (!e.second) return { x: rd.buoys[EDGE][0], y: rd.buoys[EDGE][1], h: BUOY_H };
    if (this.canoeing) return { x: this.sv.canoe[0], y: this.sv.canoe[1], h: 46 };
    if (!e.board) return { x: rd.lab[0], y: rd.lab[1], h: LAB_H, wide: true };
    if (!e.came) return { x: MEET[0], y: MEET[1], h: 40 };
    const open = this.endCrowd.filter((w) => w.group >= 0 && !e.met[w.group] && this.endHere(w));
    if (open.length && !this.endSlice()) return { x: MEET[0], y: MEET[1], h: CAKE_H };
    if (open.length) {
      const near = open.sort((a, b) => Math.hypot(a.x - this.p.x, a.y - this.p.y) - Math.hypot(b.x - this.p.x, b.y - this.p.y))[0];
      return { x: near.x, y: near.y, h: dollTall(near.look) + 8 };
    }
    if (e.met.every(Boolean) && !e.party && this.endBoAt >= 0) return { x: MEET[0], y: MEET[1], h: CAKE_TOP + BO_H };
    return null;
  }

  protected override tip(): { key: string; pages: readonly string[]; keep?: boolean } | null {
    const t = super.tip();
    if (t || this.task() !== 'count' || this.canoeing) return t;
    const e = this.end;
    const H = this.rt.ending.hints;
    if (e.second && !e.board) return { key: 'ending.lab', pages: [H.toLab], keep: true };
    if (e.board && !e.came) return { key: 'ending.beach', pages: [H.toBeach], keep: true };
    if (e.met.every(Boolean) && !e.party && this.endBoAt >= 0) return { key: 'ending.bo', pages: [H.toBo], keep: true };
    if (e.came && !e.party && !e.met.every(Boolean) && !this.endSlice() && !this.s.carry) return { key: 'ending.cake', pages: [H.toCake], keep: true };
    return null;
  }

  // ---------- drawing ----------

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    if (!this.reachedTask('count') || !this.end.came) return;
    const ctx = this.ctx;
    const t = this.time;
    const [mx, my] = MEET;
    // Flags over the meeting, behind everybody.
    for (const fx of [mx - 140, mx + 140]) add(fx, 1735, () => this.sprite('vlaggetjes', fx, 1735, 190, { shadow: false }));
    // The disco's beat: everybody (and Bo) dances on it, each in their own way (sim/dance.ts).
    const beat = this.endDancing() ? discoBeat(t) : -1;
    const bo = beat >= 0 ? danceMove(danceSeed('bo'), beat, 1.4, 0) : null;
    // The cake in the middle, with Bo standing on top: he bobs, jumps when every island has cake, and dances at the party.
    add(mx, my, () => {
      this.sprite('feesttaart', mx, my, CAKE_H);
      const ready = this.endBoAt >= 0 && t >= this.endBoAt;
      const since = ready ? t - this.endBoAt : 9;
      const jump = since < 0.6 ? Math.sin((since / 0.6) * Math.PI) * 40 : 0;
      const bob = bo ? bo.lift : Math.abs(Math.sin(t * (ready ? 4 : 2.2))) * (ready ? 8 : 4);
      this.sprite('bo-happy', mx, my, BO_H, { lift: CAKE_TOP + bob + jump, shadow: false, flip: !!bo?.turned, rot: bo?.tilt });
    });
    // The pod of dolphins in the sea, leaping, each in its own time (a leaper's index sets where it is in its round).
    if (this.end.party) {
      POD.forEach((a, i) => {
        const since = this.endPartyAt < 0 ? 99 : t - this.endPartyAt - 1 - i * POD_APART;
        if (since < 0) return;
        add(a.x, a.y, () => this.drawLeaper(a, i, 100, Math.min(1, since / 0.6)));
      });
    }
    // The animals: trotting in, then dancing round their spot, each in their own way.
    this.endAnimals.forEach((d, i) => {
      if (d.at > t) return;
      const there = d.x === d.tx && d.y === d.ty;
      const m = there && beat >= 0 ? danceMove(danceSeed(`${d.art}${i}`), beat, Math.min(1, d.h / 70), 26) : null;
      const x = d.x + (m?.dx ?? 0);
      const y = d.y + (m?.dy ?? 0);
      add(x, y, () => {
        // Trotting while they walk in; standing still once there when the disco is off.
        const lift = m ? m.lift : there ? 0 : Math.abs(Math.sin(t * 12 + i)) * 4;
        this.sprite(d.art, x, y, d.h, { lift, flip: m?.turned ? !d.flip : d.flip, rot: m?.tilt });
      });
    });
    for (const w of this.endCrowd) {
      if (w.npc || w.at > t) continue;
      // At the disco everybody dances in their own way, round their own spot.
      const m = beat >= 0 && this.endHere(w) ? danceMove(danceSeed(w.id), beat) : null;
      const x = w.x + (m?.dx ?? 0);
      const y = w.y + (m?.dy ?? 0);
      add(x, y, () => {
        const since = t - w.hop;
        const hop = Math.max(m?.lift ?? 0, since >= 0 && since < 0.5 ? Math.sin((since / 0.5) * Math.PI) * 16 : 0);
        const pose: Pose = this.endHere(w)
          ? { facing: 'down', flip: m ? m.turned : this.p.x < w.x, phase: 0, moving: false, time: t }
          : { facing: Math.abs(w.path[0][0] - w.x) > Math.abs(w.path[0][1] - w.y) * 0.8 ? 'side' : w.path[0][1] > w.y ? 'down' : 'up', flip: w.path[0][0] < w.x, phase: t * 8, moving: true, time: t };
        ctx.save();
        ctx.translate(x, y - hop);
        if (m?.tilt) ctx.rotate(m.tilt);
        drawPerson(ctx, 0, 0, w.look, pose);
        ctx.restore();
      });
    }
    // What an island said, in a bubble above its people.
    const said = this.endSaid;
    if (said && t < said.until) {
      const people = this.endCrowd.filter((w) => w.group === said.group);
      const x = people.reduce((s, w) => s + w.x, 0) / Math.max(1, people.length);
      const y = Math.min(...people.map((w) => w.y - dollTall(w.look))) - 18;
      add(x, 2400, () => this.bubble(said.text, x, y));
    }
  }

  /** The disco's ball and beams, over everybody. */
  protected override drawOver() {
    super.drawOver();
    if (this.end.party && this.end.came && this.reachedTask('count')) this.endDisco(discoBeat(this.time));
  }

  /** The disco is on: the party began and the ball was not switched off. */
  private endDancing(): boolean {
    return !!this.end?.party && !this.end.off && this.end.came;
  }

  /** How bright the disco's lights are (0-1): they fade out and in again when the ball is tapped. */
  private endLight(): number {
    const q = Math.min(1, Math.max(0, (this.time - this.endLitAt) / 0.6));
    return this.end.off ? 1 - q : q;
  }

  /** How far the mirror ball has come down (0-1): it drops in when the party starts, and is simply there after a reload. */
  private endBall(): number {
    if (this.endPartyAt < 0) return 1;
    const q = Math.min(1, (this.time - this.endPartyAt) / BALL_DROP);
    return 1 - (1 - q) ** 3;
  }

  /** Where the disco's light spots are on the ground now: going round the party on an oval, two rings the other way. */
  private endSpots(beat: number): { x: number; y: number; c: string; r: number }[] {
    const [mx, my] = MEET;
    const out: { x: number; y: number; c: string; r: number }[] = [];
    for (let i = 0; i < DISCO.length; i++) {
      const inner = i % 2 === 1;
      const a = (inner ? -1 : 1) * beat * 0.35 + (i / DISCO.length) * Math.PI * 2;
      const rx = inner ? 170 : 360;
      const ry = inner ? 80 : 170;
      out.push({ x: mx + Math.cos(a) * rx, y: my - 90 + Math.sin(a) * ry, c: DISCO[i], r: 72 + Math.abs(Math.sin(beat * Math.PI)) * 14 });
    }
    return out;
  }

  /** Over everybody: the mirror ball on its rope, its beams down to the light spots, and glints flying off it. */
  private endDisco(beat: number) {
    const ctx = this.ctx;
    const [mx, my] = MEET;
    const down = this.endBall();
    const by = my - BALL_UP - (1 - down) * 500;
    const on = down * this.endLight();
    const cy = by - BALL_H / 2;
    ctx.save();
    // Dusk over the party, so the lights stand out: as dark as you are near it, a little darker on every beat.
    const near = Math.max(0, 1 - Math.max(0, Math.hypot(this.p.x - mx, this.p.y - my) - 500) / 600);
    const dusk = (0.3 + 0.05 * Math.abs(Math.sin(beat * Math.PI))) * near * on;
    if (dusk > 0.01) {
      ctx.fillStyle = `rgba(36, 16, 72, ${dusk.toFixed(3)})`;
      ctx.fillRect(mx - 5000, my - 5000, 10000, 10000);
    }
    // The rope it hangs from, up out of sight.
    ctx.strokeStyle = 'rgba(40,50,70,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(mx, cy - BALL_H / 2);
    ctx.lineTo(mx, cy - 1400);
    ctx.stroke();
    // The beams: soft wedges of light from the ball to every spot.
    ctx.globalCompositeOperation = 'lighter';
    const spots = this.endSpots(beat);
    // The spots of light, on the ground and on whoever dances in them.
    for (const sp of spots) {
      const g = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, sp.r);
      g.addColorStop(0, sp.c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.7 * on;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, sp.r, sp.r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const sp of spots) {
      const g = ctx.createLinearGradient(mx, cy, sp.x, sp.y);
      g.addColorStop(0, sp.c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.38 * on;
      ctx.fillStyle = g;
      const nx = -(sp.y - cy);
      const ny = sp.x - mx;
      const n = Math.hypot(nx, ny) || 1;
      const w = sp.r * 0.6;
      ctx.beginPath();
      ctx.moveTo(mx, cy);
      ctx.lineTo(sp.x + (nx / n) * w, sp.y + (ny / n) * w);
      ctx.lineTo(sp.x - (nx / n) * w, sp.y - (ny / n) * w);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    this.sprite('discobal', mx, by, BALL_H, { shadow: false });
    // Glints on the ball's mirrors: little stars that flash on and off as it turns.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const a = beat * 0.9 + i * 1.7;
      const flash = Math.max(0, Math.sin(beat * Math.PI * 2 + i * 2.1));
      if (flash < 0.3) continue;
      const gx = mx + Math.cos(a) * BALL_H * 0.32;
      const gy = cy + Math.sin(i * 2.3) * BALL_H * 0.3;
      const r = 4 + flash * 7;
      ctx.globalAlpha = flash * on;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(gx, gy - r);
      ctx.lineTo(gx + r * 0.25, gy - r * 0.25);
      ctx.lineTo(gx + r, gy);
      ctx.lineTo(gx + r * 0.25, gy + r * 0.25);
      ctx.lineTo(gx, gy + r);
      ctx.lineTo(gx - r * 0.25, gy + r * 0.25);
      ctx.lineTo(gx - r, gy);
      ctx.lineTo(gx - r * 0.25, gy - r * 0.25);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to === 'points') return;
    this.resetPart(this.end, this.endFresh(to > this.jobOf('count')));
    this.endPartyAt = -1;
    this.endBoAt = -1;
    this.endSaid = null;
    this.endAnimals = [];
    this.endPlace();
    this.save();
  }
}
