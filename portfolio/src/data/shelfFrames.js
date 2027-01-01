/**
 * How a 3D product is framed in its shelf still. Shared by the shelf (ShelfProduct)
 * and the capture page (ShelfCaptureApp), so the picture always matches its slot.
 * Plain JS with no imports: scripts/capture-sprites.mjs loads it in Node.
 *
 * - width/height: slot size in CSS px
 * - scaleMultiplier: shelf size relative to the product's modelScale
 * - anchorTopY: pin the model's TOP at this world height (hanging items);
 *   null puts its bottom on the plank
 * - pivot/hover: how the still grows under the pointer
 * - hit: the part of the slot that takes the pointer, fitted to the picture
 * - openedSize: the product's size in its opened card at scale 1 (see openedLayout)
 */
const ROW_FRAME = {
  width: 220,
  height: 270,
  scaleMultiplier: 0.75,
  anchorTopY: null,
  pivot: '50% 98%',
  hover: 'scale(1.15)',
  hit: { left: '20%', width: '60%', top: '35%', height: '65%' },
  openedSize: { width: 170, height: 246 },
};

const HANGING_FRAME = {
  width: 380,
  height: 400,
  scaleMultiplier: 0.66,
  anchorTopY: 2.5,
  pivot: '50% 9%', // the nail: the tote grows downward from it
  hover: 'scale(1.05)',
  hit: { left: '18%', width: '64%', top: '8%', height: '85%' },
  openedSize: { width: 272, height: 404 },
};

// Racks are pictures of their own, about 2 to 1 (RackCaptureApp)
const RACK_FRAME = { width: 360, height: 168 };

// Bump after re-capturing, so browsers don't reuse cached images.
const SPRITE_VERSION = 13;

export function getShelfFrame(product) {
  if (product.kind === 'spice-rack') return RACK_FRAME;
  return product.placement === 'hanging-left' ? HANGING_FRAME : ROW_FRAME;
}

/**
 * How an opened card lines up with its shelf slot, for each shape of model. Measured from
 * the stills. `npm run verify` checks them, so a new shape or framing needs new numbers.
 * - scaleX/scaleY: card scale at which the product matches its shelf size. They differ a
 *   little because the shelf still is photographed from slightly above.
 * - offsetY: the product's visual center sits this far below the slot's center (px)
 */
const LANDINGS = {
  cereal_box: { scaleX: 0.698, scaleY: 0.687, offsetY: 53.7 },
  carton: { scaleX: 0.632, scaleY: 0.638, offsetY: 51.4 },
  bag: { scaleX: 0.872, scaleY: 0.887, offsetY: 5.7 },
};

export function getLanding(product) {
  const shape = Object.keys(LANDINGS).find((name) => getModelName(product.modelPath ?? '').startsWith(name));
  return LANDINGS[shape] ?? LANDINGS.cereal_box;
}

/** Stills are named after the model, so products sharing a model share images. */
export function getModelName(modelPath) {
  return modelPath.split('/').pop().replace(/\.glb$/, '');
}

/** @param {'shelf' | 'front' | 'back'} view */
export function getStillUrl(product, view) {
  return `/models/sprites/${getModelName(product.modelPath)}_${view}.webp?v=${SPRITE_VERSION}`;
}
