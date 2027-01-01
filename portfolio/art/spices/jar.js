/**
 * The spice jars' art, drawn as SVG by scripts/build-spices.mjs.
 *
 * A jar is 400 wide and 590 high: its lid from y -90 to 14, glass from there to 500. The same
 * parts make the wrap that goes around the 3D jar (src/utils/jarShape.js has its outline) and
 * the flat pictures used without 3D.
 */
export const INK = '#2b1b17';
const CREAM = '#fff5e0';
const RED = '#c9322b';
const YELLOW = '#f4c542';
const TEAL = '#15857f';
const NAVY = '#24508c';
const GREEN = '#3f7d3a';

export const WRAP = { width: Math.round(2 * Math.PI * 200), top: -90, height: 590 };
const GLASS = 'M52 8 H348 V34 C348 62 400 70 400 124 V470 Q400 500 370 500 H30 Q0 500 0 470 V124 C0 70 52 62 52 34Z';
const LID = 'M36 -76 Q36 -90 50 -90 H350 Q364 -90 364 -76 V2 Q364 14 352 14 H48 Q36 14 36 2Z';

/**
 * What is in each jar and on its label. `inks` prints a logo in the store's colors: each of
 * its colors, then the ink. `seal` is the disc behind it.
 */
export const JARS = {
  python: { lines: ['PYTHON'], spice: 'bay', seal: CREAM, inks: { '#3a72a5': NAVY, '#ffd343': '#eaa824', '#ffffff': CREAM } },
  javascript: { lines: ['JAVA', 'SCRIPT'], spice: 'mustard', seal: CREAM, inks: { '#d4b830': '#e0a326', '#fcdc26': YELLOW, '#f2f2f2': INK } },
  typescript: { lines: ['TYPE', 'SCRIPT'], spice: 'chili', seal: YELLOW, inks: { '#3178c6': NAVY, '#ffffff': CREAM } },
  cpp: { lines: ['C++'], spice: 'cloves', seal: YELLOW, inks: { '#659ad2': '#4a7ab5', '#00599c': NAVY, '#004482': '#1a3a66', '#ffffff': CREAM } },
  htmlcss: { lines: ['HTML', 'CSS'], logo: 'html-css', spice: 'saffron', seal: YELLOW, inks: { '#e44d26': RED, '#f16529': '#d8513c', '#264de4': NAVY, '#2965f1': '#3b68a6', '#ffffff': CREAM } },
  react: { lines: ['REACT'], spice: 'anise', seal: YELLOW },
  tailwind: { lines: ['TAIL', 'WIND'], spice: 'cardamom', seal: CREAM, inks: { '#38bdf8': TEAL } },
  express: { lines: ['EXPRESS'], spice: 'pepper', seal: YELLOW, inks: { '#259dff': INK, '#222736': INK, '#ffffff': CREAM } },
  vite: { lines: ['VITE'], spice: 'turmeric', seal: CREAM, inks: { '#41d1ff': NAVY, '#7f7bff': NAVY, '#bd34fe': NAVY, '#ffdd35': YELLOW, '#ffa800': '#eaa824' } },
  git: { lines: ['GIT'], spice: 'rosemary', seal: YELLOW, inks: { '#f05133': RED, '#ffffff': CREAM } },
  supabase: { lines: ['SUPA', 'BASE'], spice: 'basil', seal: CREAM, inks: { '#3ecf8e': '#4f9c56', '#1f7d55': GREEN } },
  firebase: { lines: ['FIRE', 'BASE'], spice: 'pink-pepper', seal: CREAM, inks: { '#dd2c00': RED, '#ff9100': '#e2801f', '#ffc400': YELLOW } },
  cloud: { lines: ['GOOGLE', 'CLOUD'], spice: 'sesame', seal: CREAM, inks: { '#ea4335': RED, '#4285f4': NAVY, '#fbbc05': YELLOW, '#34a853': GREEN } },
  sql: { lines: ['SQL'], spice: 'cinnamon', seal: YELLOW },
  node: { lines: ['NODE.JS'], spice: 'cumin', seal: CREAM, inks: { '#80cc28': GREEN } },
};

