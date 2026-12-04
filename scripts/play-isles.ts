// Plays every island from a fresh save with the devbot (src/world/devbot.ts), in a headless Chrome,
// and fails when an island cannot be played to healthy. It runs the real game, screens and all.
//
//   npm run test:play                 every island
//   npm run test:play -- 3 4          only these (0 is Kanjereiland, then the order of ISLES)
//   npm run test:play -- --show       with a visible browser window, to watch the robot
//
// It starts its own Vite server on a free port and uses the Google Chrome that is installed (nothing is
// downloaded). Each island gets a fresh browser context, so its own save, with the sound off.
import { createLogger, createServer } from 'vite';
import { chromium, type Page } from 'playwright-core';
import { ISLES } from '../src/world/isles';
import { SAVE_V } from '../src/world/save';

const args = process.argv.slice(2);
const show = args.includes('--show');
const asked = args.filter((a) => /^\d+$/.test(a)).map(Number);
const names = ['kanjer', ...ISLES.map((d) => d.id)];
const which = asked.length ? asked : names.map((_, i) => i);
/** Per island; Waterland and the Koraalzee are long. */
const TIMEOUT = 8 * 60_000;

type Result = { presses: number; health: number; finished: boolean; carry: unknown; log: string[] };

// Quiet: Vite also passes on what the page logs, and the runner reports that itself.
const logger = createLogger('error');
const logError = logger.error;
logger.error = (msg, o) => void (msg.includes('[console.') || logError(msg, o));
const server = await createServer({ customLogger: logger, server: { port: 5390, strictPort: false, hmr: false } });
await server.listen();
const url = server.resolvedUrls!.local[0];
const browser = await chromium.launch({ channel: 'chrome', headless: !show });

/** A fresh player `p1`, 8 years old, standing on island `at` with the game started, with the sound off. */
async function open(at: number): Promise<{ page: Page; errors: string[]; warnings: string[] }> {
  // Dutch: the source language, and the robot reads some Dutch labels (`binnen` on a door).
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'nl-NL' });
  await context.addInitScript(({ id, v }) => {
    if (sessionStorage.getItem('klimaatkanjers.player')) return; // set up once; a reload keeps the game going
    localStorage.clear();
    localStorage.setItem('klimaatkanjers.players', JSON.stringify({ ids: ['p1'], next: 2 }));
    localStorage.setItem('klimaatkanjers.age#p1', '8');
    localStorage.setItem('klimaatkanjers.progress.v1', JSON.stringify({ stars: {}, sound: false }));
    // Past the title screen (and its wardrobe), on the island asked for: a save as save.ts keeps it.
    localStorage.setItem('klimaatkanjers.world.v5#p1', JSON.stringify({ v, at: id, started: true }));
    sessionStorage.setItem('klimaatkanjers.player', 'p1');
  }, { id: names[at], v: SAVE_V });
  const page = await context.newPage();
  // A crash fails the island; what React or the game logs as an error is reported, but does not fail it.
  const errors: string[] = [];
  const warnings: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && warnings.push(m.text()));
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__bot?.engine(), null, { timeout: 60_000 });
  return { page, errors, warnings };
}

let failed = 0;
for (const at of which) {
  const name = names[at] ?? `#${at}`;
  const t0 = Date.now();
  let line: string;
  try {
    const { page, errors, warnings } = await open(at);
    // page.evaluate has no timeout of its own: stop a robot that never comes back.
    const r = await Promise.race([
      page.evaluate(() => (window as any).__bot.play(2000)) as Promise<Result>,
      new Promise<never>((_, no) => setTimeout(() => no(new Error(`still playing after ${TIMEOUT / 60_000} minutes`)), TIMEOUT)),
    ]);
    // An island still being built ends in a job card that says so (src/i18n/reef/soon.ts): playing up to
    // there is all that can be asked of it.
    const soon = (await page.evaluate(() => {
      const job = (window as any).__bot.engine().job?.();
      return job?.steps?.[0]?.text === 'Deze klus komt binnenkort' ? (job.title as string) : null;
    })) as string | null;
    // Saved and loaded again: the island is as healthy as it was (save.ts keeps everything it needs).
    await page.evaluate(() => (window as any).__bot.engine().saveNow());
    await page.reload();
    await page.waitForFunction(() => (window as any).__bot?.engine(), null, { timeout: 60_000 });
    const reloaded = (await page.evaluate(() => (window as any).__bot.engine().health())) as number;
    if (Math.round(reloaded) < Math.round(r.health)) errors.push(`after a reload the island is at ${Math.round(reloaded)}, not ${Math.round(r.health)}`);
    const ok = (r.health >= 100 || soon !== null) && !errors.length;
    if (!ok) failed++;
    const upTo = soon && r.health < 100 ? ` (up to the job still being built: "${soon}")` : '';
    line = `${ok ? 'ok  ' : 'FAIL'} ${name}: health ${Math.round(r.health)}${upTo}, ${r.presses} presses, ${((Date.now() - t0) / 1000).toFixed(0)}s`;
    if (!ok) {
      line += `\n     last steps: ${r.log.slice(-12).join(' | ')}`;
      if (errors.length) line += `\n     errors: ${[...new Set(errors)].slice(0, 5).join('\n             ')}`;
    }
    if (warnings.length) line += `\n     logged errors: ${[...new Set(warnings.map((w) => w.slice(0, 160)))].slice(0, 5).join('\n                    ')}`;
    await page.context().close();
  } catch (e) {
    failed++;
    line = `FAIL ${name}: ${(e as Error).message.split('\n')[0]}`;
  }
  console.log(line);
}

await browser.close();
await server.close();
console.log(failed ? `\n${failed} island(s) failed.` : '\nEvery island plays through to healthy (or up to a job still being built).');
process.exit(failed ? 1 : 0);
