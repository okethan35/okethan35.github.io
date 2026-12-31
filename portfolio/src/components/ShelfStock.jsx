import { memo } from 'react';
import { getStockUrl } from '../data/shelfStock';

const mod = (n, size) => ((n % size) + size) % size;

/**
 * Scenery between and beside the products of one shelf. Places are counted from the
 * middle. Products sit on every second place, and stock takes the ones that are left.
 */
const ShelfStock = memo(function ShelfStock({ stock, shift, places, pitch, productCount, bottom }) {
  if (!stock) return null;
  const taken = new Set(Array.from({ length: productCount }, (_, i) => 2 * i - (productCount - 1)));
  const slots = Array.from({ length: places }, (_, i) => i - (places - 1) / 2).filter((slot) => !taken.has(slot));

  return (
    <div className="shelf-stock" style={{ bottom }} aria-hidden="true">
      {slots.map((slot) => (
        <div key={slot} className="shelf-stock-item" style={{ left: `calc(50% + ${slot * pitch}px)` }}>
          <div className="shelf-contact" />
          <img
            // Two places each, with the middle one at the center of the list
            src={getStockUrl(stock[mod(Math.floor((slot + stock.length) / 2) + shift, stock.length)])}
            alt=""
            draggable={false}
            width={220}
            height={270}
          />
        </div>
      ))}
    </div>
  );
});

export default ShelfStock;
