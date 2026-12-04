// Builds the app icon and splash screen from Bo's raw illustration, for iOS and Android.
//   npm run art:icon     (needs art-raw/bo-happy.png; ART_RAW=<folder> to read it from elsewhere, e.g. a worktree)
// It writes the sources into resources/ (icon-only, icon-foreground, icon-background, splash), then
// @capacitor/assets makes every size for ios/ and android/ from them. Never pass --pwa: that would rewrite public/.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { cutOut } from './cutout.mjs';

const RAW = process.env.ART_RAW ?? 'art-raw';
const OUT = 'resources';
mkdirSync(OUT, { recursive: true });
const bo = await cutOut(path.join(RAW, 'bo-happy.png'));

const backdrop = (size, hill) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6ecbff"/><stop offset="1" stop-color="#d4f3ff"/>
    </linearGradient></defs>
    <rect width="100" height="100" fill="url(#sky)"/>
    <circle cx="82" cy="16" r="9" fill="#ffe27a" opacity="0.9"/>
    <path d="M0 ${hill}c22-10 46-9 64-3s26 4 36-3v${100 - hill + 10}H0z" fill="#7dd66f"/>
    <path d="M0 ${hill + 9}c26-8 50-4 70 0s22 2 30-2v${100 - hill}H0z" fill="#58c35f"/>
  </svg>`);

const figure = (boSize) => sharp(bo).resize({ width: boSize, height: boSize, fit: 'inside' }).toBuffer();

async function compose(size, boSize, hill, file) {
  await sharp(backdrop(size, hill))
    .composite([{ input: await figure(boSize), gravity: 'centre' }])
    .flatten({ background: '#6ecbff' })
    .png()
    .toFile(file);
  console.log('wrote', file);
}

// The whole icon (iOS, and Android before adaptive icons).
await compose(1024, 800, 72, path.join(OUT, 'icon-only.png'));
// Android's adaptive icon: the sky and hills behind, Bo in front. @capacitor/assets insets both into the part every mask keeps, so Bo can fill most of it.
await sharp(backdrop(1024, 72)).png().toFile(path.join(OUT, 'icon-background.png'));
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: await figure(840), gravity: 'centre' }])
  .png()
  .toFile(path.join(OUT, 'icon-foreground.png'));
// The splash: Bo on the hills, small enough to sit in the middle of any screen, landscape or portrait.
await compose(2732, 760, 62, path.join(OUT, 'splash.png'));
await compose(2732, 760, 62, path.join(OUT, 'splash-dark.png'));
console.log('wrote', OUT);

execFileSync('npx', ['@capacitor/assets', 'generate', '--assetPath', OUT, '--ios', '--android'], { stdio: 'inherit' });
