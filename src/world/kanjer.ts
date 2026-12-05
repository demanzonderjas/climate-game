import * as M from './map';
import { fmt } from '../i18n';
import { hold, play } from '../lib/sound';
import { drawPerson } from './doll';
import { drawMill, drawSpot, drawThirst, ellipse, INK, LOOKS } from './draw';
import { BIN_OF, DIP, DIP_IN, dist, Engine, HOLE, litterItem, PLANTED, POUR, PULLS, STRAY_WAIT, WATERED, type Circle, type Hud, type Inter, type Offer, type Poke, type QuestId } from './engine';
import { drawFillSpot } from './render/scene';
import { type RoomSpot } from './rooms';
import { plantH, SIZE } from './sizes';
import { poseOf } from './wander';

// Kanjereiland, the first island: its own game (litter, trees, windmills, the factory, Sam and oma Tine) on
// the engine every island shares (engine.ts). Every later island is an IsleEngine (isle.ts) instead.

const GROW_TIME = 24; // seconds from watered sapling to full tree
const RISE = 1.5; // seconds a windmill takes to go up, part by part
/** Most pieces of blown-in litter that lie around at once. */
const STRAYS_MAX = 3;
const STRAY_SPREAD = 35;
/** Seconds a blown-in piece tumbles over the grass before it lies still. */
const STRAY_TUMBLE = 1.6;

export class KanjerEngine extends Engine {
  /** Kanjereiland shows the see-through hand (World.tsx, GhostHand). */
  protected override showsHow(): boolean {
    return true;
  }

  /** A piece of litter, or a sapling from the nursery once a hole is dug: picked up, so a sum may come first. */
  protected override pickupArt(a: Inter): string | null {
    const s = this.s;
    if (s.carry) return null;
    if (a.kind === 'pick') {
      const stray = s.strays.find((l) => l.id === a.id);
      return stray ? litterItem(stray) : litterItem({ id: a.id! });
    }
    if (a.kind === 'take') return s.spots.some((n) => n === HOLE) ? 'g-sprout' : null;
    return super.pickupArt(a);
  }

  /** The wind blows stray litter about while the game runs. */
  protected override running(dt: number) {
    this.gust(dt);
  }

