/**
 * trim-sprite.mjs — crop transparent margins off a PNG (e.g. captured product
 * sprites) so it can be used as flat shelf/decor art without huge padding.
 * Uses headless Chromium as the image codec — no native deps.
 *
 * Usage: node scripts/trim-sprite.mjs <in.png> <out.png>
 */
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'fs';

const [inPath, outPath] = process.argv.slice(2);
if (!inPath || !outPath) { console.error('usage: node scripts/trim-sprite.mjs <in.png> <out.png>'); process.exit(1); }

const b64 = readFileSync(inPath).toString('base64');
const browser = await chromium.launch();
const page = await browser.newPage();
const out = await page.evaluate(async (b64) => {
  const img = new Image();
  img.src = `data:image/png;base64,${b64}`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null; // fully transparent
  const w = maxX - minX + 1, h = maxY - minY + 1;
  const oc = document.createElement('canvas');
  oc.width = w; oc.height = h;
  oc.getContext('2d').drawImage(c, minX, minY, w, h, 0, 0, w, h);
  return { dataUrl: oc.toDataURL('image/png'), w, h, minX, minY };
}, b64);
await browser.close();
if (!out) { console.error('image is fully transparent'); process.exit(1); }
writeFileSync(outPath, Buffer.from(out.dataUrl.split(',')[1], 'base64'));
console.log(`trimmed ${inPath} -> ${outPath} (${out.w}x${out.h}, offset ${out.minX},${out.minY})`);