/** The ordinary spices in the racks beside Ethan's, which have a picture of themselves. */
export const GROCERY_JARS = [
  ['CHILI', 'chili', RED], ['TUR MERIC', 'turmeric', '#d98412'], ['BAY LEAF', 'bay', GREEN], ['CINNA MON', 'cinnamon', '#7c3d18'],
  ['MUS TARD', 'mustard', NAVY], ['BASIL', 'basil', GREEN], ['CLOVES', 'cloves', '#7c3d18'], ['CUMIN', 'cumin', '#d98412'],
  ['PEPPER', 'pepper', '#6a5a50'], ['SAF FRON', 'saffron', RED], ['CARDA MOM', 'cardamom', TEAL], ['SESAME', 'sesame', NAVY],
  ['STAR ANISE', 'anise', TEAL],
].map(([name, spice, color]) => ({ id: spice, lines: name.split(' '), spice, color, seal: CREAM }));

function mix(a, b, t) {
  const [from, to] = [a, b].map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  return `#${from.map((v, i) => Math.round(v + (to[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

function createRandom(name) {
  let seed = [...name].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7);
  return (from, to) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return from + (seed / 2 ** 32) * (to - from);
  };
}

const at = (x, y, rotate, scale, inner) => `<g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})" stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;

// ── Whole spices, each about 90 high and drawn around its middle ──
const ball = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke-width="4"/><path d="M${x - r * 0.45} ${y - r * 0.2} q${r * 0.3} ${-r * 0.5} ${r * 0.8} ${-r * 0.3}" fill="none" stroke="${mix(color, CREAM, 0.6)}" stroke-width="3.5"/>`;
const balls = (color) => ball(-20, 14, 17, color) + ball(18, 20, 15, color) + ball(2, -16, 18, color);
const leaf = (color) => `<path d="M0 46 C-34 24 -32 -18 0 -48 C32 -18 34 24 0 46Z" fill="${color}"/><path d="M0 46 V-26 M0 16 L-15 2 M0 16 L15 2 M0 -6 L-11 -18 M0 -6 L11 -18" fill="none" stroke="${mix(color, CREAM, 0.5)}" stroke-width="4"/>`;
const PIECES = {
  chili: `<g transform="translate(-8 0) scale(.62)" stroke-width="7"><path d="M-20 -52 C-34 0 -18 66 54 92 C32 62 30 10 22 -52Z" fill="${RED}"/><path d="M-10 -38 C-16 4 -6 42 18 62" fill="none" stroke="#ff9a7d"/><path d="M-27 -46 C-22 -66 24 -66 29 -46 C18 -40 10 -50 1 -40 C-8 -50 -18 -40 -27 -46Z" fill="${GREEN}"/><path d="M0 -60 C0 -76 8 -84 16 -88" fill="none" stroke-width="12"/><path d="M0 -60 C0 -76 8 -84 16 -88" fill="none" stroke="${GREEN}" stroke-width="4"/></g>`,
  anise: `${Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45})"><path d="M0 -6 C-15 -18 -12 -35 0 -50 C12 -35 15 -18 0 -6Z" fill="#9a4f22" stroke-width="4"/><ellipse cy="-26" rx="4" ry="8" fill="${YELLOW}" stroke="none"/></g>`).join('')}<circle r="7" fill="${INK}"/>`,
  cinnamon: `<rect x="-19" y="-46" width="38" height="96" rx="6" fill="#b5642c"/><path d="M0 -28 V48" stroke="#7c3d18"/><path d="M-11 -24 V40" stroke="#e39a5c"/><ellipse cy="-46" rx="19" ry="10" fill="#e0a063"/><path d="M-9 -46 a4.5 4 0 0 1 9 0 a4.5 4 0 0 1 9 0" fill="none" stroke-width="4"/>`,
  cloves: [[-20, 6, -24], [18, 0, 18]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-6 -12 L-4 38 Q0 44 4 38 L6 -12Z" fill="#7a4226"/><path d="M-17 -24 L-7 -8 H7 L17 -24 L5 -19 L0 -28 L-5 -19Z" fill="#7a4226"/><circle cy="-28" r="9" fill="#a8683f"/></g>`).join(''),
  bay: leaf('#64823a'),
  basil: leaf('#3f9450'),
  cardamom: `<path d="M0 -44 C26 -24 28 20 0 46 C-28 20 -26 -24 0 -44Z" fill="#9dbb62"/><path d="M0 -44 V46 M-12 -22 Q-18 4 -10 28 M12 -22 Q18 4 10 28" fill="none" stroke="#5f7d33" stroke-width="4"/>`,
  rosemary: `<path d="M0 48 V-42" stroke="#6b4a2a" stroke-width="7"/>${[-34, -18, -2, 14, 30].map((y) => `<path d="M0 ${y + 8} L-24 ${y - 12} M0 ${y + 8} L24 ${y - 12}" stroke-width="12"/><path d="M0 ${y + 8} L-24 ${y - 12} M0 ${y + 8} L24 ${y - 12}" stroke="#5d8b4a" stroke-width="6"/>`).join('')}`,
  turmeric: `<path d="M-44 10 C-46 -14 -20 -20 -10 -16 C-12 -34 6 -42 14 -28 C18 -20 14 -14 20 -12 C40 -14 50 6 38 18 C24 30 -38 34 -44 10Z" fill="#dd8a1c"/><path d="M-26 -12 Q-20 4 -26 22 M0 -14 Q6 4 0 24 M22 -10 Q28 4 22 22" fill="none" stroke="#9c5510" stroke-width="4"/>`,
  saffron: [[-20, -14], [0, 6], [18, -8]].map(([x, r]) => `<g transform="translate(${x} 0) rotate(${r})"><path d="M0 44 C-10 14 10 -8 0 -42" fill="none" stroke-width="13"/><path d="M0 44 C-10 14 10 -8 0 -42" fill="none" stroke="#d9381e" stroke-width="6"/></g>`).join(''),
  cumin: [[-20, 8, -30], [4, -14, 14], [22, 16, 40]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="10" ry="26" fill="#b27a3c" stroke-width="4"/><path d="M0 -18 V18" stroke="#6f4519" stroke-width="3.5"/></g>`).join(''),
  sesame: [[-22, 10, -30], [4, -14, 14], [22, 18, 50]].map(([x, y, r]) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 -20 C14 -4 12 16 0 16 C-12 16 -14 -4 0 -20Z" fill="#fff0c4" stroke-width="4"/>`).join(''),
  mustard: balls(YELLOW),
  pepper: balls('#54443c'),
  'pink-pepper': balls('#d95a4e'),
};

