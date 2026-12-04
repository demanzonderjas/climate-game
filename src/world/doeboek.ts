import { fmt, type Strings } from '../i18n';
import { eatsFruit, kanjerHealth, type Save } from './engine';
import { KANJER } from './geo';
import { ISLES, ISLE_HEALTH } from './isles';
import { activeJob, count, isDone, puzzlesDone, stateOf } from './isles/progress';
import type { IsleDef } from './isles/types';
import * as M from './map';
import { roomText, type Room } from './rooms';

// The Doe-boek: everything there is to do, island by island. The big jobs, the games inside the
// buildings, and the little things that are just fun (shaking a tree, feeding an animal, buying a
// surprise package). Everything shows as a sticker: done (with a tick), to do now, or locked
// (grey with a padlock, and a line that says how it opens).
//
// The jobs and games are read from what the save already keeps. The little things are kept as
// "deeds" in the save (see Engine.deed): `<island>:<what>`, recorded the first time they happen.

export type EntryState = 'done' | 'open' | 'locked';

export type Entry = {
  key: string;
  /** A picture from public/art, or the player's own face or clothes (drawn by the doll). */
  art: string;
  pic?: 'face' | 'clothes';
  name: string;
  /** How to do it (open), or how it opens (locked). */
  how: string;
  state: EntryState;
  /** How far it is, for things of several parts. */
  count?: [number, number];
  /** The job you are busy with right now. */
  now?: boolean;
  /** An animal: it may get a name from the book (on the island you are on). */
  animal?: string;
  pet?: string;
};

export type Section = { id: 'jobs' | 'games' | 'fun' | 'animals' | 'shop'; title: string; entries: Entry[] };

export type Page = {
  id: string;
  name: string;
  /** The tab's picture: the island on the sea map, or the shop. */
  art: string;
  open: boolean;
  /** Why the page is locked. */
  lock: string;
  sections: Section[];
  done: number;
  total: number;
};

type T = Strings['world']['doeboek'];
type FunId = keyof T['fun'];

/** What a page needs to know about its island. */
type Ctx = {
  s: Save;
  /** 0 is Kanjereiland. */
  i: number;
  open: boolean;
  health: number;
  did: (what: string) => boolean;
  /** The animals of this island the player said hello to. */
  friends: number;
  /** One of this island's animals eats fruit (the otter and the dolphin do not). */
  eaters: boolean;
};

/** The pictures of the jobs of the later islands, by island and job. */
const JOB_ART: Record<string, string> = {
  'stad:fietsen': 'bike', 'stad:bus': 'bus', 'stad:energie': 'lamp', 'stad:zon': 'paneel', 'stad:veilig': 'school',
  'stad:lab': 'klimaatlab', 'stad:stoplicht': 'stoplicht',
  'boer:ploegen': 'tractor', 'boer:zaaien': 'zaad-wortel', 'boer:compost': 'composthoop', 'boer:beestjes': 'lieveheersbeestjes',
  'boer:oogst': 'carrot', 'boer:koeien': 'koe', 'boer:kaas': 'kaas', 'boer:slager': 'slagerij', 'boer:bord': 'boerderij', 'boer:markt': 'marktkraam-kisten',
  'ijs:slee': 'hondenslee', 'ijs:stroom': 'turbine-kist', 'ijs:meten': 'smeltpaal', 'ijs:boorkern': 'ijskern', 'ijs:wit': 'walstroom', 'ijs:glas': 'ijsblok', 'ijs:jongen': 'zeehond', 'ijs:schaatsen': 'schaatsbeker', 'ijs:rapport': 'radiopost',
  'koraal:bevrijd': 'net', 'koraal:plastic': 'bin-pmd', 'koraal:duik': 'koraalstekje', 'koraal:zeeschool': 'strandhut', 'koraal:pijp': 'afvoerpijp',
};

