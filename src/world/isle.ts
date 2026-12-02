import { fmt, type Strings } from '../i18n';
import { play } from '../lib/sound';
import { drawLever, drawMill, drawSpot, drawThirst, ellipse, INK, LOOKS, mix, type Look, type Pose } from './draw';
import { dollTall, drawPerson, faceOf } from './doll';
import { bubbles, dist, halves, Engine, type Circle, type Held, type Hud, type Inter, type IsleAct, type IsleState, type Offer, type Place, type Poke } from './engine';
import { activeJob, count, freshJob, fullJob, isDone, isleHealth, stageAt, stateOf, tendTotal } from './isles/progress';
import type { CraftJob, EscortJob, IsleDef, IsleText, Job, JobText, Pic, PuzzleSpec, PuzzleText, SortJob, SwitchJob, TendJob } from './isles/types';

/** How big the little kids you bring to school are, next to you. */
const LITTLE = 0.72;
import type { Style } from './looks';
import type { RoomSpot } from './rooms';
import { plantH, SIZE } from './sizes';
import { Traffic, trafficArt, type Person, type VKind } from './traffic';
import { randomLook, Walkers } from './walkers';

// The game on every island after Kanjereiland. Walking, carrying, the shop and so on come
// from Engine; here is only what an island's description (IsleDef) asks for: its jobs.
// Jobs are done one after the other, and only the job at hand can be worked on.

/** What the puzzle screen needs to know. */
/** `levels` lists which rounds are solved when the rounds are levels played one after another in the same room. */
export type PuzzleInfo = { spec: PuzzleSpec; text: PuzzleText; round: number; kit?: string; levels?: boolean[] };

/** Pictures that sway when you poke them, and buildings you knock on; everything else you look at. */
const SWAYS = new Set(['tree', 'palm', 'g-pine', 'sla', 'carrot', 'tomaat', 'koraal', 'koraal-wit']);
const KNOCKS = new Set(['house', 'flat', 'school', 'klimaatlab', 'schuur', 'station', 'labtent', 'duikschool', 'strandhut', 'busdepot', 'zonnewinkel', 'zaadkraam']);
const pokeHow = (art: string): Pick<Poke, 'verb' | 'how' | 'colour'> =>
  SWAYS.has(art) ? { verb: 'shake', how: 'shake', colour: '#5cc46a' }
  : KNOCKS.has(art) ? { verb: 'knock', how: 'bounce', colour: '#ffd23f' }
  : { verb: 'look', how: 'bounce', colour: '#ffffff' };

/** Houses where somebody lives: knock, and they come to the door for a chat (unless there is a game inside). */
const isHome = (art: string) => art === 'house' || art.startsWith('huis-');

const tagOf = (kind: 'sort' | 'bring' | 'kit', job: number, id = '') => `${kind}:${job}:${id}`;

export class IsleEngine extends Engine {
  protected def: IsleDef;
  protected st: IsleState;
  protected txt: IsleText;
  /** tend: the place the player worked on last, so the arrow stays with it. */
  protected focus = -1;
  /** The puzzle that is open, as job and round. */
  protected open: { job: number; round: number } | null = null;
  /** The streets with their cars, on an island that has them. */
  protected traffic: Traffic | null = null;
  /** People walking over the pavement. */
  protected walkers: Walkers | null = null;
  protected fleetFor = -2; // the job the cars were last chosen for
  protected honkTold = -99;
  /** The bike the player rides (a place of a `ride` job), and where bikes were left behind. */
  protected ride: { j: number; i: number } | null = null;
  protected parked = new Map<string, [number, number]>();
  /** Somebody at the door of a house (a prop), since when: they come out when you knock. */
  protected atDoor: { i: number; t0: number } | null = null;
  /** escort: the child that walks with you, hand in hand, over the trail you walked. */
  protected lead: {
    job: number; i: number; x: number; y: number; trail: [number, number][]; stuck: boolean;
    pose: Pose; say: string; sayUntil: number;
  } | null = null;

  constructor(
    canvas: HTMLCanvasElement, t: Strings, style: Style, onHud: (hud: Hud) => void, onPlace: (place: Place, animal?: string) => void,
    def: IsleDef, index: number,
  ) {
    super(canvas, t, style, onHud, onPlace, def.geo);
    this.def = def;
    this.isleIndex = index;
    this.txt = t.isles[def.id];
    this.st = stateOf(this.s.isles[def.id], def);
    this.s.isles[def.id] = this.st;
    this.p.x = this.st.x;
    this.p.y = this.st.y;

    const arts = ['wrench', 'tool-lever', ...def.props.flatMap((p) => [p.art, p.art2 ?? p.art])];
    for (const job of def.jobs) {
      if (job.kind === 'sort') arts.push(...job.items.flatMap((i) => (i.grows ? [i.art, i.grows] : [i.art])), ...job.bins.map((b) => b.art));
      if (job.kind === 'tend') {
        arts.push(...job.stations.map((s) => s.art), ...(job.spotArt ?? []), ...job.looks.flatMap((l) => (l && l.art !== '$' ? [l.art] : [])));
        arts.push(...job.stages.map((s) => (s.kind === 'work' ? s.tool : s.item)));
        if (job.cover) arts.push(job.cover.art);
      }
      if (job.kind === 'craft') arts.push(...job.doors.map((d) => d.art), ...(job.kit ? [job.kit] : []), ...(job.built ? [job.built.art] : []), ...(job.roofs ?? []).map((r) => r.art));
    }
    if (def.roads) {
      this.traffic = new Traffic(def.roads);
      this.walkers = new Walkers(def.roads);
      arts.push(...trafficArt());
      // No flowers on the street.
      this.pathPts.push(...this.traffic.points());
    }
    for (const job of def.jobs) if (job.kind === 'escort') arts.push(...job.kids.map((k) => k.face));
    if (def.jobs.some((job) => job.kind === 'tend' && job.ride) || def.roads?.fleet.some((f) => f.kinds.includes('bike'))) arts.push('bike-frame', 'bike-d', 'bike-u');
    this.load(arts);
  }

  override start() {
    super.start();
    if (!this.st.seen) {
      // The first time on this island: Bo tells what is wrong here. It only counts as told
      // once the player has heard it all, so closing the app halfway does not lose it.
      this.s.started = true;
      const first = this.def.jobs[0];
      // When arriving by boat, Bo waits until you have stepped ashore.
      this.onceAshore(() =>
        this.say('bo', bubbles([...halves(this.txt.intro), this.txt.jobs[first.id].intro]), () => {
          this.st.seen = true;
          this.save();
        }),
      );
    }
  }

  // ---------- the puzzle screen ----------

  /** The puzzle that was just opened. */
  puzzle(): PuzzleInfo | null {
    if (!this.open) return null;
    const job = this.def.jobs[this.open.job] as CraftJob;
    const rounds = job.puzzles.length;
    const text = this.txt.jobs[job.id].puzzle!;
    // Played again after the job is done: levels in a row, and nothing to carry out (the kits were all built).
    const again = this.replayable(job) && isDone(job, this.st.jobs[this.open.job]);
    // One door with several rounds and no kit to carry out: the rounds are levels you play in a row.
    const levels = (job.doors.length === 1 && !job.kit && rounds > 1) || again ? this.st.jobs[this.open.job].slice(0, rounds).map(Boolean) : undefined;
    return {
      spec: job.puzzles[this.open.round],
      text: again && job.kit ? { ...text, take: this.gen().replayEnd } : text,
      round: this.open.round,
      kit: again ? undefined : job.kit,
      levels,
    };
  }

  /**
   * A puzzle that is levels in a row in one building (no game room of its own): it can be played again once done.
   * A kit is not handed out a second time (puzzleSolved only rewards a level once).
   */
  protected replayable(job: CraftJob): boolean {
    return job.doors.length === 1 && job.puzzles.length > 1 && !job.doors[0].room;
  }

  /** Switches the open room to another level. */
  puzzleLevel(round: number) {
    if (this.open) this.open = { ...this.open, round };
  }

