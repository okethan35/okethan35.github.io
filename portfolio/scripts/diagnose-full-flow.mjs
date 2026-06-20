/**
 * Full-flow diagnostic: storefront → shelf → click product → check sprite visibility.
 *
 * Run: node scripts/diagnose-full-flow.mjs
 * Requires Vite dev server on localhost:5173.
 */
import { chromium } from 'playwright';
import { mkdir } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '..', 'public', 'models', 'sprites', 'diag');
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.setViewportSize({ width: 1280, height: 800 });

const logs = [];
page.on('console', m => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', e => logs.push(`[ERR] ${e.message}`));
page.on('response', r => {
  const u = r.url();
  if (u.includes('sprites') || u.includes('.png') || u.includes('.glb')) {
    logs.push(`[net ${r.status()}] ${u.split('/').slice(-2).join('/')}`);
  }
});

console.log('1. Navigating to app...');
await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });

// ── Wait for initial loading screen to disappear ─────────────────────────────
console.log('2. Waiting for initial loading screen (red progress bar) to clear...');
try {
  // The InitialLoadingScreen has z-index 80 and hides via GSAP autoAlpha
  await page.waitForFunction(
    () => {
      // Look for the loading screen div - it has text "Stocking Shelves"
      const els = Array.from(document.querySelectorAll('*'));
      const loader = els.find(el => el.textContent?.includes('Stocking Shelves') && getComputedStyle(el).position === 'fixed');
      if (!loader) return true; // gone from DOM
      const opacity = parseFloat(getComputedStyle(loader).opacity);
      return opacity < 0.1;
    },
    { timeout: 20000 }
  );
  console.log('  → Loading screen cleared');
} catch {
  console.log('  → Loading screen wait timed out (may already be gone)');
}

await page.waitForTimeout(500);
await page.screenshot({ path: path.join(OUT, 'step1_after_loading.png') });
console.log('Screenshot: step1_after_loading.png');

// ── Detect CAN_3D in this browser ────────────────────────────────────────────
const browserCapabilities = await page.evaluate(() => {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (!gl) return { webgl: false, renderer: 'none' };
  const di = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : 'unknown';
  const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const isSoftware = /swiftshader|llvmpipe|softpipe|software|mesa offscreen|angle \(microsoft|basic render/i.test(renderer);
  return { webgl: true, renderer, maxTex, isMobile, isSoftware, userAgent: navigator.userAgent.slice(0, 80) };
});
console.log('\n=== Browser capabilities ===');
console.log(JSON.stringify(browserCapabilities, null, 2));
console.log('CAN_3D would be:', !browserCapabilities.isMobile && !browserCapabilities.isSoftware && browserCapabilities.webgl);

// ── Click the storefront button ───────────────────────────────────────────────
// The storefront is a single <button type="button"> wrapping an SVG. No text.
console.log('\n3. Finding storefront button...');
const storeBtnCount = await page.locator('button[type="button"]').count();
console.log(`  → Found ${storeBtnCount} button(s)`);

// Click the first button (the storefront SVG card)
const storeBtn = page.locator('button[type="button"]').first();
const btnBox = await storeBtn.boundingBox().catch(() => null);
console.log('  → Button bounding box:', btnBox);

if (btnBox) {
  await storeBtn.click();
  console.log('  → Clicked storefront button');
} else {
  // Last resort: click center of viewport
  await page.mouse.click(640, 400);
  console.log('  → Clicked center of viewport (fallback)');
}

await page.waitForTimeout(500);
await page.screenshot({ path: path.join(OUT, 'step2_after_click.png') });
console.log('Screenshot: step2_after_click.png');

// ── Wait for transition to complete (overlay fades in then out over ~3.5s) ───
console.log('\n4. Waiting for store transition (~3.5s)...');
await page.waitForTimeout(3800);
await page.screenshot({ path: path.join(OUT, 'step3_shelf_loaded.png') });
console.log('Screenshot: step3_shelf_loaded.png');

// ── Look for the shelf product hitbox divs ───────────────────────────────────
console.log('\n5. Searching for clickable product hitboxes...');
const hitboxes = await page.evaluate(() => {
  const allRoleButtons = Array.from(document.querySelectorAll('div[role="button"]'));
  return allRoleButtons
    .filter(el => el.getAttribute('aria-label')?.startsWith('View '))
    .map(el => {
      const rect = el.getBoundingClientRect();
      return {
        label: el.getAttribute('aria-label'),
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        visible: rect.width > 0 && rect.height > 0,
      };
    });
});
console.log('Product hitboxes found:');
hitboxes.forEach(h => console.log(' ', JSON.stringify(h)));

// ── Click first visible product ───────────────────────────────────────────────
const target = hitboxes.find(h => h.visible);
if (target) {
  const cx = target.x + target.width / 2;
  const cy = target.y + target.height / 2;
  console.log(`\n6. Clicking product "${target.label}" at (${cx}, ${cy})...`);
  await page.mouse.click(cx, cy);
} else {
  console.log('\n6. No visible hitbox found — trying center of shelf area (640, 400)...');
  await page.mouse.click(640, 400);
}

// Immediately after click
await page.waitForTimeout(50);
await page.screenshot({ path: path.join(OUT, 'step4_click_50ms.png') });
console.log('Screenshot: step4_click_50ms.png');

// ── Check DOM state at various intervals ─────────────────────────────────────
for (const [label, delay] of [['200ms', 200], ['600ms', 550], ['1200ms', 600], ['2000ms', 800]]) {
  await page.waitForTimeout(delay);
  const state = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    const spriteImgs = imgs.filter(i => i.src.includes('sprites'));
    const focusedDiv = document.querySelector('[style*="perspective"]');
    const canvases = Array.from(document.querySelectorAll('canvas'));
    const viewState = (() => {
      // Try to infer from DOM
      if (document.querySelector('button')?.textContent?.includes('Back to Shelf')) return 'item-focused';
      return 'unknown';
    })();
    return {
      imgCount: imgs.length,
      spriteImgCount: spriteImgs.length,
      spriteImgs: spriteImgs.map(i => ({
        src: i.src.split('/').slice(-2).join('/'),
        naturalW: i.naturalWidth,
        naturalH: i.naturalHeight,
        offsetW: i.offsetWidth,
        offsetH: i.offsetHeight,
        computedOpacity: getComputedStyle(i).opacity,
        parentOpacity: getComputedStyle(i.parentElement).opacity,
        grandparentOpacity: getComputedStyle(i.parentElement?.parentElement).opacity,
        visible: i.offsetParent !== null,
        complete: i.complete,
      })),
      canvasCount: canvases.length,
      focusedDivFound: !!focusedDiv,
      backButtonFound: !!Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Back')),
    };
  });
  console.log(`\n=== DOM at t=${label} after click ===`);
  console.log(JSON.stringify(state, null, 2));
  await page.screenshot({ path: path.join(OUT, `step5_${label}.png`) });
  console.log(`Screenshot: step5_${label}.png`);
}

// ── Summarize network events ──────────────────────────────────────────────────
console.log('\n=== Network (sprites / glb) ===');
logs.filter(l => l.includes('[net')).forEach(l => console.log(l));

console.log('\n=== Errors ===');
logs.filter(l => l.includes('[ERR]') || (l.includes('error') && !l.includes('pageerror'))).forEach(l => console.log(l));

await browser.close();
console.log(`\nDone. Screenshots in: ${OUT}`);
