/**
 * Draws the spice jars' labels and lids, and the rack's sign: npm run spices
 *
 * Colors and names come from the spices in src/data/aisles.js, as does the text on the back. Logos come from art/spices/logos/.
 * Needs Playwright's Chromium. Writes public/models/spices/. Afterwards, bump SPICE_VERSION
 * in src/data/aisles.js and run `npm run stock`, which photographs the rack for the shelf.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { AISLES } from '../src/data/aisles.js';
import { textOn } from '../src/utils/textColor.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public', 'models', 'spices');
const toUrl = (type, ...file) => `data:${type};base64,${readFileSync(path.join(root, ...file)).toString('base64')}`;
const { spices } = AISLES.flatMap((aisle) => aisle.products ?? []).find((p) => p.kind === 'spice-rack');

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage();
await page.evaluate(async (fonts) => {
  for (const [name, url] of Object.entries(fonts)) document.fonts.add(await new FontFace(name, `url(${url})`).load());

  window.draw = async (width, height, paint) => {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.imageSmoothingQuality = 'high';
    await paint(ctx);
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/webp', quality: 0.9 })).arrayBuffer());
    return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
  };
  window.fitText = (ctx, text, y, size, room) => {
    ctx.font = `${size}px Bungee`;
    ctx.font = `${Math.min(size, (size * room) / ctx.measureText(text).width)}px Bungee`;
    ctx.fillText(text, ctx.canvas.width / 2, y);
  };
  /** Centered lines no wider than `room`. Returns where the next one would go. */
  window.writeLines = (ctx, text, y, size, room) => {
    ctx.font = `${size}px DM`;
    const lines = [''];
    for (const word of text.split(' ')) {
      const longer = `${lines.at(-1)} ${word}`.trim();
      if (ctx.measureText(longer).width > room) lines.push(word);
      else lines[lines.length - 1] = longer;
    }
    lines.forEach((line, i) => ctx.fillText(line, ctx.canvas.width / 2, y + i * size * 1.25));
    return y + lines.length * size * 1.25;
  };
}, { Bungee: toUrl('font/woff2', 'art', 'fonts', 'bungee-400.woff2'), DM: toUrl('font/woff2', 'art', 'fonts', 'dm-sans-600.woff2') });

const save = (name, base64) => writeFileSync(path.join(out, `${name}.webp`), Buffer.from(base64, 'base64'));

for (const { art, label, name, type, color, blurb, usedIn } of spices.map((spice) => ({ ...spice, art: spice.labelTexture.match(/label_(.+)\.webp/)[1] }))) {
  const pictures = await page.evaluate(async ({ logo, text, type, color, ink, blurb, usedIn }) => {
    const image = new Image();
    image.src = logo;
    await image.decode();
    const front = await window.draw(512, 768, (ctx) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 512, 768);
      ctx.fillStyle = '#fff5e0';
      ctx.fillRect(0, 44, 512, 590);
      ctx.drawImage(image, 76, 66, 360, 360);
      ctx.fillStyle = '#2b1b17';
      window.fitText(ctx, text, 530, 128, 470);
      ctx.fillStyle = ink;
      window.fitText(ctx, type, 704, 62, 440);
    });
    const lid = await window.draw(512, 512, (ctx) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = '#fff5e0';
      ctx.beginPath();
      ctx.arc(256, 256, 214, 0, 7);
      ctx.fill();
      ctx.drawImage(image, 76, 76, 360, 360);
    });
    const back = await window.draw(512, 768, (ctx) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 512, 768);
      ctx.fillStyle = '#fff5e0';
      ctx.fillRect(0, 100, 512, 568);
      ctx.fillStyle = ink;
      window.fitText(ctx, 'Directions', 54, 56, 440);
      ctx.fillStyle = '#2b1b17';
      const y = window.writeLines(ctx, blurb, 156, 47, 460);
      ctx.fillRect(40, y, 432, 6);
      window.fitText(ctx, 'Goes well in', y + 54, 50, 420);
      usedIn.reduce((at, place) => window.writeLines(ctx, place, at, 45, 470), y + 116);
    });
    return { front, back, lid };
  }, { logo: toUrl('image/webp', 'art', 'spices', 'logos', `${art}.webp`), text: (label ?? name).toUpperCase(), type, color, ink: textOn(color), blurb, usedIn });
  save(`label_${art}`, pictures.front);
  save(`back_${art}`, pictures.back);
  save(`lid_${art}`, pictures.lid);
}

save('sign', await page.evaluate(() => window.draw(1280, 128, (ctx) => {
  ctx.fillStyle = '#fff5e0';
  window.fitText(ctx, 'FULL-STACK SPICE CO.', 70, 110, 1240);
})));
await browser.close();
console.log(`${spices.length} jars and the sign`);
