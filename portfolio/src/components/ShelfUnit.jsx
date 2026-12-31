import { useLayoutEffect, useRef, useState } from 'react';
import ShelfProduct from './ShelfProduct';
import ShelfStock from './ShelfStock';
import { SHELF_STOCK } from '../data/shelfStock';

// Plank positions as a fraction of the shelf height (bottom edge of each plank)
const PLANKS = [2 / 3, 1 / 3, 0];
const SIDE_PANELS = 60; // both of them, 30px each
const ITEM_WIDTH = 110; // a box on the shelf
const MIN_GAP = 7;
const RACK_WIDTH = 220;
const RACK_MIN_SCALE = 0.87;
const OVERLAP = 3; // neighboring cabinets share their outline

const INITIAL = { itemScale: 1, pitch: 120, places: 9, racks: 5, rackScale: 0.98, planks: ['66%', '33%', '0px'], width: 1140, neighbors: 0 };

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
  const racks = oddFit(inner, RACK_WIDTH * itemScale * RACK_MIN_SCALE);
  return {
    itemScale,
    width,
    places,
    pitch: inner / places,
    racks,
    rackScale: inner / (racks * RACK_WIDTH * itemScale),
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

/** Dimmed copies of a product, `count` on each side of the original. */
const withCopies = (product, count) => Array.from({ length: 2 * count + 1 }, (_, i) => (
  i === count ? product : { ...product, id: `${product.id}-copy-${i}`, decorative: true }
));

/** One aisle's shelves: the cabinet with Ethan's products, and more of the aisle beside it. */
export default function ShelfUnit({ aisle, openId, isBrowsing, onOpen, onRegisterItemRef }) {
  const unitRef = useRef(null);
  const [layout, setLayout] = useState(INITIAL);
  const { itemScale, pitch, places, racks, rackScale, planks, width, neighbors } = layout;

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
    let products = side === 0 ? row : [];
    if (isRacks) {
      products = withCopies(row[0], (racks - 1) / 2);
      if (side !== 0) products = products.map((p) => ({ ...p, id: `${p.id}-side-${side}`, decorative: true }));
    }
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
              // One place is left for stock between two products. Racks stand side by side.
              gap: isRacks ? 0 : 2 * pitch - RACK_WIDTH * itemScale,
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
            // The store tote, on a nail at the shelf's left edge. The nail comes first so it
            // shows behind the handles. Its framing is in shelfFrames.js.
            <div className="shelf-hanging-item">
              <div className="shelf-nail" />
              {renderProduct(hangingItem)}
            </div>
          )}
        </Cabinet>
      </div>
    </>
  );
}
