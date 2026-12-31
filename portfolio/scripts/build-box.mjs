/**
 * Turns art/<name>/box.html into public/models/cereal_box_<name>.glb:
 *
 *   node scripts/build-box.mjs <name> [--out <folder to keep the six images in>]
 *
 * box.html has one <section> per side: #front, #back, #left, #right, #top, #bottom.
 * With a #roof section it builds a milk carton, public/models/carton_<name>.glb. Cartons
 * have #roof, #gable and #fin instead of #top.
 * With a #strap section it builds the tote bag, public/models/bag_<name>.glb, through
 * build_tote.py.
 * Needs Playwright's Chromium, and Python with Pillow for build_cereal_box.py.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const name = process.argv[2];
const page = name && path.join(root, 'art', name, 'box.html');
if (!page || !existsSync(page)) {
  console.error(`Usage: node scripts/build-box.mjs <name>, with the art in art/<name>/box.html`);
  process.exit(1);
}
const outArg = process.argv.indexOf('--out');
const out = outArg > -1 ? path.resolve(process.argv[outArg + 1]) : mkdtempSync(path.join(tmpdir(), 'box-'));
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
// Drawn at twice the size, then shrunk by the Python script, for cleaner edges.
const tab = await browser.newPage({ viewport: { width: 800, height: 1200 }, deviceScaleFactor: 2 });
await tab.goto(pathToFileURL(page).href);
await tab.evaluate(() => document.fonts.ready);
const has = async (id) => await tab.locator(`#${id}`).count() > 0;
const BODY = ['front', 'back', 'left', 'right', 'bottom'];
let shape = { file: 'cereal_box', sides: [...BODY, 'top'], script: 'build_cereal_box.py', args: ['--shape', 'box'] };
if (await has('roof')) shape = { ...shape, file: 'carton', sides: [...BODY, 'roof', 'gable', 'fin'], args: ['--shape', 'carton'] };
if (await has('strap')) shape = { file: 'bag', sides: ['front', 'back', 'strap', 'bread', 'leaf', 'lining'], script: 'build_tote.py', args: [] };
for (const side of shape.sides) {
  await tab.locator(`#${side}`).screenshot({ path: path.join(out, `${side}.png`) });
}
await browser.close();

const python = process.platform === 'win32' ? 'python' : 'python3';
const model = path.join(root, 'public', 'models', `${shape.file}_${name}.glb`);
const { status } = spawnSync(python, [path.join(root, 'scripts', shape.script), out, model, ...shape.args], { stdio: 'inherit' });
process.exit(status ?? 1);