  protected override questAct(a: Inter): boolean | void {
    const s = this.s;
    const w = this.t.world;
    const before = this.quest();
    switch (a.kind) {
      case 'pick': {
        if (s.carry) return this.hint(this.handsFull());
        const stray = s.strays.find((l) => l.id === a.id);
        if (stray) {
          s.strays = s.strays.filter((l) => l !== stray);
          this.pickUp({ kind: 'litter', id: stray.id, item: stray.item }, a.x, a.y - 12);
          break;
        }
        s.picked.push(a.id!);
        this.pickUp({ kind: 'litter', id: a.id! }, a.x, a.y - 12);
        break;
      }
      case 'throw': {
        const item = s.carry;
        if (!item || item.kind !== 'litter') return;
        const right = BIN_OF[litterItem(item)]!;
        if (right !== a.bin) {
          return this.hint(fmt(this.t.sorting.wrong, { bin: this.t.sorting.bins[right] }));
        }
        // Blown-in litter only earns points: the island's first clean-up stays as it was.
        if (!item.item) s.sorted.push(item.id);
        this.putDown(`bin-${a.bin}`, a.x, a.y - SIZE.bin + 6, () => {
          this.cheer(a.x, a.y - SIZE.bin + 6);
          this.earn(M.POINTS.litter, a.x, a.y - SIZE.bin - 18);
        });
        this.after(before, !item.item && s.sorted.length === M.LITTER.length ? 'litter' : null);
        break;
      }
      case 'take': {
        if (s.carry) return this.hint(this.handsFull());
        if (!s.spots.some((n) => n === HOLE)) return this.hint(s.tools ? w.hints.needHole : w.hints.needTools);
        this.pickUp({ kind: 'sapling' }, a.x, a.y - 40);
        break;
      }
      case 'dig': {
        if (!s.tools) return this.hint(w.hints.needTools);
        if (s.carry?.kind !== 'shovel') return this.hint(s.carry ? this.handsFull(undefined, false) : w.hints.needShovel);
        s.spots[a.i!] += 1;
        this.spotFocus = a.i!;
        this.face(a.x, a.y);
        this.act('dig', 0.42, { kind: 'shovel' });
        this.burst(a.x, a.y - 8, 7, '#9b6b43');
        if (s.spots[a.i!] >= HOLE) {
          play('good', { at: 0.2 });
          this.note(w.hints.holeDone);
        }
        break;
      }
      case 'plant': {
        if (s.carry?.kind !== 'sapling') return this.hint(w.hints.needSapling);
        s.spots[a.i!] = PLANTED;
        this.spotFocus = a.i!;
        this.putDown(`spot-${a.i}`, a.x, a.y - 14, () => {
          play('thud', { vol: 0.6 });
          play('good', { at: 0.1 });
          this.burst(a.x, a.y - 14, 8, '#5cc46a');
        });
        this.note(w.hints.thirsty);
        break;
      }
      case 'water': {
        if (s.carry?.kind !== 'can' || s.carry.empty) return this.hint(w.hints.needWater);
        s.carry = { kind: 'can', empty: true };
        s.spots[a.i!] = WATERED;
        this.spotFocus = -1;
        // The can tips over and the water pours out; only then the little tree perks up.
        const pouring = POUR;
        this.arrive.set(`spot-${a.i}`, this.time + pouring);
        this.grown.set(a.i!, this.time + pouring);
        this.face(a.x, a.y);
        this.stream = { t0: this.time, tx: a.x, ty: a.y, dur: pouring };
        this.act('pour', pouring, { kind: 'can' }, () => {
          this.stream = null;
          this.cheer(a.x, a.y - 30);
          play('grow', { at: 0.1 });
          this.burst(a.x, a.y - 24, 14, '#3aa0e6');
          this.earn(M.POINTS.tree, a.x, a.y - 60);
          const all = this.treesDone() === M.SPOTS.length;
          if (!all) this.note(w.hints.treeDone);
          this.after(before, all ? 'trees' : null);
          this.save();
        });
        break;
      }
      case 'fill': {
        if (s.carry?.kind !== 'can') return this.hint(s.carry ? this.handsFull(undefined, false) : w.hints.needCan);
        if (!s.carry.empty) return this.hint(w.hints.canFull);
        if (!s.spots.some((n) => n === PLANTED)) return this.hint(w.hints.needPlanted);
        s.carry = { kind: 'can' };
        this.deed('fill');
        this.face(a.x, a.y);
        // The can goes into the pond at the circle, fills up with bubbles, and comes back dripping.
        this.act('dip', DIP, { kind: 'can' }, () => {
          play('good');
          this.note(w.hints.canFull);
        }, M.FILL);
        break;
      }
      case 'enter': {
        if (!this.workshopOpen()) return this.hint(w.workshop.closed);
        if (s.carry?.kind === 'kit') return this.hint(w.workshop.busy);
        if (s.carry) return this.hint(this.handsFull());
        // One kit at a time: the one you put down comes first (or the puzzle would hand out a second).
        if (this.droppedHere().some((d) => d.carry.kind === 'kit')) return this.hint(w.hints.kitLeft);
        play('door');
        this.onPlace('workshop');
        break;
      }
      case 'build': {
        if (s.carry?.kind !== 'kit') return this.hint(w.hints.needKit);
        const i = a.i!;
        s.mills[i] = 1;
        this.face(a.x, a.y);
        // The crate lands, then the windmill goes up part by part while you tighten the bolts.
        this.putDown(`mill-${i}`, a.x, a.y - 16, () => {
          play('thud');
          this.burst(a.x, a.y - 20, 10, '#ffffff');
          this.act('turn', RISE, { kind: 'wrench' });
        });
        this.raised.set(i, this.time + 0.42);
        this.later.push({
          at: this.time + 0.42 + RISE + 0.2,
          run: () => {
            this.cheer(a.x, a.y - 150);
            // The sails catch the wind.
            play('power-up', { at: 0.2, vol: 0.7 });
            this.earn(M.POINTS.mill, a.x, a.y - 175);
            this.after(before, this.millsDone() === M.MILLS.length ? 'wind' : null);
            this.save();
          },
        });
        break;
      }
      case 'lever': {
        if (this.millsDone() < M.MILLS.length) {
          play('hmm');
          return this.say('bo', w.factoryEarly);
        }
        s.lever += 1;
        this.face(a.x, a.y);
        this.hopAt = this.time;
        play('clunk');
        if (s.lever < PULLS) {
          this.burst(a.x, a.y - 50, 8, '#ffd23f');
          this.note(w.hints.pull);
        } else {
          s.factoryOff = true;
          // The machines wind down, and then it is quiet.
          play('power-down', { at: 0.1 });
          this.cheer(M.FACTORY.x, M.FACTORY.y - 150);
          this.earn(M.POINTS.factory, a.x, a.y - 110);
          this.after(before, 'factory');
        }
        break;
      }
      case 'talk': {
        this.deed('talk');
        const lines = w.npc[a.npc!];
        const h = this.health();
        if (a.npc === 'sam' && !s.tools) {
          // Sam looks after the forest: he hands you his shovel. The watering can waits at the pond.
          this.say('sam', w.npc.sam.tools, () => {
            s.tools = true;
            // Full hands: he puts it down next to you instead.
            if (s.carry) {
              const at = this.layDown({ kind: 'shovel' }, this.p.x + 30, this.p.y + 8);
              this.note(w.hints.gotTools);
              this.burst(at.x, at.y - 6, 8, '#ffd23f');
              this.save();
              return;
            }
            s.carry = { kind: 'shovel' };
            play('good');
            play('clank', { at: 0.4 });
            this.burst(a.x, a.y - 60, 12, '#ffd23f');
            const from = { x: a.x, y: a.y - 34 };
            this.flights.push({ t0: this.time, dur: 0.45, from, to: () => this.hands(), item: { kind: 'shovel' } });
            this.catching = this.time + 0.8;
            this.hopAt = this.time + 0.35;
            this.note(w.hints.gotTools);
            this.save();
          });
          break;
        }
        this.gossip(a.npc!, h < 35 ? lines.sick : h < 100 ? lines.mid : lines.well);
        break;
      }
      default:
        return false;
    }
    return true;
  }

