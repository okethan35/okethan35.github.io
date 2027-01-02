/**
 * Clicks through the store and checks how it behaves: npm run verify
 *
 * Needs the dev server on localhost:5173, without VITE_PERF_MATRIX_FORCE_3D, so that
 * both the live 3D and the no-3D paths are real. Runs in full Chromium on the GPU.
 *
 *   node scripts/verify-behavior.mjs [--out <dir for screenshots>] [--only <name>, or '!<name>' to skip] [--url <address>]
 */
import { chromium } from 'playwright';
import { AISLES, TECH_JARS, USED_IN_PRODUCTS } from '../src/data/aisles.js';

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : null;
};
const OUT = arg('out');
const ONLY = arg('only');
const BASE_URL = arg('url') ?? 'http://localhost:5173';
const TURN_MS = 1000; // a turn, and the settling after it
const CLOSE_MS = 1300;
const WALK_MS = 1400; // the longest walk between aisles, and a bit
const CENTER_X = 0.28; // where an opened product sits, as a fraction of the width

const browser = await chromium.launch({ channel: 'chromium' });

const PHONE = {
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
};

const FOCUSED = () => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent;
const loseContext = () => document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();

async function enterStore({ stills = false, size = { width: 1600, height: 900 }, block, reducedMotion, touch = false } = {}) {
  const page = await browser.newPage({ viewport: size, reducedMotion, ...(touch && PHONE) });
  if (block) await page.route(block, (route) => route.abort());
  page.setDefaultTimeout(6000);
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && page.problems.push(m.text()));
  await page.addInitScript((forceStills) => {
    window.draws = 0;
    for (const name of ['drawElements', 'drawArrays']) {
      const original = WebGL2RenderingContext.prototype[name];
      WebGL2RenderingContext.prototype[name] = function draw(...args) {
        window.draws += 1;
        return original.apply(this, args);
      };
    }
    if (forceStills) { // look like a laptop without graphics acceleration
      const original = WebGLRenderingContext.prototype.getParameter;
      WebGLRenderingContext.prototype.getParameter = function getParameter(key) {
        return key === 0x9246 ? 'SwiftShader' : original.call(this, key);
      };
    }
  }, stills);
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.locator('button').first().click();
  // The entrance animation is over once the store takes input.
  await page.waitForFunction(() => document.querySelector('.world-strip-shelf')?.closest('[tabindex="-1"]')?.inert === false, null, { timeout: 15000 });
  await page.waitForTimeout(300);

  const product = (title) => page.getByRole('button', { name: `View ${title}`, exact: true });
  const back = page.getByRole('button', { name: /Back to Shelf/ });
  return Object.assign(page, {
    product,
    back,
    canvases: () => page.locator('canvas').count(),
    isOpen: async () => (await back.count()) > 0,
    // The shelf image is back: loaded and visible.
    isOnShelf: (title) => product(title).evaluate((el) => {
      const slot = el.closest('.shelf-picture');
      return getComputedStyle(slot).opacity === '1' && slot.querySelector('img').naturalWidth > 0;
    }),
    isLive: () => page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      return Boolean(canvas) && getComputedStyle(canvas.closest('.absolute.inset-0')).opacity === '1';
    }),
    open: async (title, wait = 2000) => {
      await product(title).click();
      await page.waitForTimeout(wait);
    },
    aisle: async (name) => {
      await page.getByRole('button', { name: new RegExp(`Go to ${name}`, 'i') }).click();
      await page.waitForTimeout(WALK_MS);
    },
    // Wait until the opened product has come to rest, however slow this computer is.
    settle: () => page.evaluate(async () => {
      const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
      const start = performance.now();
      for (let before = -1; before !== window.draws && performance.now() - start < 12000;) {
        before = window.draws;
        await pause(300);
      }
    }),
    // A picture of the opened product only.
    look: () => {
      const { width, height } = page.viewportSize();
      return page.screenshot({ clip: { x: width * CENTER_X - 90, y: height / 2 - 130, width: 180, height: 260 } });
    },
    // True when two looks differ by more than rendering noise.
    differs: (a, b) => page.evaluate(async (sources) => {
      const [one, two] = await Promise.all(sources.map(async (source) => {
        const image = new Image();
        image.src = `data:image/png;base64,${source}`;
        await image.decode();
        const canvas = new OffscreenCanvas(image.width, image.height);
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height).data;
      }));
      const total = one.reduce((sum, value, i) => sum + Math.abs(value - two[i]), 0);
      return total / one.length > 2;
    }, [a.toString('base64'), b.toString('base64')]),
    drag: async (dx) => {
      const { width, height } = page.viewportSize();
      await page.mouse.move(width * CENTER_X, height / 2);
      await page.mouse.down();
      await page.mouse.move(width * CENTER_X + dx, height / 2, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(200);
    },
    shot: (name) => (OUT ? page.screenshot({ path: `${OUT}/${name}.png` }) : null),
  });
}

