/**
 * verify-shelf.mjs — screenshot + positioning audit for the 3D shelf.
 *
 * Requires the Vite dev server on localhost:5173. Shelves are images, so no 3D flag is
 * needed.
 *
 * Usage (from portfolio/):
 *   node scripts/verify-shelf.mjs --out <dir> [--width 1600] [--height 900]
 *     [--aisle featured|skills|ingredients|contact] [--click <rowIdx,itemIdx>]
 *     [--label <name>]
 *
 * Outputs:
 *   <out>/<label>-shelf.png                  aisle screenshot
 *   <out>/<label>-focus.png                  (only with --click) post-click view
 *   stdout: JSON audit — per-product bounding boxes with `clipped` /
 *   `offViewport` flags relative to the shelf cabinet and viewport.
 */
import { chromium } from 'playwright';

const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : dflt;
};
const OUT = arg('out');
const WIDTH = Number(arg('width', 1600));
const HEIGHT = Number(arg('height', 900));
const AISLE = arg('aisle', 'featured');
const CLICK = arg('click', null); // "rowIdx,itemIdx" within the active shelf unit
const LABEL = arg('label', `${AISLE}-${WIDTH}x${HEIGHT}`);
if (!OUT) { console.error('--out is required'); process.exit(1); }

const AISLE_ORDER = ['featured', 'skills', 'ingredients', 'contact'];
// Nav button accessible name is "Go to {aisle.label} aisle" (aisles.js), which can
// diverge from the aisle id (e.g. id 'skills' now labels as "EXPERIENCE"). Map id ->
// the regex that actually matches the rendered nav label so --aisle keeps working by id.
const AISLE_NAV_LABEL = {
  featured: /featured/i,
  skills: /experience/i,
  ingredients: /ingredients/i,
  // id stays 'contact' (aisles.js) but the rendered nav label is now
  // "CHECKOUT" (Aisle 04 rebuild — CheckoutContact.jsx), so match that text.
  contact: /checkout/i,
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 300)));

await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
await page.locator('button').first().click(); // enter storefront
await page.waitForTimeout(4500); // doors + zoom + overlay

const viewAnyway = page.getByText(/view 3d anyway/i);
if (await viewAnyway.count()) {
  await viewAnyway.first().click();
  await page.waitForTimeout(1500);
}
await page.waitForTimeout(3500); // models settle

if (AISLE !== 'featured') {
  const navPattern = AISLE_NAV_LABEL[AISLE] || new RegExp(AISLE, 'i');
  await page.getByRole('button', { name: navPattern }).first().click();
  await page.waitForTimeout(1500); // swoop + settle
}

await page.screenshot({ path: `${OUT}/${LABEL}-shelf.png` });

