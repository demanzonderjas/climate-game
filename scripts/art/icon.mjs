// Builds the iOS app icon and splash screen from Bo's raw illustration.
//   node scripts/art/icon.mjs      (needs art-raw/bo-happy.png and the ios/ folder)
import path from 'node:path';
import sharp from 'sharp';
import { cutOut } from './cutout.mjs';

const ASSETS = 'ios/App/App/Assets.xcassets';
const bo = await cutOut('art-raw/bo-happy.png');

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

async function compose(size, boSize, hill, file) {
  const figure = await sharp(bo).resize({ width: boSize, height: boSize, fit: 'inside' }).toBuffer();
  await sharp(backdrop(size, hill))
    .composite([{ input: figure, gravity: 'centre' }])
    .flatten({ background: '#6ecbff' })
    .png()
    .toFile(file);
  console.log('wrote', file);
}

await compose(1024, 800, 72, path.join(ASSETS, 'AppIcon.appiconset/AppIcon-512@2x.png'));
for (const name of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) {
  await compose(2732, 760, 62, path.join(ASSETS, 'Splash.imageset', name));
}
