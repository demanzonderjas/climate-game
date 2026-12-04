// Makes the screenshots for the App Store and Google Play from the game itself: each island played part of the
// way by the devbot, and one of its learning screens, in Dutch and English, at the sizes the stores ask for.
//
//   npx tsx scripts/store-shots.ts [out folder]       (default: store-screens/, which stays out of git)
//
// Then pick the best five or six per device and language (docs/store-listing.md). The testing buttons that the
// dev server shows are hidden. Sizes:
//   iphone   2622 × 1206  Apple's 6.3" iPhone ("with Dynamic Island"), on its side
//   ipad     2752 × 2064  Apple's 13" iPad, on its side
//   android  1920 × 1080  Google Play phone (16:9; Play refuses more than 2:1)
//   tablet   2752 × 2064  a 4:3 tablet (Google Play's tablet slots refuse it)
//   tablet-wide 2560 × 1440  Google Play 7" and 10" tablet (16:9)
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createLogger, createServer } from 'vite';
import { chromium, type Page } from 'playwright-core';
import { ISLES } from '../src/world/isles';
import { SAVE_V } from '../src/world/save';

const out = process.argv[2] ?? 'store-screens';
const names = ['kanjer', ...ISLES.map((d) => d.id)];
const DEVICES = [
  { name: 'iphone', width: 874, height: 402, scale: 3 },
  { name: 'ipad', width: 1376, height: 1032, scale: 2 },
  { name: 'android', width: 960, height: 540, scale: 2 },
  { name: 'tablet', width: 1376, height: 1032, scale: 2 },
  // Google Play's tablet slots take 16:9 only.
  { name: 'tablet-wide', width: 1280, height: 720, scale: 2 },
];
const LANGS = [
  { name: 'nl', locale: 'nl-NL' },
  { name: 'en', locale: 'en-US' },
];
/** How far into each island the robot plays before the island is shot (presses), and which screen it opens is shot. */
const PLAN: Record<string, { presses: number; screen: number }> = {
  kanjer: { presses: 40, screen: 3 },
  stad: { presses: 25, screen: 1 },
  boer: { presses: 90, screen: 3 },
  ijs: { presses: 30, screen: 2 },
  water: { presses: 60, screen: 2 },
  koraal: { presses: 30, screen: 1 },
};

const logger = createLogger('error');
const logError = logger.error;
logger.error = (msg, o) => void (msg.includes('[console.') || logError(msg, o));
const server = await createServer({ customLogger: logger, server: { port: 5397, strictPort: false, hmr: false } });
await server.listen();
const url = server.resolvedUrls!.local[0];
const browser = await chromium.launch({ channel: 'chrome', headless: true });

/** Hides what only the dev server shows (the Debug button, "Debug: 13" on a sum) and passing messages before a shot. */
const clean = (page: Page) =>
  page.evaluate(() => {
    for (const b of document.querySelectorAll<HTMLElement>('button')) if (/^Debug/.test(b.textContent?.trim() ?? '')) b.style.visibility = 'hidden';
    // A passing message ("your hands are full") is not what the game looks like.
    for (const t of document.querySelectorAll<HTMLElement>('.w-toast')) t.style.visibility = 'hidden';
  });

for (const device of DEVICES) {
  for (const lang of LANGS) {
    const dir = join(out, device.name, lang.name);
    mkdirSync(dir, { recursive: true });
    for (const isle of names) {
      const islandFile = join(dir, `${names.indexOf(isle)}-${isle}-island.png`);
      if (existsSync(islandFile)) continue; // made in an earlier run
      for (let tries = 1; ; tries++) {
        try {
          await shoot(device, lang, isle, dir, islandFile);
          break;
        } catch (e) {
          // Vite can reload the page when it finds a new dependency: start the island again.
          if (tries >= 3) throw e;
          console.log(`${device.name} ${lang.name} ${isle}: again (${(e as Error).message.split('\n')[0]})`);
        }
      }
      console.log(`${device.name} ${lang.name} ${isle}`);
    }
  }
}
await browser.close();
await server.close();
process.exit(0);

async function shoot(device: (typeof DEVICES)[number], lang: (typeof LANGS)[number], isle: string, dir: string, islandFile: string) {
  const plan = PLAN[isle];
  const context = await browser.newContext({
    viewport: { width: device.width, height: device.height },
    deviceScaleFactor: device.scale,
    isMobile: !['ipad', 'tablet', 'tablet-wide'].includes(device.name),
    hasTouch: true,
    locale: lang.locale,
  });
  await context.addInitScript(({ id, v, lang }) => {
    if (sessionStorage.getItem('klimaatkanjers.player')) return;
    localStorage.clear();
    localStorage.setItem('klimaatkanjers.lang', lang);
    localStorage.setItem('klimaatkanjers.players', JSON.stringify({ ids: ['p1'], next: 2 }));
    localStorage.setItem('klimaatkanjers.age#p1', '8');
    localStorage.setItem('klimaatkanjers.progress.v1', JSON.stringify({ stars: {}, sound: false }));
    localStorage.setItem('klimaatkanjers.world.v5#p1', JSON.stringify({ v, at: id, started: true }));
    sessionStorage.setItem('klimaatkanjers.player', 'p1');
  }, { id: isle, v: SAVE_V, lang: lang.name });
  const page = await context.newPage();
  let seen = 0;
  // The robot waits for this on every screen it opens (__botLook in devbot.ts): the chosen one is shot.
  await page.exposeFunction('__botLookNode', async (what: string) => {
    // Every screen up to the chosen one, so there is one even when the robot gets less far.
    if (what === 'talk' || ++seen > plan.screen) return;
    await page.waitForTimeout(1500);
    await clean(page);
    await page.screenshot({ path: join(dir, `${names.indexOf(isle)}-${isle}-screen.png`) });
  });
  await context.addInitScript(() => ((window as any).__botLook = (what: string) => (window as any).__botLookNode(what)));
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__bot?.engine(), null, { timeout: 60_000 });
  await page.evaluate((n) => (window as any).__bot.play(n), plan.presses).catch(() => undefined);
  // The robot can stop inside a screen (in English it is slower through the town's talk): leave it the way a
  // player does, through its ✕ (like Android's back button in src/native.ts), so the island itself is shot.
  for (let i = 0; i < 4; i++) {
    const closed = await page.evaluate(() => {
      const all = [...document.querySelectorAll<HTMLElement>('button')].filter((b) => b.textContent?.trim() === '✕');
      const open = all.reverse().find((b) => b.getBoundingClientRect().width > 0 && getComputedStyle(b).visibility !== 'hidden');
      open?.click();
      return !!open;
    });
    if (!closed) break;
    await page.waitForTimeout(600);
  }
  // Let the island run a moment (animals, people, weather), then shoot it.
  await page.evaluate(() => (window as any).__bot.tick(90));
  await page.waitForTimeout(800);
  await clean(page);
  await page.screenshot({ path: islandFile });
  await context.close();
}
