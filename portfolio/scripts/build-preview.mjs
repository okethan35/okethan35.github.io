/**
 * Photographs the storefront for link previews (public/preview.jpg, 1200x630) and turns
 * public/favicon.svg into public/icon.png, for phones and browsers without SVG icons:
 *
 *   npm run preview:image
 *
 * Needs the dev server on localhost:5173. Apps save previews for days, so raise the
 * ?v= number on preview.jpg in index.html after changing it.
 */
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE_URL = 'http://localhost:5173';
const publicFile = (name) => new URL(`../public/${name}`, import.meta.url);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });

const store = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await store.goto(BASE_URL, { waitUntil: 'networkidle' });
await store.addStyleTag({ content: '.street-cue { display: none; }' });
await store.waitForTimeout(2000); // the entrance settles
await store.screenshot({ path: publicFile('preview.jpg').pathname, quality: 88 });

// Square corners, because phones round the icon themselves.
const icon = await browser.newPage({ viewport: { width: 192, height: 192 } });
const svg = readFileSync(publicFile('favicon.svg'), 'utf8').replace(' rx="11"', '');
await icon.setContent(`<style>body { margin: 0; } svg { display: block; }</style>${svg}`);
await icon.screenshot({ path: publicFile('icon.png').pathname });

await browser.close();
