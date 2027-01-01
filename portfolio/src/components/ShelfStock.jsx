import { memo } from 'react';
import { getStockUrl, STOCK_SIZE } from '../data/shelfStock';

const mod = (n, size) => ((n % size) + size) % size;

/** A number from -1 to 1 that looks random but is the same on every visit. */
const wobble = (seed) => {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return 2 * (x - Math.floor(x)) - 1;
};

const PRICES = ['2 for 1', '99¢', '$3.29', '$2.49', 'Sale', '$1.89', '3 for $5'];

/**
 * Scenery between and beside the products of one shelf. Places are counted from the
 * middle. Products sit on every second place, and stock takes the ones that are left.
 *
 * Shoppers have been through, so nothing is lined up perfectly, and a second row shows
 * behind the first.
 */
const ShelfStock = memo(function ShelfStock({ stock, seed, shift, places, pitch, productCount, bottom }) {
  if (!stock) return null;
  const taken = new Set(Array.from({ length: productCount }, (_, i) => 2 * i - (productCount - 1)));
  const slots = Array.from({ length: places }, (_, i) => i - (places - 1) / 2).filter((slot) => !taken.has(slot));

  return (
    <div className="shelf-stock" style={{ bottom }} aria-hidden="true">
      {slots.map((slot) => {
        // Two places each, with the middle one at the center of the list
        const name = stock[mod(Math.floor((slot + stock.length) / 2) + shift, stock.length)];
        const n = seed * 31 + slot;
        const back = Math.max(0, wobble(n + 0.3)) * 5; // how far it was pushed in
        const style = {
          left: `calc(50% + ${slot * pitch + wobble(n) * 3}px)`,
          bottom: back,
          '--size': (STOCK_SIZE[name] ?? 1) * (1 - back * 0.004),
          '--lean': `${wobble(n + 0.6) * 0.8}deg`,
        };
        return (
          <div key={slot} className="shelf-stock-item" style={style}>
            <img className="shelf-stock-behind" src={getStockUrl(`${name}_behind`)} alt="" draggable={false} width={220} height={270} style={{ '--slide': `${7 + wobble(n + 0.9) * 3}px` }} />
            <div className="shelf-contact" />
            <img src={getStockUrl(name)} alt="" draggable={false} width={220} height={270} />
          </div>
        );
      })}
      {/* Cards on the front of the shelf. Only ordinary groceries have a price. */}
      {slots.filter((slot) => wobble(seed * 17 + slot + 0.2) > -0.1).map((slot) => (
        <span key={`price ${slot}`} className="shelf-price" style={{ left: `calc(50% + ${slot * pitch}px)` }}>
          {PRICES[mod(Math.floor(wobble(seed * 13 + slot + 0.4) * 50), PRICES.length)]}
        </span>
      ))}
    </div>
  );
});

export default ShelfStock;