  /** The open puzzle was solved. With `stay` the room stays open for the next level. */
  puzzleSolved(stay = false) {
    const now = this.open;
    if (!stay) this.open = null;
    if (!now) return;
    const job = this.def.jobs[now.job] as CraftJob;
    const done = this.st.jobs[now.job];
    if (done[now.round]) return;
    done[now.round] = 1;
    const door = job.doors[job.doors.length > 1 ? now.round : 0];
    if (job.kit) {
      // You walk out with a kit; the job moves on when it is built.
      this.pickUp({ kind: 'thing', art: job.kit, tag: tagOf('kit', now.job) }, door.x, door.y - 40);
      this.note(this.jt(job).hints?.kit ?? '');
    } else {
      this.reward(now.job, door.x, door.y - door.h * 0.5);
    }
    this.save();
  }

  /** For testing: everything before job `to` is finished, the rest is as new. 'points' gives ten climate points. */
  debugJob(to: number | 'points') {
    if (to === 'points') return this.debug('points');
    const st = this.st;
    this.s.carry = null;
    this.s.toldPoints = true;
    st.seen = true;
    st.jobs = this.def.jobs.map((job, i) => (i < to ? fullJob(job) : freshJob(job)));
    st.picked = this.def.jobs.flatMap((job, i) => (job.kind === 'sort' && i < to ? job.items.map((item) => tagOf('sort', i, item.id)) : []));
    st.tools = this.def.jobs.flatMap((job, i) => (job.kind === 'tend' && i < to ? [i] : []));
    this.dialog = null;
    this.finished = false;
    this.anim = null;
    this.flights = [];
    this.later = [];
    this.arrive.clear();
    this.appeared.clear();
    this.focus = -1;
    this.shown = this.health();
    this.rewards = [];
    this.known.clear();
    this.g.animals.forEach((a) => this.reached(a.at) && this.known.add(a.id));
    this.save();
  }

  /** The names of the jobs, for the testing screen. */
  jobTitles(): string[] {
    return this.def.jobs.map((job) => this.jt(job).title);
  }

  // ---------- helpers ----------

  protected jt(job: Job): JobText {
    return this.txt.jobs[job.id];
  }

  protected active(): number {
    return activeJob(this.def, this.st);
  }

  protected gen() {
    return this.t.world.isle;
  }

  /** A job moved on: points, and when it is finished Bo reacts and explains the next one. */
  protected reward(j: number, x: number, y: number) {
    const job = this.def.jobs[j];
    this.cheer(x, y);
    this.earn(job.points, x, y - 26);
    if (!isDone(job, this.st.jobs[j])) return;
    const next = this.active();
    // On a smoggy island Bo points out that the air is getting cleaner, and it visibly starts to.
    const clearer = next >= 0 && this.g.theme.smog ? [this.t.world.isle.clearer] : [];
    this.clearAir();
    const lines = bubbles([this.jt(job).done, clearer, next >= 0 ? this.jt(this.def.jobs[next]).intro : []]);
    play('win');
    this.focus = -1;
    this.say('bo', lines, next < 0 ? () => (this.finished = true) : undefined);
  }

  protected carried(): { kind: string; job: number; id: string } | null {
    const c = this.s.carry;
    if (c?.kind !== 'thing') return null;
    const [kind, job, id] = c.tag.split(':');
    return { kind, job: Number(job), id };
  }

  protected hasTool(j: number): boolean {
    return this.st.tools.includes(j);
  }

  /** tend: the place to finish first: the one you were busy with, else the nearest. */
  protected placeToDo(job: TendJob, done: number[]): number {
    const total = tendTotal(job);
    if (this.focus >= 0 && done[this.focus] < total) return this.focus;
    const open = job.spots.map(([x, y], i) => ({ x, y, i })).filter((p) => done[p.i] < total);
    return this.nearest(open)?.i ?? -1;
  }

  /** tend: where a step's text sits in the job's lists (a `bring` step has two lines: fetch and use). */
  protected lineOf(job: TendJob, stage: number): number {
    return job.stages.slice(0, stage).reduce((n, s) => n + (s.kind === 'bring' ? 2 : 1), 0);
  }

  protected picOf(job: TendJob, i: number, steps: number): Pic | null {
    const look = job.looks[Math.min(steps, job.looks.length - 1)];
    if (!look) return null;
    return look.art === '$' ? { ...look, art: job.spotArt?.[i] ?? '' } : look;
  }

  // ---------- island: rules ----------

  protected override health(): number {
    return this.def ? isleHealth(this.def, this.st) : 0;
  }

  protected override storePlace() {
    if (!this.st) return;
    this.st.x = Math.round(this.p.x);
    this.st.y = Math.round(this.p.y);
  }

  protected override animalInfo(id: string) {
    return this.txt.animals[id];
  }

  protected override speaker(who: string) {
    const npc = this.def.npcs.find((n) => n.id === who);
    if (npc) return { name: this.txt.npcs[who].name, face: faceOf(npc.look) };
    const other = this.passerby(who);
    return other ? { name: other.name, face: faceOf(other.look) } : super.speaker(who);
  }

  /**
   * Somebody without a job you can still talk to: a person walking around (`walker:3`) or a child at
   * school (`kid:4:1`, job and child). Their name, how they look and what kind of person they are.
   */
  protected passerby(who: string): { name: string; look: Look; kind: 'kid' | 'adult' | 'old'; walker?: number } | null {
    const [what, a, b] = who.split(':');
    const names = this.t.world.chatter.names;
    if (what === 'walker') {
      const w = this.walkers?.list.find((v) => v.id === Number(a));
      if (!w) return null;
      const list = names[w.kind];
      return { name: list[w.id % list.length], look: w.look, kind: w.kind, walker: w.id };
    }
    if (what === 'home') {
      // Every house has its own people: always the same for the same house.
      const i = Number(a);
      const kind = (['adult', 'old', 'kid', 'adult'] as const)[i % 4];
      const list = names[kind];
      return { name: list[(i * 5 + 2) % list.length], look: randomLook(i * 31 + 11, kind), kind };
    }
    if (what === 'kid') {
      const job = this.def.jobs[Number(a)];
      const kid = job?.kind === 'escort' ? job.kids[Number(b)] : undefined;
      return kid ? { name: kid.id[0].toUpperCase() + kid.id.slice(1), look: kid.look, kind: 'kid' } : null;
    }
    return null;
  }

  /** No factory here; but there may be traffic, and a child walking with you. */
  protected override ambient(dt: number) {
    // Bikes stay on land: at the pier you get off.
    const pier = this.g.pier;
    if (this.ride && this.p.y > pier.y - 6 && Math.abs(this.p.x - (pier.x + pier.w / 2)) < pier.w) this.dismount();
    const tr = this.traffic;
    if (!tr) return;
    const j = this.active();
    // After the lever: bikes and the bus get green first.
    tr.priority = this.def.jobs.some((job, k) => job.kind === 'switch' && isDone(job, this.st.jobs[k]));
    if (j !== this.fleetFor) {
      const first = this.fleetFor === -2;
      this.fleetFor = j;
      const viewW = this.vw / this.zoom;
      const viewH = this.vh / this.zoom;
      const seen = (x: number, y: number) => x > this.cam.x - 150 && x < this.cam.x + viewW + 150 && y > this.cam.y - 150 && y < this.cam.y + viewH + 200;
      tr.setFleet(this.fleet(), first ? undefined : seen);
    }
    // More people out on the street as the air gets cleaner; never a crowd.
    this.walkers?.setCount(3 + Math.round((this.health() / 100) * 3));
    const gen = this.gen();
    // Whoever you are talking with, or walking up to for a chat, stands still and looks at you.
    const hold = new Set<number>();
    for (const who of [this.dialog?.who, this.want?.split('|')[9]]) if (who?.startsWith('walker:')) hold.add(Number(who.split(':')[1]));
    this.walkers?.update(dt, this.time, tr, this.p, () => {
      const lines = this.health() < 35 ? gen.greetSick : gen.greet;
      return lines[Math.floor(Math.random() * lines.length)];
    }, hold);
    const people: Person[] = [{ x: this.p.x, y: this.p.y, player: true }, ...(this.walkers?.people() ?? [])];
    if (this.lead) people.push({ x: this.lead.x, y: this.lead.y });
    // Cars wait for an animal on a zebra crossing too.
    this.g.animals.forEach((a, i) => {
      if (a.swim || (a.fly && !this.roams.has(a.id)) || !this.visible(a.id, a.at)) return;
      const pos = this.animalAt(a, i);
      if (pos.lift < 20) people.push({ x: pos.x, y: pos.y });
    });
    const honks = tr.update(dt, people);
    // Only what is near is heard.
    const heard = honks.filter((h) => dist(h.x, h.y, this.p.x, this.p.y) < 600);
    if (heard.some((h) => !h.bike && !(this.ride && h.who.player))) play('honk');
    if (heard.some((h) => h.bike)) play('bell');
    if (honks.length) {
      // On a bike you belong on the street: the cars only wait for you.
      if (honks.some((h) => h.who.player && !h.bike) && !this.ride && this.time - this.honkTold > 8 && !this.dialog) {
        this.honkTold = this.time;
        this.note(this.gen().honk);
      }
    }
    this.leadOn(dt);
  }