  /** The islanders who stand somewhere and may stroll around it (Oma stands in her shop). */
  protected override people(): { id: string; x: number; y: number }[] {
    return M.NPCS.filter((n) => n.id !== 'oma');
  }

  /** Island: the buildings you can go into for a learning game. Their key is also the key of their wobble. */
  protected override roomSpots(): RoomSpot[] {
    return M.HOUSES.map(([x, y], i) => ({ key: `house:${i}`, x, y, h: 150, r: 62, art: 'house', room: M.HOUSE_ROOMS[i] }));
  }

  /** Island: what an animal is called, what Bo says about it, and ideas for a name. */
  protected override animalInfo(id: string): { name: string; line: string; ideas: readonly string[]; pet?: readonly string[] } {
    return this.t.world.animals[id as M.AnimalId];
  }

  protected millsDone(): number {
    return this.s.mills.filter((m) => m >= 1).length;
  }

  protected treesDone(): number {
    return this.s.spots.filter((n) => n >= WATERED).length;
  }

  /** The planting place to finish first: the one you were busy with, else the nearest. */
  protected spotToDo(): number {
    const s = this.s;
    if (this.spotFocus >= 0 && s.spots[this.spotFocus] < WATERED) return this.spotFocus;
    // Finish the tree that is furthest along first: water before planting, planting before digging.
    const open = M.SPOTS.map(([x, y], i) => ({ x, y, i })).filter((p) => s.spots[p.i] < WATERED);
    const most = Math.max(...open.map((p) => s.spots[p.i]));
    return this.nearest(open.filter((p) => s.spots[p.i] === most))?.i ?? -1;
  }

  /** The nearest building place on the hill that has no windmill yet, or -1. */
  protected millToDo(): number {
    const open = M.MILLS.map(([x, y], i) => ({ x, y, i })).filter((p) => this.s.mills[p.i] < 1);
    return this.nearest(open)?.i ?? -1;
  }

  /** The workshop opens once the forest is planted. */
  protected workshopOpen(): boolean {
    const q = this.quest();
    return q === 'wind' || q === 'factory' || q === 'done';
  }

  /** Holding the empty can while a little tree waits for water: the circle in the pond shows where to fill it. */
  protected fillNow(): boolean {
    const c = this.s.carry;
    return c?.kind === 'can' && !!c.empty && this.s.spots.some((n) => n === PLANTED);
  }

  /**
   * Kanjereiland only, once the first clean-up is done: now and then the wind blows a new
   * piece of litter onto the grass, so there is always something to tidy up again.
   */
  protected gust(dt: number) {
    const s = this.s;
    if (this.isleIndex !== 0 || this.quest() === 'litter' || s.strays.length >= STRAYS_MAX) return;
    this.strayWait -= dt;
    if (this.strayWait > 0) return;
    this.strayWait = STRAY_WAIT + Math.random() * STRAY_SPREAD;
    // A place where litter lay at the start (those are known to be free), shifted a little.
    for (let tries = 0; tries < 12; tries++) {
      const from = M.LITTER[Math.floor(Math.random() * M.LITTER.length)];
      const x = Math.round(from.x + (Math.random() - 0.5) * 60);
      const y = Math.round(from.y + (Math.random() - 0.5) * 40);
      const crowded =
        !this.walkable(x, y) ||
        dist(x, y, this.p.x, this.p.y) < 110 ||
        s.strays.some((l) => dist(x, y, l.x, l.y) < 120) ||
        s.gifts.some((g) => (g.isle ?? 0) === 0 && dist(x, y, g.x, g.y) < 44);
      if (crowded) continue;
      const kind = M.LITTER[Math.floor(Math.random() * M.LITTER.length)].item;
      s.strayNo += 1;
      const stray = { id: `stray-${s.strayNo}`, item: kind, x, y };
      s.strays.push(stray);
      this.blown.set(stray.id, this.time);
      this.sfx('whoosh', x, y, 900);
      this.sfx('rustle', x, y, 900, { at: 0.5 });
      // Said once: after that the tumbling litter and its sound tell it well enough.
      if (!this.toldWind && (!this.toast || this.toast.until < this.time)) {
        this.toldWind = true;
        this.note(this.t.world.hints.newLitter);
      }
      this.save();
      return;
    }
  }

  /** How far a blown-in piece of litter is in its tumble (0-1), or null when it lies still. */
  protected tumbling(l: { id: string }): number | null {
    const t0 = this.blown.get(l.id);
    if (t0 === undefined) return null;
    const u = (this.time - t0) / STRAY_TUMBLE;
    return u < 1 ? Math.max(0, u) : null;
  }

