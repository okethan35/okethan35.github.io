/**
 * Debug focused product view:
 * 1. Navigate to store (with FORCE_3D)
 * 2. Enter the store
 * 3. Click a shelf product
 * 4. Capture screenshots and DOM state at multiple intervals
 * 5. Click "Back to Shelf" and verify exit animation start position
 *
 * Run: node scripts/debug-focused-view.mjs
 * Requires: VITE_PERF_MATRIX_FORCE_3D=true dev server on port 5175
 */
import { chromium } from 'playwright';
import { mkdir } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '..', 'public', 'models', 'sprites', 'diag');
await mkdir(OUT, { recursive: true });

const BASE = 'http://localhost:5175';

const browser = await chromium.launch({
  headless: true,
  args: ['--enable-webgl', '--use-gl=swiftshader', '--ignore-gpu-blocklist'],
});

const page = await browser.newPage();
await page.setViewportSize({ width: 1280, height: 800 });

const logs = [];
page.on('console', m => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', e => logs.push(`[ERR] ${e.message}`));

// ── 1. Load app ──────────────────────────────────────────────────────────────
console.log('1. Loading app...');
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2000);
await page.screenshot({ path: path.join(OUT, 'dbg_01_loaded.png') });

// ── 2. Click storefront button ───────────────────────────────────────────────
console.log('2. Clicking storefront button...');
const btn = page.locator('button[type="button"]').first();
const btnBox = await btn.boundingBox().catch(() => null);
console.log('  Storefront button box:', JSON.stringify(btnBox));

if (btnBox) {
  await btn.click();
} else {
  await page.mouse.click(640, 400);
}

// ── 3. Wait for store transition ─────────────────────────────────────────────
console.log('3. Waiting 5.5s for store transition...');
await page.waitForTimeout(5500);
await page.screenshot({ path: path.join(OUT, 'dbg_02_shelf.png') });

// Check if shelf is visible
const shelfInfo = await page.evaluate(() => {
  const hitboxes = Array.from(document.querySelectorAll('div[role="button"]'))
    .filter(el => el.getAttribute('aria-label')?.startsWith('View '));
  const canvases = Array.from(document.querySelectorAll('canvas'));
  const allFixed = Array.from(document.querySelectorAll('[style*="position: fixed"], .fixed'))
    .map(el => ({ tag: el.tagName, class: el.className.slice(0, 80), zIndex: getComputedStyle(el).zIndex }));
  return {
    hitboxCount: hitboxes.length,
    hitboxes: hitboxes.map(el => {
      const r = el.getBoundingClientRect();
      return { label: el.getAttribute('aria-label'), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    }),
    canvasCount: canvases.length,
    bodyText: document.body.innerText.slice(0, 200),
  };
});
console.log('Shelf info:', JSON.stringify(shelfInfo, null, 2));

if (shelfInfo.hitboxCount === 0) {
  console.log('NO HITBOXES FOUND — taking broader screenshot and checking DOM');
  const domText = await page.evaluate(() => document.body.innerHTML.slice(0, 1000));
  console.log('DOM (first 1000 chars):', domText);
  await browser.close();
  process.exit(1);
}

// ── 4. Click first visible product ───────────────────────────────────────────
const target = shelfInfo.hitboxes.find(h => h.w > 0 && h.h > 0);
console.log('\n4. Clicking product:', target?.label);
if (!target) {
  console.log('No visible product hitboxes!');
  await browser.close();
  process.exit(1);
}

const cx = target.x + target.w / 2;
const cy = target.y + target.h / 2;

// Use dispatchEvent to bypass pointer-events: none
await page.evaluate(({ cx, cy }) => {
  const el = document.elementFromPoint(cx, cy);
  console.log('element at click point:', el?.tagName, el?.className?.slice(0, 80));
  // Walk up to find the role="button"
  let cur = el;
  while (cur && cur.getAttribute('role') !== 'button') cur = cur.parentElement;
  if (cur) {
    cur.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    console.log('dispatched click to:', cur.getAttribute('aria-label'));
  } else {
    document.elementFromPoint(cx, cy)?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  }
}, { cx, cy });

// ── 5. Capture state at intervals ────────────────────────────────────────────
for (const [label, wait] of [['50ms', 50], ['200ms', 150], ['500ms', 300], ['1000ms', 500], ['2000ms', 1000]]) {
  await page.waitForTimeout(wait);

  const state = await page.evaluate(() => {
    const focusedContainer = document.querySelector('[style*="perspective"]');
    const focusedItem = document.querySelector('[style*="transform-style: preserve-3d"], [style*="transformStyle"]');

    // Look for the focusedItemRef — it's inside fixed inset-0 flex containers
    const allFixed = Array.from(document.querySelectorAll('*')).filter(el => {
      const s = getComputedStyle(el);
      return s.position === 'fixed' && s.zIndex >= 60;
    });

    // Look for sprite images
    const sprites = Array.from(document.querySelectorAll('img')).filter(i => i.src.includes('sprites'));

    // Look for canvases
    const canvases = Array.from(document.querySelectorAll('canvas'));

    // Back button
    const backBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Back'));

    // Dim overlay
    const dimOverlay = document.querySelector('[class*="bg-cereal-brown"]');

    return {
      spriteCount: sprites.length,
      sprites: sprites.map(img => {
        const r = img.getBoundingClientRect();
        return {
          src: img.src.split('/').pop(),
          naturalW: img.naturalWidth,
          naturalH: img.naturalHeight,
          computedOpacity: getComputedStyle(img).opacity,
          parentOpacity: getComputedStyle(img.parentElement).opacity,
          boundingRect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
          visible: r.width > 0 && r.height > 0 && img.offsetParent !== null,
        };
      }),
      canvasCount: canvases.length,
      backBtnFound: !!backBtn,
      backBtnText: backBtn?.textContent?.trim(),
      // Find the focusedItemRef by looking for the preserve-3d element with willChange: transform
      focusedElements: Array.from(document.querySelectorAll('*')).filter(el => {
        const s = getComputedStyle(el);
        return s.transformStyle === 'preserve-3d' && s.position !== 'relative';
      }).map(el => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return {
          tag: el.tagName,
          class: el.className?.slice(0, 60),
          transform: el.style.transform,
          opacity: s.opacity,
          rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        };
      }),
    };
  });

  console.log(`\n=== State at t=${label} after click ===`);
  console.log('Sprites:', JSON.stringify(state.sprites, null, 2));
  console.log('Back button:', state.backBtnFound, state.backBtnText);
  console.log('Canvas count:', state.canvasCount);
  console.log('Focused elements with preserve-3d:', JSON.stringify(state.focusedElements, null, 2));
  await page.screenshot({ path: path.join(OUT, `dbg_03_${label}.png`) });
}

