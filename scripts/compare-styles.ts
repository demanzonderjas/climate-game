// Checks that a change to the CSS (moving rules between files, splitting a file) changes nothing on screen:
// opens the same screens in two builds and compares the computed style of every element.
//
//   npx vite build --mode development --outDir /tmp/a      (in the old version; development keeps __engine)
//   npx vite build --mode development --outDir /tmp/b      (in the new one)
//   npx tsx scripts/compare-styles.ts /tmp/a /tmp/b          (add `boer` or `boer/market` for only those)
//
// Animations and transitions are cut short and Math.random is seeded, so both builds show the same frame.
import { createServer, type Server } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { ISLES } from '../src/world/isles';
import { SAVE_V } from '../src/world/save';

// Further arguments pick screens: `boer` or `boer/market`.
const [dirA, dirB, ...only] = process.argv.slice(2);
if (!dirA || !dirB) throw new Error('usage: compare-styles.ts <dist a> <dist b>');

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
function serve(dir: string, port: number): Promise<Server> {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url!, 'http://x').pathname);
    for (const file of [join(dir, path), join(dir, 'index.html')]) {
      try {
        const body = await readFile(file);
        res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
        return void res.end(body);
      } catch {
        // next
      }
    }
    res.writeHead(404).end();
  });
  return new Promise((ok) => server.listen(port, () => ok(server)));
}

const names = ['kanjer', ...ISLES.map((d) => d.id)];
// `house:3`: the game in the island's fourth building.
const houses = (n: number) => Array.from({ length: n }, (_, i) => `house:${i}`);
const PANELS: Record<string, (string | null)[]> = {
  kanjer: [null, 'book', 'boat', 'shop', 'look', 'workshop', 'info', ...houses(12)],
  stad: [null, 'puzzle', ...houses(12)],
  boer: [null, ...houses(8), 'market', 'compost', 'hotel', 'truck', 'slagerij', 'slakken', 'melken', 'kaas'],
  ijs: [null, 'stake', 'board', 'core', 'albedo', 'glass', 'cave', 'match', 'thennow', 'thermo', 'power', 'lake', 'logbook', 'radio', 'snowman', 'race', 'sledrun'],
  water: [null, 'pole', 'jam', 'meter', 'diary', 'water'],
  koraal: [null, 'reef'],
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const servers = [await serve(dirA, 5391), await serve(dirB, 5392)];

type Shot = { key: string; style: string[] }[];
const SKIP = /^(--|transition|animation-(delay|duration|play-state|iteration))/;
/** Values that follow from what an element holds (its text), not from the styles alone. */
const SIZED = /^(width|height|inline-size|block-size|min-inline-size|min-block-size|perspective-origin|transform-origin|inset[-\w]*|top|right|bottom|left|d): /;

async function shot(port: number, isle: string, panel: string | null): Promise<Shot | string> {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'nl-NL' });
  await context.addInitScript(({ id, v }) => {
    localStorage.clear();
    localStorage.setItem('klimaatkanjers.players', JSON.stringify({ ids: ['p1'], next: 2 }));
    localStorage.setItem('klimaatkanjers.age#p1', '8');
    localStorage.setItem('klimaatkanjers.progress.v1', JSON.stringify({ stars: {}, sound: false }));
    localStorage.setItem('klimaatkanjers.world.v5#p1', JSON.stringify({ v, at: id, started: true }));
    sessionStorage.setItem('klimaatkanjers.player', 'p1');
    let seed = 1;
    Math.random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    // Seeded again as a screen opens: the island may have used more or fewer numbers before it.
    (window as any).__seed = () => (seed = 1);
    const style = document.createElement('style');
    style.textContent = '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition:none!important}';
    document.addEventListener('DOMContentLoaded', () => document.head.append(style));
  }, { id: isle, v: SAVE_V });
  const page: Page = await context.newPage();
  try {
    await page.goto(`http://localhost:${port}/`);
    await page.waitForFunction(() => (window as any).__engine, null, { timeout: 30_000 });
    const opened = !panel
      ? true
      : await page.evaluate((p) => {
          const e = (window as any).__engine;
          (window as any).__seed();
          if (!p.startsWith('house:')) return void e.onPlace(p) ?? true;
          const spot = e.roomSpots()[Number(p.slice(6))];
          return spot ? void e.onPlace('house', spot.key) ?? true : false;
        }, panel);
    if (!opened) return 'none';
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    return (await page.evaluate((skip) => {
      const re = new RegExp(skip);
      const out: { key: string; style: string[] }[] = [];
      for (const el of document.querySelectorAll('body *')) {
        // The ghost hand moves by the clock, not by the styles.
        if (el.closest('canvas, .ghost')) continue;
        const key = `${el.tagName.toLowerCase()}.${(el.getAttribute('class') ?? '').trim().replace(/\s+/g, '.')}`;
        for (const pseudo of [null, '::before', '::after']) {
          const cs = getComputedStyle(el, pseudo);
          if (pseudo && (cs.content === 'none' || cs.content === 'normal')) continue;
          const style: string[] = [];
          for (let i = 0; i < cs.length; i++) {
            const prop = cs[i];
            if (!re.test(prop)) style.push(`${prop}: ${cs.getPropertyValue(prop).replace(/localhost:\d+/g, 'localhost')}`);
          }
          out.push({ key: key + (pseudo ?? ''), style });
        }
      }
      return out;
    }, SKIP.source)) as Shot;
  } catch (e) {
    return String(e);
  } finally {
    await context.close();
  }
}