  protected quest(): QuestId {
    const s = this.s;
    if (s.sorted.length < M.LITTER.length) return 'litter';
    if (this.treesDone() < M.SPOTS.length) return 'trees';
    if (this.millsDone() < M.MILLS.length) return 'wind';
    if (!s.factoryOff) return 'factory';
    return 'done';
  }

  /**
   * After a good deed: Bo reacts when a task is finished. What comes next he does not tell here:
   * that floats above its goal once this talk is over (see tip).
   */
  protected after(before: QuestId, completed: Exclude<QuestId, 'done'> | null) {
    const now = this.quest();
    const w = this.t.world;
    const groups: (readonly string[])[] = completed ? [w.questDone[completed]] : [];
    if (completed) {
      this.clearAir();
      if (now !== 'done') groups.push([w.isle.clearer]);
    }
    // One line per bubble: short bubbles get read, big blocks get tapped away.
    const lines = groups.flat();
    if (lines.length === 0) return;
    play('win');
    const allDone = now === 'done' && before !== 'done';
    this.say('bo', lines, allDone ? () => (this.finished = true) : undefined);
  }

  /** Island: where no flower may be planted, as circles (x, y, radius). */
  protected override blocked(): [number, number, number][] {
    return [
      ...M.SPOTS.map(([sx, sy]): [number, number, number] => [sx, sy, 44]),
      ...M.MILLS.map(([mx, my]): [number, number, number] => [mx, my, 46]),
      ...M.BINS.map((b): [number, number, number] => [b.x, b.y, 50]),
      ...M.HOUSES.map(([hx, hy]): [number, number, number] => [hx, hy - 30, 80]),
      ...M.TREES.map((t): [number, number, number] => [t.x, t.y, 30]),
      [M.NURSERY.x, M.NURSERY.y, 70], [M.SHED.x, M.SHED.y - 40, 110], [M.LEVER.x, M.LEVER.y, 40], [M.FACTORY.x, M.FACTORY.y - 40, 120],
    ];
  }

  /** Island: everything the player bumps into. */
  protected override solids(): Circle[] {
    const list: Circle[] = [
      { x: M.FACTORY.x, y: M.FACTORY.y - 45, r: 82 },
      { x: M.NURSERY.x, y: M.NURSERY.y - 12, r: 36 },
      ...M.HOUSES.map(([x, y]) => ({ x, y: y - 34, r: 52 })),
      ...M.TREES.map((t) => ({ x: t.x, y: t.y - 6, r: 15 })),
      ...M.BINS.map((b) => ({ x: b.x, y: b.y - 10, r: 24 })),
      ...M.NPCS.map((n) => ({ x: n.x, y: n.y - 4, r: 13 })),
      ...M.STUMPS.map(([x, y]) => ({ x, y: y - 5, r: 11 })),
    ];
    list.push({ x: M.LEVER.x, y: M.LEVER.y - 8, r: 20 });
    list.push({ x: M.SHED.x, y: M.SHED.y - 44, r: 56 });
    list.push(...this.shopSolids());
    this.s.spots.forEach((n, i) => n >= PLANTED && list.push({ x: M.SPOTS[i][0], y: M.SPOTS[i][1] - 4, r: 13 }));
    this.s.mills.forEach((m, i) => m > 0 && list.push({ x: M.MILLS[i][0], y: M.MILLS[i][1], r: 12 }));
    return list;
  }

  /** Island: everything that is just there to poke at. */
  protected override scenery(poke: (p: Poke, range?: number) => void, _at: { x: number; y: number }) {
    const s = this.s;
    M.TREES.forEach((tr, i) => poke({ key: `tree:${i}`, x: tr.x, y: tr.y, tall: 132, art: tr.art, verb: 'shake', how: 'shake', say: tr.art, colour: '#5cc46a' }, 56));
    s.spots.forEach((n, i) => {
      if (n < WATERED) return;
      const [x, y] = M.SPOTS[i];
      const art = i % 2 ? 'tree' : 'g-pine';
      poke({ key: `spot:${i}`, x, y, tall: 132, art, verb: 'shake', how: 'shake', say: art, colour: '#5cc46a' }, 50);
    });
    M.STUMPS.forEach(([x, y], i) => poke({ key: `stump:${i}`, x, y, tall: 40, art: 'stump', verb: 'look', how: 'bounce', say: 'stump', colour: '#9b6b43' }, 44));
    poke({ key: 'factory', x: M.FACTORY.x, y: M.FACTORY.y, tall: 215, wide: this.artWide('kolencentrale', 215), art: 'kolencentrale', verb: s.factoryOff ? 'done' : 'look', how: 'bounce', say: s.factoryOff ? 'factory-off' : 'factory', colour: s.factoryOff ? '#3fbf63' : '#8a8f98' }, 110);
    if (s.factoryOff) poke({ key: 'lever', x: M.LEVER.x, y: M.LEVER.y, tall: 100, art: 'tool-lever', verb: 'push', how: 'shake', say: 'lever', colour: '#ffd23f' }, 60);
    // Once all windmills stand the workshop is done: it says so, instead of doing nothing.
    const shedDone = this.millsDone() === M.MILLS.length;
    poke({ key: 'shed', x: M.SHED.x, y: M.SHED.y, tall: 170, wide: this.artWide('workshop', 170), art: 'workshop', verb: shedDone ? 'done' : 'knock', how: 'bounce', say: shedDone ? 'done' : 'workshop', colour: shedDone ? '#3fbf63' : '#ffd23f' }, 80);
    poke({ key: 'nursery', x: M.NURSERY.x, y: M.NURSERY.y, tall: 62, art: 'crate', verb: 'look', how: 'bounce', say: s.carry?.kind === 'sapling' ? 'crate-held' : 'crate', colour: '#5cc46a' }, 70);
    M.MILLS.forEach(([x, y], i) => s.mills[i] >= 1 && poke({ key: `mill:${i}`, x, y, tall: 150, art: 'tool-lever', verb: 'push', how: 'spin', say: 'mill', colour: '#ffffff' }, 60));
    // An empty building place keeps its secret until the workshop opens: a glimpse, and a riddle that gives a bit more away every time.
    if (!this.workshopOpen()) M.MILLS.forEach(([x, y], i) => s.mills[i] < 1 && poke({ key: `secret:${i}`, x, y, tall: 40, art: 'loep', verb: 'wonder', how: 'bounce', say: 'secret', colour: '#d9f2ff' }, 56));
    M.BINS.forEach((b) => poke({ key: `bin:${b.id}`, x: b.x, y: b.y, tall: 80, art: `bin-${b.id}`, verb: 'look', how: 'bounce', say: 'bin', bin: this.t.sorting.bins[b.id], colour: '#ffffff' }, 50));
  }