// ── 6. Click Back to Shelf and check exit animation ──────────────────────────
console.log('\n6. Clicking Back to Shelf...');

// Get the focusedItemRef position BEFORE clicking back
const beforeBackState = await page.evaluate(() => {
  const preserveEls = Array.from(document.querySelectorAll('*')).filter(el => {
    const s = getComputedStyle(el);
    return s.willChange === 'transform' || (el.style.transform && el.style.willChange);
  });
  return preserveEls.map(el => {
    const r = el.getBoundingClientRect();
    return {
      tag: el.tagName,
      class: el.className?.slice(0, 60),
      style_transform: el.style.transform,
      rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      center: { x: Math.round(r.x + r.width/2), y: Math.round(r.y + r.height/2) },
    };
  });
});
console.log('Before back click, will-change:transform elements:', JSON.stringify(beforeBackState, null, 2));

const backBtn = await page.locator('button').filter({ hasText: /Back/i }).first();
const backBtnVisible = await backBtn.isVisible().catch(() => false);
console.log('Back button visible:', backBtnVisible);

if (backBtnVisible) {
  await backBtn.click();
} else {
  // Dispatch click to back button
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Back'));
    btn?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

// Capture exit animation
for (const [label, wait] of [['100ms', 100], ['400ms', 300], ['800ms', 400]]) {
  await page.waitForTimeout(wait);
  await page.screenshot({ path: path.join(OUT, `dbg_04_exit_${label}.png`) });

  const exitState = await page.evaluate(() => {
    const preserveEls = Array.from(document.querySelectorAll('*')).filter(el => {
      const s = getComputedStyle(el);
      return s.willChange === 'transform' || el.style.transform;
    });
    return preserveEls.slice(0, 5).map(el => {
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName,
        style_transform: el.style.transform,
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      };
    });
  });
  console.log(`Exit at t=${label}:`, JSON.stringify(exitState, null, 2));
}

// ── Log errors ───────────────────────────────────────────────────────────────
console.log('\n=== Errors ===');
logs.filter(l => l.includes('[ERR]') || l.toLowerCase().includes('error')).forEach(l => console.log(l));

await browser.close();
console.log('\nDone. Screenshots:', OUT);
