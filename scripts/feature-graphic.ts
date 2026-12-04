// Google Play's feature graphic (1024 × 500): the six islands on the sea, Bo, and the game's own logo, in
// Dutch and English. Drawn as a page with the game's art and font, and shot by Chrome.
//
//   npx tsx scripts/feature-graphic.ts [out folder]      (default: store-screens/)
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const out = process.argv[2] ?? 'store-screens';
mkdirSync(out, { recursive: true });
const art = (id: string) => `data:image/webp;base64,${readFileSync(resolve('public/art', `${id}.webp`)).toString('base64')}`;
const font = `data:font/woff2;base64,${readFileSync(resolve('node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2')).toString('base64')}`;

// Where each island sits (left %, top %, width px): around the logo (top middle) and Bo (bottom middle).
const ISLES: [string, number, number, number][] = [
  ['stad', 1, 4, 150],
  ['kanjer', 2, 50, 170],
  ['boer', 21, 54, 165],
  ['water', 61, 54, 165],
  ['ijs', 84, 3, 150],
  ['koraal', 81, 48, 175],
];

const page = (words: [string, string]) => `<!doctype html><html><head><style>
  @font-face { font-family: Fredoka; src: url(${font}) format('woff2'); font-weight: 300 700; }
  * { margin: 0; box-sizing: border-box; }
  body { width: 1024px; height: 500px; overflow: hidden; position: relative;
    background: radial-gradient(ellipse at 50% 45%, #7fd4f5 0%, #3fa9dc 60%, #2b86c2 100%); }
  .isle { position: absolute; filter: drop-shadow(0 8px 6px rgba(0, 40, 80, 0.25)); }
  .bo { position: absolute; left: 50%; top: 52%; width: 200px; transform: translate(-50%, -18%); filter: drop-shadow(0 8px 8px rgba(0, 40, 80, 0.3)); }
  .logo { position: absolute; left: 0; right: 0; top: 34px; text-align: center; font: 700 86px/1 Fredoka, sans-serif;
    letter-spacing: 1px; color: #fff; -webkit-text-stroke: 16px #17703d; paint-order: stroke fill;
    filter: drop-shadow(0 7px 0 #0f5a30); transform: rotate(-2deg); }
  .logo span:last-child { color: #ffe45c; }
</style></head><body>
  ${ISLES.map(([id, x, y, w]) => `<img class="isle" src="${art(`map-${id}`)}" style="left:${x}%;top:${y}%;width:${w}px">`).join('')}
  <img class="bo" src="${art('bo-happy')}">
  <h1 class="logo"><span>${words[0]}</span><span>${words[1]}</span></h1>
</body></html>`;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const tab = await browser.newPage({ viewport: { width: 1024, height: 500 } });
for (const [lang, words] of [['nl', ['Klimaat', 'kanjers']], ['en', ['Climate', 'Heroes']]] as const) {
  await tab.setContent(page([...words]));
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: join(out, `feature-graphic-${lang}.png`) });
  console.log('wrote', join(out, `feature-graphic-${lang}.png`));
}
await browser.close();