const phoneSetups = {};
const tests = {
  async 'open, turn, drag, close'(page, check) {
    check('no 3D canvases while browsing', await page.canvases(), 0);
    for (const title of ['ETHAN TRAN', 'GROCERY STORE PORTFOLIO', 'Dayger', 'Kaylin Tran']) {
      const id = title.split(' ')[0];
      await page.open(title);
      check(`${title}: live model`, await page.isLive(), true);
      check(`${title}: one canvas`, await page.canvases(), 1);
      const front = await page.look();
      await page.shot(`${id}-open`);
      await page.mouse.click(1600 * CENTER_X, 450);
      await page.waitForTimeout(TURN_MS);
      const rear = await page.look();
      await page.shot(`${id}-back`);
      check(`${title}: click shows the back`, await page.differs(front, rear), true);
      await page.drag(150);
      const side = await page.look();
      await page.shot(`${id}-dragged`);
      check(`${title}: drag turns it`, await page.differs(side, rear), true);
      await page.back.click();
      await page.waitForTimeout(CLOSE_MS);
      check(`${title}: closed`, [await page.isOpen(), await page.canvases()], [false, 0]);
      check(`${title}: back on the shelf`, await page.isOnShelf(title), true);
    }
  },

  async 'idle, turn button, context loss'(page, check) {
    await page.open('ETHAN TRAN', 2300);
    await page.settle();
    const before = await page.evaluate(() => window.draws);
    await page.waitForTimeout(1000);
    check('no drawing while still', (await page.evaluate(() => window.draws)) - before, 0);
    const turn = page.getByRole('button', { name: /Turn it around/ });
    await turn.hover(); // the product tilts toward the mouse, so compare from one spot
    await page.settle();
    const front = await page.look();
    await turn.click();
    await page.settle();
    check('button shows the back', await page.differs(front, await page.look()), true);
    await turn.click();
    await page.settle();
    check('second press returns to the front', await page.differs(front, await page.look()), false);
    check('no errors before losing 3D', page.problems, []);
    await page.evaluate(loseContext);
    await page.waitForTimeout(400);
    await page.shot('context-lost');
    check('falls back to stills if 3D dies', await page.canvases(), 0);
    page.problems = page.problems.filter((text) => !/context/i.test(text)); // logged by design
    await turn.click();
    await page.waitForTimeout(TURN_MS);
    await page.shot('context-lost-back');
    check('stills still turn', await page.locator('img[alt="ETHAN TRAN, back"]').count(), 1);
  },

  async 'click during the zoom'(page, check) {
    await page.open('ETHAN TRAN', 350);
    await page.mouse.click(620, 440);
    // A turn draws a new picture for many frames. A jump draws one or two.
    const framesDrawn = await page.evaluate(() => new Promise((resolve) => {
      const start = performance.now();
      let frames = 0;
      let drawn = window.draws;
      const tick = () => {
        if (window.draws !== drawn) frames += 1;
        drawn = window.draws;
        if (performance.now() - start < 2000) requestAnimationFrame(tick);
        else resolve(frames);
      };
      tick();
    }));
    check('the turn is visible, not a jump', framesDrawn > 4, true);
    const settled = await page.look();
    await page.waitForTimeout(300);
    check('ends on one steady side', settled.equals(await page.look()), true);
    await page.shot('early-click');
  },

  async 'products land where they stood'(page, check) {
    // The outline of each shelf still, against the opened product shrunk to its landing.
    const misses = await page.evaluate(async () => {
      const { AISLES } = await import('/src/data/aisles.js');
      const { getLanding, getShelfFrame, getStillUrl } = await import('/src/data/shelfFrames.js');
      const outline = async (url, width, height) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
        context.drawImage(image, 0, 0, width, height);
        const { data } = context.getImageData(0, 0, width, height);
        const box = [width, height, 0, 0];
        for (let i = 0; i < width * height; i += 1) {
          if (data[i * 4 + 3] < 128) continue;
          const [x, y] = [i % width, Math.floor(i / width)];
          box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y);
          box[2] = Math.max(box[2], x + 1); box[3] = Math.max(box[3], y + 1);
        }
        return box.map((edge, i) => edge - (i % 2 ? height : width) / 2); // from the center
      };
      const products = AISLES.flatMap((aisle) => aisle.products ?? []).filter((p) => p.modelPath);
      const checked = await Promise.all(products.map(async (product) => {
        const { width, height } = getShelfFrame(product);
        const { scaleX, scaleY, offsetY } = getLanding(product);
        const shelf = await outline(getStillUrl(product, 'shelf'), width, height);
        const card = await outline(getStillUrl(product, 'front'), 800, 1000);
        const off = Math.max(...card.map((edge, i) => Math.abs((i % 2 ? edge * scaleY + offsetY : edge * scaleX) - shelf[i])));
        return off > 2 ? `${product.title} by ${off.toFixed(1)}px` : null;
      }));
      return checked.filter(Boolean);
    });
    check('landing numbers match the pictures', misses, []);

    for (const title of ['Dayger', 'GROCERY STORE PORTFOLIO']) {
      const product = page.product(title);
      const watch = (action) => product.evaluate((el, name) => new Promise((resolve) => {
        const slot = el.closest('.shelf-picture');
        const seen = { solid: 1, start: null };
        const cardOf = () => document.querySelector('[data-product-handle]')?.parentElement.parentElement;
        (name === 'open' ? el : document.querySelector('[role=dialog] button')).click();
        const begin = performance.now();
        const frame = () => {
          const card = cardOf();
          const opacity = Math.max(Number(getComputedStyle(slot).opacity), card ? Number(getComputedStyle(card).opacity) : 0);
          seen.solid = Math.min(seen.solid, opacity);
          if (card && seen.start === null) seen.start = card.getBoundingClientRect().width / 800;
          // How far the shelf picture it wears is from the one on the shelf, and what shows
          const worn = card && [...card.querySelectorAll('img')].find((img) => img.src.includes('_shelf'));
          if (worn && Number(getComputedStyle(card).opacity) === 1) {
            const [one, two] = [worn, slot.querySelector('img')].map((img) => img.getBoundingClientRect());
            seen.offBy = Math.max(...['left', 'top', 'right', 'bottom'].map((side) => Math.abs(one[side] - two[side])));
            seen.isDressed = getComputedStyle(worn.closest('.absolute.inset-0')).opacity === '1';
          }
          if (performance.now() - begin < 1500) requestAnimationFrame(frame);
          else resolve(seen);
        };
        requestAnimationFrame(frame);
      }), action);
      const opening = await watch('open');
      check(`${title}: opens from its size on the shelf`, opening.start < 1, true);
      await page.waitForTimeout(1200);
      const closing = await watch('close');
      check(`${title}: closes`, await page.isOpen(), false);
      check(`${title}: looks like the shelf picture before it lands`, closing.isDressed, true);
      check(`${title}: lands within a pixel (${closing.offBy.toFixed(2)})`, closing.offBy < 1, true);
      check(`${title}: never disappears`, [opening.solid, closing.solid], [1, 1]);
    }
  },

  async 'products have weight'(page, check) {
    const [x, y] = [1600 * CENTER_X, 450];
    await page.open('Boardify', 2300);
    await page.settle();
    const rest = await page.look();
    await page.mouse.move(x + 500, y + 200);
    await page.settle();
    check('tilts toward the mouse', await page.differs(rest, await page.look()), true);

    const flick = async (dx) => {
      await page.mouse.move(x - dx / 2, y);
      await page.mouse.down();
      for (let i = 1; i <= 4; i += 1) await page.mouse.move(x - dx / 2 + (dx * i) / 4, y);
      await page.mouse.up();
    };
    await flick(160);
    const [early, late] = await page.evaluate(async () => {
      const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
      await pause(200);
      const first = window.draws;
      await pause(300);
      return [first, window.draws];
    });
    check('keeps turning after a flick', late > early, true);
    await page.settle();
    const draws = await page.evaluate(() => window.draws);
    await page.waitForTimeout(600);
    check('comes to rest and stops drawing', (await page.evaluate(() => window.draws)) - draws, 0);

    await flick(160);
    await page.waitForTimeout(100);
    await page.back.click(); // mid-spin
    await page.waitForTimeout(CLOSE_MS);
    check('closes in the middle of a spin', [await page.isOpen(), await page.isOnShelf('Boardify')], [false, true]);

    const stops = await page.evaluate(async () => {
      const { createHeft } = await import('/src/utils/heft.js');
      return [300, 900, -900, 2500, 9000].map((speed) => {
        const heft = createHeft();
        heft.place(0);
        const angle = heft.release(speed);
        let frames = 0;
        while (heft.step(1 / 60) && frames < 600) frames += 1;
        return angle % 180 === 0 && Math.abs(heft.pose().yaw - angle) < 20 && frames < 240;
      });
    });
    check('flicks stop on the front or back within 4 seconds', stops, [true, true, true, true, true]);
  },

  async 'a closer look'(page, check) {
    const printHeight = () => page.locator('[data-product-handle]').evaluate((el) => Math.round(el.getBoundingClientRect().height));
    const panel = page.getByRole('heading', { name: 'Dayger' });
    await page.open('Dayger', 2300);
    const normal = await printHeight();
    const handle = page.locator('[data-product-handle]');
    await handle.click();
    await page.settle();
    check('clicking the front turns it, no closer', await printHeight(), normal);
    await handle.click();
    await page.settle();
    const near = await printHeight();
    check('clicking the back brings it close', [near > normal * 1.3, await panel.isVisible()], [true, false]);
    await page.shot('close-look');
    await page.setViewportSize({ width: 1100, height: 700 });
    await page.waitForTimeout(200);
    check('still fits after resizing', await printHeight() < near * 0.8, true);
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);
    check('Escape steps back first', [await page.isOpen(), await printHeight(), await panel.isVisible()], [true, normal, true]);
    await page.getByRole('button', { name: /Look closer/ }).click();
    await page.waitForTimeout(900);
    await page.mouse.click(60, 860); // the dimmed store
    await page.waitForTimeout(900);
    check('so does clicking outside', [await page.isOpen(), await printHeight()], [true, normal]);
    await page.getByRole('button', { name: /Look closer/ }).click();
    await page.waitForTimeout(900);
    await page.back.click();
    await page.waitForTimeout(CLOSE_MS);
    check('goes straight back to the shelf', [await page.isOpen(), await page.isOnShelf('Dayger'), await page.canvases()], [false, true, 0]);
    await page.open('Dayger', 2300);
    check('opens at the normal size next time', [await printHeight(), await panel.isVisible()], [normal, true]);
  },

  async 'links and the Back button'(page, check) {
    const hash = () => page.evaluate(() => window.location.hash);
    const isAisle = (name) => page.locator('[aria-current="true"]').getAttribute('aria-label').then((label) => label.includes(name));
    check('the storefront keeps the plain address', await hash(), '');
    await page.open('Dayger');
    check('opening has a link', [await hash(), await page.title()], ['#dayger', 'Dayger | Ethan Tran']);
    await page.goBack();
    await page.waitForTimeout(CLOSE_MS);
    check('Back closes it', [await page.isOpen(), await hash(), await page.isOnShelf('Dayger')], [false, '', true]);
    await page.goForward();
    await page.waitForTimeout(2000);
    check('Forward opens it again', [await page.isOpen(), await hash()], [true, '#dayger']);
    await page.back.click();
    await page.waitForTimeout(CLOSE_MS);
    await page.aisle('EXPERIENCE');
    await page.open('HubIQ');
    check('each aisle and job too', await hash(), '#hubiq');
    await page.back.click();
    await page.waitForTimeout(CLOSE_MS);
    const cart = page.getByRole('button', { name: /in your cart/ });
    check('the cart fills up', await cart.textContent(), '2 in your cart · Check out');
    await cart.click();
    await page.waitForTimeout(WALK_MS);
    check('and leads to the checkout', [await hash(), await cart.count()], ['#checkout', 0]);
    await page.goBack();
    await page.waitForTimeout(WALK_MS);
    await page.open('HubIQ');
    await page.goBack();
    await page.waitForTimeout(CLOSE_MS);
    check('Back to its aisle', [await hash(), await page.isOpen(), await isAisle('EXPERIENCE')], ['#experience', false, true]);
    await page.goBack();
    await page.waitForTimeout(WALK_MS);
    check('Back walks back', [await hash(), await isAisle('FEATURED')], ['', true]);
    await page.goto('about:blank');
    await page.goto(`${BASE_URL}/#sous-chef`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3500);
    check('a link opens its product', [await page.isOpen(), await page.getByRole('heading', { name: 'SOUS CHEF' }).isVisible()], [true, true]);
    await page.back.click();
    await page.waitForTimeout(CLOSE_MS);
    check('and closes to its shelf', [await hash(), await page.isOnShelf('SOUS CHEF'), await isAisle('EXPERIENCE')], ['#experience', true, true]);
  },

  async 'closing at awkward times'(page, check) {
    for (const wait of [80, 250, 450, 700, 950]) {
      await page.open('Boardify', wait);
      await page.back.click();
      await page.back.click({ timeout: 100 }).catch(() => {}); // impatient second click
      await page.waitForTimeout(CLOSE_MS);
      check(`closes ${wait} ms after opening`, [await page.isOpen(), await page.canvases()], [false, 0]);
    }
    await page.shot('after-early-closes');
    await page.open('ETHAN TRAN');
    for (let i = 0; i < 5; i += 1) await page.mouse.click(1600 * CENTER_X, 450);
    await page.waitForTimeout(TURN_MS);
    await page.mouse.click(60, 860); // empty floor
    await page.waitForTimeout(CLOSE_MS);
    check('clicking outside closes', await page.isOpen(), false);
  },

  async 'keyboard'(page, check) {
    await page.product('ETHAN TRAN').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1800);
    check('Enter opens', await page.isOpen(), true);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(CLOSE_MS);
    check('Escape closes', await page.isOpen(), false);
    const focused = () => page.evaluate(FOCUSED);
    check('focus returns to the product', await focused(), 'View ETHAN TRAN');
    const seen = [];
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press('Tab');
      seen.push(await focused());
    }
    check('Tab skips hidden aisles', seen.includes('View HubIQ'), false);
    await page.product('ETHAN TRAN').focus();
    for (let i = 0; i < 12; i += 1) await page.keyboard.down('Enter'); // held down
    await page.keyboard.up('Enter');
    await page.waitForTimeout(1500);
    check('holding Enter opens and stays open', await page.isOpen(), true);
  },

  async 'resizing while open'(page, check) {
    await page.open('Kaylin Tran');
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(500);
    await page.shot('resized-open');
    const front = await page.look();
    await page.mouse.click(1280 * CENTER_X, 360);
    await page.waitForTimeout(TURN_MS);
    check('product stays in place and turns', await page.differs(front, await page.look()), true);
    await page.back.click();
    await page.waitForTimeout(CLOSE_MS);
    await page.shot('resized-closed');
    check('closes', await page.isOpen(), false);
  },

  async 'aisles and spice rack'(page, check) {
    for (const name of ['experience', 'ingredients', 'checkout', 'featured']) {
      await page.getByRole('button', { name: new RegExp(`Go to ${name}`, 'i') }).click();
      await page.waitForTimeout(90);
    }
    await page.waitForTimeout(WALK_MS);
    await page.aisle('experience');
    await page.open('HubIQ');
    check('product in another aisle is live', await page.isLive(), true);
    await page.back.click();
    await page.waitForTimeout(CLOSE_MS);
    await page.aisle('ingredients');
    await page.getByRole('button', { name: /^View .*spice/i }).first().click();
    await page.waitForTimeout(2200);
    await page.shot('rack');
    check('spice rack opens in 3D', await page.canvases(), 1);
    await jar(page, 'Python').click();
    await page.waitForTimeout(900);
    await page.shot('rack-jar');
    check('a jar shows details', await page.getByText('Used In').count(), 1);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    check('Escape closes the details first', [await page.getByText('Used In').count(), await page.isOpen()], [0, true]);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
    check('then the rack', await page.isOpen(), false);
  },

  async 'without 3D'(page, check) {
    await page.open('ETHAN TRAN', 1800);
    const front = await page.look();
    await page.shot('stills-open');
    // Half way through a turn the card is narrower than it is face on.
    const flips = () => page.evaluate(() => new Promise((resolve) => {
      const card = document.querySelector('img[alt$=", front"], img[alt$=", back"]');
      const fullWidth = card.getBoundingClientRect().width;
      let narrowest = fullWidth;
      const start = performance.now();
      const tick = () => {
        narrowest = Math.min(narrowest, card.getBoundingClientRect().width);
        if (performance.now() - start < 900) requestAnimationFrame(tick);
        else resolve(narrowest < fullWidth * 0.7);
      };
      [...document.querySelectorAll('button')].find((b) => /Turn it around/.test(b.textContent)).click();
      tick();
    }));
    check('flips over like a card', [await flips(), await page.locator('img[alt$=", back"]').count()], [true, 1]);
    check('and back again', [await flips(), await page.locator('img[alt$=", front"]').count()], [true, 1]);
    await page.mouse.click(1600 * CENTER_X, 450);
    await page.waitForTimeout(TURN_MS);
    const rear = await page.look();
    check('click shows the back', await page.differs(front, rear), true);
    await page.drag(120);
    await page.waitForTimeout(TURN_MS);
    check('drag flips to the front', await page.differs(front, await page.look()), false);
    await page.back.click();
    await page.waitForTimeout(CLOSE_MS);
    await page.aisle('ingredients');
    await page.getByRole('button', { name: /^View .*spice/i }).first().click();
    await page.waitForTimeout(700);
    await page.shot('stills-rack');
    await page.getByRole('button', { name: 'Python' }).click();
    await page.waitForTimeout(700);
    await page.shot('stills-rack-jar');
    check('a jar shows details', await page.getByText('Used In').count(), 1);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    check('Escape closes the rack', await page.isOpen(), false);
    const three = await page.evaluate(() => performance.getEntriesByType('resource').filter((r) => /three|\.glb/.test(r.name)).length);
    check('never downloads 3D code or models', three, 0);
  },
};

