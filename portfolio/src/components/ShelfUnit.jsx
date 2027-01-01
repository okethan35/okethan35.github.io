import { useLayoutEffect, useRef, useState } from 'react';
import ShelfProduct from './ShelfProduct';
import ShelfStock from './ShelfStock';
import { getShelfFrame } from '../data/shelfFrames';
import { getWindowShape } from '../utils/windowShape';
import { getStockUrl, SHELF_STOCK, STOCK_RACKS } from '../data/shelfStock';

/** Plank positions as a fraction of the shelf height (bottom edge of each plank). */
const getPlanks = (count) => Array.from({ length: count }, (_, i) => (count - 1 - i) / count);
const ITEM_WIDTH = 110; // a box on the shelf
const PLANK_TOPS = ['5px', '12px', '22px']; // how much of each plank's top shows, from the highest down
const MIN_GAP = 7;
const SLOT_WIDTH = getShelfFrame({}).width;
const RACK_WIDTH = getShelfFrame({ kind: 'spice-rack' }).width;
const RACK_RATIO = 2.16; // width to height of the pictures
const BOX_HEIGHT = 172;
const PLANK_SPACE = 34; // a plank, the beam and a little air above the boxes
const HANGING_PLACES = 7; // with fewer, the tote would cover a product, so it stands in a row
const TOTE_SCALE = 0.5; // standing in a row, next to the boxes
const BEAM_AND_PLANK = 46; // what a row loses to the wood above and below it
const OVERLAP = 3; // neighboring cabinets share their outline

const INITIAL = { shape: 'full', itemScale: 1, pitch: 120, places: 9, racks: 3, rackScale: 0.95, rackGap: 18, planks: ['67%', '33%', '0px'], width: 1140, neighbors: 0 };

/** The largest odd number of things that fit, so one is always in the middle. */
const oddFit = (space, size) => {
  const count = Math.max(1, Math.floor(space / size));
  return count % 2 ? count : count - 1;
};

/** Spreads whole items across the shelf, so nothing is cut off at the sides. */
function measure(el) {
  const shape = getWindowShape();
  const style = getComputedStyle(el);
  const width = el.offsetWidth;
  const inner = width - 2 * parseFloat(style.getPropertyValue('--side-panel'));
  const planks = getPlanks(shape === 'short' ? 2 : 3);
  const rowHeight = el.offsetHeight / planks.length;
  // Phones fit the boxes to the shelf. Bigger windows go in steps (GroceryStore3D.css).
  const heightScale = Math.min(1.15, (rowHeight - PLANK_SPACE) / BOX_HEIGHT);
  const itemScale = {
    phone: Math.min(heightScale, (inner / 3 - MIN_GAP) / ITEM_WIDTH),
    short: heightScale,
    full: Number(style.getPropertyValue('--shelf-item-scale')) || 1,
  }[shape];
  const places = shape === 'phone' ? 3 : oddFit(inner, ITEM_WIDTH * itemScale + MIN_GAP);
  // As big as the shelf's height allows
  const rackWidth = Math.min(RACK_WIDTH * Math.max(1, itemScale), Math.max(RACK_WIDTH, inner / 3), inner, (rowHeight - BEAM_AND_PLANK) * RACK_RATIO);
  const racks = Math.max(1, Math.floor(inner / rackWidth));
  const rackScale = rackWidth / (RACK_WIDTH * itemScale);
  return {
    shape,
    itemScale,
    width,
    places,
    pitch: inner / places,
    racks,
    rackScale,
    rackGap: (inner / racks - rackWidth) / rackScale,
    planks: planks.map((plank) => `${Math.round(plank * el.offsetHeight)}px`),
    neighbors: Math.ceil((el.parentElement.offsetWidth - width) / 2 / width),
  };
}

/** Which products stand on each shelf. Narrow shelves share them out evenly, with the tote among them. */
function getRows(products, isToteHanging, rowCount) {
  if (products.some((p) => p.fillsRow)) return Array.from({ length: rowCount }, (_, ri) => products.filter((p) => Math.min(p.shelfPosition.row, rowCount - 1) === ri));
  const standing = !isToteHanging ? [...products].sort((a, b) => Boolean(a.placement) - Boolean(b.placement)) : products.filter((p) => !p.placement);
  const perRow = Math.ceil(standing.length / rowCount);
  return Array.from({ length: rowCount }, (_, ri) => (isToteHanging
    ? standing.filter((p) => p.shelfPosition.row === ri)
    : standing.slice(ri * perRow, (ri + 1) * perRow)));
}