// The ground spice around them: [color, lighter flecks, darker flecks]
const GROUND = {
  chili: ['#b53022', '#f08a4b', '#6e1710'], anise: ['#8a4a24', '#dc9a5a', '#55290f'], cinnamon: ['#c27a3c', '#efbf85', '#874417'],
  cloves: ['#6b3a22', '#b0754c', '#3c1d0f'], bay: ['#8fa052', '#c4cf8a', '#5a6d2c'], basil: ['#5f9a4c', '#a8cf86', '#33632d'],
  cardamom: ['#c9cf8f', '#eef0c6', '#8a9a4c'], rosemary: ['#87955a', '#bfc994', '#566233'], turmeric: ['#eeb02f', '#ffe08a', '#c27c12'],
  saffron: ['#ec8a2b', '#ffc36b', '#b84a14'], cumin: ['#c08a4c', '#e9c48d', '#845523'], sesame: ['#ecd9a6', '#fff5d8', '#c2a663'],
  mustard: ['#dfa52c', '#ffdf7d', '#a86f10'], pepper: ['#6a5a50', '#a8968a', '#3a2d27'], 'pink-pepper': ['#cf6a58', '#f6ad98', '#93372c'],
};

// Where whole spices are in the glass: [x, y, turn, size]. Above the label, then below it.
const AROUND_SEAL = [[-128, 150, -16, 0.98], [128, 152, 18, 0.98], [-88, 116, 30, 0.6], [92, 118, -34, 0.6]];
const REST_ABOVE = [[-194, 146, 24, 0.8], [194, 148, -20, 0.8], [-254, 152, -30, 0.95], [254, 150, 34, 0.95]];
const BELOW = [-4.5, -3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, 4.5].map((n) => [n * 62 * 2.02, 474, n * 47, 0.5]);
const place = (spice, x, spots) => spots.map(([dx, y, turn, size]) => at(x + dx, y, turn, size, PIECES[spice])).join('');

