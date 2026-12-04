// Checks every later island: is everything on land, off the paths, reachable and not hidden;
// are all texts and pictures there; can every puzzle be solved.
//   npx esbuild scripts/check-isles.ts --bundle --platform=node --format=esm --outfile=node_modules/.check-isles.mjs && node node_modules/.check-isles.mjs
import fs from 'node:fs';
import { ISLES } from '../src/world/isles';
import { isles as TEXT } from '../src/i18n/nl-isles';
import { parse, routeBest, slideBest } from '../src/world/puzzles/grid';
import { makeCables, powered, random, turned, E } from '../src/world/cables';
import { ROAD, WALK } from '../src/world/traffic';
import { toLine, watersOf } from '../src/world/waterGeo';
import { WATER_ART, WATER_THINGS } from '../src/world/water/places';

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
  // Waterland (waterland.ts): you cannot walk in the river or in a ditch, only over a bridge or a plank.
  const waters = def.water ? watersOf(def.water) : null;
  const walk = (x: number, y: number) => (x > pier.x + 8 && x < pier.x + pier.w - 8 && y > pier.y && y < pier.y + pier.h - 10) || (inside(sand, x, y) && !inPond(x, y, 8) && !waters?.wet(x, y));

  // everything that is placed
  type Thing = { n: string; x: number; y: number; r: number; tall: number; kind: 'solid' | 'touch' | 'look'; water?: boolean; boat?: boolean };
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
  // Waterland's own things (waterland.ts): they stand where its definition says, not among the props.
  if (def.water) {
    const wd = def.water;
    const own: [string, P, number, number, 'solid' | 'touch'][] = [['rack', wd.rack, 14, 88, 'touch'], ['pole', wd.pole, 10, 190, 'touch'], ['rain gauge', wd.rainGauge, 10, 74, 'touch'], ['weather hut', wd.hut, 48, 170, 'solid'], ['diary', wd.diary, 22, 62, 'touch']];
    for (const [n, [x, y], r, tall, kind] of own) {
      // The height pole stands on the islet: you get there by punt, not on foot.
      things.push({ n: `water ${n}`, x, y, r, tall, kind, boat: n === 'pole' });
      solids.push({ x, y: y - (kind === 'solid' ? 22 : 4), r });
    }
    // The things of the later jobs, each from its own map (src/world/water/<task>Map.ts).
    for (const t of WATER_THINGS) {
      const [x, y] = t.at;
      things.push({ n: `water ${t.n}`, x, y, r: t.r, tall: t.tall, kind: t.kind });
      if (t.r > 0) solids.push({ x, y: y - (t.kind === 'solid' ? Math.min(22, t.r / 2) : 4), r: t.r });
    }
  }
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
      const need = (job.kit ? 3 : 1) + (job.plant ? 1 : 0);
      if (jt.steps.length !== need || jt.labels.length !== (job.kit ? 2 : 1) + (job.plant ? 1 : 0)) bad(id, `${job.id}: craft steps/labels count`);
      if (job.plant) {
        const p = job.plant;
        if (!job.sites) bad(id, `${job.id}: a coal plant needs building places first`);
        if (!jt.hints?.early || !jt.hints?.off) bad(id, `${job.id}: coal plant hints early/off missing`);
        if (!fs.existsSync(`${ART}/${p.art}.webp`)) bad(id, `${job.id}: art ${p.art} missing`);
        things.push({ n: `plant ${job.id}`, x: p.x, y: p.y, r: p.r, tall: p.h, kind: 'solid' });
        solids.push({ x: p.x, y: p.y - p.r * 0.6, r: p.r });
        things.push({ n: `plant lever ${job.id}`, x: p.lever[0], y: p.lever[1], r: 20, tall: 100, kind: 'solid' });
      }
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
        if (pz.kind === 'split') {
          // Whichever exact split a child makes for any device, the other devices must still be possible.
          const exact = (panels: number[], need: number) => {
            const out: number[][] = [];
            for (let m = 1; m < 1 << panels.length; m++) if (panels.reduce((t, v, i) => t + (m >> i & 1 ? v : 0), 0) === need) out.push(panels.filter((_, i) => !(m >> i & 1)));
            return out;
          };
          const fair = (needs: number[], panels: number[]): boolean =>
            needs.every((need, d) => { const rests = exact(panels, need); return rests.length > 0 && rests.every((rest) => fair(needs.filter((_, k) => k !== d), rest)); });
          for (const set of [pz, ...(pz.ages ?? [])]) {
            const from = 'from' in set ? set.from : 6;
            if (!fair(set.devices.map((d) => d.need), set.panels)) bad(id, `${tag}: split from age ${from} can get stuck`);
            set.devices.forEach((d) => !fs.existsSync(`${ART}/${d.art}.webp`) && bad(id, `${tag}: art ${d.art} missing`));
            set.devices.forEach((d) => !jt.puzzle?.names?.[d.art] && bad(id, `${tag}: no name for ${d.art}`));
          }
          if (pz.ages?.some((a, k) => k > 0 && a.from <= pz.ages![k - 1].from)) bad(id, `${tag}: split ages out of order`);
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
        const arts: string[] = pz.kind === 'sunroof' ? ['tree', 'flat'] : pz.kind === 'order' ? pz.items : pz.kind === 'pairs' ? pz.pairs.flat() : pz.kind === 'switches' || pz.kind === 'pick' ? pz.things.map((t) => t.art) : pz.kind === 'cables' ? [pz.from, pz.to] : pz.kind === 'split' ? pz.devices.map((d) => d.art) : pz.kind === 'lab' ? [] : [pz.mover, pz.goal, pz.wall, ...('stop' in pz ? [pz.stop] : [])];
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
    if (job.kind === 'switch') { things.push({ n: `lever ${job.id}`, x: job.x, y: job.y, r: 20, tall: 90, kind: 'touch' }); solids.push({ x: job.x, y: job.y - 8, r: 20 }); if (!jt.hints?.again) bad(id, `${job.id}: no again hint`);
      if (job.puzzles) {
        if (job.puzzles.length !== job.pulls) bad(id, `${job.id}: a lever with puzzles needs one per pull`);
        if (!jt.puzzle || jt.puzzle.say.length < job.puzzles.length) bad(id, `${job.id}: puzzle text missing or too few rounds`);
        job.puzzles.forEach((pz, r) => {
          const tag = `${job.id} round ${r + 1}`;
          if (pz.kind !== 'green') return bad(id, `${tag}: a lever only asks the traffic light puzzle`);
          if (pz.ages?.some((a, k) => k > 0 && a.from <= pz.ages![k - 1].from)) bad(id, `${tag}: green ages out of order`);
          for (const { from, lanes } of [{ from: 6, lanes: pz.lanes }, ...(pz.ages ?? [])]) {
            const counts = lanes.map((l) => l.n * l.riders);
            if (new Set(counts).size !== counts.length) bad(id, `${tag}: from age ${from} two lanes move as many people (${counts.join(', ')})`);
            else console.log(`  ${id} ${tag} from ${from}: ${counts.join(', ')}`);
            lanes.forEach((l) => { if (!fs.existsSync(`${ART}/${l.art}.webp`)) bad(id, `${tag}: art ${l.art} missing`); if (!jt.puzzle?.names?.[l.art]) bad(id, `${tag}: no name for ${l.art}`); });
          }
        });
      }
    }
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
    put('seeds', fd.seeds, 60, 240);
    fd.barrels.forEach((b, i) => put(`barrel ${i}`, b, 18, 74));
    put('heap', fd.heap, 36, 96);
    put('mill', fd.mill, 52, 270);
    put('stable', fd.stable, 110, 280);
    put('bugs', fd.bugs, 16, 86);
    fd.poisons.forEach((p, k) => put(`poison ${k}`, p.at, 0, 46, 'touch'));
    put('chemobox', fd.chemo, 0, 52, 'touch');
    if (fd.barrow) put('wheelbarrow', fd.barrow, 0, 56, 'touch');
    put('stall', fd.stall, 60, 150);
    // The harbour stands on the beach and the quay, not on the grass.
    put('container stack', fd.harbour.stack, 40, 90);
    put('tractor', fd.tractor, 34, 92, 'touch');
    fd.orchard.forEach((p, i) => put(`tree ${i}`, p, 16, 140));
    fd.scraps.forEach((sc, i) => { put(`scrap ${sc.art}`, sc.at, 0, 48, 'touch'); if (!fs.existsSync(`${ART}/${sc.art}.webp`)) bad(id, `scrap art ${sc.art} missing`); });
    if (fd.scraps.length !== 4) bad(id, `the heap takes 4 scraps, there are ${fd.scraps.length}`);
    for (const [n, pen] of Object.entries({ meadow: fd.meadow, coop: fd.coop, sty: fd.sty })) {
      for (const [x, y] of [[pen.x, pen.y], [pen.x + pen.w, pen.y], [pen.x, pen.y + pen.h], [pen.x + pen.w, pen.y + pen.h]] as [number, number][]) {
        if (!inside(grass, x, y)) bad(id, `farm ${n} corner (${x},${y}) is not on the green`);
      }
      if (pen.gate && toPath(pen.gate[0], pen.gate[1]) > 400) bad(id, `farm ${n} gate is far from any path`);
    }
    if (ft) {
      fd.crops.forEach((c) => !ft.crops[c] && bad(id, `no name for crop ${c}`));
      for (const l of ['drive', 'park', 'packet', 'sow', 'fill', 'water', 'egg', 'shoo', 'peels', 'manure', 'heap', 'turn', 'scoop', 'spread', 'ladybugs', 'poison', 'free', 'pick', 'mill', 'flour', 'bake', 'bread', 'crate', 'call', 'serve', 'putBack', 'leaves', 'eggshells']) if (!ft.labels[l]) bad(id, `no farm label ${l}`);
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
    if (t.kind === 'solid' && !inside(grass, t.x, t.y) && !t.n.startsWith('prop afvoerpijp') && !t.n.startsWith('prop palm') && !t.n.startsWith('farm container')) bad(id, `${t.n} (${t.x},${t.y}) is not on the green`);
    if (t.kind === 'touch' || t.n.startsWith('door') || t.n.startsWith('station') || t.n === 'shop') {
      // can the player stand near enough?
      const range = t.n.startsWith('door') ? t.r + 22 : t.n.startsWith('station') ? t.r + 36 : t.n === 'shop' ? 74 : t.n.startsWith('animal') ? 78 : 54;
      let ok = false;
      for (let a = 0; a < 24 && !ok; a++) for (const f of [0.55, 0.75, 0.95]) {
        const x = t.x + Math.cos((a / 24) * Math.PI * 2) * range * f;
        const y = t.y + Math.sin((a / 24) * Math.PI * 2) * range * f;
        if (free(x, y)) { ok = true; break; }
      }
      // On the Koraalzee you swim in the lagoon (src/world/reef/base.ts): what swims there is reached by swimming.
      if (!ok && !(def.reef && t.water)) bad(id, `${t.n} (${t.x},${t.y}) cannot be reached`);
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
  // Waterland (waterland.ts): nothing stands in the river or a ditch, every path crosses water over a bridge
  // or a plank, and the whole island can be walked to from the pier.
  if (def.water && waters) {
    const wd = def.water;
    for (const t of things) if (!t.water && t.kind !== 'look' && waters.wet(t.x, t.y, Math.max(t.r, 10) + 6)) bad(id, `${t.n} (${t.x},${t.y}) stands in the river or a ditch`);
    pathPts.forEach(([x, y]) => waters.wet(x, y) && bad(id, `a path runs through water at (${x.toFixed(0)},${y.toFixed(0)}) without a bridge`));
    wd.crossings.forEach((c, i) => { if (!inside(sand, c.x + c.w / 2, c.y + c.h / 2)) bad(id, `crossing ${i} is not on land`); });
    // The gauge stands in the river, next to the bridge: you read it from there.
    if (![0, 1, 2, 3, 4, 5, 6, 7].some((a) => walk(wd.gauge[0] + Math.cos(a * Math.PI / 4) * 40, wd.gauge[1] + Math.sin(a * Math.PI / 4) * 40))) bad(id, 'the gauge cannot be reached');
    wd.basins.forEach((b) => { if (!inside(sand, b.x, b.y)) bad(id, `basin ${b.id} is not on land`); });
    // flood fill from the start, in steps of 16
    const STEP = 16;
    const key = (cx: number, cy: number) => cy * 4096 + cx;
    const seen = new Set<number>();
    const todo: [number, number][] = [[Math.round(g.start.x / STEP), Math.round(g.start.y / STEP)]];
    seen.add(key(todo[0][0], todo[0][1]));
    while (todo.length) {
      const [cx, cy] = todo.pop()!;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (seen.has(key(nx, ny)) || !free(nx * STEP, ny * STEP)) continue;
        seen.add(key(nx, ny));
        todo.push([nx, ny]);
      }
    }
    const near = (x: number, y: number, reach: number) => { for (let dx = -reach; dx <= reach; dx += STEP) for (let dy = -reach; dy <= reach; dy += STEP) if (seen.has(key(Math.round((x + dx) / STEP), Math.round((y + dy) / STEP)))) return true; return false; };
    for (const t of things) if ((t.kind === 'touch' || t.n === 'shop') && !t.water && !t.boat && !near(t.x, t.y, t.n === 'shop' ? 80 : t.n.startsWith('animal') ? 80 : 56)) bad(id, `${t.n} (${t.x},${t.y}) cannot be walked to from the pier`);
    g.paths.forEach((path, i) => path.forEach(([x, y]) => !near(x, y, 32) && bad(id, `path ${i} point (${x},${y}) cannot be walked to from the pier`)));
    if (!text.water) bad(id, 'water island without water texts');
    for (const h of [...new Set(wd.basins.map((b) => `wade-${b.fix ?? b.from}`))]) if (!text.water?.hints[h]) bad(id, `no water hint ${h}`);
    for (const k of ['dijkhuis', 'weerhut', 'poldermolen', 'knotwilg', 'riet', 'punter', 'zwemvest', 'vestenrek', 'peilpaal', 'regenmeter', 'weerdagboek', 'hendel', 'dijk-droog', 'dijk-weg', 'sun', 'wx-rain']) if (!fs.existsSync(`${ART}/${k}.webp`)) bad(id, `water art ${k} missing`);
    for (const k of WATER_ART) if (!fs.existsSync(`${ART}/${k}.webp`)) bad(id, `water art ${k} missing`);
    // The punt: its waterways run straight (west-east or north-south), the first one west-east with a bank to step
    // out on at both landing stages of job 1.
    const ways = wd.canal.ditches.map((k) => wd.ditches[k]);
    ways.forEach((w, k) => { if (w.length !== 2 || (w[0][0] !== w[1][0] && w[0][1] !== w[1][1])) bad(id, `waterway ${k} does not run straight`); });
    const canal = ways[0];
    const cy = canal[0][1];
    if (canal.some((p) => p[1] !== cy)) bad(id, 'the canal does not run straight from west to east');
    // Every other waterway can be reached from the first.
    const joined = new Set([0]);
    for (let n = 0; n < ways.length; n++) ways.forEach((w, k) => { if (!joined.has(k) && [...joined].some((m) => w.some(([x, y]) => toLine(ways[m], x, y) < 2) || ways[m].some(([x, y]) => toLine(w, x, y) < 2))) joined.add(k); });
    ways.forEach((_, k) => { if (!joined.has(k)) bad(id, `waterway ${k} is not joined to the canal`); });
    for (const [n, x] of [['mooring', wd.mooring], ['landing', wd.landing]] as const) {
      if (x < Math.min(canal[0][0], canal[canal.length - 1][0]) + 60 || x > Math.max(canal[0][0], canal[canal.length - 1][0]) - 60) bad(id, `the ${n} is not on the canal`);
      if (!free(x, cy - wd.canal.half - 16)) bad(id, `no bank to step out on at the ${n}`);
      if (wd.crossings.some((c) => c.over === 'ditch' && x + 70 > c.x && x - 70 < c.x + c.w && Math.abs(c.y + c.h / 2 - cy) < c.h)) bad(id, `the ${n} lies under a bridge`);
    }
    if (Math.hypot(wd.rack[0] - wd.mooring, wd.rack[1] - cy) > 120) bad(id, 'the life jackets are too far from the punt');
    // The drawbridges (waterland.ts): the ride to the square opens at least one, each lever stands on the bank
    // where nothing else is, and two bridges over the canal are far enough apart for the punt to lie between them.
    const draw = wd.crossings.filter((c) => c.over === 'ditch' && c.y < cy && c.y + c.h > cy);
    if (!draw.some((c) => c.x > Math.min(wd.mooring, wd.landing) && c.x < Math.max(wd.mooring, wd.landing))) bad(id, 'no drawbridge between the punt and the landing');
    for (const c of draw) {
      const [lx, ly] = [c.x + c.w + 22, c.y + 2];
      if (!free(lx, ly - 14)) bad(id, `the lever of the bridge at ${c.x} stands in something`);
      if (Math.abs(wd.landing - (c.x + c.w / 2)) < c.w / 2 + 80) bad(id, `the landing is too close to the bridge at ${c.x}`);
    }
    draw.forEach((a, i) => draw.slice(i + 1).forEach((b) => Math.abs(a.x - b.x) < 400 && bad(id, `the bridges at ${a.x} and ${b.x} are too close together`)));
    // Those over a waterway that runs north: the lever stands on the east bank, and there is room for the punt
    // between the bridge and the corner with the canal.
    for (const w of ways.slice(1)) {
      if (w[0][0] !== w[1][0]) continue;
      for (const c of wd.crossings) {
        if (c.over !== 'ditch' || c.x > w[0][0] || c.x + c.w < w[0][0] || c.y + c.h < Math.min(w[0][1], w[1][1]) || c.y > Math.max(w[0][1], w[1][1])) continue;
        if (!free(c.x + c.w + 14, c.y + c.h + 10)) bad(id, `the lever of the bridge at (${c.x},${c.y}) stands in something`);
        if (Math.abs(cy - (c.y + c.h / 2)) < c.h / 2 + 130) bad(id, `the bridge at (${c.x},${c.y}) is too close to the canal`);
      }
    }
    // Pools, landing stages and drifting branches: the pools on land, a bank to stand on by every stage, and
    // each branch on a waterway, clear of the bridges.
    wd.pools.forEach((o, k) => { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (!inside(sand, o.x + dx * (o.rx + 8), o.y + dy * (o.ry + 8))) bad(id, `pool ${k} is not on land`); });
    wd.stages.forEach((g, k) => { if (![[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => free(g.x + dx * 30, g.y + dy * 30))) bad(id, `no bank to stand on by stage ${k}`); });
    wd.drift.forEach(([x, y], k) => {
      if (!ways.some((w) => toLine(w, x, y) < 2)) bad(id, `branch ${k} is not on a waterway`);
      if (wd.crossings.some((c) => x > c.x - 90 && x < c.x + c.w + 90 && y > c.y - 90 && y < c.y + c.h + 90)) bad(id, `branch ${k} lies too close to a bridge`);
    });
    for (const k of ['punter-op', 'drijftak']) if (!fs.existsSync(`${ART}/${k}.webp`)) bad(id, `water art ${k} missing`);
    for (const l of ['jacket', 'board', 'moor', 'lever', 'fish', 'pole', 'gauge', 'temp', 'diary']) if (!text.water?.labels[l]) bad(id, `no water label ${l}`);
    for (const h of ['jacketOn', 'toSquare', 'landed', 'noBank', 'bridgeShut', 'leverFoot', 'fishFoot', 'fishWhy', 'fished', 'allClear', 'stormDrift', 'poleLater', 'toKoos', 'measureFirst']) if (!text.water?.hints[h]) bad(id, `no water hint ${h}`);
    for (const j of ['punter', 'weer']) if ((text.jobs[j]?.steps.length ?? 0) < 3) bad(id, `${j}: needs 3 steps`);
    if ((text.water?.book.charts.length ?? 0) !== 2) bad(id, 'the weather diary needs two charts');
  }
  // The ice island (ice.ts): its floes lie in the sea, the bear's spot ashore is on land.
  if (def.ice) {
    const ice = def.ice;
    ice.floes.forEach((f, i) => { if (inside(sand, f.x, f.y)) bad(id, `floe ${i} (${f.x},${f.y}) lies on land`); if (f.x + f.r * 1.05 > g.w) bad(id, `floe ${i} sticks out of the map`); });
    if (!ice.floes[ice.bearFloe]) bad(id, 'bear floe does not exist');
    if (inside(sand, ice.ship[0], ice.ship[1])) bad(id, 'the ship lies on land');
    if (Math.hypot(ice.ship[0] - ice.quay[0], ice.ship[1] - ice.quay[1]) > 260) bad(id, 'the quay is too far from the ship');
    if (!walk(ice.bearLand[0], ice.bearLand[1])) bad(id, `bear land spot (${ice.bearLand}) is not on land`);
    if (!inside(grass, ice.camp[0], ice.camp[1])) bad(id, 'camp is not on the green');
    const spots: [string, P][] = [['sled', ice.sled], ['cargo', ice.cargo], ['meter', ice.meter], ...ice.turbines.map((p, i): [string, P] => [`turbine ${i}`, p]), ...ice.panels.map((p, i): [string, P] => [`panel ${i}`, p]), ...ice.stakes.map((k, i): [string, P] => [`stake ${i}`, [k.x, k.y]]), ['drill', ice.drill], ['freezer', ice.freezer], ['board', ice.board], ['hut', ice.hut], ['cave', ice.cave], ['post', ice.post], ['quay', ice.quay], ...ice.soot.map((p, i): [string, P] => [`soot ${i}`, p]), ['photo', ice.photo], ['snowman', ice.snowman]];
    for (const [n, [x, y]] of spots) {
      if (!walk(x, y)) bad(id, `ice ${n} (${x},${y}) is not on land`);
      if (inPond(x, y, 20)) bad(id, `ice ${n} (${x},${y}) is in a pond`);
      if (n !== 'sled' && toPath(x, y) < 44) bad(id, `ice ${n} (${x},${y}) is on a path`);
      for (const t of things) if (t.kind !== 'look' && Math.hypot(t.x - x, t.y - y) < Math.max(t.r, 16) + 30) bad(id, `ice ${n} (${x},${y}) is too close to ${t.n}`);
    }
    const jt = def.jobs.filter((job) => job.kind === 'ice');
    if (!text.ice) bad(id, 'ice island without ice texts');
    for (const l of ['harness', 'hitch', 'drive', 'park', 'crate', 'panel', 'build', 'genoff', 'read', 'board', 'drill', 'freeze', 'hut', 'cable', 'plug', 'broom', 'sweep', 'cave', 'post', 'photo']) if (!text.ice?.labels[l]) bad(id, `no ice label ${l}`);
    for (const l of ['harness', 'ready', 'toCamp', 'allBuilt', 'notYet', 'toBoard', 'hurry', 'melted']) if (!text.ice?.hints[l]) bad(id, `no ice hint ${l}`);
    // Each ice job lists at least three steps, or one per thing it counts when it counts fewer (skating: measure, race).
    jt.forEach((job) => {
      const need = Math.min(3, job.need);
      if ((text.jobs[job.id]?.steps.length ?? 0) < need) bad(id, `${job.id}: ice job needs ${need} steps`);
    });
    // The science: a stake shows more stripes now than a year ago; the screens have their texts.
    ice.stakes.forEach((k, i) => { if (k.now <= k.before) bad(id, `stake ${i}: no more stripes now than before`); if (k.now > 8) bad(id, `stake ${i}: too many stripes to count`); });
    const melts = ice.stakes.map((k) => k.now - k.before).sort((a, b) => a - b);
    if (melts.some((m, i) => m !== i + 1)) bad(id, `stakes must melt 1 to ${ice.stakes.length} stripes, one each (board puzzle): ${melts}`);
    for (let i = 0; i < ice.stakes.length; i++) for (let j = i + 1; j < ice.stakes.length; j++) if (Math.hypot(ice.stakes[i].x - ice.stakes[j].x, ice.stakes[i].y - ice.stakes[j].y) < 120) bad(id, `stakes ${i} and ${j} too close`);
    const core = def.jobs.find((job) => job.kind === 'ice' && job.task === 'core');
    if (core?.kind === 'ice' && (text.ice?.core.done.length ?? 0) < core.need) bad(id, 'fewer core done lines than cores');
    // A set of five bubble facts for every core.
    const sets = text.ice?.core.bubbles ?? [];
    if (core?.kind === 'ice' && (sets.length < core.need || sets.some((set) => set.length < 5))) bad(id, 'core needs 5 bubble lines for every core');
    for (const k of ['layers', 'stone', 'bubbles', 'blue', 'drips', 'stream']) if (!text.ice?.cave?.facts[k] || !text.ice?.cave?.names[k]) bad(id, `no cave name or fact ${k}`);
    for (const k of ['glacier', 'floes', 'bear', 'snow', 'pools', 'green']) if (!text.ice?.thenNow?.found[k]) bad(id, `no then-and-now text ${k}`);
    const mt = text.ice?.match;
    if (!mt || mt.causes.length !== 5 || mt.effects.length !== 5) bad(id, 'the matching game needs five causes and five effects');
    for (const h of ['toCable', 'toQuay', 'plugged', 'toSoot', 'swept']) if (!text.ice?.hints[h]) bad(id, `no ice hint ${h}`);
    const measure = def.jobs.find((job) => job.kind === 'ice' && job.task === 'measure');
    if (measure?.kind === 'ice' && measure.need !== ice.stakes.length + 1) bad(id, 'measure job need is not stakes + board');
    for (const a of ['sledehond', 'sledehond-tuig', 'hondenslee', 'tuig', 'kennel', 'turbine-kist', 'paneel', 'generator', 'smeltpaal', 'ijsboor', 'ijskern', 'vriezer', 'meetbord', 'roet', 'bezem', 'walstroom', 'stekker', 'proefhut', 'ijsgrot', 'doek-zwart', 'doek-wit', 'warmtelamp', 'steen', 'vrachtschip', 'grot-binnen', 'fotobord', 'ijsblok', 'ijsschots', 'sneeuwvlok', 'polarbear-sad']) if (!fs.existsSync(`${ART}/${a}.webp`)) bad(id, `ice art ${a} missing`);
  }
  if (!free(g.start.x, g.start.y)) bad(id, 'start is blocked');
}
console.log(problems ? `${problems} PROBLEMS` : 'all islands fine');
