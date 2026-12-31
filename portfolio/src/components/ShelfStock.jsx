import { memo } from 'react';
import { getStockUrl } from '../data/shelfStock';

const REACH = 7; // places on each side of the middle, enough for the smallest items

/**
 * Scenery between and beside the products of one shelf. Products sit on every second
 * place, counted from the middle, and stock takes the places that are left.
 */
const ShelfStock = memo(function ShelfStock({ stock, productCount, bottom }) {
  if (!stock) return null;
  const taken = new Set(Array.from({ length: productCount }, (_, i) => 2 * i - (productCount - 1)));
  const slots = Array.from({ length: 2 * REACH }, (_, i) => i - REACH).filter((slot) => !taken.has(slot));

  return (
    <div className="shelf-stock" style={{ bottom }} aria-hidden="true">
      {slots.map((slot) => (
        <div key={slot} className="shelf-stock-item" style={{ '--slot': slot }}>
          <div className="shelf-contact" />
          <img
            src={getStockUrl(stock[Math.floor((slot + REACH) / 2)])}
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
