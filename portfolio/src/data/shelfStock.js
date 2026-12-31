/**
 * Groceries that fill each shelf around Ethan's products, by aisle and row. They are only
 * scenery. Art: art/stock/stock.html, built with `npm run stock`.
 *
 * Each aisle sells one kind of thing. Names run left to right, and each one gets two
 * places in a row, like real shelves.
 */
export const SHELF_STOCK = {
  // Cereal, like Ethan's project boxes
  featured: [
    ['rice', 'bran', 'corn', 'granola', 'rings', 'berry', 'cocoa'],
    ['berry', 'rings', 'granola', 'corn', 'cocoa', 'rice', 'bran'],
    ['cocoa', 'corn', 'bran', 'rings', 'berry', 'granola', 'rice'],
  ],
  // The milk and juice fridge, like his job cartons
  skills: [
    ['strawberry', 'chocolate', 'milk', 'oat', 'milk', 'strawberry', 'chocolate'],
    ['orange', 'apple', 'orange', 'apple', 'orange', 'apple', 'orange'],
    ['oat', 'milk', 'chocolate', 'strawberry', 'oat', 'milk', 'chocolate'],
  ],
  // Pantry, under the spice racks: cans and jars, then bottles and bags
  ingredients: [
    null,
    ['beans', 'tomatoes', 'beans', 'sweetcorn', 'honey', 'jam', 'pickles'],
    ['vinegar', 'soy', 'oil', 'vinegar', 'flour', 'sugar', 'rice-bag'],
  ],
};

// Bump after rebuilding the art, so browsers don't reuse cached images.
const STOCK_VERSION = 1;

export const getStockUrl = (name) => `/models/stock/${name}.webp?v=${STOCK_VERSION}`;
