/**
 * Tests whether FocusedProductSprite is actually rendered and visible
 * when a shelf product is clicked in the live app.
 */
import { chromium } from 'playwright';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '..', 'public', 'models', 'sprites', 'diag');
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const logs = [];
page.on('console', m => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', e => logs.push(`[ERR] ${e.message}`));
page.on('response', r => {
  if (r.url().includes('sprites')) {
    logs.push(`[net] ${r.status()} ${r.url()}`);
  }
});

await page.setViewportSize({ width: 1280, height: 800 });
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });

// ── Wait for loading screen to clear ──────────────────────────────────────────
console.log('Waiting for initial loading screen to finish...');
await page.waitForFunction(
  () => !document.querySelector('[class*="loading"]') ||
        document.querySelector('[class*="loading"]')?.style?.opacity === '0',
  { timeout: 15000 }
).catch(() => console.log('Loading screen wait timed out, continuing...'));

await page.waitForTimeout(2000);
await page.screenshot({ path: path.join(OUT, 'app_01_loaded.png') });
console.log('Screenshot: app loaded');

// ── Click "Enter Store" button ─────────────────────────────────────────────────
const enterBtn = page.locator('button').filter({ hasText: /enter|open|store/i }).first();
const btnVisible = await enterBtn.isVisible().catch(() => false);
console.log('Enter button found:', btnVisible);

if (btnVisible) {
  await enterBtn.click();
  console.log('Clicked enter button');
  await page.waitForTimeout(3500); // wait for transition
  await page.screenshot({ path: path.join(OUT, 'app_02_shelf.png') });
  console.log('Screenshot: shelf');
}

// ── Look for clickable shelf products ─────────────────────────────────────────
const shelfProducts = page.locator('[class*="shelf-product"], [class*="ShelfProduct"]');
const productCount = await shelfProducts.count();
console.log('Shelf products found:', productCount);

// Fall back to clicking anywhere that might be a product
const clickTarget = productCount > 0
  ? shelfProducts.first()
  : page.locator('canvas').first();

const targetBox = await clickTarget.boundingBox().catch(() => null);
console.log('Click target box:', targetBox);

if (targetBox) {
  await page.mouse.click(
    targetBox.x + targetBox.width / 2,
    targetBox.y + targetBox.height / 2
  );
  console.log('Clicked product target');
} else {
  // Try clicking at a known shelf position
  await page.mouse.click(640, 400);
  console.log('Clicked fallback position');
}

// ── Immediately check for sprite img (before animation completes) ──────────────
await page.waitForTimeout(100);

const spriteState = await page.evaluate(() => {
  const imgs = Array.from(document.querySelectorAll('img'));
  const spriteImgs = imgs.filter(i => i.src.includes('sprites'));
  return {
    totalImgs: imgs.length,
    spriteImgs: spriteImgs.map(i => ({
      src: i.src,
      complete: i.complete,
      naturalWidth: i.naturalWidth,
      naturalHeight: i.naturalHeight,
      offsetWidth: i.offsetWidth,
      offsetHeight: i.offsetHeight,
      style_opacity: i.style.opacity,
      computed_opacity: getComputedStyle(i).opacity,
      visible: i.offsetParent !== null,
    })),
  };
});

console.log('\n=== Sprite img state (100ms after click) ===');
console.log('Total imgs on page:', spriteState.totalImgs);
console.log('Sprite imgs:', JSON.stringify(spriteState.spriteImgs, null, 2));

await page.screenshot({ path: path.join(OUT, 'app_03_click_100ms.png') });

// ── Check again at 500ms ───────────────────────────────────────────────────────
await page.waitForTimeout(400);

const spriteState2 = await page.evaluate(() => {
  const spriteImgs = Array.from(document.querySelectorAll('img'))
    .filter(i => i.src.includes('sprites'));
  return spriteImgs.map(i => ({
    src: i.src.split('/').pop(),
    complete: i.complete,
    naturalWidth: i.naturalWidth,
    computed_opacity: getComputedStyle(i).opacity,
    parentOpacity: getComputedStyle(i.parentElement).opacity,
    grandparentOpacity: getComputedStyle(i.parentElement?.parentElement).opacity,
  }));
});

console.log('\n=== Sprite img state (500ms after click) ===');
console.log(JSON.stringify(spriteState2, null, 2));
await page.screenshot({ path: path.join(OUT, 'app_04_click_500ms.png') });

// ── Check at 1200ms (after swap should have happened) ─────────────────────────
await page.waitForTimeout(700);
await page.screenshot({ path: path.join(OUT, 'app_05_click_1200ms.png') });

console.log('\n=== Network logs ===');
logs.filter(l => l.includes('[net]') || l.includes('[ERR]')).forEach(l => console.log(l));

console.log('\n=== Console errors ===');
logs.filter(l => l.includes('[ERR]') || l.includes('error')).forEach(l => console.log(l));

await browser.close();
console.log('\nDone. Check:', OUT);
