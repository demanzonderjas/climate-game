// Generates the app's illustrations with the Gemini image API.
//
//   GEMINI_API_KEY=... node scripts/art/generate.mjs            # everything that is missing
//   GEMINI_API_KEY=... node scripts/art/generate.mjs banana sun  # only these ids
//   ... --force          regenerate even if the raw image exists
//   ... --process-only   skip the API, just rebuild public/art from art-raw
//
// Raw model output is kept in art-raw/ (not committed); the optimised,
// background-free result goes to public/art/<id>.webp.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { cutOut } from './cutout.mjs';
import { assets, STYLE } from './manifest.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const RAW_DIR = path.join(ROOT, 'art-raw');
const OUT_DIR = path.join(ROOT, 'public/art');
const MODEL = process.env.ART_MODEL ?? 'gemini-3.1-flash-image';
const CONCURRENCY = 6;

const args = process.argv.slice(2);
const force = args.includes('--force');
const processOnly = args.includes('--process-only');
const wanted = args.filter((a) => !a.startsWith('--'));

const rawPath = (id) => path.join(RAW_DIR, `${id}.png`);
const exists = (p) => fs.access(p).then(() => true, () => false);

async function callGemini(asset) {
  const parts = [];
  if (asset.ref) {
    const ref = await sharp(rawPath(asset.ref)).resize(768).jpeg({ quality: 90 }).toBuffer();
    parts.push({ inline_data: { mime_type: 'image/jpeg', data: ref.toString('base64') } });
  }
  parts.push({ text: asset.kind === 'scene' ? asset.prompt : `${asset.prompt}\n\n${STYLE}` });

  const body = {
    contents: [{ parts }],
    generationConfig: {
      responseModalities: ['IMAGE'],
      imageConfig: { aspectRatio: asset.aspect ?? '1:1' },
    },
  };

  let lastError;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? `HTTP ${res.status}`);
      const image = (json.candidates?.[0]?.content?.parts ?? [])
        .map((p) => p.inlineData ?? p.inline_data)
        .find(Boolean);
      if (!image) throw new Error(`no image returned (${json.candidates?.[0]?.finishReason ?? 'unknown'})`);
      return Buffer.from(image.data, 'base64');
    } catch (error) {
      lastError = error;
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  throw lastError;
}

/** A derived picture: the red wool of its source in another colour (`hue`, in degrees). Outlines, white and shading stay. */
function recolour(data, hue) {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (!data[i + 3] || max < 0.2 || d / max < 0.3) continue;
    let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    if (Math.min(h, 360 - h) > 40) continue;
    // Yellow reads lighter than red: lift it, or its shading turns to mud.
    const v = hue > 30 && hue < 70 ? Math.min(1, max * 1.12 + 0.06) : max;
    const s = d / max;
    const c = v * s, x = c * (1 - Math.abs(((hue / 60) % 2) - 1)), m = v - c;
    const [R, G, B] = hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x];
    data[i] = Math.round((R + m) * 255);
    data[i + 1] = Math.round((G + m) * 255);
    data[i + 2] = Math.round((B + m) * 255);
  }
}

/**
 * A derived picture: a white or light thing made black (`black`, the lightest grey it may get, 0 to 1).
 * The dark outline stays as it is; everything lighter becomes a neutral dark grey that keeps its shading.
 */
function blacken(data, top) {
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const l = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
    if (l < 0.42) continue;
    const v = Math.round(255 * (0.1 + ((l - 0.42) / 0.58) * (top - 0.1)));
    data[i] = data[i + 1] = data[i + 2] = v;
  }
}

/** The settings a derived picture takes over from the one it is made of (size, trim). */
const source = (asset) => (asset.from ? assets.find((a) => a.id === asset.from) : undefined);

async function processAsset(asset) {
  const raw = await fs.readFile(rawPath(asset.from ?? asset.id));
  const out = path.join(OUT_DIR, `${asset.id}.webp`);
  if (asset.kind === 'scene') {
    await sharp(raw).resize({ width: 1080 }).webp({ quality: 82 }).toFile(out);
    return;
  }
  const from = source(asset);
  const size = asset.size ?? from?.size ?? 320;
  const trim = asset.trim ?? from?.trim ?? false;
  let cut = sharp(await cutOut(raw));
  if (asset.hue !== undefined) {
    const { data, info } = await cut.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    recolour(data, asset.hue);
    cut = sharp(data, { raw: info });
  }
  if (asset.black !== undefined) {
    const { data, info } = await cut.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    blacken(data, asset.black);
    cut = sharp(data, { raw: info });
  }
  if (asset.dark) cut = sharp(await cut.png().toBuffer()).modulate({ brightness: asset.dark });
  // Bleached: the colour drained out and a little lighter (`pale` 0 to 1), as coral that lost its colour.
  if (asset.pale) cut = sharp(await cut.png().toBuffer()).modulate({ saturation: 1 - asset.pale, brightness: 1 + asset.pale * 0.22 });
  if (asset.turn) cut = sharp(await cut.png().toBuffer()).rotate(asset.turn);
  // Mirrored left to right: the same thing facing the other way.
  if (asset.mirror) cut = sharp(await cut.png().toBuffer()).flop();
  await sharp(await cut.png().toBuffer())
    // Trimmed: as big as its subject, nothing around it (parts that have to fit onto each other). Otherwise in a square.
    .resize(trim ? { width: size, height: size, fit: 'inside' } : { width: size, height: size, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, alphaQuality: 90 })
    .toFile(out);
}

async function run(asset) {
  const hasRaw = await exists(rawPath(asset.from ?? asset.id));
  if (!asset.from && !processOnly && (force || !hasRaw)) {
    await fs.writeFile(rawPath(asset.id), await callGemini(asset));
  } else if (!hasRaw) {
    throw new Error('no raw image yet');
  }
  await processAsset(asset);
}

async function pool(list) {
  const queue = [...list];
  const failed = [];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let asset = queue.shift(); asset; asset = queue.shift()) {
        try {
          await run(asset);
          console.log(`ok    ${asset.id}`);
        } catch (error) {
          failed.push(asset.id);
          console.log(`FAIL  ${asset.id}: ${error.message}`);
        }
      }
    }),
  );
  return failed;
}

if (!processOnly && !process.env.GEMINI_API_KEY) {
  console.error('Set GEMINI_API_KEY (or use --process-only).');
  process.exit(1);
}
await fs.mkdir(RAW_DIR, { recursive: true });
await fs.mkdir(OUT_DIR, { recursive: true });

const unknown = wanted.filter((id) => !assets.some((a) => a.id === id));
if (unknown.length) {
  console.error(`Unknown ids: ${unknown.join(', ')}`);
  process.exit(1);
}
const selected = assets.filter((a) => wanted.length === 0 || wanted.includes(a.id));
// Images that others use as a reference must exist first.
const first = selected.filter((a) => !a.ref && !a.from);
const second = selected.filter((a) => a.ref && !a.from);
// And pictures made out of another one come last.
const third = selected.filter((a) => a.from);
const failed = [...(await pool(first)), ...(await pool(second)), ...(await pool(third))];
console.log(`\n${selected.length - failed.length}/${selected.length} done${failed.length ? `, failed: ${failed.join(' ')}` : ''}`);
process.exit(failed.length ? 1 : 0);