/** Glass and what is in it, from x to x + width. Its waves meet where the wrap's ends do. */
function contents(spice, x, width) {
  const [base, light, dark] = GROUND[spice];
  const random = createRandom(spice);
  const surface = (px) => 110 + 5 * Math.sin((2 * Math.PI * 4 * px) / WRAP.width) + 3 * Math.sin((2 * Math.PI * 7 * px) / WRAP.width);
  const points = Array.from({ length: 65 }, (_, i) => x + (width * i) / 64).map((px) => `${px.toFixed(1)} ${surface(px).toFixed(1)}`);
  const flecks = Array.from({ length: Math.round(width / 2.2) }, () => {
    const isAbove = random(0, 1) < 0.6;
    return `<circle cx="${random(x, x + width).toFixed(0)}" cy="${(isAbove ? random(124, 204) : random(444, 494)).toFixed(0)}" r="${random(2.5, 6).toFixed(1)}" fill="${random(0, 3) < 2 ? light : dark}"/>`;
  });
  return `<rect x="${x}" y="14" width="${width}" height="486" fill="#dcebe0"/><path d="M${points.join(' L')} V500 H${x}Z" fill="${base}"/>${flecks.join('')}`;
}

const atom = (x, y) => {
  const orbits = [0, 60, 120].map((a) => `<ellipse rx="104" ry="40" transform="rotate(${a})"/>`).join('');
  return `<g transform="translate(${x} ${y}) scale(.58)" fill="none"><g stroke="${CREAM}" stroke-width="24">${orbits}</g><g stroke="${NAVY}" stroke-width="12">${orbits}</g><circle r="20" fill="${NAVY}"/></g>`;
};
const database = (x, y) => `<g transform="translate(${x} ${y})" stroke="${INK}" stroke-width="6" stroke-linejoin="round">${[16, -8, -32].map((top, i) => (
  `<path d="M-42 ${top} V${top + 24} A42 14 0 0 0 42 ${top + 24} V${top}Z" fill="${i === 1 ? CREAM : RED}"/><ellipse cy="${top}" rx="42" ry="14" fill="${i === 2 ? '#e0604c' : CREAM}"/>`
)).join('')}</g>`;

function logo(jar, x, y) {
  if (jar.id === 'react') return atom(x, y);
  if (jar.id === 'sql') return database(x, y);
  if (!jar.logoUrl) return at(x, y, 0, 0.98, PIECES[jar.spice]);
  const { url, ratio } = jar.logoUrl;
  const size = 104 / Math.hypot(ratio, 1); // its corners stay inside the seal
  return `<image href="${url}" x="${x - size * ratio * 0.57}" y="${y - size * 0.57}" width="${size * ratio * 1.14}" height="${size * 1.14}"/>`;
}

const NAME = { size: 70, step: 66 }; // one size for every name, however long
const label = (color, x, width) => `<rect x="${x}" y="206" width="${width}" height="234" fill="${CREAM}"/><rect x="${x}" y="388" width="${width}" height="52" fill="${color}"/>
<path d="M${x} 206 h${width} M${x} 388 h${width} M${x} 440 h${width}" stroke="${INK}" stroke-width="6"/>`;