/** The screens of an island that are not in a building, and the job that has to be reached before they open (if any). */
const PLACES: Record<string, { place: string; art: string; job?: string }[]> = {
  boer: [
  { place: 'truck', art: 'container-rood' },
  { place: 'compost', art: 'composthoop', job: 'compost' },
  { place: 'hotel', art: 'bijenhotel', job: 'beestjes' },
  { place: 'melken', art: 'melkemmer', job: 'kaas' },
  { place: 'kaas', art: 'kaasmakerij', job: 'kaas' },
  { place: 'slagerij', art: 'slagerij', job: 'slager' },
  { place: 'market', art: 'marktkraam', job: 'markt' },
  ],
  // The things on IJseiland that are always there to play or look at (the science screens belong to the jobs).
  ijs: [
    { place: 'race', art: 'schaatsbeker' },
    { place: 'sledrun', art: 'hondenslee' },
    { place: 'snowman', art: 'snowman' },
    { place: 'lake', art: 'ijsboor' },
    { place: 'thermo', art: 'thermometer' },
    { place: 'power', art: 'batterij' },
  ],
};

/** The trees you can shake on each island, and what may fall out (no trees on the ice). */
const TREES: Record<number, { tree: string; fruit: string } | undefined> = {
  0: { tree: 'tree', fruit: 'g-apple' },
  1: { tree: 'tree', fruit: 'g-apple' },
  2: { tree: 'tree', fruit: 'g-apple' },
  4: { tree: 'tree', fruit: 'g-apple' },
  5: { tree: 'palm', fruit: 'g-coconut' },
};

/** Little things that belong to one island only. */
const OWN: Record<number, { id: FunId; art: string; deed: string; opens?: (c: Ctx) => string | null }[]> = {
  0: [
    { id: 'pond', art: 'watering-can', deed: 'fill' },
    { id: 'mill', art: 'wind', deed: 'poke:mill', opens: (c) => (c.s.mills.some((m) => m >= 1) ? null : 'mill') },
  ],
  1: [
    { id: 'knock', art: 'huis-a', deed: 'knock' },
    { id: 'chat', art: 'kid-2', deed: 'chat' },
  ],
  2: [{ id: 'scarecrow', art: 'vogelverschrikker', deed: 'art:vogelverschrikker' }],
  3: [
    { id: 'snowman', art: 'snowman', deed: 'art:snowman' },
    { id: 'iceberg', art: 'ijsberg', deed: 'art:ijsberg' },
  ],
  5: [{ id: 'coral', art: 'koraal', deed: 'art:koraal', opens: (c) => (c.health >= 45 ? null : 'coral') }],
};

/** How many times the game in a building was played (as Engine.roomPlays, without an engine). */
function plays(s: Save, key: string): number {
  const kept = s.rooms?.[key];
  if (kept !== undefined) return kept;
  const old = /^house:(\d+)$/.exec(key);
  return old ? (s.houses?.[Number(old[1])] ?? 0) : 0;
}

const entry = (e: Omit<Entry, 'state'> & { done: boolean; lock?: string | null }): Entry => {
  const { done, lock, ...rest } = e;
  return { ...rest, state: done ? 'done' : lock ? 'locked' : 'open', how: !done && lock ? lock : rest.how };
};

/** Every page of the book, from the save as it is now. */
export function bookPages(s: Save, t: Strings): Page[] {
  const b = t.world.doeboek;
  const health = [kanjerHealth(s), ...ISLE_HEALTH.map((of) => of(s))].map((h) => Math.round(h));
  const all = '__open' in s.isles;
  const deeds = new Set(s.deeds ?? []);
  const names = [t.world.boat.islands[0].name, ...ISLES.map((d) => t.isles[d.id].name)];

  const pages: Page[] = health.map((h, i) => {
    const def = ISLES[i - 1] as IsleDef | undefined;
    const open = all || i === 0 || health[i - 1] >= 100;
    const animals = def ? def.geo.animals : KANJER.animals;
    const ctx: Ctx = {
      s, i, open, health: h,
      did: (what) => deeds.has(`${i}:${what}`),
      friends: animals.filter((a) => s.animals.includes(a.id)).length,
      eaters: animals.some((a) => eatsFruit(a.art)),
    };
    const sections: Section[] = [
      { id: 'jobs', title: b.sections.jobs, entries: def ? isleJobs(def, ctx, t) : kanjerJobs(ctx, t) },
      { id: 'games', title: b.sections.games, entries: games(def, ctx, t) },
      { id: 'fun', title: b.sections.fun, entries: fun(ctx, t) },
      {
        id: 'animals',
        title: b.sections.animals,
        entries: animals.map((a) => {
          const info = def ? t.isles[def.id].animals[a.id] : t.world.animals[a.id as M.AnimalId];
          const found = s.animals.includes(a.id);
          return {
            key: `animal:${a.id}`, art: a.art, name: found ? info.name : '?', animal: a.id, pet: s.names[a.id],
            state: found ? 'done' : 'open',
            how: found ? info.line : h >= a.at ? b.animalHere : fmt(b.animalLater, { n: a.at }),
          } satisfies Entry;
        }),
      },
    ];
    return finish({
      id: def?.id ?? 'kanjer', name: names[i], art: `map-${def?.id ?? 'kanjer'}`, open,
      lock: fmt(b.locked.isle, { isle: names[i - 1] ?? '' }), sections,
    });
  });

  pages.push(finish({ id: 'shop', name: b.shopTab, art: 'winkel', open: true, lock: '', sections: [{ id: 'shop', title: b.sections.shop, entries: shop(s, deeds, t) }] }));
  // Nothing can be done on a page that is still locked: everything on it shows the padlock.
  for (const page of pages) {
    if (page.open) continue;
    for (const sec of page.sections) for (const e of sec.entries) if (e.state !== 'done') Object.assign(e, { state: 'locked', how: page.lock, now: false });
  }
  return pages;
}