function Cabinet({ planks, children }) {
  return (
    <div className="shelf-cabinet">
      <div className="shelf-outline" />
      <div className="shelf-back" />
      <div className="shelf-panel-left" />
      <div className="shelf-panel-right" />
      <div className="shelf-top-beam" />
      <div className="shelf-awning" />
      {planks.map((plank, i) => (
        <div key={plank} className={`shelf-plank${i === planks.length - 1 ? ' shelf-plank-bottom' : ''}`} style={{ bottom: `${(100 * (planks.length - 1 - i)) / planks.length}%`, '--top': PLANK_TOPS[i + 3 - planks.length] }} />
      ))}
      {children}
    </div>
  );
}

/** A full shelf of racks, with Ethan's near the middle of the middle cabinet. */
const rackRow = (rack, count, side) => Array.from({ length: count }, (_, i) => {
  const middle = Math.floor(count / 2);
  if (side === 0 && i === middle) return rack;
  const n = i > middle ? i - 1 : i; // so the racks beside Ethan's differ
  return { ...rack, id: `rack-${side}-${i}`, decorative: true, previewImage: getStockUrl(STOCK_RACKS[n % STOCK_RACKS.length]) };
});

/** One aisle's shelves: the cabinet with Ethan's products, and more of the aisle beside it. */
export default function ShelfUnit({ aisle, openId, isBrowsing, onOpen, onRegisterItemRef }) {
  const unitRef = useRef(null);
  const [layout, setLayout] = useState(INITIAL);
  const { shape, itemScale, pitch, places, racks, rackScale, rackGap, planks, width, neighbors } = layout;

  useLayoutEffect(() => {
    const el = unitRef.current;
    const update = () => setLayout(measure(el));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    observer.observe(el.parentElement);
    return () => observer.disconnect();
  }, []);

  const isToteHanging = shape === 'full' && places >= HANGING_PLACES;
  const hangingItem = isToteHanging && aisle.products.find((p) => p.placement === 'hanging-left');
  const rows = getRows(aisle.products, isToteHanging, planks.length);
  const scaleStyle = shape === 'full' ? undefined : { '--shelf-item-scale': itemScale };

  const renderProduct = (product, isStanding = false) => (
    <ShelfProduct
      key={product.id}
      product={product}
      index={aisle.products.indexOf(product)}
      isOpen={openId === product.id}
      isBrowsing={isBrowsing}
      onOpen={onOpen}
      onRegisterRef={onRegisterItemRef}
      isStanding={isStanding}
    />
  );

  // The tote's picture is bigger than a box's, so it gets a box's place and shrinks into it.
  const renderInRow = (product) => (product.placement ? (
    <div key={product.id} className="shelf-tote-place" style={{ width: SLOT_WIDTH * itemScale, '--shelf-item-scale': itemScale * TOTE_SCALE }}>
      {renderProduct(product, true)}
    </div>
  ) : renderProduct(product));

  // `side` is 0 for the middle cabinet, -1 for the one to its left, and so on.
  const renderRow = (row, ri, side) => {
    const isRacks = row[0]?.fillsRow;
    const ownProducts = side === 0 ? row : [];
    const products = isRacks ? rackRow(row[0], racks, side) : ownProducts;
    return (
      <div key={ri}>
        <ShelfStock
          stock={SHELF_STOCK[aisle.id]?.[ri]}
          seed={ri + 3 * side + aisle.id.length}
          shift={5 * side} // carries on where the cabinet beside it ends
          places={places}
          pitch={pitch}
          productCount={products.length}
          bottom={planks[ri]}
        />
        {products.length > 0 && (
          <div
            className="shelf-product-row"
            style={{
              bottom: planks[ri],
              // One place is left for stock between two products.
              gap: isRacks ? rackGap : 2 * pitch - SLOT_WIDTH * itemScale,
              transform: isRacks ? `scale(${rackScale})` : undefined,
            }}
          >
            {products.map(renderInRow)}
          </div>
        )}
      </div>
    );
  };

  const sides = Array.from({ length: neighbors }, (_, i) => [-(i + 1), i + 1]).flat();

  return (
    <>
      <div className="shelf-neighbors" aria-hidden="true" style={scaleStyle}>
        {sides.map((side) => (
          <div key={side} className="shelf-neighbor" style={{ left: `calc(50% + ${side * (width - OVERLAP)}px)` }}>
            <Cabinet planks={planks}>
              <div className="shelf-content">{rows.map((row, ri) => renderRow(row, ri, side))}</div>
            </Cabinet>
          </div>
        ))}
      </div>
      <div className="shelf-unit" ref={unitRef} style={scaleStyle}>
        <Cabinet planks={planks}>
          <div className="shelf-content">{rows.map((row, ri) => renderRow(row, ri, 0))}</div>
          {hangingItem && (
            // The store tote, on a nail in the top shelf. The nail comes first so it shows
            // behind the handles. Its framing is in shelfFrames.js.
            <div className="shelf-hanging-item" style={{ '--plank': 1 - 1 / planks.length }}>
              <div className="shelf-nail" />
              {renderProduct(hangingItem)}
            </div>
          )}
        </Cabinet>
      </div>
    </>
  );
}