const front = (jar, x) => {
  const first = jar.lines.length > 1 ? 302 : 336;
  return `<circle cx="${x}" cy="158" r="74" fill="${jar.seal}" stroke="${INK}" stroke-width="7"/>${logo(jar, x, 158)}
${jar.lines.map((line, i) => `<text x="${x}" y="${first + i * NAME.step}" font-family="Bungee" font-size="${NAME.size}" text-anchor="middle" fill="${INK}">${line}</text>`).join('')}
${jar.type ? `<text x="${x}" y="425" font-family="Bungee" font-size="30" letter-spacing="1.5" text-anchor="middle" fill="${jar.ink}">${jar.type}</text>` : ''}`;
};

const back = (jar, x) => `<rect x="${x - 168}" y="126" width="336" height="340" rx="10" fill="${CREAM}" stroke="${INK}" stroke-width="7"/>
<path d="M${x - 164} 172 V136 Q${x - 164} 130 ${x - 158} 130 H${x + 158} Q${x + 164} 130 ${x + 164} 136 V172Z" fill="${jar.color}"/><path d="M${x - 164} 174 h328" stroke="${INK}" stroke-width="6"/>
<text x="${x}" y="162" font-family="Bungee" font-size="28" text-anchor="middle" fill="${jar.ink}">DIRECTIONS</text>
<foreignObject x="${x - 156}" y="180" width="312" height="282"><div xmlns="http://www.w3.org/1999/xhtml" style="height:100%;display:flex;flex-direction:column;justify-content:space-evenly;text-align:center;font:700 25px/1.18 Work Sans;color:${INK}">
<div>${jar.blurb}</div><div style="border-top:5px solid ${INK};padding-top:9px"><div style="font:400 23px Bungee;color:${RED};margin-bottom:3px">GOES WELL IN</div>${jar.usedIn.map((used) => `<div>${used}</div>`).join('')}</div></div></foreignObject>`;

const side = (jar, x) => [[-44, 262, -14], [44, 262, 12], [0, 336, 6], [-88, 336, -20], [88, 336, 22]].map(([dx, y, turn]) => at(x + dx, y, turn, 0.68, PIECES[jar.spice])).join('');

const lidRibs = (x, width, step) => `<path d="${Array.from({ length: Math.floor(width / step) }, (_, i) => `M${(x + (i + 0.5) * step).toFixed(1)} -46 V-6`).join(' ')}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M${x} -62 h${width}" stroke="${INK}" stroke-width="5"/>`;

/** What goes around the 3D jar. The front is in its middle, the back at its two ends. */
export function drawWrap(jar) {
  const { width, top, height } = WRAP;
  const middle = width / 2;
  const sides = jar.type ? [0, width].map((x) => back(jar, x)).join('') : front(jar, 0) + front(jar, width);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${top} ${width} ${height}"><rect y="${top}" width="${width}" height="${14 - top}" fill="${jar.color}"/>
${lidRibs(0, width, width / 62)}${contents(jar.spice, 0, width)}${place(jar.spice, middle, [...REST_ABOVE, ...AROUND_SEAL, ...BELOW])}
${label(jar.color, 0, width)}<path d="M0 14 H${width}" stroke="${INK}" stroke-width="7"/>${side(jar, width * 0.25)}${side(jar, width * 0.75)}${front(jar, middle)}${sides}</svg>`;
}

/** The jar as a flat picture, for when there is no 3D. */
export function drawFlat(jar, isBack) {
  const shade = `fill="${INK}" opacity=".2"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -98 416 606"><defs><clipPath id="glass"><path d="${GLASS}"/></clipPath><clipPath id="lid"><path d="${LID}"/></clipPath></defs>
<g clip-path="url(#glass)">${contents(jar.spice, 0, 400)}${place(jar.spice, 200, [...AROUND_SEAL, ...BELOW.slice(3, 7)])}${label(jar.color, 0, 400)}${isBack ? back(jar, 200) : front(jar, 200)}
<rect x="358" width="42" height="510" ${shade}/><path d="M40 92 Q26 104 26 128 V186" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".85"/></g>
<path d="${GLASS}" fill="none" stroke="${INK}" stroke-width="8"/><g clip-path="url(#lid)"><rect x="30" y="-96" width="340" height="116" fill="${jar.color}"/>${lidRibs(36, 328, 20.5)}<rect x="326" y="-96" width="44" height="116" ${shade}/></g>
<path d="${LID}" fill="none" stroke="${INK}" stroke-width="8"/></svg>`;
}

/** The top of the lid: the logo's seal again. */
export function drawLid(jar) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200"><rect x="-100" y="-100" width="200" height="200" fill="${jar.color}"/><circle r="76" fill="${jar.seal}" stroke="${INK}" stroke-width="6"/>${logo(jar, 0, 0)}</svg>`;
}

