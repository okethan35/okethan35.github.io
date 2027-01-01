import { useEffect, useRef, useState } from 'react';
import { CEILING_LAMP, FLOOR_TILE, getHorizon } from '../utils/roomPerspective';

/**
 * The rest of the store, going back behind the checkout. One still drawing in the same
 * perspective as the floor and ceiling in ShelfBackground.css: everything shrinks toward
 * one spot at eye level. `depth` is how big things look there: 1 at the shelves, 0 at
 * infinity.
 */
const TILE = FLOOR_TILE / 2;
const BACK = 0.24;         // the far wall
const ROWS_START = 0.66;   // where the shelf rows begin
const ROWS_END = 0.3;
const ROW_WIDTH = 190;
const ROW_SPACING = 560;
const ROW_TOP = -215;      // from eye level, at depth 1
const SIGNS = ['#F0544F', '#1FA9A4', '#F4C542', '#F4C542', '#1FA9A4', '#F0544F'];
const STOCK = ['#C2352B', '#1FA9A4', '#F3CB74', '#8A4B2A', '#FFF5E0', '#E58A7C', '#24508C', '#7C9A4E'];
const HAZE = [246, 210, 170];

/** Things fade into warm air the further away they are. */
const faded = (hex, depth) => {
  const share = 0.28 + 0.5 * (1 - depth);
  const rgb = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return `rgb(${rgb.map((value, i) => Math.round(value + (HAZE[i] - value) * share)).join(' ')})`;
};
const tileDepth = (row) => 420 / (420 + Math.sin((58 * Math.PI) / 180) * TILE * row);

