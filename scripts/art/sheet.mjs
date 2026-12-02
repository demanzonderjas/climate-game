// Builds contact sheets of public/art so the whole set can be reviewed at a glance.
//   node scripts/art/sheet.mjs <output-folder> [id ...]
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const [outDir = '.', ...ids] = process.argv.slice(2);
const dir = 'public/art';
const files = (await fs.readdir(dir))
  .filter((f) => f.endsWith('.webp') && !f.startsWith('bg-'))
  .filter((f) => ids.length === 0 || ids.includes(f.replace('.webp', '')))
  .sort();
const cell = 150;
const cols = 9;
const perSheet = 54;

for (let s = 0; s * perSheet < files.length; s++) {
  const chunk = files.slice(s * perSheet, (s + 1) * perSheet);
  const rows = Math.ceil(chunk.length / cols);
  const composites = await Promise.all(
    chunk.map(async (file, i) => ({
      input: await sharp(path.join(dir, file))
        .resize(cell - 12, cell - 12, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer(),
      left: (i % cols) * cell + 6,
      top: Math.floor(i / cols) * cell + 6,
    })),
  );
  await sharp({ create: { width: cols * cell, height: rows * cell, channels: 4, background: '#8fd0f5' } })
    .composite(composites)
    .png()
    .toFile(path.join(outDir, `sheet-${s}.png`));
  console.log(`sheet-${s}: ${chunk.map((f) => f.replace('.webp', '')).join(' ')}`);
}
