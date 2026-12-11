// Looks for things on screen that cover each other at phone size: text over text, a bubble or card over a
// button, text running off the screen. It plays every island with the devbot (like test:play), in a phone
// held upright and on its side, and while it plays it checks each new screen. Every new overlap gets a
// screenshot in the folder given (default: /tmp/check-phone), and a line in the report.
//
//   npx tsx scripts/check-phone.ts [out folder] [island numbers...] [--portrait|--landscape] [--all] [--lang=de]
//
// --lang=<code> plays in that language (default Dutch): longer languages are where text runs off.
//
// Not every overlap is wrong (a speech bubble may sit over the island on purpose); the screenshots are
// for deciding. Animations are cut short, so nothing is caught half-way through popping in.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createLogger, createServer } from 'vite';
import { chromium, type Page } from 'playwright-core';
import { ISLES } from '../src/world/isles';
import { SAVE_V } from '../src/world/save';

const args = process.argv.slice(2);
const out = args.find((a) => !/^\d+$/.test(a) && !a.startsWith('--')) ?? '/tmp/check-phone';
const asked = args.filter((a) => /^\d+$/.test(a)).map(Number);
const names = ['kanjer', ...ISLES.map((d) => d.id)];
const which = asked.length ? asked : names.map((_, i) => i);
const SIZES = [
  { name: 'portrait', width: 390, height: 844 },
  { name: 'landscape', width: 844, height: 390 },
].filter((s) => !args.some((a) => /^--(portrait|landscape)$/.test(a)) || args.includes(`--${s.name}`));
const TIMEOUT = 8 * 60_000;
/** --all: a screenshot at every stop, not only where something overlaps (to look through by hand). */
const all = args.includes('--all');
/** --lang=de: the language to play in (Dutch when not given). */
const lang = args.find((a) => a.startsWith('--lang='))?.slice(7) ?? 'nl';
mkdirSync(out, { recursive: true });

