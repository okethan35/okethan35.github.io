/**
 * Captures every product still: npm run sprites
 *
 * Needs the dev server on localhost:5173. Reads products from src/data/aisles.js and
 * writes three images per model to public/models/sprites/:
 *   <model>_shelf.webp   the product on its shelf
 *   <model>_front.webp   shown while an opened product zooms in, and without live 3D
 *   <model>_back.webp    the back, for devices without live 3D
 *
 * Afterwards, bump SPRITE_VERSION in src/data/shelfFrames.js.
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AISLES } from '../src/data/aisles.js';
import { getModelName, getShelfFrame } from '../src/data/shelfFrames.js';

const OUT_DIR = fileURLToPath(new URL('../public/models/sprites/', import.meta.url));
const BASE_URL = 'http://localhost:5173';

function listShots() {
  const seen = new Map();
  const shots = [];
  for (const product of AISLES.flatMap((aisle) => aisle.products ?? [])) {
    if (!product.modelPath) continue;
    const { modelPath, modelScale = 1.5, modelRotation = [0, 0, 0] } = product;
    if (modelRotation[0] || modelRotation[2]) {
      throw new Error(`${product.id}: stills only support turning around Y, so modelRotation must be [0, y, 0].`);
    }
    const frame = getShelfFrame(product);
    const setup = JSON.stringify([modelScale, modelRotation, frame]);
    const name = getModelName(modelPath);
    if (seen.has(name)) {
      if (seen.get(name) !== setup) {
        throw new Error(`${product.id} uses ${name} with a different scale, rotation or placement. Stills are shared per model, so these must match.`);
      }
      continue;
    }
    seen.set(name, setup);

    const shelf = {
      capture: 'shelf', modelPath, rotY: modelRotation[1],
      scale: modelScale * frame.scaleMultiplier, width: frame.width, height: frame.height,
    };
    if (frame.anchorTopY != null) shelf.anchorTopY = frame.anchorTopY;
    shots.push({ file: `${name}_shelf`, width: frame.width, height: frame.height, density: 3, params: shelf });
    for (const [view, angle] of [['front', 0], ['back', 180]]) {
      shots.push({
        file: `${name}_${view}`, width: 800, height: 1000, density: 2,
        params: { capture: '1', productId: name, modelPath, modelScale, modelRotY: modelRotation[1], angle },
      });
    }
  }
  return shots;
}

// Chromium doubles as the WebP encoder, so no image library is needed.
async function toWebp(page, png) {
  const base64 = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas.toDataURL('image/webp', 0.92).split(',')[1];
  }, png.toString('base64'));
  return Buffer.from(base64, 'base64');
}

await mkdir(OUT_DIR, { recursive: true });
const browser = await chromium.launch();
try {
  for (const { file, width, height, density, params } of listShots()) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: density });
    await page.goto(`${BASE_URL}/?${new URLSearchParams(params)}`);
    await page.waitForFunction(() => window.__captureReady === true, null, { timeout: 15000 });
    await page.waitForTimeout(200); // let the last frame reach the canvas
    const png = await page.screenshot({ type: 'png', omitBackground: true });
    const webp = await toWebp(page, png);
    await writeFile(path.join(OUT_DIR, `${file}.webp`), webp);
    console.log(`${file}.webp  ${Math.round(webp.length / 1024)} KB`);
    await page.close();
  }
} finally {
  await browser.close();
}
