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
  openedSize: { width: 266, height: 382 },
};

// Racks are pictures of their own, about 2 to 1 (RackCaptureApp)
const RACK_FRAME = { width: 360, height: 270 };

// Bump after re-capturing, so browsers don't reuse cached images.
const SPRITE_VERSION = 6;

export function getShelfFrame(product) {
  if (product.kind === 'spice-rack') return RACK_FRAME;
  return product.placement === 'hanging-left' ? HANGING_FRAME : ROW_FRAME;
}

/**
 * How an opened card lines up with its shelf slot.
 * - scale: card scale at which the product matches its shelf size
 * - offsetY: the product's visual center sits this far below the slot's center (px)
 */
export function getLanding(product) {
  return { scale: product.returnScale ?? 0.7, offsetY: product.focusYOffset ?? 50 };
}

/** Stills are named after the model, so products sharing a model share images. */
export function getModelName(modelPath) {
  return modelPath.split('/').pop().replace(/\.glb$/, '');
}

/** @param {'shelf' | 'front' | 'back'} view */
export function getStillUrl(product, view) {
  return `/models/sprites/${getModelName(product.modelPath)}_${view}.webp?v=${SPRITE_VERSION}`;
}