  /** Which cars drive now: the list after the last job that is done. */
  protected fleet(): VKind[] {
    const roads = this.def.roads!;
    const j = this.active();
    let kinds = roads.fleet[0].kinds;
    for (const stage of roads.fleet) {
      const k = this.def.jobs.findIndex((job) => job.id === stage.after);
      if (stage.after === undefined || j < 0 || (k >= 0 && j > k)) kinds = stage.kinds;
    }
    return kinds;
  }

  /** escort: the child follows your trail, but only steps onto a street at a crossing where that is safe. */
  protected leadOn(dt: number) {
    const L = this.lead;
    const tr = this.traffic;
    if (!L) return;
    const p = this.p;
    const job = this.def.jobs[L.job] as EscortJob;
    const hints = this.jt(job).hints ?? {};
    // A jump (testing, the boat): the child just comes along.
    if (dist(L.x, L.y, p.x, p.y) > 600) {
      L.x = p.x - 30;
      L.y = p.y + 6;
      L.trail = [];
      L.stuck = false;
    }
    const last = L.trail[L.trail.length - 1] ?? [L.x, L.y];
    if (dist(p.x, p.y, last[0], last[1]) > 10) L.trail.push([p.x, p.y]);
    // Came back for the child: it takes your hand again, from here.
    if (L.stuck && dist(p.x, p.y, L.x, L.y) < 80) {
      L.trail = [[p.x, p.y]];
      L.stuck = false;
    }
    let budget = 205 * dt;
    let moved = false;
    while (!L.stuck && budget > 0 && L.trail.length && dist(L.x, L.y, p.x, p.y) > 42) {
      const [tx, ty] = L.trail[0];
      if (tr && !tr.onRoad(L.x, L.y, -6) && tr.onRoad(tx, ty, -6)) {
        const c = tr.crossingAt(tx, ty);
        if (!c) {
          L.stuck = true;
          this.kidSays(hints.notHere ?? '', true);
          break;
        }
        if (!c.ok) {
          this.kidSays(hints.waitGreen ?? '', false);
          break;
        }
      }
      const d = dist(L.x, L.y, tx, ty);
      const fx = L.x;
      const fy = L.y;
      if (d <= budget) {
        L.x = tx;
        L.y = ty;
        budget -= d;
        L.trail.shift();
      } else {
        L.x += ((tx - L.x) / d) * budget;
        L.y += ((ty - L.y) / d) * budget;
        budget = 0;
      }
      const mx = L.x - fx;
      const my = L.y - fy;
      if (Math.abs(mx) > Math.abs(my) * 0.8) {
        L.pose.facing = 'side';
        L.pose.flip = mx < 0;
      } else if (my) L.pose.facing = my > 0 ? 'down' : 'up';
      moved = true;
    }
    L.pose.moving = moved;
    if (moved) L.pose.phase += dt * 11;
    L.pose.time = this.time;
    if (dist(L.x, L.y, job.goal.x, job.goal.y) < 150) {
      const done = this.st.jobs[L.job];
      done[L.i] = 1;
      this.appeared.set(`kid:${L.job}:${L.i}`, this.time);
      const j = L.job;
      this.lead = null;
      this.note(hints.there ?? '');
      this.reward(j, job.goal.x, job.goal.y - 90);
      this.save();
    }
  }