const { spices } = AISLES.flatMap((aisle) => aisle.products ?? []).find((p) => p.kind === 'spice-rack');

const jar = (page, name) => page.getByRole('button', { name, exact: true });

const openRack = async (page) => {
  await page.aisle('ingredients');
  await page.product('SPICE RACK').click();
  await page.locator('.rack-hint').waitFor(); // unfolded, so its jars can be picked
};
const panelTitle = (page) => page.locator('[role=dialog] [role=dialog]').getAttribute('aria-label', { timeout: 1500 }).catch(() => null);

Object.assign(tests, {
  async 'every jar opens its own details'(page, check) {
    await openRack(page);
    for (const spice of spices) {
      await jar(page, spice.name).click();
      check(spice.name, await panelTitle(page), spice.name);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(120);
    }
    await page.shot('rack-all');
  },

  async 'jars lead to projects'(page, check) {
    const products = AISLES.flatMap((aisle) => aisle.products ?? []);
    const named = new Set(spices.flatMap((spice) => spice.usedIn));
    for (const [place, id] of Object.entries(USED_IN_PRODUCTS)) check(`${place}: on a jar and on a shelf`, [named.has(place), products.some((p) => p.id === id && !p.decorative)], [true, true]);
    const openTitle = () => page.locator('[role=dialog][aria-modal]').getAttribute('aria-label', { timeout: 1500 }).catch(() => null);
    const visit = async (jarName, place, title) => {
      await openRack(page);
      await jar(page, jarName).click();
      await page.getByRole('button', { name: `Go to ${place}` }).click();
      await page.locator(`[role=dialog][aria-label="${title}"]`).waitFor({ state: 'attached', timeout: 12000 });
      await page.waitForTimeout(1200);
    };
    await visit('React', 'Dayger', 'Dayger');
    check('opens the project', [await openTitle(), await page.evaluate(() => window.location.hash)], ['Dayger', '#dayger']);
    await page.shot('jar-to-project');
    await page.back.click();
    await page.waitForTimeout(CLOSE_MS);
    check('which closes onto its own shelf', [await page.isOpen(), await page.isOnShelf('Dayger')], [false, true]);
    await visit('Python', 'Bionics Lab', 'UCLA BIONICS LAB');
    check('and the other aisle', await openTitle(), 'UCLA BIONICS LAB');
    await page.goBack();
    await page.waitForTimeout(CLOSE_MS);
    await page.goBack();
    await page.waitForTimeout(2500);
    check('Back walks back to the rack', await page.evaluate(() => window.location.hash), '#ingredients');
    await openRack(page);
    await jar(page, 'Git').click();
    check('names without a product are not buttons', await page.getByRole('button', { name: /^Go to (?!.* aisle)/ }).count(), 0);
  },

  async 'projects lead back to jars'(page, check) {
    const products = AISLES.flatMap((aisle) => aisle.products ?? []);
    const techs = new Set(products.flatMap((p) => p.tech ?? []));
    for (const [tech, id] of Object.entries(TECH_JARS)) check(`${tech}: on a product and in the rack`, [techs.has(tech), spices.some((s) => s.id === id)], [true, true]);
    await page.open('Dayger');
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Go to React', exact: true }).click();
    const panel = page.locator('[role=dialog] [role=dialog][aria-label="React"]');
    await panel.waitFor({ timeout: 12000 });
    check('the jar is out', [await panelTitle(page), await page.evaluate(() => window.location.hash)], ['React', '#spice-rack']);
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Go to Boardify' }).click();
    await page.locator('[role=dialog][aria-label="Boardify"]').waitFor({ state: 'attached', timeout: 12000 });
    await page.waitForTimeout(1200);
    await page.back.click();
    await page.waitForTimeout(CLOSE_MS);
    await openRack(page);
    await page.waitForTimeout(600);
    check('opened by hand, every jar stays in', await panelTitle(page), null);
  },

  async 'pushing the cart'(page, check) {
    const aisle = () => page.locator('.nav-item[aria-current]').getAttribute('aria-label');
    const { width, height } = page.viewportSize();
    const cart = await page.locator('.cart-body').boundingBox();
    const y = height * 0.55;
    const push = async (from, to, { at = y } = {}) => {
      const steps = 8;
      await page.mouse.move(from, at);
      await page.mouse.down();
      for (let i = 1; i <= steps; i++) await page.mouse.move(from + ((to - from) * i) / steps, at);
      await page.waitForTimeout(200);
      await page.mouse.up();
      await page.waitForTimeout(WALK_MS);
    };
    // Sent from inside the page: a busy computer puts up to 200ms between Playwright's events
    const flick = (from, to) => page.evaluate(([x0, x1, clientY]) => {
      const send = (type, clientX, buttons) => document.elementFromPoint(x0, clientY)
        .dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'mouse', clientX, clientY, buttons }));
      send('pointerdown', x0, 1);
      for (let i = 1; i <= 4; i++) send('pointermove', x0 + ((x1 - x0) * i) / 4, 1);
      send('pointerup', x1, 0);
    }, [from, to, y]);
    await push(width * 0.8, width * 0.75);
    check('a small push rolls back', [await aisle(), await page.isOpen()], ['Go to FEATURED aisle', false]);
    const atEdge = () => page.evaluate((y0) => Boolean(document.elementFromPoint(4, y0).closest('.aisle-end-start')), y);
    check('no end wall in view yet', await atEdge(), false);
    await page.mouse.move(width * 0.75, y);
    await page.mouse.down();
    await page.mouse.move(width - 5, y, { steps: 6 });
    await page.waitForTimeout(200);
    check('pulled past the start, a wall ends the store', await atEdge(), true);
    await page.mouse.up();
    await page.waitForTimeout(WALK_MS);
    check('nothing before the first aisle', await aisle(), 'Go to FEATURED aisle');
    const [middle, at] = [cart.x + cart.width / 2, cart.y + cart.height * 0.6];
    check('it says what it is for', await page.locator('.cart-label').textContent(), 'Push the cart to walk, or click a product');
    await push(middle, middle + 200, { at });
    check('pushing the cart right walks right', await aisle(), 'Go to EXPERIENCE aisle');
    check('it rolls back to its place', Math.abs((await page.locator('.cart-body').boundingBox()).x - cart.x) < 2, true);
    await push(middle, middle - 200, { at });
    check('and left walks left', await aisle(), 'Go to FEATURED aisle');
    await page.aisle('EXPERIENCE');
    await flick(width * 0.75, width * 0.6); // between products, which would come along
    await page.waitForTimeout(WALK_MS);
    check('a flick too', await aisle(), 'Go to INGREDIENTS aisle');
    await flick(width * 0.6, width * 0.75);
    await page.waitForTimeout(150);
    await push(width * 0.6, width * 0.62); // catches it on the way
    const offCenter = await page.evaluate(() => Math.abs(document.querySelector('.world-aisle-cell:not([inert])').getBoundingClientRect().left));
    check('caught halfway, it still arrives', offCenter < 1, true);
    await page.aisle('FEATURED');
    await page.mouse.move(width * 0.6, y);
    // A trackpad: a quick swipe, and the long tail it goes on with by itself
    const swipe = (size, axis = 'deltaX') => page.evaluate(async ([top, name]) => {
      for (let i = 0; i < 45; i++) {
        const value = top * (i < 5 ? (i + 1) / 5 : 0.9 ** (i - 4));
        document.querySelector('.world-strip-viewport').dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, [name]: value }));
        await new Promise((resolve) => { setTimeout(resolve, 16); });
      }
    }, [size, axis]);
    await swipe(60);
    await page.waitForTimeout(WALK_MS);
    check('a trackpad swipe walks one aisle', await aisle(), 'Go to EXPERIENCE aisle');
    await swipe(60);
    await swipe(60); // before the first one has run out
    await page.waitForTimeout(WALK_MS);
    check('two walk two', await aisle(), 'Go to CHECKOUT aisle');
    await swipe(-60, 'deltaY');
    await page.waitForTimeout(WALK_MS);
    check('scrolling up walks back', await aisle(), 'Go to INGREDIENTS aisle');
    await page.mouse.wheel(0, -100);
    await page.waitForTimeout(WALK_MS);
    check('so does one notch of a mouse wheel', await aisle(), 'Go to EXPERIENCE aisle');
    await page.open('HubIQ');
    check('and a click still opens', await page.isOpen(), true);
    await push(width * 0.9, width * 0.4, { at: height - 20 });
    check('the store stays put behind an open product', await aisle(), 'Go to EXPERIENCE aisle');
  },

  async 'throwing products in the cart'(page, check) {
    /** Carries a product somewhere with the mouse, and lets go once it hangs still. */
    const drop = async (title, x, y) => {
      const box = await page.product(title).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(x, y, { steps: 6 });
      await page.waitForTimeout(250);
      const isOff = !(await page.isOnShelf(title));
      await page.mouse.up();
      return isOff;
    };
    const label = (on) => on.locator('.cart-label').textContent();
    const after = async (title) => [await page.locator('.tossed').count(), await page.isOnShelf(title), await page.isOpen()];
    const cart = await page.locator('.cart-body').boundingBox();

    check('it leaves the shelf', await drop('Dayger', cart.x + cart.width / 2, cart.y - 120), true);
    await page.waitForTimeout(1800);
    check('lands in the cart', await label(page), '1 in your cart · Check out');
    check('and is restocked', await after('Dayger'), [0, true, false]);

    await drop('Boardify', 1450, 300);
    await page.waitForTimeout(3200);
    check('a miss goes back', [await label(page), ...await after('Boardify')], ['1 in your cart · Check out', 0, true, false]);

    await drop('Boardify', 1450, 300);
    await page.aisle('EXPERIENCE'); // while it falls
    await page.waitForTimeout(2000);
    await page.aisle('FEATURED');
    check('even from another aisle', await after('Boardify'), [0, true, false]);
    await page.open('Boardify');
    check('a click still opens it', await page.isOpen(), true);
    await page.back.click();
    await page.waitForTimeout(CLOSE_MS);
    await page.getByRole('button', { name: /in your cart/ }).click();
    await page.waitForTimeout(WALK_MS + 1500);
    check('they are on the belt', await page.locator('.belt-item').evaluateAll((items) => items.map((item) => item.getAttribute('aria-label')).sort()), ['Scan Boardify', 'Scan Dayger']);

    const phone = await enterStore({ size: { width: 390, height: 664 }, touch: true });
    const touch = await phone.context().newCDPSession(phone);
    const finger = async (title, dx, dy) => {
      const box = await phone.product(title).boundingBox();
      const point = (part) => [{ x: box.x + box.width / 2 + dx * part, y: box.y + box.height / 2 + dy * part }];
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(0) });
      for (const part of [0.1, 0.25, 0.5, 0.75, 1]) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(part) });
      await phone.waitForTimeout(250);
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await phone.waitForTimeout(1800);
    };
    await finger('Dayger', 60, 110);
    check('phone: dragging down takes it', await phone.locator('.cart-load img').count(), 1);
    await finger('Tunnl Vision', -220, 10);
    check('phone: dragging sideways walks', [await phone.locator('.cart-load img').count(), await phone.locator('.nav-item[aria-current]').getAttribute('aria-label')], [1, 'Go to EXPERIENCE aisle']);
    check('phone: no page errors', phone.problems, []);
    await phone.close();
  },

  async 'reading glasses'(page, check) {
    await page.evaluate(() => { // a voice that says every word at once
      const said = [];
      Object.defineProperty(window, 'speechSynthesis', { value: { said, cancel() {}, speak: (speech) => { said.push(speech); } } });
    });
    const glasses = page.getByRole('button', { name: 'Reading glasses' });
    await glasses.click();
    check('says what they do', await page.getByText('Dyslexic mode on.').count(), 1);
    await page.open('Tunnl Vision');
    await page.waitForTimeout(1200);
    check('an easier font', await page.locator('.panel p').evaluate((el) => getComputedStyle(el).fontFamily.split(',')[0]), 'OpenDyslexic');
    await page.getByRole('button', { name: 'Read it to me' }).click();
    const word = await page.evaluate(async () => {
      const { said } = window.speechSynthesis;
      said[1].onboundary({ name: 'word', charIndex: 5 });
      await new Promise((resolve) => { setTimeout(resolve, 100); });
      return [said[0].text, document.querySelector('.word-now')?.textContent];
    });
    check('reads the title, then marks each word', word, ['Tunnl Vision', 'pages']);
    await page.shot('glasses');
    await page.evaluate(() => window.speechSynthesis.said.at(-1).onend());
    check('stops at the end', [await page.locator('.word-now').count(), await page.getByRole('button', { name: 'Read it to me' }).count()], [0, 1]);
    await glasses.click();
    check('off again', [await page.getByRole('button', { name: 'Read it to me' }).count(), await page.getByText('Dyslexic mode off').count()], [0, 1]);
  },

  async 'phone panels say there is more'(_, check) {
    const page = await enterStore({ size: { width: 390, height: 664 }, touch: true });
    await page.product('Tunnl Vision').click();
    const more = page.getByRole('button', { name: /^More/ });
    await more.click();
    await page.waitForTimeout(900);
    if (await more.count()) await more.click(); // two at most
    await page.waitForTimeout(900);
    check('until the end is in view', [await more.count(), await page.getByText('Google Text-to-Speech').isVisible()], [0, true]);
    check('no page errors', page.problems, []);
    await page.close();
  },

  async 'holding a jar'(page, check) {
    await openRack(page);
    const isPhotoShown = () => page.product('SPICE RACK').evaluate((el) => getComputedStyle(el.querySelector('.shelf-picture')).opacity);
    check('the rack left its shelf', await isPhotoShown(), '0');
    await jar(page, 'React').click();
    await page.waitForTimeout(1500);
    const handle = page.locator('[data-jar-handle]');
    const look = async () => (await handle.screenshot()).toString('base64');
    const front = await look();
    await page.getByRole('button', { name: /Turn it around/ }).click();
    await page.waitForTimeout(1500);
    check('it turns around', await look() !== front, true);
    const { x, y, width, height } = await handle.boundingBox();
    const back = await look();
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width / 2 + 90, y + height / 2, { steps: 5 });
    check('dragging turns it', await look() !== back, true);
    await page.mouse.up();
    await page.getByRole('button', { name: 'Next jar' }).click();
    check('on to the next jar', await panelTitle(page), 'Tailwind');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    check('arrow keys go back', await panelTitle(page), 'HTML / CSS');
    await page.mouse.click(20, 450);
    await page.waitForTimeout(700);
    check('a click beside it puts it back', [await panelTitle(page), await page.isOpen()], [null, true]);
    await jar(page, 'Git').click();
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: /Back to Rack/ }).click();
    await page.waitForTimeout(700);
    check('Back puts the jar back first', [await panelTitle(page), await page.isOpen()], [null, true]);
    await page.back.click();
    await page.waitForTimeout(CLOSE_MS + 300);
    check('Back to Shelf puts everything away', [await page.isOpen(), await page.canvases(), await isPhotoShown()], [false, 0, '1']);
  },

  async 'spice rack by keyboard, then losing 3D'(page, check) {
    await openRack(page);
    await page.keyboard.press('Tab');
    check('Tab reaches the first jar', await page.evaluate(FOCUSED), 'Python');
    await page.waitForTimeout(500);
    await page.shot('rack-keyboard');
    await page.keyboard.press('Enter');
    check('Enter opens it', await panelTitle(page), 'Python');
    check('focus moves into the details', await page.evaluate(FOCUSED), 'Python');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    check('focus returns to the jar', await page.evaluate(() => document.activeElement.tagName), 'BUTTON');
    check('no errors before losing 3D', page.problems, []);
    await page.evaluate(loseContext);
    await page.waitForTimeout(500);
    page.problems = page.problems.filter((text) => !/context/i.test(text)); // logged by design
    check('shows the flat rack', [await page.canvases(), await page.locator('button:not(.belt-item):has(img)').count()], [0, 15]);
  },

  async 'closing mid-drag'(page, check) {
    await page.open('ETHAN TRAN');
    await page.mouse.move(1600 * CENTER_X, 450);
    await page.mouse.down();
    await page.mouse.move(1600 * CENTER_X + 180, 450, { steps: 6 });
    await page.keyboard.press('Escape');
    await page.mouse.move(1600 * CENTER_X + 260, 450, { steps: 6 });
    await page.waitForTimeout(500);
    await page.shot('drag-close');
    await page.mouse.up();
    await page.waitForTimeout(CLOSE_MS);
    check('closes', [await page.isOpen(), await page.isOnShelf('ETHAN TRAN')], [false, true]);
  },

  async 'changing aisle and clicking at once'(page, check) {
    await page.evaluate(() => {
      document.querySelector('[aria-label="Go to EXPERIENCE aisle"]').click();
      document.querySelector('[aria-label="View ETHAN TRAN"]').click();
    });
    await page.waitForTimeout(900);
    check('the old aisle\'s product stays shut', await page.isOpen(), false);
    await page.waitForTimeout(WALK_MS);
    await page.evaluate(() => {
      document.querySelector('[aria-label="Go to INGREDIENTS aisle"]').click();
      requestAnimationFrame(() => document.querySelector('[aria-label="Next aisle: CHECKOUT"]').previousElementSibling.click()); // and straight back
    });
    await page.waitForTimeout(100);
    await page.evaluate(() => document.querySelector('[aria-label="View HubIQ"]').click());
    await page.waitForTimeout(WALK_MS + 900);
    check('a product clicked on the way opens on arrival', await page.isOpen(), true);
    const card = await page.evaluate(() => {
      const box = document.querySelector('[data-product-handle]').parentElement.getBoundingClientRect();
      return Math.abs((box.left + box.width / 2) / innerWidth - 0.28) < 0.03;
    });
    check('and lands in its place', card, true);
  },

  async 'walking to the checkout'(page, check) {
    const current = () => page.evaluate(() => document.querySelector('.nav-active').getAttribute('aria-label'));
    const press = async (key) => {
      await page.keyboard.press(key);
      await page.waitForTimeout(WALK_MS);
    };
    await press('ArrowLeft');
    check('nothing left of the first aisle', await current(), 'Go to FEATURED aisle');
    await press('ArrowRight');
    check('arrow key walks on', await current(), 'Go to EXPERIENCE aisle');
    await page.getByRole('button', { name: 'Next aisle: INGREDIENTS' }).click();
    await page.waitForTimeout(WALK_MS);
    check('corner sign walks on', await current(), 'Go to INGREDIENTS aisle');
    await press('ArrowRight');
    await page.waitForTimeout(2600);
    check('nothing opened yet, so no items', await page.locator('.receipt-items li').count(), 0);
    check('links', await page.locator('.receipt a, .magazine').evaluateAll((links) => links.every((a) => /^(mailto:|https:)/.test(a.getAttribute('href')))), true);

    await page.aisle('featured');
    for (const title of ['Boardify', 'Dayger', 'Boardify']) {
      await page.open(title, 900);
      await press('ArrowRight');
      check(`${title}: arrow keys wait while open`, await current(), 'Go to FEATURED aisle');
      await page.back.click();
      await page.waitForTimeout(CLOSE_MS);
    }
    await page.aisle('checkout');
    const onBelt = () => page.locator('.belt-item').evaluateAll((items) => items.map((item) => item.getAttribute('aria-label')));
    check('opened products are on the belt once', await onBelt(), ['Scan Dayger', 'Scan Boardify']);
  },

  async 'scanning groceries'(page, check) {
    await page.aisle('checkout');
    const middleOf = async (selector) => {
      const { x, y, width, height } = await page.locator(selector).last().boundingBox();
      return [x + width / 2, y + height / 2];
    };
    const receipt = () => page.locator('.receipt-items li span:first-child').allTextContents();
    const left = () => page.locator('.belt-item').count();
    const all = await left();
    const drag = async (x, y) => {
      await page.mouse.move(...await middleOf('.belt-item'));
      await page.mouse.down();
      await page.mouse.move(x, y, { steps: 6 });
      await page.waitForTimeout(100);
    };
    const [x, y] = await middleOf('.scanner');

    await drag(x - 400, y - 60);
    await page.mouse.up();
    await page.waitForTimeout(700);
    check('dropped somewhere else, it goes back on the belt', [await left(), await receipt()], [all, []]);
    check('dragging groceries does not walk', await page.evaluate(() => window.location.hash), '#checkout');

    await drag(x, y);
    check('over the scanner, it prints', await receipt(), ['Jasmine Rice']);
    await page.mouse.move(x - 200, y);
    await page.mouse.move(x, y, { steps: 3 });
    check('only once', await receipt(), ['Jasmine Rice']);
    await page.mouse.up();
    await page.waitForTimeout(1400);
    check('then it goes in the bag', [await left(), await page.locator('.paper-bag img').count()], [all - 1, 1]);

    await page.locator('.belt-item').last().click();
    await page.waitForTimeout(1900);
    check('a click scans too', await receipt(), ['Jasmine Rice', 'Honey']);
    check('not paid yet', await page.locator('.receipt-stamp').count(), 0);
    await page.locator('.belt-item').last().focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1900);
    check('the keyboard moves to the next one', await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Scan Instant Noodles');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1900);
    check('everything scanned is paid', [await left(), await page.locator('.receipt-stamp').count(), await page.locator('.register-screen').textContent()], [0, 1, 'Paid']);
  },

  async 'sounds'(page, check) {
    await page.evaluate(() => {
      window.started = 0;
      for (const Source of [OscillatorNode, AudioBufferSourceNode]) {
        const original = Source.prototype.start;
        Source.prototype.start = function start(...args) {
          window.started += 1;
          return original.apply(this, args);
        };
      }
    });
    const heard = async (action, wait = 1300) => {
      await page.evaluate(() => { window.started = 0; });
      await action();
      await page.waitForTimeout(wait);
      return page.evaluate(() => window.started > 0);
    };
    const back = () => page.back.click();
    const mute = page.getByRole('button', { name: 'Sound', exact: true });
    check('picking up', await heard(() => page.open('Boardify')), true);
    check('turning', await heard(() => page.getByRole('button', { name: /Turn it around/ }).click()), true);
    check('putting back', await heard(back), true);
    check('walking', await heard(() => page.keyboard.press('ArrowRight'), WALK_MS), true);
    check('nothing plays by itself', await heard(() => {}), false);
    await mute.click();
    check('muted: walking', await heard(() => page.keyboard.press('ArrowLeft'), WALK_MS), false);
    check('muted: picking up', await heard(() => page.open('Boardify')), false);
    check('muted: putting back', await heard(back), false);
    await page.reload();
    await mute.waitFor();
    check('still muted next visit', await mute.getAttribute('aria-pressed'), 'false');
    await mute.click();
    check('sound comes back', await mute.getAttribute('aria-pressed'), 'true');
  },

  async 'tote layout in any window'(page, check) {
    for (const [width, height] of [[800, 600], [900, 1100], [1000, 700], [1200, 800], [1280, 600], [1280, 720], [1440, 900], [1920, 1080], [2560, 1440]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(400);
      const problems = await page.product('GROCERY STORE PORTFOLIO').evaluate((hit) => {
        const box = (el) => el.getBoundingClientRect();
        const slot = hit.parentElement.parentElement;
        const [tote, cabinet] = [box(hit), box(slot.closest('.shelf-cabinet'))];
        const nailEl = document.querySelector('.shelf-nail'); // none where it stands in a row, at half size
        const nail = nailEl && box(nailEl);
        const plank = box(slot.closest('.shelf-cabinet').querySelector('.shelf-plank'));
        const products = [...document.querySelectorAll('.shelf-product-row [aria-label^="View "]')].slice(0, 5).map(box);
        const scale = box(slot).width / 380;
        const boxScale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--shelf-item-scale'));
        return Object.entries({
          'cut off by the window': tote.left < 0,
          'past the bottom of the shelf': tote.bottom > cabinet.bottom,
          'nail is not in the top shelf': nail && (nail.top < plank.top - 1 || nail.bottom > plank.bottom + 1 || nail.left < cabinet.left),
          'covers a product': products.some((p) => p.left < tote.right && p.right > tote.left && p.top < tote.bottom && p.bottom > tote.top),
          'not in scale with the boxes': Math.abs(scale - boxScale * (nail ? 1 : 0.5)) > 0.01,
        }).filter(([, bad]) => bad).map(([name]) => name);
      });
      check(`${width}x${height}`, problems, []);
    }
  },

  async 'models that fail to download'(page, check) {
    await page.open('ETHAN TRAN', 2600);
    check('stills take over', [await page.isLive(), await page.locator('img[alt="ETHAN TRAN, front"]').count()], [false, 1]);
    await page.back.click();
    await page.waitForTimeout(CLOSE_MS);
    await page.unroute('**/*.glb');
    page.problems.length = 0; // the blocked downloads log errors by design
    await page.open('ETHAN TRAN', 2600);
    check('3D returns once the network does', await page.isLive(), true);
  },

  async 'reduced motion'(page, check) {
    await page.product('ETHAN TRAN').click();
    const left = () => page.locator('[data-product-handle]').evaluate((el) => Math.round(el.getBoundingClientRect().left));
    const first = await left();
    await page.waitForTimeout(400);
    check('opens in place, without a zoom', await left(), first);
    await page.back.click();
    await page.waitForTimeout(500);
    check('closes', await page.isOpen(), false);
  },
});