/** The board on top of a rack. Its shape is part of the picture. */
export function drawSign(text, color) {
  const shape = (inset) => `M${inset} ${150 - inset} V${62 + inset * 0.4} Q${inset} ${44 + inset} ${20 + inset} ${42 + inset} Q500 ${-22 + inset * 1.5} ${980 - inset} ${42 + inset} Q${1000 - inset} ${44 + inset} ${1000 - inset} ${62 + inset * 0.4} V${150 - inset}Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 150"><path d="${shape(4)}" fill="${color}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="${shape(16)}" fill="none" stroke="${CREAM}" stroke-width="4" stroke-linejoin="round"/>
<text x="500" y="107" font-family="Bungee" font-size="60" letter-spacing="2" text-anchor="middle" fill="${CREAM}">${text}</text></svg>`;
}

/** A wooden scoop on its side, and the chili that fell out of it. 580 x 210. */
export function drawSpill() {
  const random = (n) => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };
  const line = `stroke="${INK}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"`;
  const grains = (count, seed, cx, cy, rx, ry, colors, size) => Array.from({ length: count }, (_, i) => {
    const at = random(seed + i) * 2 * Math.PI;
    const far = Math.sqrt(random(seed + i + 0.5));
    return `<ellipse cx="${(cx + rx * far * Math.cos(at)).toFixed(1)}" cy="${(cy + ry * far * Math.sin(at)).toFixed(1)}" rx="${size}" ry="${size * 0.62}" fill="${colors[i % colors.length]}" transform="rotate(${Math.round(random(seed + i + 0.2) * 180)} ${(cx + rx * far * Math.cos(at)).toFixed(1)} ${(cy + ry * far * Math.sin(at)).toFixed(1)})"/>`;
  }).join('');
  const loose = [[14, 190], [44, 178], [66, 196], [452, 196], [488, 188], [30, 168]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${RED}" stroke="${INK}" stroke-width="5"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 210">
<path d="M402 104 L540 52 Q566 46 571 66 Q575 84 552 92 L420 144Z" fill="#d9a65b" ${line}/><circle cx="545" cy="72" r="7" fill="${INK}"/>
<path d="M226 92 Q232 74 262 74 L372 74 Q424 78 430 122 Q430 176 372 184 L262 190 Q222 186 214 150Z" fill="#d9a65b" ${line}/>
<path d="M352 92 Q402 96 408 126" fill="none" stroke="#f0cb8d" stroke-width="10" stroke-linecap="round"/>
<ellipse cx="238" cy="134" rx="34" ry="56" fill="#8a5226" ${line} transform="rotate(8 238 134)"/>
<path d="M78 198 Q92 158 138 146 Q176 112 226 102 Q262 112 264 148 Q268 184 292 198Z" fill="${RED}" ${line}/>
<g>${grains(46, 3, 186, 166, 74, 26, ['#e8694a', YELLOW, '#8f1d1a', '#e8694a'], 8)}</g>
${loose}</svg>`;
}

/** A group's name on the front of a shelf. */
export function drawTag({ text, color }, ink, ratio) {
  const width = 100 * ratio;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 100"><rect x="5" y="5" width="${width - 10}" height="90" rx="14" fill="${color}" stroke="${INK}" stroke-width="10"/>
<text x="${width / 2}" y="73" font-family="Bungee" font-size="62" letter-spacing="7" text-anchor="middle" fill="${ink}">${text.toUpperCase().replace('&', '&amp;')}</text></svg>`;
}

export const SIGNS = { sign: ['FULL-STACK SPICE CO.', RED], 'sign-grocery': ['HERBS &amp; SPICES', TEAL] };