function draw(width, height, ceiling, floor, slide) {
  const horizon = getHorizon(floor);
  const at = (x, y, depth) => `${(width / 2 + x * depth).toFixed(1)} ${(horizon + y * depth).toFixed(1)}`;
  const faces = [];
  const face = (corners, color, depth, outline) => faces.push({ d: `M${corners.join('L')}Z`, fill: faded(color, depth), outline });
  const floorY = floor - horizon;
  const ceilingY = ceiling - horizon;
  const reach = width / 2 / BACK + TILE;

  // Floor, carrying on where the front one stops
  face([at(-reach, floorY, 1), at(reach, floorY, 1), at(reach, floorY, BACK), at(-reach, floorY, BACK)], '#FFF5E0', 0.75);
  for (let row = 0; tileDepth(row) > BACK; row++) {
    const near = tileDepth(row);
    const far = Math.max(BACK, tileDepth(row + 1));
    const last = Math.ceil(width / 2 / far / TILE) + 1;
    let d = '';
    for (let column = -last; column < last; column++) {
      if ((column + row) % 2 === 0) continue;
      const x = column * TILE + slide(FLOOR_TILE);
      d += `M${at(x, floorY, near)}L${at(x + TILE, floorY, near)}L${at(x + TILE, floorY, far)}L${at(x, floorY, far)}Z`;
    }
    faces.push({ d, fill: faded('#1FA9A4', near) });
  }

  // Ceiling and its lamps
  face([at(-reach, ceilingY, 1), at(reach, ceilingY, 1), at(reach, ceilingY, BACK), at(-reach, ceilingY, BACK)], '#F1DDB4', 0.85);
  const lamps = Math.ceil(reach / CEILING_LAMP);
  for (let i = -lamps; i <= lamps; i++) {
    const x = i * CEILING_LAMP + slide(CEILING_LAMP);
    faces.push({ d: `M${at(x - 52, ceilingY, 1)}L${at(x + 52, ceilingY, 1)}L${at(x + 52, ceilingY, BACK)}L${at(x - 52, ceilingY, BACK)}Z`, fill: '#FFFDF4' });
  }

  // The far wall, with a striped awning over a last shelf
  face([at(-reach, ceilingY, BACK), at(reach, ceilingY, BACK), at(reach, floorY, BACK), at(-reach, floorY, BACK)], '#E07F5F', BACK, true);
  for (let i = Math.floor(-reach / 180); i * 180 < reach; i++) {
    face([at(i * 180, -230, BACK), at(i * 180 + 90, -230, BACK), at(i * 180 + 90, -130, BACK), at(i * 180, -130, BACK)], '#C2352B', 0.4);
    face([at(i * 180 + 90, -230, BACK), at(i * 180 + 180, -230, BACK), at(i * 180 + 180, -130, BACK), at(i * 180 + 90, -130, BACK)], '#FFF5E0', 0.4);
  }

  // Rows of shelves running away from us. The outer ones come first, so nearer ones cover them.
  const count = Math.ceil((width / 2 / ROWS_START + ROW_WIDTH) / ROW_SPACING);
  const rows = Array.from({ length: 2 * count }, (_, i) => i - count + 0.5).sort((a, b) => Math.abs(b) - Math.abs(a));
  rows.forEach((place) => {
    const middle = place * ROW_SPACING;
    const inner = middle - (Math.sign(place) * ROW_WIDTH) / 2; // the side we can see
    const steps = 9;
    const depthAt = (i) => 1 / (1 / ROWS_START + ((1 / ROWS_END - 1 / ROWS_START) * i) / steps);
    face([at(inner, ROW_TOP, ROWS_START), at(inner, ROW_TOP, ROWS_END), at(inner, floorY, ROWS_END), at(inner, floorY, ROWS_START)], '#8A5A2C', 0.6, true);
    for (let shelf = 0; shelf < 4; shelf++) {
      const top = ROW_TOP + 22 + shelf * ((floorY - ROW_TOP - 30) / 4);
      const bottom = top + (floorY - ROW_TOP) / 4 - 34;
      for (let i = 0; i < steps; i++) {
        const [near, far] = [depthAt(i + 0.06), depthAt(i + 0.94)];
        face([at(inner, top, near), at(inner, top, far), at(inner, bottom, far), at(inner, bottom, near)], STOCK[(i * 3 + shelf * 5 + Math.round(Math.abs(middle))) % STOCK.length], near);
      }
      face([at(inner, bottom, ROWS_START), at(inner, bottom, ROWS_END), at(inner, bottom + 10, ROWS_END), at(inner, bottom + 10, ROWS_START)], '#FFF5E0', 0.5);
    }
    // The end of the row, facing us
    const [left, right] = [middle - ROW_WIDTH / 2, middle + ROW_WIDTH / 2];
    const end = (x1, y1, x2, y2, color, outline) => face([at(x1, y1, ROWS_START), at(x2, y1, ROWS_START), at(x2, y2, ROWS_START), at(x1, y2, ROWS_START)], color, ROWS_START, outline);
    const sign = SIGNS[(Math.round(place - 0.5) + 30) % SIGNS.length];
    end(left, ROW_TOP, right, floorY, '#FFF5E0', true);
    end(left, ROW_TOP - 44, right, ROW_TOP, sign, true);
    for (let level = 0; level < 4; level++) {
      const top = ROW_TOP + 22 + level * ((floorY - ROW_TOP - 30) / 4);
      const bottom = top + (floorY - ROW_TOP) / 4 - 34;
      end(left + 14, top - 8, right - 14, bottom, '#BF8A40');
      for (let i = 0; i < 3; i++) end(left + 22 + i * 50, top + 6, left + 66 + i * 50, bottom, STOCK[(level * 2 + Math.round(Math.abs(place) * 2)) % STOCK.length]);
    }
  });
  return faces;
}

export default function StoreView({ aisleIndex, aisleGap }) {
  const ref = useRef(null);
  const [size, setSize] = useState(null);

  useEffect(() => {
    const measure = () => {
      const strip = ref.current.closest('.world-strip-viewport');
      const floor = strip.querySelector('.room-floor').offsetTop;
      const ceiling = strip.querySelector('.room-ceiling').offsetHeight;
      setSize({ width: strip.offsetWidth, floor, ceiling });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const { width = 0, floor = 0, ceiling = 0 } = size ?? {};
  // The tiles and lamps stop wherever the walk leaves them (placeStore)
  const slide = (repeat) => (-aisleIndex * (width + aisleGap)) % repeat;

  return (
    <svg ref={ref} className="store-view" width={width} height={floor} aria-hidden="true">
      {size && draw(width, floor, ceiling, floor, slide).map(({ d, fill, outline }, i) => (
        <path key={i} d={d} fill={fill} stroke={outline ? 'rgba(43, 27, 23, 0.55)' : undefined} strokeWidth="1.5" />
      ))}
      <linearGradient id="floor-shade" x2="0" y2="1">
        <stop stopColor="#5C260E" stopOpacity="0" />
        <stop offset="1" stopColor="#5C260E" stopOpacity="0.3" />
      </linearGradient>
      <rect y={floor - 110} width={width} height="110" fill="url(#floor-shade)" />
    </svg>
  );
}