// Every window size: products take clicks where they are drawn, and nothing overlaps.
for (const [width, height] of [[960, 1080], [1024, 768], [1152, 864], [1280, 720], [1366, 768], [1440, 700], [1920, 1080]]) {
  tests[`layout at ${width}x${height}`] = async (page, check) => {
    const blocked = await page.evaluate(() => [...document.querySelectorAll('.world-aisle-cell:not([inert]) [role=button]')].filter((el) => {
      const { left, top, width: w, height: h } = el.getBoundingClientRect();
      return [[0.5, 0.2], [0.5, 0.5], [0.5, 0.9], [0.25, 0.6], [0.75, 0.6]].some(([x, y]) => document.elementFromPoint(left + w * x, top + h * y) !== el);
    }).map((el) => el.ariaLabel));
    check('every product takes clicks all over', blocked, []);
    await page.shot(`${width}x${height}-shelf`);
    for (const title of ['ETHAN TRAN', 'GROCERY STORE PORTFOLIO']) {
      await page.open(title, 1700);
      await page.shot(`${width}x${height}-${title.split(' ')[0]}`);
      const overlaps = await page.evaluate(([w, h]) => {
        const card = document.querySelector('[data-product-handle]').parentElement.getBoundingClientRect();
        const scale = card.width / 800;
        const [x, y] = [card.left + card.width / 2, card.top + card.height / 2];
        const panel = document.querySelector('h2').closest('.max-h-\\[80vh\\]').getBoundingClientRect();
        const turn = [...document.querySelectorAll('button')].find((b) => /Turn/.test(b.textContent)).getBoundingClientRect();
        const [halfW, halfH] = [(w * scale) / 2, (h * scale) / 2];
        return { left: x - halfW < 0, top: y - halfH < 0, panel: x + halfW > panel.left, turn: y + halfH > turn.top, offscreen: panel.right > innerWidth };
      }, title === 'ETHAN TRAN' ? [166, 244] : [263, 380]);
      check(`${title}: fits`, Object.keys(overlaps).filter((k) => overlaps[k]), []);
      const close = await page.getByRole('button', { name: 'Close', exact: true }).boundingBox();
      check(`${title}: Close is on screen`, close.y + close.height < height, true);
      await page.back.click();
      await page.waitForTimeout(CLOSE_MS);
    }
  };
}

