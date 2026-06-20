import { chromium } from 'playwright';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '..', 'public', 'models', 'sprites', 'diag');
await mkdir(OUT, { recursive: true });

const BASE_URL = 'http://localhost:5173';
const params = new URLSearchParams({
  capture: '1',
  productId: 'project-1',
  modelPath: '/models/ethan_cereal_box.glb',
  modelScale: '0.04',
  modelRotY: '180',
  angle: '0',
});
const URL = `${BASE_URL}/?${params}`;

const browser = await chromium.launch({
  headless: true,
  args: [
    '--enable-webgl',
    '--use-gl=swiftshader',
    '--ignore-gpu-blocklist',
    '--disable-gpu-sandbox',
  ],
});

const context = await browser.newContext({
  viewport: { width: 800, height: 1000 },
  deviceScaleFactor: 1, // Keep at 1 to simplify coordinate math
});

const page = await context.newPage();

// Collect console output
const logs = [];
page.on('console', msg => logs.push(`[${msg.type()}] ${msg.text()}`));
page.on('pageerror', err => logs.push(`[pageerror] ${err.message}`));

console.log('Navigating to:', URL);
await page.goto(URL, { waitUntil: 'domcontentloaded' });

// Take screenshots at intervals and extract canvas data each time
for (const delay of [500, 1000, 1500, 2000, 3000]) {
  await page.waitForTimeout(delay === 500 ? 500 : 500); // incremental waits

  const info = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    const root = document.getElementById('root');
    const result = {
      captureReady: window.__captureReady ?? false,
      canvasFound: !!canvas,
      canvasWidth: canvas?.width,
      canvasHeight: canvas?.height,
      canvasOffsetWidth: canvas?.offsetWidth,
      canvasOffsetHeight: canvas?.offsetHeight,
      rootInnerHTML: root?.innerHTML?.slice(0, 200),
      bodyBg: document.body.style.background,
    };

    // Try to extract canvas pixel data
    if (canvas) {
      try {
        const ctx2d = canvas.getContext('2d');
        // Can't use 2d on a webgl canvas — use toDataURL instead
        const dataUrl = canvas.toDataURL('image/png');
        result.dataUrlLength = dataUrl.length;
        result.dataUrlPrefix = dataUrl.slice(0, 60);
        // Sample a pixel in the middle of the canvas
        result.dataUrl = dataUrl; // full for saving
      } catch (e) {
        result.dataUrlError = e.message;
      }
    }
    return result;
  });

  const elapsed = delay === 500 ? 500 : delay;
  console.log(`\n--- ${elapsed}ms ---`);
  console.log('captureReady:', info.captureReady);
  console.log('canvas found:', info.canvasFound);
  console.log('canvas size (internal):', info.canvasWidth, 'x', info.canvasHeight);
  console.log('canvas size (CSS):', info.canvasOffsetWidth, 'x', info.canvasOffsetHeight);
  console.log('dataUrl length:', info.dataUrlLength, '| prefix:', info.dataUrlPrefix);
  if (info.dataUrlError) console.log('dataUrl error:', info.dataUrlError);

  // Save canvas content directly from JS (bypasses page.screenshot entirely)
  if (info.dataUrl && info.dataUrl.length > 100) {
    const base64 = info.dataUrl.split(',')[1];
    const filePath = path.join(OUT, `canvas_at_${elapsed}ms.png`);
    await writeFile(filePath, Buffer.from(base64, 'base64'));
    console.log('Saved canvas dump:', filePath);
  }

  // Also save a DOM screenshot for comparison
  await page.screenshot({
    path: path.join(OUT, `page_at_${elapsed}ms.png`),
    omitBackground: true,
  });
}

// Final check
const finalState = await page.evaluate(() => ({
  captureReady: window.__captureReady ?? false,
  canvasCount: document.querySelectorAll('canvas').length,
  webglWorking: (() => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
    return !!gl;
  })(),
}));

console.log('\n=== Final state ===');
console.log(finalState);
console.log('\n=== Console logs ===');
logs.forEach(l => console.log(l));

await browser.close();
console.log('\nDiagnostic complete. Check:', OUT);
