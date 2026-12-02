// Checks every later island: is everything on land, off the paths, reachable and not hidden;
// are all texts and pictures there; can every puzzle be solved.
//   npx esbuild scripts/check-isles.ts --bundle --platform=node --format=esm --outfile=/tmp/check-isles.mjs && node /tmp/check-isles.mjs
import fs from 'node:fs';
import { ISLES } from '../src/world/isles';
import { isles as TEXT } from '../src/i18n/nl-isles';
import { parse, routeBest, slideBest } from '../src/world/puzzles/grid';
import { makeCables, powered, random, turned, E } from '../src/world/cables';
import { ROAD, WALK } from '../src/world/traffic';

const ART = new URL('../public/art', import.meta.url).pathname;
let problems = 0;
const bad = (isle: string, msg: string) => { problems++; console.log(`[${isle}] ${msg}`); };

type P = [number, number];
const blob = (points: P[]) => {
  const out: P[] = [];
  const n = points.length;
  const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let cur = mid(points[n - 1], points[0]);
  for (let i = 0; i < n; i++) {
    const e = mid(points[i], points[(i + 1) % n]);
    for (let k = 1; k <= 14; k++) {
      const u = k / 14;
      out.push([(1 - u) ** 2 * cur[0] + 2 * (1 - u) * u * points[i][0] + u * u * e[0], (1 - u) ** 2 * cur[1] + 2 * (1 - u) * u * points[i][1] + u * u * e[1]]);
    }
    cur = e;
  }
  return out;
};
const inside = (poly: P[], x: number, y: number) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