for (const [width, height] of [[1000, 700], [1280, 720], [1600, 900], [1920, 1080]]) {
  tests[`checkout layout ${width}x${height}`] = async (page, check) => {
    // The tallest receipt: more than fits, so the last line is a count
    for (const title of ['ETHAN TRAN', 'Boardify', 'Dayger', 'Tunnl Vision', 'Kaylin Tran']) {
      await page.product(title).evaluate((el) => el.click());
      await page.waitForTimeout(700);
      await page.back.click();
      await page.waitForTimeout(CLOSE_MS);
    }
    await page.aisle('checkout');
    await page.waitForTimeout(3000);
    const problems = await page.evaluate(() => {
      const box = (selector) => document.querySelector(selector).getBoundingClientRect();
      const [nav, receipt, rack, belt] = ['.nav-sign', '.receipt', '.rack', '.belt'].map(box);
      const items = [...document.querySelectorAll('.belt-item')].map((el) => el.getBoundingClientRect());
      const hits = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      return Object.entries({
        'receipt under the sign': hits(nav, receipt),
        'rack under the sign': hits(nav, rack),
        'receipt over the rack': hits(receipt, rack),
        'off the window': rack.left < 0 || receipt.right > innerWidth || receipt.top < 0,
        'item off the belt': items.some((i) => i.left < belt.left || i.right > belt.right),
      }).filter(([, bad]) => bad).map(([name]) => name);
    });
    check('everything fits', problems, []);
    await page.shot(`checkout-${width}`);
  };
}