function finish(p: Omit<Page, 'done' | 'total'>): Page {
  const list = p.sections.flatMap((sec) => sec.entries);
  return { ...p, done: list.filter((e) => e.state === 'done').length, total: list.length };
}

/** Kanjereiland's four jobs, one after the other. */
function kanjerJobs(c: Ctx, t: Strings): Entry[] {
  const s = c.s;
  const q = t.world.quests;
  const b = t.world.doeboek;
  const parts: { id: 'litter' | 'trees' | 'wind' | 'factory'; art: string; n: number; of: number }[] = [
    { id: 'litter', art: 'bottle', n: s.sorted.length, of: M.LITTER.length },
    { id: 'trees', art: 'g-sprout', n: s.spots.filter((n) => n >= 5).length, of: M.SPOTS.length },
    { id: 'wind', art: 'wind', n: s.mills.filter((m) => m >= 1).length, of: M.MILLS.length },
    { id: 'factory', art: 'kolencentrale', n: s.factoryOff ? 1 : 0, of: 1 },
  ];
  const first = parts.findIndex((p) => p.n < p.of);
  return parts.map((p, k) =>
    entry({
      key: `job:${p.id}`, art: p.art, name: q[p.id], how: b.jobNow,
      done: p.n >= p.of, now: k === first, count: p.of > 1 ? [p.n, p.of] : undefined,
      lock: first >= 0 && k > first ? fmt(b.locked.after, { job: q[parts[k - 1].id] }) : null,
    }),
  );
}

function isleJobs(def: IsleDef, c: Ctx, t: Strings): Entry[] {
  const st = stateOf(c.s.isles[def.id], def);
  const active = activeJob(def, st);
  const b = t.world.doeboek;
  const txt = t.isles[def.id].jobs;
  return def.jobs.map((job, j) => {
    const [n, of] = count(job, st.jobs[j]);
    return entry({
      key: `job:${job.id}`, art: JOB_ART[`${def.id}:${job.id}`] ?? 'point', name: txt[job.id].title, how: b.jobNow,
      done: isDone(job, st.jobs[j]), now: j === active, count: of > 1 ? [Math.min(n, of), of] : undefined,
      lock: active >= 0 && j > active ? fmt(b.locked.after, { job: txt[def.jobs[j - 1].id].title }) : null,
    });
  });
}

