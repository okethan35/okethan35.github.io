/**
 * Turns art/stock/stock.html into the groceries that fill the shelves: npm run stock
 *
 * Needs the dev server on localhost:5173, Playwright's Chromium, and Python with Pillow.
 * Boxes and cartons become real models for a moment, so they are photographed exactly
 * like Ethan's products. Flat items are photographed as drawn. The spice racks, Ethan's
 * included, come from the 3D rack (src/RackCaptureApp.jsx). Writes
 * public/models/stock/<name>.webp. Afterwards, bump STOCK_VERSION in src/data/shelfStock.js.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { getShelfFrame } from '../src/data/shelfFrames.js';

const BASE_URL = 'http://localhost:5173';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public', 'models', 'stock');
const work = mkdtempSync(path.join(tmpdir(), 'stock-'));
const python = process.platform === 'win32' ? 'python' : 'python3';
const { width, height, scaleMultiplier } = getShelfFrame({});
// Sizes from build_cereal_box.py --sizes. Sides nobody sees are one flat color.
const PLAIN = {
  box: { back: [755, 1133], left: [236, 1133], right: [236, 1133], top: [755, 236], bottom: [755, 236] },
  carton: { back: [695, 747], left: [608, 747], right: [608, 747], gable: [608, 225], fin: [573, 78], bottom: [695, 608] },
};
const RACK_SHADOW_ROOM = 40; // on both sides, so the rack stays centered
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const sheet = await browser.newPage({ viewport: { width: 800, height: 1200 }, deviceScaleFactor: 3 });
await sheet.goto(pathToFileURL(path.join(root, 'art', 'stock', 'stock.html')).href);
await sheet.evaluate(() => document.fonts.ready);

/**
 * Writes one picture. Shadows and shade are part of it: as CSS filters, the browser would
 * redo them for every item while a product opens, and the zoom would stutter.
 * - trimTo: cut off the empty edges, make it that many pixels wide, and leave room for the shadow
 * - isBehind: the darker second row
 */
async function save(name, png, { trimTo, isBehind } = {}) {
  const base64 = await sheet.evaluate(async ({ data, trimTo, isBehind, room }) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    let [x, y, w, h] = [0, 0, image.width, image.height];
    let [width, height, inset] = isBehind ? [w / 2, h / 2, 0] : [w, h, 0];
    if (trimTo) {
      const probe = new OffscreenCanvas(w, h).getContext('2d');
      probe.drawImage(image, 0, 0);
      const { data: pixels } = probe.getImageData(0, 0, w, h);
      let [left, top, right, bottom] = [w, h, 0, 0];
      for (let row = 0; row < h; row++) {
        for (let col = 0; col < w; col++) {
          if (pixels[(row * w + col) * 4 + 3] < 8) continue;
          left = Math.min(left, col); right = Math.max(right, col + 1);
          top = Math.min(top, row); bottom = Math.max(bottom, row + 1);
        }
      }
      [x, y, w, h] = [left, top, right - left, bottom - top];
      [width, height, inset] = [trimTo + 2 * room, Math.round((trimTo * h) / w), room];
    }
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    // The shadow matches CAST_SHADOW in ShelfProduct.jsx, at this picture's density.
    const px = trimTo ? 2 : 3;
    ctx.filter = isBehind
      ? 'brightness(0.68) saturate(0.85)'
      : `drop-shadow(${9 * px}px ${4 * px}px ${6 * px}px rgba(92, 38, 14, 0.42))`;
    ctx.drawImage(image, x, y, w, h, inset, 0, width - 2 * inset, height);
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/webp', quality: 0.88 })).arrayBuffer());
    return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
  }, { data: png.toString('base64'), trimTo, isBehind, room: RACK_SHADOW_ROOM });
  const webp = Buffer.from(base64, 'base64');
  writeFileSync(path.join(out, `${name}.webp`), webp);
  console.log(`${name}.webp  ${Math.round(webp.length / 1024)} KB`);
}

async function saveItem(name, png) {
  await save(name, png);
  await save(`${name}_behind`, png, { isBehind: true });
}

try {
  for (const item of await sheet.locator('section').all()) {
    const { shape, name, color } = await item.evaluate((el) => ({ ...el.dataset }));
    const front = await item.locator('.front').screenshot({ omitBackground: true });
    if (shape === 'flat') {
      await saveItem(name, front);
      continue;
    }

    const art = path.join(work, name);
    mkdirSync(art);
    writeFileSync(path.join(art, 'front.png'), front);
    if (shape === 'carton') await item.locator('.roof').screenshot({ path: path.join(art, 'roof.png') });
    const plain = await browser.newPage();
    await plain.setContent(`<body style="background:${color}">`);
    for (const [side, [w, h]] of Object.entries(PLAIN[shape])) {
      await plain.setViewportSize({ width: w, height: h });
      await plain.screenshot({ path: path.join(art, `${side}.png`) });
    }
    await plain.close();

    const model = path.join(out, `${name}.glb`);
    const args = [path.join(root, 'scripts', 'build_cereal_box.py'), art, model, '--shape', shape];
    if (spawnSync(python, args, { stdio: ['ignore', 'ignore', 'inherit'] }).status !== 0) throw new Error(`${name}: could not build the model`);
    try {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 3 });
      const params = { capture: 'shelf', modelPath: `/models/stock/${name}.glb`, rotY: 0, scale: 0.18 * scaleMultiplier, width, height };
      await page.goto(`${BASE_URL}/?${new URLSearchParams(params)}`);
      await page.waitForFunction(() => window.__captureReady === true, null, { timeout: 15000 });
      await page.waitForTimeout(200); // let the last frame reach the canvas
      await saveItem(name, await page.screenshot({ omitBackground: true }));
      await page.close();
    } finally {
      rmSync(model);
    }
  }

  for (const [name, mix] of [['rack_ethan', null], ['rack_a', 0], ['rack_b', 7]]) {
    const page = await browser.newPage({ viewport: { width: 660, height: 480 }, deviceScaleFactor: 2 });
    await page.goto(`${BASE_URL}/?capture=rack${mix === null ? '' : `&mix=${mix}`}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__captureReady === true, null, { timeout: 30000 });
    await page.waitForTimeout(500); // the labels load last
    await save(name, await page.screenshot({ omitBackground: true }), { trimTo: 720 });
    await page.close();
  }
} finally {
  await browser.close();
  rmSync(work, { recursive: true });
}
