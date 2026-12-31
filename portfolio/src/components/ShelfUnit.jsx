import { useLayoutEffect, useRef, useState } from 'react';
import ShelfProduct from './ShelfProduct';
import ShelfStock from './ShelfStock';
import { getShelfFrame } from '../data/shelfFrames';
import { getStockUrl, SHELF_STOCK, STOCK_RACKS } from '../data/shelfStock';

// Plank positions as a fraction of the shelf height (bottom edge of each plank)
const PLANKS = [2 / 3, 1 / 3, 0];
const SIDE_PANELS = 60; // both of them, 30px each
const ITEM_WIDTH = 110; // a box on the shelf
const MIN_GAP = 7;
const SLOT_WIDTH = getShelfFrame({}).width;
const RACK_WIDTH = getShelfFrame({ kind: 'spice-rack' }).width;
const RACK_RATIO = 2.16; // width to height of the pictures
const BEAM_AND_PLANK = 46; // what a row loses to the wood above and below it
const OVERLAP = 3; // neighboring cabinets share their outline

const INITIAL = { itemScale: 1, pitch: 120, places: 9, racks: 3, rackScale: 0.95, rackGap: 18, planks: ['66%', '33%', '0px'], width: 1140, neighbors: 0 };

/** The largest odd number of things that fit, so one is always in the middle. */
const oddFit = (space, size) => {
  const count = Math.max(1, Math.floor(space / size));
  return count % 2 ? count : count - 1;
};

/** Spreads whole items across the shelf, so nothing is cut off at the sides. */
function measure(el) {
  const itemScale = Number(getComputedStyle(el).getPropertyValue('--shelf-item-scale')) || 1;
  const width = el.offsetWidth;
  const inner = width - SIDE_PANELS;
  const places = oddFit(inner, ITEM_WIDTH * itemScale + MIN_GAP);
  // As big as the shelf's height allows
  const rackWidth = Math.min(RACK_WIDTH, inner, (el.offsetHeight / 3 - BEAM_AND_PLANK) * RACK_RATIO);
  const racks = Math.max(1, Math.floor(inner / rackWidth));
  const rackScale = rackWidth / (RACK_WIDTH * itemScale);
  return {
    itemScale,
    width,
    places,
    pitch: inner / places,
    racks,
    rackScale,
    rackGap: (inner / racks - rackWidth) / rackScale,
    planks: PLANKS.map((plank) => `${Math.round(plank * el.offsetHeight)}px`),
    neighbors: Math.ceil((el.parentElement.offsetWidth - width) / 2 / width),
  };
}

function Cabinet({ children }) {
  return (
    <div className="shelf-cabinet">
      <div className="shelf-outline" />
      <div className="shelf-back" />
      <div className="shelf-panel-left" />
      <div className="shelf-panel-right" />
      <div className="shelf-top-beam" />
      {PLANKS.map((plank) => (
        <div key={plank} className={`shelf-plank${plank === 0 ? ' shelf-plank-bottom' : ''}`} style={{ bottom: `${plank * 100}%` }} />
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
  const { itemScale, pitch, places, racks, rackScale, rackGap, planks, width, neighbors } = layout;

  useLayoutEffect(() => {
    const el = unitRef.current;
    const update = () => setLayout(measure(el));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    observer.observe(el.parentElement);
    return () => observer.disconnect();
  }, []);

  const hangingItem = aisle.products.find((p) => p.placement === 'hanging-left');
  const rows = PLANKS.map((_, ri) => aisle.products.filter((p) => p !== hangingItem && p.shelfPosition.row === ri));

  const renderProduct = (product) => (
    <ShelfProduct
      key={product.id}
      product={product}
      index={aisle.products.indexOf(product)}
      isOpen={openId === product.id}
      isBrowsing={isBrowsing}
      onOpen={onOpen}
      onRegisterRef={onRegisterItemRef}
    />
  );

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
            {products.map(renderProduct)}
          </div>
        )}
      </div>
    );
  };

  const sides = Array.from({ length: neighbors }, (_, i) => [-(i + 1), i + 1]).flat();

  return (
    <>
      <div className="shelf-neighbors" aria-hidden="true">
        {sides.map((side) => (
          <div key={side} className="shelf-neighbor" style={{ left: `calc(50% + ${side * (width - OVERLAP)}px)` }}>
            <Cabinet>
              <div className="shelf-content">{rows.map((row, ri) => renderRow(row, ri, side))}</div>
            </Cabinet>
          </div>
        ))}
      </div>
      <div className="shelf-unit" ref={unitRef}>
        <Cabinet>
          <div className="shelf-content">{rows.map((row, ri) => renderRow(row, ri, 0))}</div>
          {hangingItem && (
            // The store tote, on a nail in the top shelf. The nail comes first so it shows
            // behind the handles. Its framing is in shelfFrames.js.
            <div className="shelf-hanging-item" style={{ '--plank': PLANKS[0] }}>
              <div className="shelf-nail" />
              {renderProduct(hangingItem)}
            </div>
          )}
        </Cabinet>
      </div>
    </>
  );
}