  /** Island: the things of this island's jobs that can be used. `at` is the player, or the mouse pointing at them. */
  protected override offers(offer: Offer, _at: { x: number; y: number } = this.p) {
    const s = this.s;
    M.LITTER.forEach((l) => !s.picked.includes(l.id) && offer('pick', l.x, l.y, 54, { id: l.id }));
    s.strays.forEach((l) => offer('pick', l.x, l.y, 54, { id: l.id }));
    if (s.carry?.kind === 'litter') M.BINS.forEach((b) => offer('throw', b.x, b.y, 58, { bin: b.id }));
    if (s.carry?.kind !== 'sapling' && s.spots.some((n) => n < PLANTED)) offer('take', M.NURSERY.x, M.NURSERY.y, 84, { wide: this.artWide('crate', SIZE.crate) });
    M.SPOTS.forEach(([sx, sy], i) => {
      const n = s.spots[i];
      if (n < WATERED) offer(n < HOLE ? 'dig' : n < PLANTED ? 'plant' : 'water', sx, sy, 52, { i });
    });
    if (this.fillNow()) offer('fill', M.FILL.x, M.FILL.y, 80);
    if (this.millsDone() < M.MILLS.length) offer('enter', M.SHED.x, M.SHED.y, 72, { wide: this.artWide('workshop', 170) });
    if (this.workshopOpen()) M.MILLS.forEach(([mx, my], i) => s.mills[i] < 1 && offer('build', mx, my, 62, { i }));
    if (!s.factoryOff) offer('lever', M.LEVER.x, M.LEVER.y, 72);
    // Sam is there for a chat (Oma Tine keeps the shop).
    M.NPCS.forEach((n) => n.id !== 'oma' && offer('talk', n.x, n.y, 62, { npc: n.id }));
  }

