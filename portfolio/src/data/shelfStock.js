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
  // Pantry, around the spice racks: cans and jars above, bottles and bags below
  ingredients: [
    ['beans', 'tomatoes', 'beans', 'sweetcorn', 'honey', 'jam', 'pickles'],
    null,
    ['vinegar', 'soy', 'oil', 'vinegar', 'flour', 'sugar', 'rice-bag'],
  ],
};

// How big each one is next to a full-size box, so a shelf isn't all one height.
export const STOCK_SIZE = {
  corn: 1, rings: 0.93, cocoa: 0.89, berry: 0.97, granola: 0.86, rice: 0.99, bran: 0.91,
  milk: 1, chocolate: 0.93, oat: 0.97, orange: 1, apple: 0.92, strawberry: 0.88,
  beans: 0.95, honey: 0.96, soy: 0.95, vinegar: 0.9, sugar: 0.88,
};

// Racks of ordinary spices beside Ethan's
export const STOCK_RACKS = ['rack_a', 'rack_b'];

// Bump after rebuilding the art, so browsers don't reuse cached images.
const STOCK_VERSION = 5;

export const getStockUrl = (name) => `/models/stock/${name}.webp?v=${STOCK_VERSION}`;