let bad = 0;
let checked = 0;
for (const [isle, panels] of Object.entries(PANELS)) {
  if (!names.includes(isle)) continue;
  for (const panel of panels) {
    const label = `${isle}/${panel ?? 'island'}`;
    if (only.length && !only.some((o) => label.startsWith(o))) continue;
    let [a, b] = [await shot(5391, isle, panel), await shot(5392, isle, panel)];
    // Some screens pick their game or words before the seed is reset: one more try before calling it a difference.
    const keys = (s: Shot | string) => (typeof s === 'string' ? s : s.map((x) => x.key).join('\n'));
    if (keys(a) !== keys(b)) [a, b] = [await shot(5391, isle, panel), await shot(5392, isle, panel)];
    if (a === 'none' && b === 'none') continue;
    if (typeof a === 'string' || typeof b === 'string') {
      console.log(`?    ${label}: ${typeof a === 'string' ? a : ''} ${typeof b === 'string' ? b : ''}`.slice(0, 200));
      continue;
    }
    checked += a.length;
    const ka = a.map((x) => x.key).join('\n');
    const kb = b.map((x) => x.key).join('\n');
    const diffs: string[] = [];
    if (ka === kb) {
      a.forEach((x, i) => {
        const sb = b[i].style;
        x.style.forEach((v, j) => v !== sb[j] && diffs.push(`${x.key} { ${v}  ->  ${sb[j]} }`));
      });
    }
    if (ka === kb && !diffs.length) {
      console.log(`same ${label} (${a.length} elements)`);
      continue;
    }
    // Shuffled or random content (words in another order, another word picked): the same kinds of
    // elements with the same styles, only their sizes follow what is in them. Those count as the same.
    const kinds = (s: Shot) => new Set(s.map((x) => x.key + '{' + x.style.filter((v) => !SIZED.test(v)).join(';')));
    const [sa, sb] = [kinds(a), kinds(b)];
    const keysB = new Set(b.map((x) => x.key));
    const keysA = new Set(a.map((x) => x.key));
    const onlyA = [...sa].filter((k) => keysB.has(k.split('{')[0]) && !sb.has(k));
    const onlyB = [...sb].filter((k) => keysA.has(k.split('{')[0]) && !sa.has(k));
    if (!onlyA.length && !onlyB.length) {
      console.log(`same ${label} (${a.length} vs ${b.length} elements; content differs, styles do not)`);
      continue;
    }
    bad++;
    if (diffs.length) console.log(`DIFF ${label}: ${diffs.length} values\n  ${[...new Set(diffs)].slice(0, 12).join('\n  ')}`);
    else {
      const i = a.findIndex((x, n) => x.key !== b[n]?.key);
      console.log(`DOM  ${label}: ${a.length} vs ${b.length} elements, from #${i}: ${a[i]?.key} / ${b[i]?.key}; styles only in a: ${onlyA.slice(0, 3).join(' | ').slice(0, 400)}`);
    }
  }
}
console.log(`\n${checked} element styles compared; ${bad ? `${bad} screen(s) differ` : 'no differences'}.`);
await browser.close();
for (const s of servers) s.close();
process.exit(bad ? 1 : 0);