/** The games inside buildings, and on the farm the screens of its own. */
function games(def: IsleDef | undefined, c: Ctx, t: Strings): Entry[] {
  const b = t.world.doeboek;
  const room = (key: string, art: string, r: Room, lock: string | null) =>
    entry({ key, art, name: roomText(t.world.houses, r).button, how: fmt(b.gameHow, { place: b.buildings[art as keyof typeof b.buildings] ?? '' }), done: plays(c.s, key) > 0, lock });
  if (!def) return M.HOUSES.map((_, i) => room(`house:${i}`, 'house', M.HOUSE_ROOMS[i], null));

  const st = stateOf(c.s.isles[def.id], def);
  const active = activeJob(def, st);
  const reached = (j: number) => active < 0 || active >= j;
  const list: Entry[] = [];
  def.props.forEach((p, i) => p.room && list.push(room(`${def.id}:prop:${i}`, p.art, p.room, null)));
  def.jobs.forEach((job, j) => {
    if (job.kind !== 'craft') return;
    job.doors.forEach((d, k) => {
      if (!d.room) return;
      const solved = job.doors.length > 1 ? st.jobs[j][k] >= 1 : puzzlesDone(job, st.jobs[j]);
      list.push(room(`${def.id}:door:${j}:${k}`, d.art, d.room, solved ? null : fmt(b.locked.after, { job: t.isles[def.id].jobs[job.id].title })));
    });
  });
  for (const f of PLACES[def.id] ?? []) {
    const j = f.job ? def.jobs.findIndex((job) => job.id === f.job) : -1;
    const text = b.places[f.place as keyof typeof b.places];
    list.push(
      entry({
        key: `place:${f.place}`, art: f.art, name: text.name, how: text.how, done: c.did(`place:${f.place}`),
        lock: f.job && j >= 0 && !reached(j) ? fmt(b.locked.reach, { job: t.isles[def.id].jobs[f.job].title }) : null,
      }),
    );
  }
  return list;
}

/** The little things that are just fun. */
function fun(c: Ctx, t: Strings): Entry[] {
  const b = t.world.doeboek;
  const f = b.fun;
  const list: Entry[] = [];
  const add = (id: FunId, art: string, done: boolean, lock: string | null = null) =>
    list.push(entry({ key: `fun:${id}`, art, name: f[id].name, how: f[id].how, done, lock }));
  const trees = TREES[c.i];
  const noFriend = c.friends > 0 ? null : b.locked.friend;
  if (trees) {
    add('shake', trees.tree, c.did('shake'));
    add('fruit', trees.fruit, c.did('fruit'));
  }
  add('pet', 'g-rabbit', c.did('pet'), noFriend);
  if (trees && c.eaters) add('feed', trees.fruit, c.did('feed'), noFriend);
  add('name', 'g-butterfly', c.did('name'), noFriend);
  add('talk', 'kid-1', c.did('talk'));
  if (c.i === 1) {
    const st = stateOf(c.s.isles.stad, ISLES[0]);
    const fixed = count(ISLES[0].jobs[0], st.jobs[0])[0] > 0;
    add('ride', 'bike', c.did('ride'), fixed ? null : b.locked.bike);
    add('bell', 'bel', c.did('bell'), fixed ? null : b.locked.bike);
  }
  for (const own of OWN[c.i] ?? []) {
    const why = own.opens?.(c);
    add(own.id, own.art, c.did(own.deed), why ? b.locked[why as keyof typeof b.locked] : null);
  }
  add('plant', 'g-sunflower', c.s.gifts.some((g) => (g.isle ?? 0) === c.i));
  add('rainbow', 'g-rainbow', c.did('poke:rainbow'), c.health >= 100 ? null : b.locked.healthy);
  return list;
}

/** Oma Tine's shop and the wardrobe: the same on every island. */
function shop(s: Save, deeds: Set<string>, t: Strings): Entry[] {
  const b = t.world.doeboek;
  const f = b.fun;
  const did = (what: string) => deeds.has(`0:${what}`);
  const one = (id: FunId, art: string, done: boolean, extra: Partial<Entry> = {}) =>
    entry({ key: `shop:${id}`, art, name: f[id].name, how: f[id].how, done, ...extra });
  const found = s.found.filter((p) => (M.SURPRISE.plants as readonly string[]).includes(p)).length;
  return [
    one('seed', 'seeds', did('seed') || s.gifts.length > 0),
    one('surprise', 'gift', did('surprise')),
    one('plants', 'g-mushroom', found >= M.SURPRISE.plants.length, { count: [found, M.SURPRISE.plants.length] }),
    one('clothes', '', did('clothes'), { pic: 'clothes' }),
    one('look', '', did('look'), { pic: 'face' }),
    one('weather', 'wx-partly', did('weather')),
    one('sum', 'g-apple', (s.sums ?? 0) > 0),
  ];
}
