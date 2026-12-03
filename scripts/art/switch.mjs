// Puts the two parts of the big switch together into one picture, for the action button and the cursor:
// the handle leans to the left out of the slot of the box, as it stands before it is pulled.
//
//   node scripts/art/switch.mjs     (after generate.mjs has made schakel-kast and schakel-stok)
//
// The game draws the same two parts itself (drawSwitch in src/world/engine.ts), so keep SLOT and STICK in step.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ART = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/art');
/** Where the slot is in the box: part of its height from the top. */
const SLOT = 0.17;
/** How long the handle is, compared to the height of the box. */
const STICK = 1.25;
const LEAN = -32; // degrees, to the left

const box = sharp(path.join(ART, 'schakel-kast.webp'));
const { width: bw, height: bh } = await box.metadata();
const sh = Math.round(bh * STICK);
const stickPng = await sharp(path.join(ART, 'schakel-stok.webp')).resize({ height: sh }).png().toBuffer();
const { width: sw } = await sharp(stickPng).metadata();
const turned = await sharp(stickPng).rotate(LEAN, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
const { width: tw, height: th } = await sharp(turned).metadata();

// The bottom end of the handle, after turning about the middle of the picture.
const a = (LEAN * Math.PI) / 180;
const px = tw / 2 - (sh / 2) * Math.sin(a);
const py = th / 2 + (sh / 2) * Math.cos(a);

// The slot sits at (bw / 2, bh * SLOT) in the box; lay everything on one sheet big enough for both.
const sx = bw / 2 - px; // where the turned handle goes, relative to the box
const sy = bh * SLOT - py;
const left = Math.min(0, sx);
const top = Math.min(0, sy);
const W = Math.ceil(Math.max(bw, sx + tw) - left);
const H = Math.ceil(Math.max(bh, sy + th) - top);
const S = Math.max(W, H);
const ox = Math.round((S - W) / 2 - left);
const oy = Math.round(S - H - top);

const sheet = await sharp({ create: { width: S, height: S, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([
    { input: await box.png().toBuffer(), left: ox, top: oy },
    { input: turned, left: Math.round(ox + sx), top: Math.round(oy + sy) },
  ])
  .png()
  .toBuffer();
await sharp(sheet)
  .resize(220)
  .webp({ quality: 88, alphaQuality: 90 })
  .toFile(path.join(ART, 'tool-lever.webp'));
console.log(`tool-lever.webp (${sw}×${sh} handle on ${bw}×${bh} box)`);