  /**
   * Island: the place the yellow arrow points at: always the next step of the job at hand.
   * With `wide` the goal is a whole group (the bins): the arrow only shows the way there.
   */
  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    const s = this.s;
    const carry = s.carry;
    // Flower seeds may go anywhere: no arrow.
    if (carry?.kind === 'seed') return null;
    // Whatever is in your hands goes to its place first.
    if (carry?.kind === 'litter') return { x: (M.BINS[0].x + M.BINS[3].x) / 2, y: M.BINS[0].y, h: 110, wide: true };
    // An empty can goes to the pond first.
    if (this.fillNow()) return { ...M.FILL, h: 30 };
    if (carry?.kind === 'sapling' || carry?.kind === 'can' || carry?.kind === 'shovel') {
      const stage = carry.kind === 'sapling' ? HOLE : carry.kind === 'can' ? PLANTED : -1;
      const busy = this.spotToDo();
      const open = M.SPOTS.map(([x, y], i) => ({ x, y, i })).filter((p) => (stage < 0 ? s.spots[p.i] < HOLE : s.spots[p.i] === stage));
      const pt = open.find((p) => p.i === busy) ?? this.nearest(open);
      if (pt) return { x: pt.x, y: pt.y, h: 50 };
    }
    if (carry?.kind === 'kit') {
      const i = this.millToDo();
      if (i >= 0) return { x: M.MILLS[i][0], y: M.MILLS[i][1], h: 50 };
    }
    switch (this.quest()) {
      case 'litter': {
        const pt = this.nearest(M.LITTER.filter((l) => !s.picked.includes(l.id)));
        return pt && { x: pt.x, y: pt.y, h: 56 };
      }
      case 'trees': {
        if (!s.tools) {
          const sam = M.NPCS.find((n) => n.id === 'sam')!;
          return { x: sam.x, y: sam.y, h: 84 };
        }
        const i = this.spotToDo();
        if (i < 0) return null;
        const n = s.spots[i];
        // The right thing for the next step: the shovel, a little tree, or the watering can.
        const lying = (kind: 'shovel' | 'can') => this.droppedHere().find((d) => d.carry.kind === kind);
        if (n === HOLE) return { ...M.NURSERY, h: 84 };
        const tool = lying(n === PLANTED ? 'can' : 'shovel');
        if (tool) return { x: tool.x, y: tool.y, h: 40 };
        return { x: M.SPOTS[i][0], y: M.SPOTS[i][1], h: 44 };
      }
      case 'wind':
        // A windmill that is still going up needs no arrow; otherwise: off to the workshop.
        return this.later.length ? null : { ...M.SHED, h: 170 };
      case 'factory':
        return { ...M.LEVER, h: 110 };
      default:
        return null;
    }
  }

  /**
   * Island: what Bo has to say about the job at hand, as a tip that floats above the place the arrow
   * points at while the player simply plays on: nothing stops, nothing to tap away. A job is explained
   * like this as long as nothing of it has been done. Its pages turn by themselves; after the last one
   * the tip only stays above the goal itself. With `keep` (the very first steps of the game) it stays
   * in sight, wherever the goal is, until the step is done.
   */
  protected override tip(): { key: string; pages: readonly string[]; keep?: boolean } | null {
    const s = this.s;
    const q = this.quest();
    const intro = this.t.world.questIntro;
    if (q === 'done') return null;
    if (q === 'litter') {
      if (s.sorted.length > 0) return null;
      if (s.carry?.kind === 'litter') return { key: 'litter.bring', pages: [intro.litter[1]], keep: true };
      return !s.carry && s.picked.length === 0 ? { key: 'litter.pick', pages: [intro.litter[0]], keep: true } : null;
    }
    const fresh =
      q === 'trees' ? !s.tools
      : q === 'wind' ? this.millsDone() === 0 && s.carry?.kind !== 'kit' && this.later.length === 0
      : s.lever === 0;
    return fresh ? { key: q, pages: intro[q] } : null;
  }

  /** Island: things that go on by themselves, like the smoke of the factory. */
  protected override ambient(dt: number) {
    if (this.s.factoryOff) return;
    // The factory rumbles, louder the nearer you come, and a little less with every pull of the lever.
    hold('factory', this.hears(M.FACTORY.x, M.FACTORY.y, 1100) * (1 - (this.s.lever / PULLS) * 0.5));
    this.puffTimer -= dt;
    if (this.puffTimer <= 0) {
      this.puffTimer = 0.55 * (1 + this.s.lever * 1.2);
      this.puffs.push({ x: M.FACTORY.x - 70 + Math.random() * 14, y: M.FACTORY.y - 182, vx: 12 + Math.random() * 14, age: 0, size: 0.7 + Math.random() * 0.5 });
    }
  }

  /** Island: the job at hand, for the top of the screen. */
  protected override job(): Pick<Hud, 'title' | 'jobKey' | 'allDone' | 'count' | 'total' | 'steps' | 'holding' | 'finish'> {
    const s = this.s;
    const quest = this.quest();
    const nearBins = M.BINS.some((b) => dist(this.p.x, this.p.y, b.x, b.y) < 210);
    const counts: Record<QuestId, [number, number]> = {
      litter: [s.sorted.length, M.LITTER.length],
      trees: [this.treesDone(), M.SPOTS.length],
      wind: [this.millsDone(), M.MILLS.length],
      factory: [s.lever, PULLS],
      done: [1, 1],
    };
    const item = s.carry?.kind === 'litter' && nearBins ? litterItem(s.carry) : null;
    return {
      title: this.t.world.quests[quest],
      jobKey: quest,
      allDone: quest === 'done',
      count: counts[quest][0],
      total: counts[quest][1],
      steps: this.steps(quest),
      holding: item && { art: item, name: this.t.sorting.items[item], ask: this.t.world.holding },
      finish: this.t.world.finish,
    };
  }

  /** Island: what lies flat on the ground: planting places and the rings around things to pick up. */
  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    // Where to fill the watering can: a bright circle on the water, with ripples running out of it.
    const dip = this.anim?.kind === 'dip' && this.anim.at ? this.anim : null;
    if (this.fillNow() || (dip && this.time - dip.t0 < DIP_IN * dip.dur)) drawFillSpot(this.ctx, M.FILL.x, M.FILL.y, this.time);
    const ctx = this.ctx;
    const s = this.s;
    // A thing that is still in the air has not arrived yet: show the step before.
    const spotStage = (i: number) => s.spots[i] - (this.landing(`spot-${i}`) ? 1 : 0);
    M.SPOTS.forEach(([x, y], i) => inView(x, y) && drawSpot(ctx, x, y, spotStage(i), pulse));
    if (s.carry?.kind === 'litter') {
      // Carrying litter: all four bins light up, because choosing is up to you.
      ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.4})`;
      ctx.lineWidth = 4;
      for (const b of M.BINS) {
        ellipse(ctx, b.x, b.y - 2, 38 + pulse * 4, 14 + pulse * 2);
        ctx.stroke();
      }
    }
    M.LITTER.forEach((l) => {
      if (s.picked.includes(l.id) || !inView(l.x, l.y)) return;
      ctx.strokeStyle = `rgba(255,255,255,${0.45 + pulse * 0.4})`;
      ctx.lineWidth = 3;
      ellipse(ctx, l.x, l.y - 2, 26 + pulse * 3, 11 + pulse * 1.5);
      ctx.stroke();
    });
    s.strays.forEach((l) => {
      if (!inView(l.x, l.y) || this.tumbling(l)) return;
      ctx.strokeStyle = `rgba(255,255,255,${0.45 + pulse * 0.4})`;
      ctx.lineWidth = 3;
      ellipse(ctx, l.x, l.y - 2, 26 + pulse * 3, 11 + pulse * 1.5);
      ctx.stroke();
    });
  }

  /** Island: everything that stands up: buildings, trees, bins, people. */
  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    const ctx = this.ctx;
    const s = this.s;
    const t = this.time;
    const spotStage = (i: number) => s.spots[i] - (this.landing(`spot-${i}`) ? 1 : 0);
    const wob = (key: string) => {
      const w = this.wob(key);
      return { rot: w.rot || undefined, lift: w.lift || undefined, scale: w.scale };
    };
    M.HOUSES.forEach(([x, y], i) =>
      add(x, y, () => {
        this.sprite('house', x, y, 150, { base: 0.12, alpha: seeThrough(x, y, 150), ...wob(`house:${i}`) });
      }),
    );
    add(M.FACTORY.x, M.FACTORY.y, () => {
      // The coal plant is painted without smoke: while it runs, the puffs come out of its chimney.
      this.sprite('kolencentrale', M.FACTORY.x, M.FACTORY.y, 215, { base: 0.1, alpha: seeThrough(M.FACTORY.x, M.FACTORY.y, 215), ...wob('factory') });
      if (s.factoryOff) this.drawTick(M.FACTORY.x + 62, M.FACTORY.y - 150, pulse);
    });
    add(M.LEVER.x, M.LEVER.y, () => {
      const w = this.wob('lever');
      ctx.save();
      ctx.translate(M.LEVER.x, M.LEVER.y);
      ctx.rotate(w.rot);
      this.drawSwitch(0, 0, this.leverShown);
      ctx.restore();
    });
    M.TREES.forEach((tr, i) => add(tr.x, tr.y, () => this.sprite(tr.art, tr.x, tr.y, 132, { alpha: seeThrough(tr.x, tr.y, 132), ...wob(`tree:${i}`) })));
    add(M.SHED.x, M.SHED.y, () => {
      this.sprite('workshop', M.SHED.x, M.SHED.y, 170, { alpha: seeThrough(M.SHED.x, M.SHED.y, 170), ...wob('shed') });
      if (this.millsDone() === M.MILLS.length) this.drawTick(M.SHED.x + 52, M.SHED.y - 150, pulse);
    });
    M.STUMPS.forEach(([x, y], i) => add(x, y, () => this.sprite('stump', x, y + 4, SIZE.stump, wob(`stump:${i}`))));
    M.BINS.forEach((b) =>
      add(b.x, b.y, () => {
        const active = this.near?.kind === 'throw' && this.near.bin === b.id;
        // The bin gives a little gulp when something lands in it.
        const gulp = (t - (this.arrive.get(`bin-${b.id}`) ?? -9)) / 0.3;
        const swallow = gulp > 0 && gulp < 1 ? Math.sin(Math.PI * gulp) * 0.2 : 0;
        this.sprite(`bin-${b.id}`, b.x, b.y, SIZE.bin, { scale: (active ? 1.12 : 1) + swallow + this.wob(`bin:${b.id}`).scale - 1 });
        const label = this.t.sorting.bins[b.id];
        ctx.font = "600 15px 'Fredoka Variable', sans-serif";
        const w = ctx.measureText(label).width + 16;
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(b.x - w / 2, b.y + 8, w, 22, 11);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, b.x, b.y + 20);
      }),
    );
    M.LITTER.forEach((l, i) => {
      if (s.picked.includes(l.id)) return;
      add(l.x, l.y, () => this.sprite(l.item, l.x, l.y + 6, SIZE.litter, { rot: ((i % 5) - 2) * 0.12, lift: pulse * 2 }));
    });
    s.strays.forEach((l) => {
      // Blown in by the wind: it tumbles over the grass, with a few hops, until it lies still.
      const u = this.tumbling(l);
      const rest = ((l.x + l.y) % 5 - 2) * 0.12;
      if (u === null) {
        add(l.x, l.y, () => this.sprite(l.item, l.x, l.y + 6, SIZE.litter, { rot: rest, lift: pulse * 2 }));
        return;
      }
      const ease = 1 - (1 - u) ** 2;
      const x = l.x - (1 - ease) * 260;
      const hop = Math.abs(Math.sin(u * Math.PI * 3)) * (1 - u) * 46;
      add(x, l.y, () => this.sprite(l.item, x, l.y + 6, SIZE.litter, { rot: rest - (1 - ease) * 9, lift: hop }));
    });
    add(M.NURSERY.x, M.NURSERY.y, () => this.sprite('crate', M.NURSERY.x, M.NURSERY.y + 6, SIZE.crate, wob('nursery')));

    s.spots.forEach((_, i) => {
      const n = spotStage(i);
      if (n < PLANTED) return;
      const [x, y] = M.SPOTS[i];
      add(x, y, () => {
        if (n < WATERED) {
          // Planted but still dry: it droops and asks for water.
          this.sprite('g-sprout', x, y + 4, 28, { shadow: false, rot: -0.25 });
          drawThirst(ctx, x + 16, y - 40 - pulse * 4);
          return;
        }
        // Watered: first the sprout stretches, then it slowly becomes a tree.
        const age = this.grown.has(i) ? t - this.grown.get(i)! : GROW_TIME;
        const sprout = GROW_TIME * 0.25;
        if (age < sprout) {
          this.sprite('g-sprout', x, y + 4, 28 + (age / sprout) * 18, { shadow: false, rot: Math.sin(t * 5) * 0.05 });
        } else {
          const size = Math.min(1, 0.3 + (0.7 * (age - sprout)) / (GROW_TIME - sprout));
          // A little below the middle of the earth, so the trunk stands in the patch and not on its far edge.
          const foot = y + 3 + 5 * size;
          this.sprite(i % 2 ? 'tree' : 'g-pine', x, foot, 132, { scale: size, alpha: seeThrough(x, foot, 132 * size), rot: this.wob(`spot:${i}`).rot });
        }
      });
    });
    M.MILLS.forEach(([x, y], i) =>
      add(x, y, () => {
        // A windmill goes up part by part: pole, dynamo, blades. Then it starts to turn.
        const since = this.raised.get(i);
        const going = since === undefined ? 1 : (t - since) / RISE;
        const stage = s.mills[i] < 1 || going < 0 ? 0 : Math.min(3, 1 + Math.floor(going * 3));
        drawMill(ctx, x, y, stage, t + i * 0.7 + this.wob(`mill:${i}`).spin, going >= 1);
        if (stage === 0 && s.mills[i] < 1) this.drawSecret(x, y, i);
        if (stage === 0 && s.mills[i] < 1 && this.workshopOpen() && s.carry?.kind === 'kit') {
          // Carrying a kit: the free building places light up.
          ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.4})`;
          ctx.lineWidth = 4;
          ellipse(ctx, x, y, 34 + pulse * 4, 13 + pulse * 2);
          ctx.stroke();
        }
      }),
    );
    M.FLOWERS.forEach((f, i) => {
      const key = `f${i}`;
      if (s.wild.includes(i) || !this.visible(key, f.at)) return;
      add(f.x, f.y, () =>
        this.sprite(f.art, f.x, f.y, plantH(f.art), { scale: this.pop(this.appeared.get(key)!), rot: Math.sin(t * 1.5 + i) * 0.05 }),
      );
    });
    // Oma stands in her shop (drawShop).
    M.NPCS.filter((n) => n.id !== 'oma').forEach((n) =>
      add(n.x, n.y, () => drawPerson(ctx, n.x, n.y, LOOKS[n.id], poseOf(n, t))),
    );
  }

  /** The steps of the job at hand, as a little checklist. */
  protected steps(quest: QuestId): Hud['steps'] {
    const s = this.s;
    const w = this.t.world.steps;
    const carry = s.carry?.kind;
    if (carry === 'seed') return [{ text: w.sow, done: false }];
    switch (quest) {
      case 'litter':
        return [
          { text: w.pick, done: carry === 'litter' },
          { text: w.sort, done: false },
        ];
      case 'trees': {
        if (!s.tools) return [{ text: w.sam, done: false }];
        const i = this.spotToDo();
        const n = i < 0 ? 0 : s.spots[i];
        return [
          { text: w.dig, done: n >= HOLE },
          { text: w.sapling, done: n >= PLANTED || (n === HOLE && carry === 'sapling') },
          { text: w.plant, done: n >= PLANTED },
          { text: w.fetchWater, done: n >= WATERED || (n === PLANTED && s.carry?.kind === 'can' && !s.carry.empty) },
          { text: w.water, done: n >= WATERED },
        ];
      }
      case 'wind':
        return [
          { text: w.puzzle, done: carry === 'kit' },
          { text: w.carry, done: false },
          { text: w.build, done: false },
        ];
      case 'factory':
        return [{ text: w.lever, done: false }];
      default:
        return [];
    }
  }

  /** Which puzzle the workshop shows: one for every windmill, each a bit harder. */
  workshopLevel(): number {
    return this.millsDone();
  }

  takeKit() {
    if (this.s.carry) return;
    this.pickUp({ kind: 'kit' }, M.SHED.x, M.SHED.y - 40);
    this.note(this.t.world.hints.gotKit);
    this.save();
  }
}
