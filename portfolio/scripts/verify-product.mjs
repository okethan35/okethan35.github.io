/**
 * verify-product.mjs — per-product interaction verification for the 3D shelf.
 *
 * Complements verify-shelf.mjs (whole-aisle geometry audit) by exercising ONE
 * product's full interaction loop and screenshotting every phase, so you
 * can catch clipping, size flicker, and position
 * jumps that the geometry audit cannot see:
 *
 *   <label>-rest.png       product at rest on the shelf (cropped around it)
 *   <label>-hover.png      hover state (checks canvas clipping of grown model)
 *   <label>-zoomstart.png  ~60ms into the zoom (should align with rest — a
 *                          visible vertical/horizontal jump here means the
 *                          focusYOffset / wrapper-centre targeting is wrong)
 *   <label>-open.png       settled focused/modal view
 *   <label>-closeend.png   ~740ms into the 800ms fly-back (near landing)
 *   <label>-settled.png    static shelf restored — MUST match closeend in both
 *                          size and position, or the user sees a flicker/pop
 *                          (tune returnScale / focusYOffset in aisles.js)
 *
 * stdout: JSON with the wrapper/canvas/hitbox rects and the crop used.
 *
 * Usage (from portfolio/, dev server on localhost:5173):
 *   node scripts/verify-product.mjs --out <dir> --title "GROCERY STORE PORTFOLIO" \
 *     [--aisle featured|skills|ingredients|contact] [--width 1600] [--height 900] \
 *     [--label <name>] [--pad 120]
 *
 * --title matches the 3D hitbox aria-label "View <title>" (title as in aisles.js).
 * Products without modelPath (ProductBox / preview-image items) are clicked via
 * their wrapper role=button instead.
 */
import { chromium } from 'playwright';

const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : dflt;
};
const OUT = arg('out');
const TITLE = arg('title');
const AISLE = arg('aisle', 'featured');
const WIDTH = Number(arg('width', 1600));
const HEIGHT = Number(arg('height', 900));
const PAD = Number(arg('pad', 120));
const LABEL = arg('label', 'product');
if (!OUT || !TITLE) { console.error('--out and --title are required'); process.exit(1); }

const AISLE_NAV_LABEL = {
  featured: /featured/i,
  skills: /experience/i,
  ingredients: /ingredients/i,
  contact: /checkout/i,
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 300)));

await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
await page.locator('button').first().click(); // enter storefront
await page.waitForTimeout(4500);
const viewAnyway = page.getByText(/view 3d anyway/i);
if (await viewAnyway.count()) {
  await viewAnyway.first().click();
  await page.waitForTimeout(1500);
}
await page.waitForTimeout(3500); // models settle

if (AISLE !== 'featured') {
  await page.getByRole('button', { name: AISLE_NAV_LABEL[AISLE] || new RegExp(AISLE, 'i') }).first().click();
  await page.waitForTimeout(1500);
}

// Locate the product: 3D items expose an aria-label hitbox "View <title>";
// non-3D items are their wrapper role=button.
const hit = page.getByRole('button', { name: new RegExp(`View ${TITLE}`, 'i') });
const target = (await hit.count()) ? hit.first() : page.getByRole('button', { name: new RegExp(TITLE, 'i') }).first();
if (!(await target.count())) {
  console.error(`No clickable element found for title "${TITLE}"`);
  await browser.close();
  process.exit(1);
}

// Measure rects and derive a crop that covers the product plus padding.
const rects = await target.evaluate((el, title) => {
  const r = (x) => { if (!x) return null; const b = x.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
  // Walk up to the wrapper that owns the canvas (or preview/box art).
  let wrap = el;
  for (let i = 0; i < 6 && wrap; i++) {
    if (wrap.querySelector && (wrap.querySelector('canvas') || wrap.querySelector('img'))) break;
    wrap = wrap.parentElement;
  }
  return { hitbox: r(el), wrapper: r(wrap), canvas: r(wrap && wrap.querySelector ? wrap.querySelector('canvas') : null), title };
}, TITLE);

const base = rects.canvas || rects.wrapper || rects.hitbox;
const crop = {
  x: Math.max(0, base.x - PAD),
  y: Math.max(0, base.y - PAD),
  width: Math.min(WIDTH - Math.max(0, base.x - PAD), base.w + PAD * 2),
  height: Math.min(HEIGHT - Math.max(0, base.y - PAD), base.h + PAD * 2),
};
console.log(JSON.stringify({ ...rects, crop }, null, 1));

await page.screenshot({ path: `${OUT}/${LABEL}-rest.png`, clip: crop });

await target.hover({ force: true });
await page.waitForTimeout(600); // hover tween settles
await page.screenshot({ path: `${OUT}/${LABEL}-hover.png`, clip: crop });

await target.click({ force: true });
await page.waitForTimeout(60); // very early zoom frame — should align with rest
await page.screenshot({ path: `${OUT}/${LABEL}-zoomstart.png`, clip: crop });
await page.waitForTimeout(3440); // zoom + modal entrance settle
await page.screenshot({ path: `${OUT}/${LABEL}-open.png` }); // full frame

const back = page.getByRole('button', { name: /Back to Shelf/i });
if (await back.count()) {
  await back.first().click();
  await page.waitForTimeout(740); // near the end of the 800ms fly-back
  await page.screenshot({ path: `${OUT}/${LABEL}-closeend.png`, clip: crop });
  await page.waitForTimeout(1200); // settled static shelf
  await page.screenshot({ path: `${OUT}/${LABEL}-settled.png`, clip: crop });
} else {
  console.log('[warn] no "Back to Shelf" button found — skipping return capture');
}

await browser.close();
console.log('done');