  /** The little ones you bring to school: younger than you, so drawn smaller. */
  protected drawLittle(x: number, y: number, look: Look, pose: Pose) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(LITTLE, LITTLE);
    drawPerson(ctx, 0, 0, look, pose);
    ctx.restore();
  }

  protected kidSays(text: string, sad: boolean) {
    const L = this.lead!;
    if (L.say === text && this.time < L.sayUntil) return;
    if (sad) play('bad');
    L.say = text;
    L.sayUntil = this.time + 3;
  }

  /** Walking on the street where there is no crossing costs the route finder a lot: it goes round by a crossing. */
  protected override stepCost(x: number, y: number): number {
    const tr = this.traffic;
    return tr && !this.ride && tr.onRoad(x, y, 4) && !tr.crossingAt(x, y) ? 9 : 0;
  }

  // ---------- bikes ----------

  /** Where a bike of a `ride` job stands now. */
  protected bikeAt(j: number, i: number): [number, number] {
    return this.parked.get(`${j}:${i}`) ?? (this.def.jobs[j] as TendJob).spots[i];
  }

  protected isRidden(j: number, i: number): boolean {
    return this.ride?.j === j && this.ride.i === i;
  }

  protected override riding(): string | null {
    return this.ride ? 'bike' : null;
  }

  protected override inertia(): number {
    return this.ride ? 4.5 : 0;
  }

  protected override speed(): number {
    return super.speed() * (this.ride ? 1.9 : 1);
  }

  /** Doing anything else than riding: get off the bike first. */
  protected override beforeAction(a: Inter) {
    const op = a.kind === 'isle' ? a.isle?.op : undefined;
    if (this.ride && op !== 'ride' && op !== 'unride') this.dismount();
  }

  /** Off the bike: it stays right beside you (not on the street; then it goes back to its own place). */
  protected dismount() {
    const r = this.ride;
    if (!r) return;
    this.ride = null;
    const p = this.p;
    const x = p.x + (p.flip ? 34 : -34);
    const y = p.y + 4;
    const key = `${r.j}:${r.i}`;
    if (this.traffic?.onRoad(x, y, 30) || !this.walkable(x, y)) this.parked.delete(key);
    else this.parked.set(key, [x, y]);
    this.hopAt = this.time;
    play('flip');
  }

  protected override leverNow(): number {
    const j = this.def.jobs.findIndex((job) => job.kind === 'switch');
    return j < 0 ? 0 : this.st.jobs[j][0] / (this.def.jobs[j] as SwitchJob).pulls;
  }

  protected override idleTool(): Held | null {
    const j = this.active();
    const job = this.def.jobs[j];
    if (!job || job.kind !== 'tend' || !this.hasTool(j)) return null;
    const work = job.stages.find((s) => s.kind === 'work');
    return work?.kind === 'work' ? { kind: 'tool', art: work.tool } : null;
  }

  /** Everything on this island that is just there to poke at, and the buildings that are done. */
  protected override scenery(poke: (p: Poke, range?: number) => void) {
    const st = this.st;
    const active = this.active();
    this.def.props.forEach((p, i) => {
      if (p.gone !== undefined && (active < 0 || active > p.gone)) return;
      // A building with a game inside has a button of its own; a house that gets solar panels has the job's.
      if (p.room || this.roofSite(p.x, p.y)) return;
      const art = p.heal !== undefined && this.reached(p.heal) ? p.art2! : p.art;
      poke({ key: `prop:${i}`, x: p.x, y: p.y, tall: p.h, art, say: art, ...pokeHow(art) }, (p.r ?? 20) + 34);
    });
    this.def.jobs.forEach((job, j) => {
      const done = st.jobs[j];
      const finished = isDone(job, done);
      const tick = (key: string, x: number, y: number, tall: number, art: string, range: number) =>
        poke({ key, x, y, tall, art, verb: 'done', how: 'bounce', say: 'done', colour: '#3fbf63' }, range);
      if (job.kind === 'craft') {
        const rounds = job.puzzles.length;
        job.doors.forEach((d, k) => {
          const solved = job.doors.length > 1 ? done[k] : done.slice(0, rounds).every(Boolean);
          if (solved && !d.room) tick(`door:${j}:${k}`, d.x, d.y, d.h, d.art, d.r + 22);
        });
        if (job.built && !job.roofs) job.sites?.forEach(([x, y], i) => done[rounds + i] && poke({ key: `site:${j}:${i}`, x, y, tall: job.built!.h, art: job.built!.art, say: job.built!.art, ...pokeHow(job.built!.art) }, 50));
      }
      if (job.kind === 'tend') {
        const total = tendTotal(job);
        job.spots.forEach(([x, y], i) => {
          if (done[i] < total || job.ride) return;
          const pic = this.cropAt(x, y) ? null : this.picOf(job, i, job.stages.length);
          if (pic) poke({ key: `spot:${j}:${i}`, x, y, tall: pic.h, art: pic.art, say: pic.art, ...pokeHow(pic.art) }, 48);
        });
        job.stations.forEach((s) => poke({ key: `station:${j}:${s.id}`, x: s.x, y: s.y, tall: s.h, art: s.art, say: s.art, ...pokeHow(s.art) }, (s.r ?? 30) + 30));
      }
      if (job.kind === 'sort') {
        job.bins.forEach((b) => poke({ key: `bin:${j}:${b.id}`, x: b.x, y: b.y, tall: b.h, art: b.art, say: finished ? 'done' : b.art, ...pokeHow(b.art), ...(finished ? { verb: 'done' as const } : {}) }, 50));
      }
      if (job.kind === 'switch' && finished) tick(`switch:${j}`, job.x, job.y, 100, 'tool-lever', 60);
    });
  }

  /**
   * Whether a crop of a harvest job that has begun grows (or grew) at this place. The sprouts of the
   * sowing job become those crops, so they are not drawn any more.
   */
  protected cropAt(x: number, y: number): boolean {
    const active = this.active();
    return this.def.jobs.some(
      (job, j) => job.kind === 'sort' && (active < 0 || active >= j) && job.items.some((it) => it.grows && Math.abs(it.x - x) < 20 && Math.abs(it.y - y) < 20),
    );
  }

  /** Whether a craft job builds a kit onto the roof of the building at (x, y). */
  protected roofSite(x: number, y: number) {
    return this.def.jobs.some((job) => job.kind === 'craft' && job.roofs && job.sites?.some(([sx, sy]) => sx === x && sy === y));
  }

  /** The picture of a building at (x, y) once a kit was built onto its roof, if so. */
  protected roofAt(x: number, y: number): string | undefined {
    for (const [j, job] of this.def.jobs.entries()) {
      if (job.kind !== 'craft' || !job.roofs || !job.sites) continue;
      const i = job.sites.findIndex(([sx, sy]) => sx === x && sy === y);
      if (i < 0 || !this.st.jobs[j][job.puzzles.length + i]) continue;
      const since = this.appeared.get(`site:${j}:${i}`);
      if (since === undefined || since <= this.time) return job.roofs[i].art;
    }
    return undefined;
  }

  /** Buildings with a game inside: those that just stand there, and workplaces whose job is done. */
  protected override roomSpots(): RoomSpot[] {
    const list: RoomSpot[] = [];
    this.def.props.forEach((p, i) => p.room && list.push({ key: `prop:${i}`, x: p.x, y: p.y, h: p.h, r: p.r ?? 40, art: p.art, room: p.room }));
    this.def.jobs.forEach((job, j) => {
      if (job.kind !== 'craft') return;
      const done = this.st.jobs[j];
      const rounds = job.puzzles.length;
      job.doors.forEach((d, k) => {
        const solved = job.doors.length > 1 ? done[k] : done.slice(0, rounds).every(Boolean);
        if (d.room && solved) list.push({ key: `door:${j}:${k}`, x: d.x, y: d.y, h: d.h, r: d.r, art: d.art, room: d.room });
      });
    });
    return list;
  }

  protected override roomSave(key: string): string {
    return `${this.def.id}:${key}`;
  }

  protected override animalMay(x: number, y: number): boolean {
    const tr = this.traffic;
    return !tr || !tr.onRoad(x, y, 10) || tr.crossingAt(x, y)?.kind === 'zebra';
  }

  protected override animalCrossings(): [number, number][][] {
    return this.traffic?.zebraEnds() ?? [];
  }

  protected override solids(): Circle[] {
    const list: Circle[] = [...this.shopSolids()];
    const active = this.active();
    for (const p of this.def.props) {
      if (p.r && !(p.gone !== undefined && (active < 0 || active > p.gone))) list.push({ x: p.x, y: p.y - p.r * 0.5, r: p.r });
    }
    this.def.npcs.forEach((n) => list.push({ x: n.x, y: n.y - 4, r: 13 }));
    this.def.jobs.forEach((job, j) => {
      if (job.kind === 'sort') job.bins.forEach((b) => list.push({ x: b.x, y: b.y - 10, r: 24 }));
      if (job.kind === 'tend') job.stations.forEach((s) => s.r && list.push({ x: s.x, y: s.y - s.r * 0.4, r: s.r }));
      if (job.kind === 'craft') {
        job.doors.forEach((d) => list.push({ x: d.x, y: d.y - d.r * 0.7, r: d.r }));
        const rounds = job.puzzles.length;
        if (!job.roofs) job.sites?.forEach(([x, y], i) => this.st.jobs[j][rounds + i] && list.push({ x, y, r: 12 }));
      }
      if (job.kind === 'switch') list.push({ x: job.x, y: job.y - 8, r: 20 });
    });
    if (this.traffic) {
      list.push(...this.traffic.solids());
      this.traffic.poles().forEach((pl) => list.push({ x: pl.x, y: pl.y - 4, r: 9 }));
    }
    return list;
  }

  protected override blocked(): [number, number, number][] {
    const list: [number, number, number][] = this.def.props.map((p) => [p.x, p.y, (p.r ?? 20) + 24]);
    for (const job of this.def.jobs) {
      if (job.kind === 'sort') job.bins.forEach((b) => list.push([b.x, b.y, 50]));
      if (job.kind === 'tend') {
        job.spots.forEach(([x, y]) => list.push([x, y, 46]));
        job.stations.forEach((s) => list.push([s.x, s.y, 70]));
      }
      if (job.kind === 'craft') {
        job.doors.forEach((d) => list.push([d.x, d.y - 30, d.r + 50]));
        if (!job.roofs) job.sites?.forEach(([x, y]) => list.push([x, y, 46]));
      }
      if (job.kind === 'switch') list.push([job.x, job.y, 44]);
    }
    return list;
  }

  /** Everything of the job at hand that can be pressed, and the people to talk to. */
  protected override offers(offer: Offer) {
    const st = this.st;
    const j = this.active();
    const job = this.def.jobs[j];
    const isle = (x: number, y: number, range: number, act: Omit<IsleAct, 'job'>, job = j) => offer('isle', x, y, range, { isle: { ...act, job } });
    const w = this.t.world.actions;
    const hold = this.carried();

    this.def.npcs.forEach((n) => isle(n.x, n.y, 62, { op: 'talk', id: n.id, label: w.talk, art: faceOf(n.look), tall: dollTall(n.look) + 8 }));
    // Bikes that are whole again: hop on. On a bike: get off (only when nothing else is in reach).
    if (this.ride) offer('isle', this.p.x, this.p.y, 1, { isle: { op: 'unride', job: this.ride.j, label: this.gen().unride, art: 'bike', tall: 96 } });
    this.def.jobs.forEach((other, k) => {
      if (other.kind !== 'tend' || !other.ride) return;
      const total = tendTotal(other);
      other.spots.forEach((_, i) => {
        if (st.jobs[k][i] < total || this.isRidden(k, i)) return;
        const [x, y] = this.bikeAt(k, i);
        isle(x, y, 60, { op: 'ride', i, label: this.gen().ride, art: 'bike', tall: 80 }, k);
      });
    });
    // Knock on a house where somebody lives (not while carrying a solar panel for its roof).
    if (this.carried()?.kind !== 'kit') {
      this.def.props.forEach((p, i) => {
        if (p.room || !isHome(p.art) || (p.gone !== undefined && (j < 0 || j > p.gone))) return;
        isle(p.x, p.y, (p.r ?? 40) + 30, { op: 'knock', i, label: this.gen().knock, art: p.art, tall: p.h });
      });
    }
    // Everybody can be talked to: people walking around, and the children at school.
    this.walkers?.list.forEach((p) => p.alpha > 0.8 && isle(p.x, p.y, 58, { op: 'chat', id: `walker:${p.id}`, label: w.talk, art: faceOf(p.look), tall: (dollTall(p.look) + 6) * p.scale }));
    this.def.jobs.forEach((other, k) => {
      if (other.kind !== 'escort') return;
      other.kids.forEach((kid, i) => {
        if (!st.jobs[k][i]) return;
        const [px, py] = other.play[i % other.play.length];
        isle(px, py, 58, { op: 'chat', id: `kid:${k}:${i}`, label: w.talk, art: faceOf(kid.look), tall: 80 * LITTLE }, k);
      });
    });
    // The button on a walkers' light: press, wait for green, cross.
    this.traffic?.poles().forEach((pl) => pl.walk !== undefined && isle(pl.x, pl.y, 60, { op: 'button', i: pl.walk, label: this.gen().button, art: 'voet-groen', tall: 112 }));

    // Buildings of other jobs: you can walk up to them, and hear why you cannot go in.
    // A finished job whose puzzle is levels in a row (the bus routes) can be played again there.
    // A lever for later says so too.
    this.def.jobs.forEach((other, k) => {
      if (other.kind === 'switch' && k !== j && !isDone(other, st.jobs[k])) isle(other.x, other.y, 72, { op: 'closed', label: this.jt(other).labels[0], art: 'tool-lever', tall: 100 }, k);
      if (other.kind === 'craft' && k !== j && isDone(other, st.jobs[k]) && this.replayable(other)) {
        const d = other.doors[0];
        isle(d.x, d.y, d.r + 22, { op: 'replay', label: this.gen().replay, art: d.art, tall: d.h }, k);
      }
      if (other.kind !== 'craft' || k === j || isDone(other, st.jobs[k])) return;
      other.doors.forEach((d) => isle(d.x, d.y, d.r + 22, { op: 'closed', label: w.enter, art: d.art, tall: d.h }, k));
    });
    if (!job) return;
    const text = this.jt(job);
    const done = st.jobs[j];

    if (job.kind === 'sort') {
      if (hold?.kind === 'sort') {
        job.bins.forEach((b) => isle(b.x, b.y, 60, { op: 'drop', id: b.id, label: fmt(text.labels[1], { bin: text.bins?.[b.id] ?? '' }), art: b.art, tall: b.h + 24 }));
      }
      job.items.forEach((item) => {
        if (!st.picked.includes(tagOf('sort', j, item.id))) isle(item.x, item.y, 54, { op: 'pick', id: item.id, label: text.labels[0], art: item.art, tall: item.growsH ?? 46 });
      });
    }

    if (job.kind === 'tend') {
      const total = tendTotal(job);
      job.spots.forEach(([x, y], i) => {
        if (done[i] >= total) return;
        const { stage, within } = stageAt(job, done[i]);
        const s = job.stages[stage];
        const line = this.lineOf(job, stage);
        const tall = (this.picOf(job, i, stage)?.h ?? 20) + 6;
        if (s.kind === 'work') isle(x, y, 56, { op: 'work', i, label: text.labels[line], art: s.tool, done: within, of: s.taps, tall });
        else isle(x, y, 56, { op: 'use', i, label: text.labels[line + 1], art: s.item, tall });
      });
      job.stations.forEach((station) => {
        const stage = job.stages.findIndex((s) => s.kind === 'bring' && s.from === station.id);
        const s = job.stages[stage];
        if (s?.kind !== 'bring' || hold?.id === station.id) return;
        isle(station.x, station.y, (station.r ?? 30) + 36, { op: 'fetch', id: station.id, label: text.labels[this.lineOf(job, stage)], art: s.item, tall: station.h });
      });
    }

    if (job.kind === 'craft') {
      const rounds = job.puzzles.length;
      job.doors.forEach((d, k) => {
        const solved = job.doors.length > 1 ? done[k] : done.slice(0, rounds).every(Boolean);
        if (!solved) isle(d.x, d.y, d.r + 22, { op: 'enter', i: k, label: text.labels[0], art: d.art, tall: d.h });
      });
      if (hold?.kind === 'kit') {
        job.sites?.forEach(([x, y], i) => !done[rounds + i] && isle(x, y, job.roofs ? 96 : 64, { op: 'build', i, label: text.labels[1], art: job.kit!, tall: job.roofs?.[i].h ?? 30 }));
      }
    }

    if (job.kind === 'escort') {
      job.kids.forEach((k, i) => {
        if (!done[i] && this.lead?.i !== i) isle(k.x, k.y, 62, { op: 'hand', i, label: text.labels[0], art: faceOf(k.look), tall: 82 * LITTLE });
      });
    }

    if (job.kind === 'switch') {
      isle(job.x, job.y, 72, { op: 'pull', label: text.labels[0], art: 'tool-lever', done: done[0], of: job.pulls, tall: 100 });
    }
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    if (act.op === 'unride') return this.dismount();
    if (act.op === 'knock') {
      // Knock knock: a moment later somebody opens the door and has a chat.
      const i = act.i!;
      const p = this.def.props[i];
      this.face(p.x, p.y);
      this.poked.set(`prop:${i}`, { t0: this.time, how: 'bounce' });
      play('tap');
      this.later.push({ at: this.time + 0.18, run: () => play('tap') });
      this.atDoor = { i, t0: this.time + 0.6 };
      this.later.push({ at: this.time + 0.7, run: () => this.chat(`home:${i}`, this.banter(this.passerby(`home:${i}`)!.kind, this.health() < 35)) });
      return;
    }
    if (act.op === 'chat') {
      const who = this.passerby(act.id!);
      if (!who) return;
      this.face(a.x, a.y);
      play('tap');
      return this.chat(act.id!, this.banter(who.kind, this.health() < 35));
    }
    if (act.op === 'ride') {
      if (this.lead) return this.hint(this.gen().rideLead);
      this.dismount();
      const [x, y] = this.bikeAt(act.job, act.i!);
      this.parked.delete(`${act.job}:${act.i}`);
      this.ride = { j: act.job, i: act.i! };
      // Up onto the saddle.
      this.p.x = x;
      this.p.y = y;
      this.p.facing = 'side';
      this.hopAt = this.time;
      play('good');
      return;
    }
    if (act.op === 'button') {
      this.face(a.x, a.y);
      this.hopAt = this.time;
      if (this.traffic?.press(act.i!)) {
        play('tap');
        this.note(this.gen().pressed);
      } else {
        this.note(this.traffic?.walkGreen(act.i!) ? this.gen().green : this.gen().pressed);
      }
      return;
    }
    const s = this.s;
    const st = this.st;
    const j = act.job;
    const job = this.def.jobs[j];
    const text = this.jt(job);
    const done = st.jobs[j];
    const hold = this.carried();
    const gen = this.gen();

    if (act.op === 'talk') return this.talk(act.id!, a);
    if (act.op === 'closed') {
      const now = this.active();
      return this.hint(isDone(job, done) || now < 0 ? gen.doneHere : fmt(gen.closed, { job: this.jt(this.def.jobs[now]).title }));
    }

    if (job.kind === 'sort') {
      if (act.op === 'pick') {
        if (s.carry) return this.hint(this.handsFull());
        const item = job.items.find((i) => i.id === act.id)!;
        st.picked.push(tagOf('sort', j, item.id));
        this.pickUp({ kind: 'thing', art: item.art, tag: tagOf('sort', j, item.id) }, a.x, a.y - 12);
        return;
      }
      if (act.op === 'drop' && hold?.kind === 'sort') {
        const item = job.items.find((i) => i.id === hold.id)!;
        const bin = job.bins.find((b) => b.id === act.id)!;
        if (item.to !== bin.id) return this.hint(fmt(text.wrong ?? '', { bin: text.bins?.[item.to] ?? '' }));
        done[0] += 1;
        this.putDown(`bin:${j}:${bin.id}`, bin.x, bin.y - bin.h * 0.8, () => this.reward(j, bin.x, bin.y - bin.h));
      }
      return;
    }

    if (job.kind === 'tend') {
      const [x, y] = act.i !== undefined ? job.spots[act.i] : [a.x, a.y];
      if (act.op === 'fetch') {
        const station = job.stations.find((k) => k.id === act.id)!;
        const stage = job.stages.findIndex((k) => k.kind === 'bring' && k.from === station.id);
        const bring = job.stages[stage];
        if (bring.kind !== 'bring') return;
        if (!this.hasTool(j)) return this.hint(text.hints?.tool ?? '');
        if (s.carry) return this.hint(this.handsFull());
        // Only fetch what a place is waiting for.
        if (!done.some((n) => n < tendTotal(job) && stageAt(job, n).stage === stage)) return this.hint(text.hints?.early ?? '');
        const item = { kind: 'thing' as const, art: bring.item, tag: tagOf('bring', j, station.id) };
        if (station.dip) {
          s.carry = item;
          this.face(a.x, a.y);
          play('flip');
          this.act('dip', 0.7, item, () => play('good'));
          this.burst(a.x, a.y - 30, 12, '#3aa0e6');
        } else {
          this.pickUp(item, a.x, a.y - station.h * 0.5);
        }
        return;
      }
      const i = act.i!;
      const { stage, within } = stageAt(job, done[i]);
      const now = job.stages[stage];
      const key = `spot:${j}:${i}`;
      const finish = () => {
        if (done[i] >= tendTotal(job)) {
          this.focus = -1;
          this.reward(j, x, y - 30);
        } else {
          play('good');
          if (text.hints?.ready) this.note(text.hints.ready);
        }
        this.save();
      };
      if (act.op === 'work' && now.kind === 'work') {
        if (!this.hasTool(j)) return this.hint(text.hints?.tool ?? '');
        if (s.carry) return this.hint(this.handsFull());
        done[i] += 1;
        this.focus = i;
        this.face(x, y);
        this.act(now.anim, 0.42, { kind: 'tool', art: now.tool });
        this.burst(x, y - 10, 7, job.soil ? '#9b6b43' : '#ffffff');
        if (within + 1 < now.taps) play('tap');
        else finish();
        return;
      }
      if (act.op === 'use' && now.kind === 'bring') {
        if (hold?.kind !== 'bring' || hold.id !== now.from) return this.hint(text.hints?.[`need${stage}`] ?? text.hints?.need ?? '');
        done[i] += 1;
        this.focus = i;
        this.face(x, y);
        if (now.anim === 'pour') {
          // The can tips over; only when the water is out does the place change.
          const item = s.carry!;
          s.carry = null;
          this.arrive.set(key, this.time + 1);
          play('tap');
          this.act('pour', 1, item, finish);
        } else {
          this.putDown(key, x, y - 14, finish);
        }
      }
      return;
    }

    if (job.kind === 'craft') {
      const rounds = job.puzzles.length;
      if (act.op === 'replay') {
        // Every level is done: play them again from the first, just for fun (no reward a second time).
        if (s.carry) return this.hint(this.handsFull());
        play('tap');
        this.open = { job: j, round: 0 };
        this.onPlace('puzzle');
        return;
      }
      if (act.op === 'enter') {
        if (hold?.kind === 'kit') return this.hint(text.hints?.busy ?? gen.doneHere);
        if (s.carry) return this.hint(this.handsFull());
        const round = job.doors.length > 1 ? act.i! : done.slice(0, rounds).findIndex((n) => !n);
        if (round < 0) return;
        play('tap');
        this.open = { job: j, round };
        this.onPlace('puzzle');
        return;
      }
      if (act.op === 'build' && hold?.kind === 'kit') {
        const i = act.i!;
        const [x, y] = job.sites![i];
        done[rounds + i] = 1;
        this.face(x, y);
        const key = `site:${j}:${i}`;
        // Onto a roof: the kit flies up there, high on the building.
        this.putDown(key, x, job.roofs ? y - job.roofs[i].h * 0.75 : y - 16, () => {
          play('good');
          this.burst(x, y - 20, 10, '#ffffff');
          this.act('turn', 1.2, { kind: 'wrench' });
        });
        this.appeared.set(key, this.time + 0.42);
        this.later.push({ at: this.time + 1.8, run: () => this.reward(j, x, y - (job.roofs?.[i].h ?? job.built?.h ?? 60)) });
      }
      return;
    }

    if (job.kind === 'escort' && act.op === 'hand') {
      if (this.lead) return this.hint(text.hints?.busy ?? '');
      if (s.carry) return this.hint(this.handsFull());
      const k = job.kids[act.i!];
      this.lead = {
        job: j, i: act.i!, x: k.x, y: k.y, trail: [], stuck: false,
        pose: { facing: 'down', flip: false, phase: 0, moving: false, time: this.time },
        say: text.hints?.join ?? '', sayUntil: this.time + 2.4,
      };
      this.face(k.x, k.y);
      this.hopAt = this.time;
      play('good');
      return;
    }

    if (job.kind === 'switch' && act.op === 'pull') {
      done[0] += 1;
      // The traffic lights answer: they blink.
      this.traffic?.flash(1.6);
      this.face(job.x, job.y);
      this.hopAt = this.time;
      if (done[0] < job.pulls) {
        play('tap');
        this.burst(job.x, job.y - 50, 8, '#ffd23f');
        if (text.hints?.again) this.note(text.hints.again);
      } else {
        this.reward(j, job.x, job.y - 90);
      }
    }
  }

  /** Someone on the island: they hand you the tool for the job at hand, or just chat. */
  protected talk(id: string, a: Inter) {
    const j = this.active();
    const job = this.def.jobs[j];
    const lines = this.txt.npcs[id];
    if (job?.kind === 'tend' && job.giver === id && !this.hasTool(j)) {
      const tool = job.stages.find((s) => s.kind === 'work');
      play('tap');
      this.say(id, this.jt(job).give ?? [], () => {
        this.st.tools.push(j);
        play('good');
        this.burst(a.x, a.y - 60, 12, '#ffd23f');
        if (tool?.kind === 'work') {
          this.flights.push({ t0: this.time, dur: 0.45, from: { x: a.x, y: a.y - 34 }, to: () => this.hands(), item: { kind: 'tool', art: tool.tool } });
          this.catching = this.time + 0.45;
          this.hopAt = this.time;
        }
        this.save();
      });
      return;
    }
    const h = this.health();
    play('tap');
    this.gossip(id, h < 35 ? lines.sick : h < 100 ? lines.mid : lines.well);
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    const s = this.s;
    if (s.carry?.kind === 'seed') return null;
    const j = this.active();
    const job = this.def.jobs[j];
    if (!job) return null;
    const done = this.st.jobs[j];
    const hold = this.carried();

    if (job.kind === 'sort') {
      if (hold?.kind === 'sort') {
        const xs = job.bins.map((b) => b.x);
        return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: job.bins[0].y, h: 110, wide: job.bins.length > 1 };
      }
      const pt = this.nearest(job.items.filter((item) => !this.st.picked.includes(tagOf('sort', j, item.id))));
      return pt && { x: pt.x, y: pt.y, h: 56 };
    }

    if (job.kind === 'tend') {
      if (!this.hasTool(j)) {
        const npc = this.def.npcs.find((n) => n.id === job.giver)!;
        return { x: npc.x, y: npc.y, h: 84 };
      }
      const total = tendTotal(job);
      const waiting = (stage: number) => job.spots.map(([x, y], i) => ({ x, y, i })).filter((p) => done[p.i] < total && stageAt(job, done[p.i]).stage === stage);
      if (hold?.kind === 'bring') {
        // What you carry goes to a place that waits for it: the one you were busy with first.
        const stage = job.stages.findIndex((k) => k.kind === 'bring' && k.from === hold.id);
        const open = waiting(stage);
        const pt = open.find((p) => p.i === this.focus) ?? this.nearest(open);
        if (pt) return { x: pt.x, y: pt.y, h: 54 };
      }
      const i = this.placeToDo(job, done);
      if (i < 0) return null;
      const now = job.stages[stageAt(job, done[i]).stage];
      if (now.kind === 'bring') {
        const station = job.stations.find((k) => k.id === now.from)!;
        return { x: station.x, y: station.y, h: station.h };
      }
      return { x: job.spots[i][0], y: job.spots[i][1], h: (this.picOf(job, i, 0)?.h ?? 30) + 14 };
    }

    if (job.kind === 'craft') {
      const rounds = job.puzzles.length;
      if (hold?.kind === 'kit') {
        const pt = this.nearest((job.sites ?? []).map(([x, y], i) => ({ x, y, i })).filter((p) => !done[rounds + p.i]));
        return pt && { x: pt.x, y: pt.y, h: job.roofs?.[pt.i].h ?? 50 };
      }
      if (this.later.length) return null; // something is still being built
      const doors = job.doors.map((d, k) => ({ ...d, k })).filter((d) => job.doors.length === 1 || !done[d.k]);
      const door = this.nearest(doors);
      return door && { x: door.x, y: door.y, h: door.h };
    }

    if (job.kind === 'escort') {
      if (this.lead) return { x: job.goal.x, y: job.goal.y, h: 150 };
      const kid = this.nearest(job.kids.filter((_, i) => !done[i]));
      return kid && { x: kid.x, y: kid.y, h: 84 };
    }

    return job.kind === 'switch' ? { x: job.x, y: job.y, h: 110 } : null;
  }

  /** The job at hand, for the top of the screen. */
  protected override job(): ReturnType<Engine['job']> {
    const j = this.active();
    const job = this.def.jobs[j];
    const finish = this.txt.finish;
    if (!job) {
      return { title: fmt(this.gen().healthy, { isle: this.txt.name }), jobKey: `${this.def.id}:done`, allDone: true, count: 1, total: 1, steps: [], holding: null, finish };
    }
    const text = this.jt(job);
    const done = this.st.jobs[j];
    const [n, total] = count(job, done);
    const hold = this.carried();
    let steps: Hud['steps'] = [];
    let holding: Hud['holding'] = null;

    if (this.s.carry?.kind === 'seed') {
      steps = [{ text: this.t.world.steps.sow, done: false }];
    } else if (job.kind === 'sort') {
      steps = [{ text: text.steps[0], done: hold?.kind === 'sort' }, { text: text.steps[1], done: false }];
      if (hold?.kind === 'sort' && job.bins.length > 1 && job.bins.some((b) => dist(this.p.x, this.p.y, b.x, b.y) < 210)) {
        const item = job.items.find((i) => i.id === hold.id)!;
        holding = { art: item.art, name: text.items?.[item.art] ?? '', ask: text.ask ?? '' };
      }
    } else if (job.kind === 'tend') {
      if (!this.hasTool(j)) {
        steps = [{ text: fmt(this.gen().getTool, { name: this.txt.npcs[job.giver].name }), done: false }];
      } else {
        const i = this.placeToDo(job, done);
        const at = i < 0 ? job.stages.length : stageAt(job, done[i]).stage;
        job.stages.forEach((stage, k) => {
          const line = this.lineOf(job, k);
          if (stage.kind === 'work') {
            steps.push({ text: text.steps[line], done: at > k });
          } else {
            steps.push({ text: text.steps[line], done: at > k || (at === k && hold?.kind === 'bring' && hold.id === stage.from) });
            steps.push({ text: text.steps[line + 1], done: at > k });
          }
        });
      }
    } else if (job.kind === 'craft') {
      steps = job.kit
        ? [{ text: text.steps[0], done: hold?.kind === 'kit' }, { text: text.steps[1], done: false }, { text: text.steps[2], done: false }]
        : [{ text: text.steps[0], done: false }];
    } else if (job.kind === 'escort') {
      steps = [{ text: text.steps[0], done: this.lead !== null }, { text: text.steps[1], done: false }];
    } else {
      steps = [{ text: text.steps[0], done: false }];
    }
    return { title: text.title, jobKey: `${this.def.id}:${j}`, allDone: false, count: n, total, steps, holding, finish };
  }

  // ---------- island: drawing ----------

  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    const ctx = this.ctx;
    const st = this.st;
    const j = this.active();
    if (this.traffic) {
      const h = Math.min(1, this.shown / 100);
      this.traffic.draw(ctx, { walk: mix('#a7a9ae', '#d4d7dc', h), curb: mix('#8a8d93', '#a9aeb6', h), road: mix('#55585f', '#5d626b', h), line: '#eceef0' }, inView);
    }
    const ring = (x: number, y: number, rx: number, ry: number, strong = false) => {
      ctx.strokeStyle = `rgba(255,255,255,${(strong ? 0.5 : 0.45) + pulse * 0.4})`;
      ctx.lineWidth = strong ? 4 : 3;
      ellipse(ctx, x, y, rx + pulse * 3, ry + pulse * 1.5);
      ctx.stroke();
    };
    const hold = this.carried();
    this.def.jobs.forEach((job, k) => {
      if (job.kind === 'tend' && job.soil) {
        job.spots.forEach(([x, y], i) => {
          if (!inView(x, y)) return;
          const done = st.jobs[k][i] - (this.landing(`spot:${k}:${i}`) ? 1 : 0);
          drawSpot(ctx, x, y, done, pulse);
        });
      }
      if (k !== j) return;
      if (job.kind === 'sort') {
        if (hold?.kind === 'sort') job.bins.forEach((b) => ring(b.x, b.y - 2, 38, 14, true));
        job.items.forEach((item) => !st.picked.includes(tagOf('sort', k, item.id)) && inView(item.x, item.y) && ring(item.x, item.y - 2, 26, 11));
      }
      if (job.kind === 'tend' && !job.soil) {
        const total = tendTotal(job);
        job.spots.forEach(([x, y], i) => st.jobs[k][i] < total && inView(x, y) && ring(x, y - 2, 32, 12));
      }
      if (job.kind === 'escort') {
        if (this.lead) ring(job.goal.x, job.goal.y + 6, 70, 22, true);
        else job.kids.forEach((kid, i) => !st.jobs[k][i] && inView(kid.x, kid.y) && ring(kid.x, kid.y - 2, 28, 11));
      }
    });
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    const ctx = this.ctx;
    const st = this.st;
    const t = this.time;
    const active = this.active();
    const hold = this.carried();
    const label = (text: string, x: number, y: number) => {
      ctx.font = "600 15px 'Fredoka Variable', sans-serif";
      const w = ctx.measureText(text).width + 16;
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y + 8, w, 22, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y + 20);
    };
    const wob = (key: string) => {
      const w = this.wob(key);
      return { rot: w.rot || undefined, lift: w.lift || undefined, scale: w.scale };
    };
    this.def.props.forEach((p, i) => {
      if (p.gone !== undefined && (active < 0 || active > p.gone)) return;
      const art = this.roofAt(p.x, p.y) ?? (p.heal !== undefined && this.reached(p.heal) ? p.art2! : p.art);
      add(p.x, p.y, () => this.sprite(art, p.x, p.y, p.h, { base: p.base, alpha: p.h > 100 && p.r ? seeThrough(p.x, p.y, p.h) : 1, ...wob(`prop:${i}`) }));
    });

    this.drawStreet(add);
    // The one who opened the door: in front of the house while you talk, then back inside.
    const door = this.atDoor;
    if (door && this.time >= door.t0) {
      const talking = this.dialog?.who === `home:${door.i}`;
      if (!talking && this.time > door.t0 + 1.2) this.atDoor = null;
      else {
        const p = this.def.props[door.i];
        const who = this.passerby(`home:${door.i}`)!;
        const x = p.x + (p.r ?? 40) * 0.2;
        const y = p.y + 22;
        const pop = Math.min(1, (this.time - door.t0) / 0.25);
        add(x, y, () => {
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(pop * (who.kind === 'kid' ? 1 : 1.18), pop * (who.kind === 'kid' ? 1 : 1.18));
          drawPerson(ctx, 0, 0, who.look, { facing: 'down', flip: this.p.x < x, phase: 0, moving: false, time: t });
          ctx.restore();
        });
      }
    }

    this.def.npcs.forEach((n) =>
      add(n.x, n.y, () => {
        const flip = this.p.x < n.x;
        drawPerson(ctx, n.x, n.y, n.look, { facing: Math.abs(this.p.x - n.x) > 30 ? 'side' : 'down', flip, phase: 0, moving: false, time: t + n.x });
      }),
    );
    // Oma Tine keeps the shop on every island too: she stands in it (drawShop).

    this.def.jobs.forEach((job, j) => {
      const done = st.jobs[j];
      const text = this.jt(job);

      if (job.kind === 'sort') {
        job.bins.forEach((b) =>
          add(b.x, b.y, () => {
            const near = this.near?.isle;
            const on = near?.op === 'drop' && near.job === j && near.id === b.id;
            // It gives a little gulp when something lands in it.
            const gulp = (t - (this.arrive.get(`bin:${j}:${b.id}`) ?? -9)) / 0.3;
            const swallow = gulp > 0 && gulp < 1 ? Math.sin(Math.PI * gulp) * 0.2 : 0;
            this.sprite(b.art, b.x, b.y, b.h, { scale: (on ? 1.12 : 1) + swallow + this.wob(`bin:${j}:${b.id}`).scale - 1 });
            if (job.bins.length > 1 && text.bins?.[b.id]) label(text.bins[b.id], b.x, b.y);
          }),
        );
        if (j !== active) return;
        job.items.forEach((item, i) => {
          if (st.picked.includes(tagOf('sort', j, item.id))) return;
          // A crop stands still in the earth; anything else lies about a little crooked and bobs.
          if (item.grows) add(item.x, item.y, () => this.sprite(item.grows!, item.x, item.y + 4, item.growsH ?? plantH(item.grows!), { ...wob(`item:${j}:${item.id}`) }));
          else add(item.x, item.y, () => this.sprite(item.art, item.x, item.y + 6, item.h ?? SIZE.litter, { rot: ((i % 5) - 2) * 0.1, lift: pulse * 2 }));
        });
      }

      if (job.kind === 'tend') {
        job.stations.forEach((s) => add(s.x, s.y, () => this.sprite(s.art, s.x, s.y, s.h, { alpha: s.h > 100 ? seeThrough(s.x, s.y, s.h) : 1, ...wob(`station:${j}:${s.id}`) })));
        const total = tendTotal(job);
        job.spots.forEach(([sx, sy], i) => {
          if (job.ride && this.isRidden(j, i)) return;
          const [x, y] = job.ride ? this.bikeAt(j, i) : [sx, sy];
          const shown = done[i] - (this.landing(`spot:${j}:${i}`) ? 1 : 0);
          const { stage } = stageAt(job, shown);
          // Once the harvest has begun, the sprout has grown into the crop (or was picked): no sprout.
          const pic = this.cropAt(x, y) ? null : this.picOf(job, i, stage);
          const next = job.stages[stage];
          add(x, y, () => {
            const w = this.wob(`spot:${j}:${i}`);
            if (pic) this.sprite(pic.art, x, y + 4, pic.h, { rot: (pic.rot ?? 0) + w.rot, lift: (pic.lift ? pulse * pic.lift : 0) + w.lift, scale: w.scale, shadow: !job.soil });
            if (job.cover && shown < total) this.sprite(job.cover.art, x + 4, y + 8, job.cover.h, { shadow: false, alpha: 0.95 });
            // Planted but dry: it asks for water.
            if (next?.kind === 'bring' && next.anim === 'pour' && j === active) drawThirst(ctx, x + 16, y - 40 - pulse * 4);
          });
        });
      }

      if (job.kind === 'craft') {
        const rounds = job.puzzles.length;
        job.doors.forEach((d, k) =>
          add(d.x, d.y, () => {
            this.sprite(d.art, d.x, d.y, d.h, { base: d.base, alpha: seeThrough(d.x, d.y, d.h), ...wob(`door:${j}:${k}`) });
            const solved = job.doors.length > 1 ? done[k] : isDone(job, done);
            // A house with a game inside not played yet shows its "!" in this spot instead (see the engine).
            if (solved && !(d.room && !this.roomPlays(`door:${j}:${k}`))) this.drawTick(d.x + d.h * 0.3, d.y - d.h * 0.86, pulse);
          }),
        );
        job.sites?.forEach(([x, y], i) => {
          const key = `site:${j}:${i}`;
          const since = this.appeared.get(key);
          const built = done[rounds + i] && !(since !== undefined && since > t);
          if (!built && j !== active) return;
          if (job.roofs) {
            // The building itself changes (see roofAt); while you carry a kit its ground lights up.
            if (!built && hold?.kind === 'kit')
              add(x, y - 1, () => {
                ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.4})`;
                ctx.lineWidth = 4;
                ellipse(ctx, x, y - 8, 70 + pulse * 5, 22 + pulse * 2);
                ctx.stroke();
              });
            return;
          }
          add(x, y, () => {
            if (built && job.built) {
              this.sprite(job.built.art, x, y + 4, job.built.h, { scale: (since === undefined ? 1 : this.pop(since)) * this.wob(`site:${j}:${i}`).scale });
              return;
            }
            // A free building place: a dotted circle that lights up when you carry a kit.
            drawMill(ctx, x, y, 0, 0, false);
            if (hold?.kind === 'kit') {
              ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.4})`;
              ctx.lineWidth = 4;
              ellipse(ctx, x, y, 34 + pulse * 4, 13 + pulse * 2);
              ctx.stroke();
            }
          });
        });
      }

      if (job.kind === 'escort') {
        job.kids.forEach((kid, i) => {
          if (this.lead?.job === j && this.lead.i === i) return;
          const pose = (facing: Pose['facing'], flip: boolean, hop = 0): Pose => ({ facing, flip, phase: 0, moving: false, time: t + kid.x + hop });
          if (done[i]) {
            // At school: playing in the schoolyard, now and then a little jump.
            const [px, py] = job.play[i % job.play.length];
            const jump = Math.max(0, Math.sin(t * 3 + i * 2)) * 7;
            add(px, py, () => this.drawLittle(px, py - jump, kid.look, pose('down', i % 2 === 1)));
          } else if (j === active) {
            add(kid.x, kid.y, () => this.drawLittle(kid.x, kid.y, kid.look, pose(Math.abs(this.p.x - kid.x) > 30 ? 'side' : 'down', this.p.x < kid.x)));
          }
        });
        const L = this.lead;
        if (L?.job === j) {
          const kid = job.kids[L.i];
          add(L.x, L.y, () => {
            this.drawLittle(L.x, L.y, kid.look, L.pose);
            if (L.say && t < L.sayUntil) this.bubble(L.say, L.x, L.y - 92 * LITTLE);
          });
        }
      }

      if (job.kind === 'switch') {
        add(job.x, job.y, () => {
          drawLever(ctx, job.x, job.y, this.leverShown);
          if (isDone(job, done)) this.drawTick(job.x + 26, job.y - 110, pulse);
        });
      }
    });
  }

  /** The cars, the traffic lights and the smoke of the cars. */
  protected drawStreet(add: (x: number, y: number, draw: () => void) => void) {
    const tr = this.traffic;
    if (!tr) return;
    for (const c of tr.cars) {
      if (c.kind === 'bike') {
        // A kid on a bike, with a helmet: drawn like the player on a bike.
        add(c.x, c.y, () => {
          this.drawCyclist(c.x, c.y, randomLook(c.id, 'cyclist'), Math.atan2(c.dy, c.dx), c.dist, c.v > 5, undefined, c.alpha);
          if (c.honk > tr.now) this.bubble(this.gen().ringShort, c.x, c.y - 112);
        });
        continue;
      }
      add(c.x, c.y, () => {
        const look = tr.look(c);
        this.sprite(look.art, c.x, c.y, look.h, { flip: look.flip, alpha: c.alpha });
        if (c.honk > tr.now) this.bubble(this.gen().toot, c.x, c.y - look.h * 0.72);
      });
    }
    for (const w of this.walkers?.list ?? []) {
      add(w.x, w.y, () => {
        const ctx = this.ctx;
        const side = Math.abs(w.mx) > Math.abs(w.my) * 0.8;
        const pose: Pose = { facing: side ? 'side' : w.my > 0 ? 'down' : 'up', flip: w.mx < 0, phase: w.phase, moving: w.moving, time: this.time + w.id };
        ctx.save();
        ctx.globalAlpha = w.alpha;
        ctx.translate(w.x, w.y);
        ctx.scale(w.scale, w.scale);
        drawPerson(ctx, 0, 0, w.look, pose);
        ctx.restore();
        if (w.say && this.time < w.sayUntil) this.bubble(w.say, w.x, w.y - (dollTall(w.look) + 6) * w.scale);
      });
    }
    for (const pl of tr.poles()) add(pl.x, pl.y, () => this.sprite(pl.art, pl.x, pl.y + 4, pl.walk !== undefined ? 100 : 108, {}));
    const smog = 1 - Math.min(1, this.shown / 100) * 0.5;
    for (const f of tr.puffs) {
      add(f.x, f.y + 40, () => this.sprite('smoke', f.x, f.y, 22 + f.age * 22, { alpha: (1 - f.age / 1.6) * 0.55 * smog, shadow: false }));
    }
  }

}

export type { SortJob };