// Phones held upright and sideways, as tall as they are with the browser's toolbars, and a tablet
const PHONE_SIZES = [[360, 560], [390, 664], [430, 740], [667, 331], [750, 342], [820, 1106]];
for (const [width, height] of PHONE_SIZES) {
  tests[`phone ${width}x${height}`] = async (page, check) => {
    const isPhone = Math.min(width, height) < 640;
    const current = () => page.evaluate(() => document.querySelector('.nav-active').getAttribute('aria-label'));
    const touch = await page.context().newCDPSession(page);
    const swipe = async (from, to, wait = WALK_MS + 600) => { // and the sign stops swinging
      const point = (x) => ({ touchPoints: [{ x: x * width, y: height * 0.55 }] });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', ...point(from) });
      for (const part of [0.25, 0.5, 0.75, 1]) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', ...point(from + (to - from) * part) });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(wait);
    };
    // Whatever takes taps is inside the window, big enough, and not under something else
    const untappable = () => page.evaluate(() => {
      const targets = [...document.querySelectorAll('.world-aisle-cell:not([inert]) [role=button], .nav-item, .next-aisle, .sound-button, .glasses-button')];
      return targets.filter((el) => {
        const { left, top, right, bottom, width: w, height: h } = el.getBoundingClientRect();
        const isHit = [[0.5, 0.2], [0.5, 0.5], [0.5, 0.85]].every(([x, y]) => el.contains(document.elementFromPoint(left + w * x, top + h * y)));
        return !isHit || left < 0 || top < -1 || right > innerWidth || bottom > innerHeight || w < 36 || h < 36;
      }).map((el) => el.ariaLabel);
    });
    check('nothing scrolls the page', await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollHeight <= innerHeight]), [true, true]);
    check('says tap', await page.getByText('Tap a product to examine it').count() > 0, true);
    check('featured: everything can be tapped', await untappable(), []);
    await page.shot(`phone-${width}-featured`);

    for (const title of ['Boardify', 'GROCERY STORE PORTFOLIO']) {
      await page.product(title).tap();
      await page.waitForTimeout(2000);
      check(`${title}: live model`, await page.isLive(), true);
      await page.shot(`phone-${width}-${title.split(' ')[0]}`);
      const problems = await page.evaluate(([w, h]) => {
        const rect = (el) => el.getBoundingClientRect();
        const card = rect(document.querySelector('[data-product-handle]').parentElement);
        const scale = card.width / 800;
        const [x, y] = [card.left + card.width / 2, card.top + card.height / 2];
        const product = { left: x - (w * scale) / 2, right: x + (w * scale) / 2, top: y - (h * scale) / 2, bottom: y + (h * scale) / 2 };
        const button = (text) => rect([...document.querySelectorAll('button')].find((b) => text.test(b.textContent)));
        const panel = rect(document.querySelector('[role=dialog] h2').closest('.border-4'));
        const [turn, back, sound] = [button(/Turn/), button(/Back/), rect(document.querySelector('.sound-button'))];
        const hits = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        return Object.entries({
          'product off the window': product.left < 0 || product.top < 0 || product.right > innerWidth,
          'product under the panel': hits(product, panel),
          'product under the turn button': hits(product, turn),
          'turn button under the panel': hits(turn, panel),
          'panel under a corner button': hits(panel, back) || hits(panel, sound),
          'panel off the window': panel.left < 0 || panel.right > innerWidth || panel.top < 0 || panel.bottom > innerHeight,
        }).filter(([, bad]) => bad).map(([name]) => name);
      }, title === 'Boardify' ? [166, 244] : [263, 380]);
      check(`${title}: fits`, problems, []);
      await swipe(0.8, 0.2);
      check(`${title}: a swipe doesn't walk away`, await page.isOpen(), true);
      await page.back.tap();
      await page.waitForTimeout(CLOSE_MS);
      check(`${title}: back on the shelf`, [await page.isOpen(), await page.isOnShelf(title), await current()], [false, true, 'Go to FEATURED aisle']);
    }

    await swipe(0.2, 0.8);
    check('nothing left of the first aisle', await current(), 'Go to FEATURED aisle');
    await swipe(0.8, 0.2);
    check('swiping walks on', [await current(), await page.isOpen()], ['Go to EXPERIENCE aisle', false]);
    check('experience: everything can be tapped', await untappable(), []);
    await swipe(0.8, 0.2);
    check('ingredients: everything can be tapped', await untappable(), []);
    await swipe(0.2, 0.8, 900);
    check('and back', await current(), 'Go to EXPERIENCE aisle');

    await page.getByRole('button', { name: 'Go to CHECKOUT aisle' }).tap();
    await page.waitForTimeout(100);
    check('a tap right after a flick counts', await current(), 'Go to CHECKOUT aisle');
    await page.waitForTimeout(WALK_MS + 2600);
    await page.shot(`phone-${width}-checkout`);
    const problems = await page.evaluate(() => {
      const box = (selector) => document.querySelector(selector).getBoundingClientRect();
      const [nav, receipt, rack] = ['.nav-sign', '.receipt', '.rack'].map(box);
      const hits = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const link = document.querySelector('.receipt a');
      const textSize = parseFloat(getComputedStyle(link).fontSize) * (link.getBoundingClientRect().height / link.offsetHeight);
      return Object.entries({
        'receipt under the sign': hits(nav, receipt),
        'rack under the sign': hits(nav, rack),
        'receipt over the rack': hits(receipt, rack),
        'off the window': rack.left < 0 || receipt.right > innerWidth,
        [`text is only ${textSize.toFixed(1)}px`]: textSize < 9,
      }).filter(([, bad]) => bad).map(([name]) => name);
    });
    check('checkout fits', isPhone ? problems : problems.filter((name) => !name.startsWith('text')), []);
  };
  phoneSetups[`phone ${width}x${height}`] = { touch: true };
}

