/**
 * Turns art/stock/stock.html into the groceries that fill the shelves: npm run stock
 *
 * Needs the dev server on localhost:5173, Playwright's Chromium, and Python with Pillow.
 * Boxes and cartons become real models for a moment, so they are photographed exactly
 * like Ethan's products. Flat items are photographed as drawn. Writes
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
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const sheet = await browser.newPage({ viewport: { width: 800, height: 1200 }, deviceScaleFactor: 3 });
await sheet.goto(pathToFileURL(path.join(root, 'art', 'stock', 'stock.html')).href);
await sheet.evaluate(() => document.fonts.ready);

async function save(name, png) {
  const base64 = await sheet.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = new OffscreenCanvas(image.width, image.height);
    canvas.getContext('2d').drawImage(image, 0, 0);
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/webp', quality: 0.88 })).arrayBuffer());
    return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
  }, png.toString('base64'));
  const webp = Buffer.from(base64, 'base64');
  writeFileSync(path.join(out, `${name}.webp`), webp);
  console.log(`${name}.webp  ${Math.round(webp.length / 1024)} KB`);
}

try {
  for (const item of await sheet.locator('section').all()) {
    const { shape, name, color } = await item.evaluate((el) => ({ ...el.dataset }));
    const front = await item.locator('.front').screenshot({ omitBackground: true });
    if (shape === 'flat') {
      await save(name, front);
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
      await save(name, await page.screenshot({ omitBackground: true }));
      await page.close();
    } finally {
      rmSync(model);
    }
  }
} finally {
  await browser.close();
  rmSync(work, { recursive: true });
}
