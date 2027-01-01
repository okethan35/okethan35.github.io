// Goes up when the pictures change, so browsers load the new ones (npm run spices)
const SPICE_VERSION = 6;

/** A picture of a spice jar: its `wrap` and `lid` for 3D, its `front` and `back` without. */
export const getJarArt = (spice, picture) => `/models/spices/${picture}_${spice.id}.webp?v=${SPICE_VERSION}`;

export const RACK_SIGN = `/models/spices/sign.webp?v=${SPICE_VERSION}`;
