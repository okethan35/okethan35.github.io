/**
 * Session-scoped override for the 3D experience.
 *
 * When device detection routes a desktop user to the UnsupportedDevicePanel
 * (e.g. Chrome is falling back to a software renderer like "Microsoft Basic
 * Render Driver"), the user can click "View anyway" to force the full 3D path.
 * It may run slowly on software rendering, but lets them preview the experience.
 *
 * Kept in its own tiny module so App.jsx can flip the flag WITHOUT importing
 * GroceryStore3D (and the heavy three.js bundle) into the eager App chunk,
 * preserving ShelfScreen's lazy loading.
 */
let forced = false;

export function setForced3D(value = true) {
  forced = value;
}

export function isForced3D() {
  return forced;
}