for (const def of ISLES) {
  const id = def.id;
  const g = def.geo;
  const text = TEXT[id];
  const sand = blob(g.sand as P[]);
  const grass = blob(g.grass as P[]);
  const pathPts: P[] = [];
  for (const path of g.paths) {
    let from = path[0];
    for (let i = 1; i < path.length; i++) {
      const last = i === path.length - 1;
      const to: P = last ? path[i] : [(path[i][0] + path[i + 1][0]) / 2, (path[i][1] + path[i + 1][1]) / 2];
      for (let k = 0; k <= 20; k++) {
        const u = k / 20;
        pathPts.push(last ? [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u] : [(1 - u) ** 2 * from[0] + 2 * (1 - u) * u * path[i][0] + u * u * to[0], (1 - u) ** 2 * from[1] + 2 * (1 - u) * u * path[i][1] + u * u * to[1]]);
      }
      from = to;
    }
  }
  // Streets count as paths too: nothing may stand on them or on their pavement.
  if (def.roads) {
    const { nodes, edges } = def.roads;
    for (const [a, b] of edges) {
      const [ax, ay] = nodes[a];
      const [bx, by] = nodes[b];
      const len = Math.hypot(bx - ax, by - ay);
      const dx = (bx - ax) / len;
      const dy = (by - ay) / len;
      for (let s = -ROAD; s <= len + ROAD; s += 12) for (let k = -ROAD - WALK; k <= ROAD + WALK; k += 12) pathPts.push([ax + dx * s - dy * k, ay + dy * s + dx * k]);
      for (const [x, y] of [[ax, ay], [bx, by]]) if (!inside(grass, x, y)) bad(id, `junction (${x},${y}) is not on the green`);
    }
  }
  const toPath = (x: number, y: number) => Math.min(...pathPts.map(([px, py]) => Math.hypot(px - x, py - y)));
  const inPond = (x: number, y: number, pad = 0) => g.ponds.some((p) => ((x - p.x) / (p.rx + pad)) ** 2 + ((y - p.y) / (p.ry + pad)) ** 2 < 1);
  const pier = g.pier;
  const walk = (x: number, y: number) => (x > pier.x + 8 && x < pier.x + pier.w - 8 && y > pier.y && y < pier.y + pier.h - 10) || (inside(sand, x, y) && !inPond(x, y, 8));

  // everything that is placed
  type Thing = { n: string; x: number; y: number; r: number; tall: number; kind: 'solid' | 'touch' | 'look'; water?: boolean };
  const things: Thing[] = [];
  const solids: { x: number; y: number; r: number }[] = [];
  def.props.forEach((p, i) => {
    things.push({ n: `prop ${p.art}#${i}`, x: p.x, y: p.y, r: p.r ?? 0, tall: p.h, kind: p.r ? 'solid' : 'look' });
    if (p.r) solids.push({ x: p.x, y: p.y - p.r * 0.5, r: p.r });
  });
  def.npcs.forEach((n) => { things.push({ n: `npc ${n.id}`, x: n.x, y: n.y, r: 13, tall: 76, kind: 'touch' }); solids.push({ x: n.x, y: n.y - 4, r: 13 }); });
  things.push({ n: 'shop', x: g.shop.x, y: g.shop.y, r: 58, tall: 140, kind: 'solid' });
  solids.push({ x: g.shop.x - 32, y: g.shop.y - 14, r: 26 }, { x: g.shop.x + 32, y: g.shop.y - 14, r: 26 });
  g.animals.forEach((a) => things.push({ n: `animal ${a.id}`, x: a.x, y: a.y, r: 0, tall: 46, kind: 'touch', water: a.swim }));
  let heal = 0;
  def.jobs.forEach((job, j) => {
    heal += job.heal;
    const jt = text.jobs[job.id];
    if (!jt) return bad(id, `no text for job ${job.id}`);
    if (job.kind === 'sort') {
      job.bins.forEach((b) => { things.push({ n: `bin ${job.id}/${b.id}`, x: b.x, y: b.y, r: 24, tall: b.h, kind: 'touch' }); solids.push({ x: b.x, y: b.y - 10, r: 24 }); if (!jt.bins?.[b.id]) bad(id, `no name for bin ${b.id}`); });
      job.items.forEach((it) => { things.push({ n: `item ${job.id}/${it.id}`, x: it.x, y: it.y, r: 0, tall: 40, kind: 'touch' }); if (!job.bins.some((b) => b.id === it.to)) bad(id, `item ${it.id} goes to unknown bin`); if (!jt.items?.[it.art]) bad(id, `no name for item ${it.art}`); });
      if (jt.steps.length !== 2 || jt.labels.length !== 2) bad(id, `${job.id}: sort needs 2 steps and labels`);
    }
    if (job.kind === 'tend') {
      const lines = job.stages.reduce((n, s) => n + (s.kind === 'bring' ? 2 : 1), 0);
      if (jt.steps.length !== lines || jt.labels.length !== lines) bad(id, `${job.id}: tend needs ${lines} steps and labels`);
      if (job.looks.length !== job.stages.length + 1) bad(id, `${job.id}: looks must be stages+1`);
      if (!def.npcs.some((n) => n.id === job.giver)) bad(id, `${job.id}: giver ${job.giver} unknown`);
      if (!jt.give) bad(id, `${job.id}: no give lines`);
      if (!jt.hints?.tool) bad(id, `${job.id}: no tool hint`);
      job.stages.forEach((s, k) => { if (s.kind === 'bring') { if (!job.stations.some((st) => st.id === s.from)) bad(id, `${job.id}: station ${s.from} missing`); if (!jt.hints?.[`need${k}`]) bad(id, `${job.id}: no hint need${k}`); if (!jt.hints?.early) bad(id, `${job.id}: no early hint`); } });
      job.spots.forEach(([x, y], i) => things.push({ n: `spot ${job.id}/${i}`, x, y, r: 0, tall: 56, kind: 'touch' }));
      job.stations.forEach((s) => { things.push({ n: `station ${job.id}/${s.id}`, x: s.x, y: s.y, r: s.r ?? 0, tall: s.h, kind: 'solid' }); if (s.r) solids.push({ x: s.x, y: s.y - s.r * 0.4, r: s.r }); });
    }
    if (job.kind === 'craft') {
      const need = job.kit ? 3 : 1;
      if (jt.steps.length !== need || jt.labels.length !== (job.kit ? 2 : 1)) bad(id, `${job.id}: craft steps/labels count`);
      if (job.kit && (!jt.hints?.kit || !jt.hints?.busy)) bad(id, `${job.id}: kit hints missing`);
      if (!jt.puzzle || jt.puzzle.say.length < job.puzzles.length) bad(id, `${job.id}: puzzle text missing or too few rounds`);
      if (job.doors.length > 1 && job.doors.length !== job.puzzles.length) bad(id, `${job.id}: doors and puzzles differ`);
      if (job.sites && job.sites.length !== job.puzzles.length) bad(id, `${job.id}: sites and puzzles differ`);
      job.doors.forEach((d, k) => { things.push({ n: `door ${job.id}/${k}`, x: d.x, y: d.y, r: d.r, tall: d.h, kind: 'solid' }); solids.push({ x: d.x, y: d.y - d.r * 0.7, r: d.r }); });
      // A site on a roof is the house itself (see CraftJob.roofs): its door is already checked.
      if (!job.roofs) job.sites?.forEach(([x, y], i) => things.push({ n: `site ${job.id}/${i}`, x, y, r: 0, tall: 30, kind: 'touch', water: inPond(x, y) }));
      if (job.roofs?.length !== (job.roofs && job.sites?.length)) bad(id, `${job.id}: roofs and sites differ`);
      job.roofs && job.sites?.forEach(([x, y]) => !def.props.some((p) => p.x === x && p.y === y) && bad(id, `${job.id}: roof site ${x},${y} is not on a house`));
      job.puzzles.forEach((pz, r) => {
        const tag = `${job.id} round ${r + 1}`;
        if (pz.kind === 'route') { const best = routeBest(parse(pz.rows)); if (best < 0 || best > pz.max) bad(id, `${tag}: route best ${best} max ${pz.max}`); else console.log(`  ${id} ${tag}: route best ${best}, allowed ${pz.max}`); }
        if (pz.kind === 'slide') { const best = slideBest(parse(pz.rows)); if (best < 1) bad(id, `${tag}: slide unsolvable`); else console.log(`  ${id} ${tag}: slide in ${best}`); }
        if (pz.kind === 'cables') {
          const level = pz as never as { cols: number; rows: number; source: number; lamps: number[]; decoys: number };
          const { laid, answer } = makeCables(level, random(pz.seed));
          const lit = (tiles: number[]) => { const live = powered(level, tiles); return pz.lamps.every((row) => live[row * pz.cols + pz.cols - 1] && tiles[row * pz.cols + pz.cols - 1] & E); };
          if (!lit(laid.map((m, i) => turned(m, answer[i])))) bad(id, `${tag}: cables unsolvable`);
          if (lit(laid)) bad(id, `${tag}: cables solved at start`);
        }
        if (pz.kind === 'sunroof') {
          // The same rules as in PuzzleRoom: a tree throws a shadow 1 square, a flat 2; morning, noon and evening.
          const R = pz.rows.length;
          const C = pz.rows[0].length;
          const reach: Record<string, number> = { T: 1, F: 2 };
          const sunny = pz.rows.join('').split('').map(() => 3);
          for (const [dc, dr] of [[1, 0], [0, 1], [-1, 0]]) {
            const dark = new Set<number>();
            pz.rows.forEach((line, r) => [...line].forEach((ch, c) => {
              for (let k = 1; k <= (reach[ch] ?? 0); k++) { const rr = r + dr * k; const cc = c + dc * k; if (rr < R && cc >= 0 && cc < C) dark.add(rr * C + cc); }
            }));
            dark.forEach((i) => (sunny[i] -= 1));
          }
          const free = pz.rows.join('').split('').map((ch, i) => (ch === '.' ? sunny[i] : -1)).filter((n) => n >= 0).sort((x, y) => y - x);
          const best = free.slice(0, pz.panels).reduce((x, y) => x + y, 0);
          if (pz.rows.some((row) => row.length !== C)) bad(id, `${tag}: sunroof rows differ in length`);
          if (best < pz.goal) bad(id, `${tag}: sunroof best ${best} < goal ${pz.goal}`);
          else console.log(`  ${id} ${tag}: sunroof best ${best}, goal ${pz.goal}`);
        }
        const arts: string[] = pz.kind === 'sunroof' ? ['tree', 'flat'] : pz.kind === 'order' ? pz.items : pz.kind === 'pairs' ? pz.pairs.flat() : pz.kind === 'switches' || pz.kind === 'pick' ? pz.things.map((t) => t.art) : pz.kind === 'cables' ? [pz.from, pz.to] : [pz.mover, pz.goal, pz.wall, ...('stop' in pz ? [pz.stop] : [])];
        arts.forEach((a) => !fs.existsSync(`${ART}/${a}.webp`) && bad(id, `${tag}: art ${a} missing`));
        if (pz.kind === 'order') pz.items.forEach((a) => !jt.puzzle?.names?.[a] && bad(id, `${tag}: no name for ${a}`));
        if (pz.kind === 'switches') pz.things.forEach((t) => { if (!jt.puzzle?.names?.[t.art]) bad(id, `${tag}: no name for ${t.art}`); if (t.keep && !jt.puzzle?.why?.[t.art]) bad(id, `${tag}: no why for ${t.art}`); });
        if (pz.kind === 'pick') pz.things.forEach((t) => !jt.puzzle?.why?.[t.art] && bad(id, `${tag}: no why for ${t.art}`));
        if (pz.kind === 'pairs') pz.pairs.forEach(([, b]) => !jt.puzzle?.why?.[b] && bad(id, `${tag}: no why for ${b}`));
      });
    }
    if (job.kind === 'escort') {
      job.kids.forEach((k) => { things.push({ n: `kid ${job.id}/${k.id}`, x: k.x, y: k.y, r: 13, tall: 76, kind: 'touch' }); if (!fs.existsSync(`${ART}/${k.face}.webp`)) bad(id, `face ${k.face} missing`); });
      job.play.forEach(([x, y], i) => things.push({ n: `play ${job.id}/${i}`, x, y, r: 0, tall: 76, kind: 'look' }));
      if (jt.steps.length !== 2 || jt.labels.length !== 1) bad(id, `${job.id}: escort needs 2 steps and 1 label`);
      for (const h of ['join', 'notHere', 'waitGreen', 'busy', 'there']) if (!jt.hints?.[h]) bad(id, `${job.id}: no hint ${h}`);
      if (!def.roads) bad(id, `${job.id}: an escort job needs streets`);
    }
    if (job.kind === 'switch') { things.push({ n: `lever ${job.id}`, x: job.x, y: job.y, r: 20, tall: 90, kind: 'touch' }); solids.push({ x: job.x, y: job.y - 8, r: 20 }); if (!jt.hints?.again) bad(id, `${job.id}: no again hint`); }
    void j;
  });
  // A farm (farm.ts): everything that stands on it, and its texts.
  const fd = def.farm;
  if (fd) {
    const ft = text.farm;
    if (!ft) bad(id, 'farm without farm texts');
    const put = (n: string, [x, y]: [number, number], r: number, tall: number, kind: Thing['kind'] = 'solid') => {
      things.push({ n: `farm ${n}`, x, y, r, tall, kind });
      if (kind === 'solid') solids.push({ x, y: y - r * 0.5, r });
    };
    fd.beds.forEach((b, i) => put(`bed ${i}`, b, 40, 70, 'look'));
    put('seeds', fd.seeds, 40, 110);
    fd.barrels.forEach((b, i) => put(`barrel ${i}`, b, 18, 74));
    put('heap', fd.heap, 36, 96);
    put('mill', fd.mill, 52, 270);
    put('stable', fd.stable, 70, 175);
    put('bugs', fd.bugs, 16, 86);
    put('poison', fd.poison, 0, 46, 'touch');
    put('stall', fd.stall, 60, 150);
    put('crates', fd.crates, 34, 50);
    put('lorry', fd.lorry, 70, 150);
    put('tractor', fd.tractor, 34, 92, 'touch');
    fd.orchard.forEach((p, i) => put(`tree ${i}`, p, 16, 140));
    for (const [n, pen] of Object.entries({ meadow: fd.meadow, coop: fd.coop, sty: fd.sty })) {
      for (const [x, y] of [[pen.x, pen.y], [pen.x + pen.w, pen.y], [pen.x, pen.y + pen.h], [pen.x + pen.w, pen.y + pen.h]] as [number, number][]) {
        if (!inside(grass, x, y)) bad(id, `farm ${n} corner (${x},${y}) is not on the green`);
      }
      if (pen.gate && toPath(pen.gate[0], pen.gate[1]) > 400) bad(id, `farm ${n} gate is far from any path`);
    }
    // Packets lie in a row in front of the seed cart (see FarmEngine.packetAt).
    fd.crops.forEach((c, k) => things.push({ n: `farm packet ${c}`, x: fd.seeds[0] - ((fd.crops.length - 1) * 42) / 2 + k * 42, y: fd.seeds[1] + 62, r: 0, tall: 40, kind: 'touch' }));
    if (ft) {
      fd.crops.forEach((c) => !ft.crops[c] && bad(id, `no name for crop ${c}`));
      for (const l of ['drive', 'park', 'packet', 'sow', 'fill', 'water', 'egg', 'shoo', 'peels', 'manure', 'heap', 'turn', 'scoop', 'spread', 'ladybugs', 'poison', 'free', 'pick', 'mill', 'flour', 'bake', 'bread', 'crate', 'call', 'serve']) if (!ft.labels[l]) bad(id, `no farm label ${l}`);
      for (const l of ['key', 'clover', 'poison', 'compostReady', 'burp']) if (!ft.lines[l]) bad(id, `no farm lines ${l}`);
    }
    const steps: Record<string, number> = { plough: 3, sow: 4, compost: 4, pests: 2, harvest: 3, herd: 3, market: 1 };
    def.jobs.forEach((job) => job.kind === 'farm' && (text.jobs[job.id]?.steps.length ?? 0) < steps[job.task] && bad(id, `${job.id}: farm job needs ${steps[job.task]} steps`));
    for (const a of ['trekker', 'molen', 'molen-wieken', 'stal', 'stal-vol', 'kippenhok', 'marktkraam', 'vrachtwagen', 'regenton', 'composthoop', 'munt', 'soja', 'luizen', 'gifspuit', 'lieveheersbeestjes', 'schillen', 'mest', 'compost', 'emmer-klaver', 'sleutel']) if (!fs.existsSync(`${ART}/${a}.webp`)) bad(id, `farm art ${a} missing`);
  }
  if (heal !== 100) bad(id, `heal adds up to ${heal}`);
  g.animals.forEach((a) => !text.animals[a.id] && bad(id, `no text for animal ${a.id}`));
  def.npcs.forEach((n) => !text.npcs[n.id] && bad(id, `no text for npc ${n.id}`));

  // art
  const arts = new Set<string>();
  def.props.forEach((p) => { arts.add(p.art); if (p.art2) arts.add(p.art2); });
  g.animals.forEach((a) => arts.add(a.art));
  def.npcs.forEach((n) => arts.add(n.face));
  def.jobs.forEach((job) => {
    if (job.kind === 'sort') { job.items.forEach((i) => { arts.add(i.art); if (i.grows) arts.add(i.grows); }); job.bins.forEach((b) => arts.add(b.art)); }
    if (job.kind === 'tend') { job.stations.forEach((s) => arts.add(s.art)); job.spotArt?.forEach((a) => arts.add(a)); job.looks.forEach((l) => l && l.art !== '$' && arts.add(l.art)); job.stages.forEach((s) => arts.add(s.kind === 'work' ? s.tool : s.item)); if (job.cover) arts.add(job.cover.art); }
    if (job.kind === 'craft') { job.doors.forEach((d) => arts.add(d.art)); if (job.kit) arts.add(job.kit); if (job.built) arts.add(job.built.art); }
  });
  arts.forEach((a) => !fs.existsSync(`${ART}/${a}.webp`) && bad(id, `art ${a} missing`));

  // placement
  const free = (x: number, y: number) => walk(x, y) && !solids.some((c) => Math.hypot(c.x - x, c.y - y) < c.r + 13);
  for (const t of things) {
    const onLand = inside(sand, t.x, t.y);
    if (t.n.startsWith('prop ijsberg')) continue; // floats in the sea
    if (!t.water && !onLand) bad(id, `${t.n} (${t.x},${t.y}) is in the sea`);
    if (!t.water && t.kind !== 'look' && inPond(t.x, t.y, t.r)) bad(id, `${t.n} (${t.x},${t.y}) is in a pond`);
    if (t.kind !== 'look' && !t.water) {
      const d = toPath(t.x, t.y);
      const need = 25 + Math.max(t.r, 14) + 4;
      if (d < need) bad(id, `${t.n} (${t.x},${t.y}) is on a path: ${d.toFixed(0)} < ${need}`);
    }
    if (t.kind === 'solid' && !inside(grass, t.x, t.y) && !t.n.startsWith('prop afvoerpijp') && !t.n.startsWith('prop palm')) bad(id, `${t.n} (${t.x},${t.y}) is not on the green`);
    if (t.kind === 'touch' || t.n.startsWith('door') || t.n.startsWith('station') || t.n === 'shop') {
      // can the player stand near enough?
      const range = t.n.startsWith('door') ? t.r + 22 : t.n.startsWith('station') ? t.r + 36 : t.n === 'shop' ? 74 : t.n.startsWith('animal') ? 78 : 54;
      let ok = false;
      for (let a = 0; a < 24 && !ok; a++) for (const f of [0.55, 0.75, 0.95]) {
        const x = t.x + Math.cos((a / 24) * Math.PI * 2) * range * f;
        const y = t.y + Math.sin((a / 24) * Math.PI * 2) * range * f;
        if (free(x, y)) { ok = true; break; }
      }
      if (!ok) bad(id, `${t.n} (${t.x},${t.y}) cannot be reached`);
    }
  }
  // hidden behind something tall
  const tallOnes = things.filter((t) => t.tall >= 100 && t.kind === 'solid');
  for (const t of things) {
    if (t.kind === 'look') continue;
    for (const o of tallOnes) {
      if (o === t) continue;
      if (o.y > t.y && t.y > o.y - o.tall * 0.9 && Math.abs(t.x - o.x) < o.tall * 0.42 + 10) bad(id, `${t.n} (${t.x},${t.y}) is hidden behind ${o.n} (${o.x},${o.y})`);
    }
  }
  // too close together
  const touch = things.filter((t) => t.kind !== 'look' && !t.n.startsWith('animal'));
  for (let a = 0; a < touch.length; a++) for (let b = a + 1; b < touch.length; b++) {
    const A = touch[a];
    const B = touch[b];
    const sameSpot = (A.n.startsWith('spot') && B.n.startsWith('item')) || (A.n.startsWith('item') && B.n.startsWith('spot'));
    const d = Math.hypot(A.x - B.x, A.y - B.y);
    if (!sameSpot && d < Math.max(A.r, 16) + Math.max(B.r, 16) + 6) bad(id, `${A.n} and ${B.n} are too close: ${d.toFixed(0)}`);
  }
  if (!free(g.start.x, g.start.y)) bad(id, 'start is blocked');
}
console.log(problems ? `${problems} PROBLEMS` : 'all islands fine');
