/**
 * Sprite capture script — run with: npm run sprites
 *
 * Requires the Vite dev server to be running on localhost:5173.
 * Output: portfolio/public/models/sprites/{productId}_{front|back}.png
 *
 * Add new products to PRODUCTS below when you add them to GroceryStore3D.
 */
import { chromium } from 'playwright';
import { mkdir } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, '..', 'public', 'models', 'sprites');
const BASE_URL = 'http://localhost:5173';

// Keep in sync with AISLES in GroceryStore3D.jsx
const PRODUCTS = [
  {
    id: 'project-1',
    modelPath: '/models/ethan_cereal_box.glb',
    modelScale: 0.06,
    modelRotY: 180,
  },
  {
    id: 'project-2',
    modelPath: '/models/ethan_cereal_box.glb',
    modelScale: 0.06,
    modelRotY: 180,
  },
  {
    id: 'project-3',
    modelPath: '/models/cereal_box_dayger.glb',
    modelScale: 0.18,
    modelRotY: 0,
  },
  {
    id: 'project-4',
    modelPath: '/models/cereal_box_dayger.glb',
    modelScale: 0.18,
    modelRotY: 0,
  },
  {
    id: 'project-5',
    modelPath: '/models/ethan_cereal_box.glb',
    modelScale: 0.06,
    modelRotY: 180,
  },
  {
    id: 'project-6',
    modelPath: '/models/ethan_cereal_box.glb',
    modelScale: 0.06,
    modelRotY: 180,
  },
];

const ANGLES = [
  { name: 'front', degrees: 0 },
  { name: 'back', degrees: 180 },
];

async function capture() {
  await mkdir(OUT_DIR, { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 800, height: 1000 },
    deviceScaleFactor: 2, // 2× for crisp sprites (1600×2000 actual pixels)
  });
  const page = await context.newPage();

  for (const product of PRODUCTS) {
    for (const { name, degrees } of ANGLES) {
      const params = new URLSearchParams({
        capture: '1',
        productId: product.id,
        modelPath: product.modelPath,
        modelScale: String(product.modelScale),
        modelRotY: String(product.modelRotY),
        angle: String(degrees),
      });

      const url = `${BASE_URL}/?${params}`;
      console.log(`Capturing ${product.id} ${name}...`);

      await page.goto(url);
      await page.waitForFunction(() => window.__captureReady === true, {
        timeout: 10000,
      });
      // One extra frame for GPU to flush to the canvas bitmap
      await page.waitForTimeout(150);

      const outPath = path.join(OUT_DIR, `${product.id}_${name}.png`);
      await page.screenshot({
        path: outPath,
        type: 'png',
        omitBackground: true,
        clip: { x: 0, y: 0, width: 800, height: 1000 },
      });

      console.log(`  → saved ${outPath}`);
    }
  }

  await browser.close();
  console.log('\nDone. All sprites saved to public/models/sprites/');
}

capture().catch((err) => {
  console.error(err);
  process.exit(1);
});