const setups = {
  ...phoneSetups,
  'without 3D': { stills: true },
  'models that fail to download': { block: '**/*.glb' },
  'reduced motion': { reducedMotion: 'reduce' },
};

let failures = 0;

// The store must still open when a shelf image never arrives.
async function checkStalledImage() {
  const page = await browser.newPage();
  await page.route('**/cereal_box_ethan_shelf.webp*', () => {}); // never answered
  await page.goto(BASE_URL);
  const opened = await page.getByText('Stocking Shelves').waitFor({ state: 'detached', timeout: 9000 }).then(() => true, () => false);
  if (!opened) failures += 1;
  console.log(`stalled image\n  ${opened ? 'ok  ' : 'FAIL'} the store still opens`);
  await page.close();
}

async function run([name, test]) {
  const lines = [];
  const check = (label, actual, expected) => {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (!ok) failures += 1;
    lines.push(`  ${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` (got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)})`}`);
  };
  const size = name.match(/(\d+)x(\d+)/);
  const page = await enterStore({ ...setups[name], ...(size && { size: { width: Number(size[1]), height: Number(size[2]) } }) });
  try {
    await test(page, check);
    check('no page errors', page.problems, []);
  } catch (error) {
    failures += 1;
    lines.push(`  FAIL stopped early: ${error.message.split('\n')[0]}`);
    await page.shot(`stopped-${name.replace(/\W+/g, '-')}`);
  }
  await page.close();
  console.log(`${name}\n${lines.join('\n')}`);
}

// Three at a time: faster, without starving the GPU and skewing the timing checks.
const queue = Object.entries(tests).filter(([name]) => !ONLY || (ONLY.startsWith('!') ? !name.includes(ONLY.slice(1)) : name.includes(ONLY)));
if (!queue.length) {
  console.error(`No test matches "${ONLY}". Tests: ${Object.keys(tests).join(', ')}`);
  process.exit(1);
}
if (!ONLY) await checkStalledImage();
await Promise.all([1, 2, 3].map(async () => {
  while (queue.length) await run(queue.shift());
}));
await browser.close();
console.log(failures ? `\n${failures} failed` : '\nAll passed');
process.exitCode = failures ? 1 : 0;
