/**
 * Session-wide "View 3D anyway" switch, set from the notice shown on phones and tablets.
 */
let forced = false;

export function setForced3D(value = true) {
  forced = value;
}

export function isForced3D() {
  return forced;
}
