/**
 * Groceries that fill each shelf around Ethan's products, by aisle and row. They are only
 * scenery. Art: art/stock/stock.html, built with `npm run stock`.
 *
 * About half are Asian groceries, like in the kitchen Ethan grew up with. Each aisle sells
 * one kind of thing. Names run left to right, and each one gets two places in a row, like
 * real shelves.
 */
export const SHELF_STOCK = {
  // Cereal and snacks, like Ethan's project boxes
  featured: [
    ['rice', 'noodles', 'corn', 'prawn', 'sticks', 'berry', 'cocoa'],
    ['berry', 'sticks', 'prawn', 'corn', 'cocoa', 'rice', 'noodles'],
    ['cocoa', 'corn', 'noodles', 'sticks', 'berry', 'prawn', 'rice'],
  ],
  // The drinks fridge, like his job cartons
  skills: [
    ['strawberry', 'milktea', 'milk', 'soymilk', 'milk', 'strawberry', 'milktea'],
    ['orange', 'lychee', 'orange', 'lychee', 'orange', 'lychee', 'orange'],
    ['soymilk', 'milk', 'milktea', 'strawberry', 'soymilk', 'milk', 'milktea'],
  ],
  // Pantry, around the spice racks: cans and jars above, bottles and bags below
  ingredients: [
    ['coconut', 'tomatoes', 'coconut', 'sweetcorn', 'honey', 'chili', 'kimchi'],
    null,
    ['fish-sauce', 'soy', 'sesame', 'fish-sauce', 'jasmine', 'sugar', 'flour'],
  ],
};

// How big each one is next to a full-size box, so a shelf isn't all one height.
export const STOCK_SIZE = {
  corn: 1, sticks: 0.9, cocoa: 0.89, berry: 0.97, prawn: 0.94, rice: 0.99, noodles: 0.92,
  milk: 1, milktea: 0.93, soymilk: 0.97, orange: 1, lychee: 0.92, strawberry: 0.88,
  coconut: 0.95, honey: 0.96, soy: 0.95, 'fish-sauce': 0.9, sugar: 0.88,
};

// Racks of ordinary spices beside Ethan's
export const STOCK_RACKS = ['rack_a', 'rack_b'];

// Bump after rebuilding the art, so browsers don't reuse cached images.
const STOCK_VERSION = 12;

export const getStockUrl = (name) => `/models/stock/${name}.webp?v=${STOCK_VERSION}`;
