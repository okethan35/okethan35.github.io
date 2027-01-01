/**
 * Draws the spice jars and the racks' signs: npm run spices
 *
 * The art is in art/spices/jar.js. Names, colors and the text on the back come from the spices
 * in src/data/aisles.js, logos from art/spices/logos/. Needs Playwright's Chromium. Writes
 * public/models/spices/, and art/spices/grocery/ for the racks that are only ever a photo.
 * Afterwards, bump SPICE_VERSION in src/data/spiceArt.js and run `npm run stock`, which
 * photographs the racks for the shelf.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { drawFlat, drawLid, drawSign, drawSpill, drawTag, drawWrap, GROCERY_JARS, JARS, SIGNS, WRAP } from '../art/spices/jar.js';
import { AISLES } from '../src/data/aisles.js';
import { getTagWidth, SHELF_TAGS, SPILL, TAG_HEIGHT } from '../src/data/spiceArt.js';
import { textOn } from '../src/utils/textColor.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public', 'models', 'spices');
const groceryOut = path.join(root, 'art', 'spices', 'grocery');
mkdirSync(groceryOut, { recursive: true });
const toUrl = (type, ...file) => `data:${type};base64,${readFileSync(path.join(root, ...file)).toString('base64')}`;
const { spices } = AISLES.flatMap((aisle) => aisle.products ?? []).find((p) => p.kind === 'spice-rack');

const WRAP_WIDTH = 1600;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage({ viewport: { width: WRAP_WIDTH, height: 900 } });
await page.setContent(`<style>
  @font-face { font-family: Bungee; src: url(${toUrl('font/woff2', 'art', 'fonts', 'bungee-400.woff2')}); }
  @font-face { font-family: 'Work Sans'; font-weight: 700; src: url(${toUrl('font/woff2', 'art', 'fonts', 'work-sans-700.woff2')}); }
  html, body { margin: 0; background: transparent; }
  svg { display: block; }
</style><div id="art"></div>`);
await page.evaluate(() => Promise.all([...document.fonts].map((font) => font.load())));

/** A logo without the empty space around it, printed in the store's inks. */
const printLogo = (url, inks) => page.evaluate(async ({ url, inks }) => {
  const image = new Image();
  image.src = url;
  await image.decode();
  const { width, height } = image;
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0);
  const picture = ctx.getImageData(0, 0, width, height);
  const { data } = picture;
  const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const pairs = Object.entries(inks).map((pair) => pair.map(toRgb));
  let [left, top, right, bottom] = [width, height, 0, 0];
  for (let i = 0; i < data.length; i += 4) {
    const distance = ([from]) => from.reduce((sum, v, c) => sum + (v - data[i + c]) ** 2, 0);
    const [, ink] = pairs.reduce((best, pair) => (distance(pair) < distance(best) ? pair : best));
    data.set(ink, i);
    if (data[i + 3] < 128) continue;
    const [x, y] = [(i / 4) % width, Math.floor(i / 4 / width)];
    left = Math.min(left, x); right = Math.max(right, x + 1);
    top = Math.min(top, y); bottom = Math.max(bottom, y + 1);
  }
  ctx.putImageData(picture, 0, 0);
  const cut = Object.assign(document.createElement('canvas'), { width: right - left, height: bottom - top });
  cut.getContext('2d').drawImage(canvas, -left, -top);
  return { url: cut.toDataURL(), ratio: cut.width / cut.height };
}, { url, inks });

async function save(file, svg, width, height) {
  await page.evaluate(async ({ svg, width, height }) => {
    const art = document.getElementById('art');
    art.style.cssText = `width: ${width}px; height: ${height}px;`;
    art.innerHTML = svg;
    await Promise.all([...art.querySelectorAll('image')].map((el) => Object.assign(new Image(), { src: el.getAttribute('href') }).decode()));
  }, { svg, width, height });
  const png = await page.locator('#art').screenshot({ omitBackground: true });
  const webp = await page.evaluate(async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas.toDataURL('image/webp', 0.88);
  }, `data:image/png;base64,${png.toString('base64')}`);
  writeFileSync(file, Buffer.from(webp.split(',')[1], 'base64'));
}

const saveWrap = (folder, jar, width) => save(path.join(folder, `wrap_${jar.id}.webp`), drawWrap(jar), width, Math.round((width * WRAP.height) / WRAP.width));
const saveLid = (folder, jar) => save(path.join(folder, `lid_${jar.id}.webp`), drawLid(jar), 256, 256);

for (const spice of spices) {
  const art = JARS[spice.id];
  if (!art) throw new Error(`${spice.name} has no jar in art/spices/jar.js`);
  const logoUrl = art.inks && await printLogo(toUrl('image/webp', 'art', 'spices', 'logos', `${art.logo ?? spice.id}.webp`), art.inks);
  const jar = { ...spice, ...art, logoUrl, ink: textOn(spice.color) };
  await saveWrap(out, jar, WRAP_WIDTH);
  await saveLid(out, jar);
  await save(path.join(out, `front_${jar.id}.webp`), drawFlat(jar), 416, 606);
  await save(path.join(out, `back_${jar.id}.webp`), drawFlat(jar, true), 416, 606);
}
for (const jar of GROCERY_JARS) {
  await saveWrap(groceryOut, jar, 800);
  await saveLid(groceryOut, jar);
}
for (const tag of SHELF_TAGS) {
  const ratio = getTagWidth(tag) / TAG_HEIGHT;
  await save(path.join(out, `tag_${tag.id}.webp`), drawTag(tag, textOn(tag.color), ratio), Math.round(48 * ratio), 48);
}
await save(path.join(out, 'spill.webp'), drawSpill(), 696, Math.round((696 * SPILL.height) / SPILL.width));
await save(path.join(out, 'sign.webp'), drawSign(...SIGNS.sign), 1500, 225);
await save(path.join(groceryOut, 'sign.webp'), drawSign(...SIGNS['sign-grocery']), 1000, 150);
await browser.close();
console.log(`${spices.length} jars, ${GROCERY_JARS.length} grocery jars and the signs`);