/** Runs in the page: what covers what right now. Returns one line per pair (stable, so it can be deduped). */
function overlapsNow(): { key: string; what: string }[] {
  const vw = innerWidth;
  const vh = innerHeight;
  type Box = { el: Element; r: DOMRect; v: DOMRect | null; label: string; kind: 'text' | 'button' };
  const seen = (el: Element) => {
    for (let e: Element | null = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.35) return false;
    }
    return true;
  };
  const name = (el: Element) => {
    const cls = (el.getAttribute('class') ?? '').trim().split(/\s+/)[0];
    return `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}`;
  };
  // What can be seen of a box: cut off by every ancestor that clips (a list that scrolls, a card that hides
  // what sticks out). Null when nothing of it shows.
  const visible = (el: Element, r: DOMRect): DOMRect | null => {
    let [l, t, rt, b] = [r.left, r.top, r.right, r.bottom];
    for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const c = e.getBoundingClientRect();
      [l, t, rt, b] = [Math.max(l, c.left), Math.max(t, c.top), Math.min(rt, c.right), Math.min(b, c.bottom)];
      if (rt - l < 2 || b - t < 2) return null;
    }
    return new DOMRect(l, t, rt - l, b - t);
  };
  const found: { key: string; what: string }[] = [];
  const boxes: Box[] = [];
  // Text: each run of text on its own lines, so a box is the words themselves, not the element around them.
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.textContent?.trim();
    const el = n.parentElement;
    if (!text || !el || el.closest('canvas, .ghost, script, style, button')) continue;
    if (!seen(el)) continue;
    // A text that was never filled in: "({n} van {of})".
    if (/\{[a-z]\w*\}/i.test(text)) found.push({ key: `raw ${text}`, what: `not filled in: ${name(el)} "${text.slice(0, 60)}"` });
    // A picture (`[[art-id]]`, see src/lib/pics.ts) on a screen that does not draw them.
    if (/\[\[[\w-]+\]\]/.test(text)) found.push({ key: `pic ${text}`, what: `picture code shown as text: ${name(el)} "${text.slice(0, 60)}"` });
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      if (r.width < 2 || r.height < 2) continue;
      boxes.push({ el, r, v: visible(el, r), label: `${name(el)} "${text.slice(0, 40)}"`, kind: 'text' });
    }
  }
  for (const el of document.querySelectorAll('button, [role=button]')) {
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || !seen(el)) continue;
    // The testing buttons only the dev server shows: not in the game the stores get.
    if (/^Debug/.test(el.textContent?.trim() ?? '')) continue;
    boxes.push({ el, r, v: visible(el, r), label: `${name(el)} [${(el.textContent ?? el.getAttribute('aria-label') ?? '').trim().slice(0, 30)}]`, kind: 'button' });
  }
  // The layer an element is in: its nearest fixed or absolute ancestor that fills the screen (a box with its
  // dimmed backdrop, a learning screen), or the page. Such a layer covers what is under it on purpose, so two
  // things in different layers do not count.
  const fullLayer = (e: Element) => {
    const cs = getComputedStyle(e);
    if (cs.position !== 'fixed' && cs.position !== 'absolute') return false;
    const r = e.getBoundingClientRect();
    return r.width * r.height >= 0.9 * vw * vh;
  };
  const layerOf = (el: Element) => {
    for (let e: Element | null = el; e && e !== document.body; e = e.parentElement) if (fullLayer(e)) return e;
    return document.body;
  };
  const area = (a: DOMRect, b: DOMRect) =>
    Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    // Off the screen: more than a few pixels of text cut off at an edge.
    if (a.kind === 'text' && (a.r.left < -4 || a.r.top < -4 || a.r.right > vw + 4 || a.r.bottom > vh + 4)) {
      // Inside something that scrolls, being off screen is fine.
      let scrolls = false;
      for (let e: Element | null = a.el; e && !scrolls; e = e.parentElement) {
        const cs = getComputedStyle(e);
        scrolls = /(auto|scroll)/.test(cs.overflowY + cs.overflowX) && e.scrollHeight > e.clientHeight + 2;
      }
      if (!scrolls) found.push({ key: `off ${a.label}`, what: `off screen: ${a.label}` });
    }
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const [la, lb] = [layerOf(a.el), layerOf(b.el)];
      if (la !== lb) continue;
      if (!a.v || !b.v) continue;
      const o = area(a.v, b.v);
      // A real overlap: a good part of the smaller box, not two neighbours touching.
      if (o < 0.25 * Math.min(a.v.width * a.v.height, b.v.width * b.v.height) || o < 30) continue;
      // Who is on top, where they meet.
      const x = (Math.max(a.v.left, b.v.left) + Math.min(a.v.right, b.v.right)) / 2;
      const y = (Math.max(a.v.top, b.v.top) + Math.min(a.v.bottom, b.v.bottom)) / 2;
      const top = document.elementFromPoint(x, y);
      const onTop = top && (a.el.contains(top) || top.contains(a.el) || a.el === top) ? a : b;
      const under = onTop === a ? b : a;
      const [p, q] = [a.label, b.label].sort();
      found.push({ key: `${p} × ${q}`, what: `${onTop.label}  covers  ${under.label}` });
    }
  }
  return found;
}

const logger = createLogger('error');
const logError = logger.error;
logger.error = (msg, o) => void (msg.includes('[console.') || logError(msg, o));
const server = await createServer({ customLogger: logger, server: { port: 5395, strictPort: false, hmr: false } });
await server.listen();
const url = server.resolvedUrls!.local[0];
const browser = await chromium.launch({ channel: 'chrome', headless: true });