// Positioning audit: the active aisle's shelf unit is the one whose cabinet
// midpoint is nearest the viewport center (world-strip pans one unit per aisle).
// The contact/CHECKOUT aisle has no .shelf-unit/.shelf-cabinet (CheckoutContact.jsx
// replaces the shelf cabinet entirely) — audit its magazine cards + receipt against
// the viewport and the nav sign instead.
const audit = await page.evaluate(({ vw, vh, aisle }) => {
  const rectOf = (el) => {
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
      offViewport: r.right < 0 || r.left > vw || r.bottom < 0 || r.top > vh,
      zeroSize: r.width < 4 || r.height < 4,
      _raw: r,
    };
  };
  const overlaps = (a, b) => !(a.bottom < b.top || a.top > b.bottom || a.right < b.left || a.left > b.right);

  if (aisle === 'contact') {
    const scene = document.querySelector('.checkout-contact');
    if (!scene) return { error: 'no .checkout-contact scene found' };
    const navRect = document.querySelector('.nav-wrap')?.getBoundingClientRect() || null;
    const magazines = Array.from(document.querySelectorAll('.magazine-card')).map((el, i) => {
      const rect = rectOf(el);
      const overlapsNav = navRect ? overlaps(rect._raw, navRect) : false;
      delete rect._raw;
      return {
        item: i,
        href: el.tagName === 'A' ? el.getAttribute('href') : null,
        disabled: !el.matches('a'),
        clipped: overlapsNav,
        ...rect,
      };
    });
    const receiptEl = document.querySelector('.receipt');
    const receipt = receiptEl ? (() => {
      const rect = rectOf(receiptEl);
      delete rect._raw;
      return rect;
    })() : null;
    return {
      scene: { x: Math.round(scene.getBoundingClientRect().x), y: Math.round(scene.getBoundingClientRect().y), w: Math.round(scene.getBoundingClientRect().width), h: Math.round(scene.getBoundingClientRect().height) },
      magazines,
      receipt,
      problems: [
        ...magazines.filter((m) => m.offViewport || m.zeroSize || m.clipped),
        ...(receipt && (receipt.offViewport || receipt.zeroSize) ? [{ item: 'receipt', ...receipt }] : []),
      ],
    };
  }

  const units = Array.from(document.querySelectorAll('.shelf-unit'));
  let unit = null; let best = Infinity;
  for (const u of units) {
    const r = u.getBoundingClientRect();
    const d = Math.abs(r.left + r.width / 2 - vw / 2);
    if (d < best) { best = d; unit = u; }
  }
  if (!unit) return { error: 'no shelf-unit found' };
  const cab = unit.querySelector('.shelf-cabinet').getBoundingClientRect();
  const rows = Array.from(unit.querySelectorAll('.shelf-product-row')).map((row, ri) =>
    Array.from(row.children).map((el, ii) => {
      const r = el.getBoundingClientRect();
      return {
        row: ri, item: ii,
        x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
        clipped: r.left < cab.left - 2 || r.right > cab.right + 2,
        offViewport: r.right < 0 || r.left > vw || r.bottom < 0 || r.top > vh,
        zeroSize: r.width < 4 || r.height < 4,
      };
    })
  );
  return {
    cabinet: { x: Math.round(cab.x), y: Math.round(cab.y), w: Math.round(cab.width), h: Math.round(cab.height) },
    rows,
    problems: rows.flat().filter((p) => p.clipped || p.offViewport || p.zeroSize),
  };
}, { vw: WIDTH, vh: HEIGHT, aisle: AISLE });

// Paint check — rect geometry alone missed an entire aisle rendering blank
// (2026-07-11 shared-canvas bug: wrappers measured fine, canvas drew nothing).
// Clip-screenshot each product slot; a slot showing only the smooth wood
// gradient compresses to a much smaller PNG than one with box art. Threshold
// calibrated against both (blank slot ~1-2KB, box art ~15KB+ at full size).
if (audit.rows) {
  for (const row of audit.rows) {
    for (const p of row) {
      if (p.zeroSize || p.offViewport || p.w < 8 || p.h < 8) continue;
      const clip = {
        x: Math.max(0, p.x), y: Math.max(0, p.y),
        width: Math.min(p.w, WIDTH - Math.max(0, p.x)),
        height: Math.min(p.h, HEIGHT - Math.max(0, p.y)),
      };
      const buf = await page.screenshot({ clip });
      p.paintBytes = buf.length;
      p.suspectBlank = buf.length < 3000;
    }
  }
  audit.problems = audit.rows.flat().filter((p) => p.clipped || p.offViewport || p.zeroSize || p.suspectBlank);
}
console.log(JSON.stringify(audit, null, 1));

if (CLICK) {
  const [ri, ii] = CLICK.split(',').map(Number);
  const unitIdx = AISLE_ORDER.indexOf(AISLE);
  const row = page.locator('.shelf-unit').nth(unitIdx).locator('.shelf-product-row').nth(ri);
  await row.locator('> *').nth(ii).click({ force: true });
  await page.waitForTimeout(3500); // zoom + modal entrance
  await page.screenshot({ path: `${OUT}/${LABEL}-focus.png` });
}

await browser.close();