const report: string[] = [];
let shots = 0;
for (const size of SIZES) {
  for (const at of which) {
    const isle = names[at];
    const context = await browser.newContext({
      viewport: { width: size.width, height: size.height },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      locale: lang,
    });
    await context.addInitScript(({ id, v }) => {
      // tsx names the functions it compiles with a helper the page does not have; overlapsNow needs it there.
      (window as any).__name = (f: unknown) => f;
      const style = document.createElement('style');
      style.textContent = '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}';
      document.addEventListener('DOMContentLoaded', () => document.head.append(style));
      if (sessionStorage.getItem('klimaatkanjers.player')) return;
      localStorage.clear();
      localStorage.setItem('klimaatkanjers.players', JSON.stringify({ ids: ['p1'], next: 2 }));
      localStorage.setItem('klimaatkanjers.age#p1', '8');
      localStorage.setItem('klimaatkanjers.progress.v1', JSON.stringify({ stars: {}, sound: false }));
      localStorage.setItem('klimaatkanjers.world.v5#p1', JSON.stringify({ v, at: id, started: true }));
      sessionStorage.setItem('klimaatkanjers.player', 'p1');
    }, { id: isle, v: SAVE_V });
    const page: Page = await context.newPage();
    const known = new Set<string>();
    /** What the robot stopped at: each screen and each line of talk. */
    const screens: string[] = [];
    // The robot waits for this on every screen and line of talk (__botLook in devbot.ts): give the screen a
    // moment to load and draw, then look.
    await page.exposeFunction('__botLookNode', async (what: string) => {
      screens.push(what);
      await page.waitForTimeout(what === 'talk' ? 150 : 700);
      if (all) await page.screenshot({ path: join(out, `all-${size.name}-${isle}-${String(screens.length).padStart(3, '0')}-${what.replace(/\W+/g, '_')}.png`) });
      await look();
    });
    await context.addInitScript(() => ((window as any).__botLook = (what: string) => (window as any).__botLookNode(what)));
    await page.goto(url);
    await page.waitForFunction(() => (window as any).__bot?.engine(), null, { timeout: 60_000 });

    let playing = true;
    // The robot plays in the page; meanwhile look at the screen a few times a second.
    const play = Promise.race([
      page.evaluate(() => (window as any).__bot.play(2000)),
      new Promise((ok) => setTimeout(ok, TIMEOUT)),
    ]).finally(() => (playing = false));
    const look = async () => {
      const now = await page.evaluate(overlapsNow).catch((e) => (console.log('look failed:', String(e).split('\n')[0]), []));
      const fresh = now.filter((f) => !known.has(f.key));
      if (!fresh.length) return;
      fresh.forEach((f) => known.add(f.key));
      const file = join(out, `${size.name}-${isle}-${String(++shots).padStart(3, '0')}.png`);
      await page.screenshot({ path: file }).catch(() => undefined);
      for (const f of fresh) report.push(`${size.name.padEnd(9)} ${isle.padEnd(7)} ${file.split('/').pop()}  ${f.what}`);
    };
    while (playing) {
      await look();
      await page.waitForTimeout(400);
    }
    await play;
    await look();
    // What the robot never opens: the shop, the animal book, the wardrobe, the sea map, the parents box.
    // Opened as the game opens them (compare-styles.ts does the same), looked at, closed with their ✕.
    for (const panel of ['shop', 'book', 'look', 'boat', 'info']) {
      screens.push(`panel ${panel}`);
      await page.evaluate((p) => (window as any).__engine?.onPlace(p), panel).catch(() => undefined);
      await page.waitForTimeout(900);
      if (all) await page.screenshot({ path: join(out, `all-${size.name}-${isle}-panel-${panel}.png`) });
      await look();
      await page.evaluate(() => [...document.querySelectorAll('button')].reverse().find((b) => b.textContent?.trim() === '✕')?.click());
      await page.waitForTimeout(300);
    }
    console.log(`${size.name} ${isle}: ${known.size} overlap(s), ${screens.filter((w) => w !== 'talk').length} screen(s) and ${screens.filter((w) => w === 'talk').length} line(s) of talk seen`);
    await context.close();
  }
}

writeFileSync(join(out, 'report.txt'), report.join('\n') + '\n');
console.log(`\n${report.length} overlap(s), ${shots} screenshot(s): ${join(out, 'report.txt')}`);
await browser.close();
await server.close();
process.exit(0);
