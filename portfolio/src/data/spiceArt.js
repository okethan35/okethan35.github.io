// Goes up when the pictures change, so browsers load the new ones (npm run spices)
const SPICE_VERSION = 8;

/** A picture of a spice jar: its `wrap` and `lid` for 3D, its `front` and `back` without. */
export const getJarArt = (spice, picture) => `/models/spices/${picture}_${spice.id}.webp?v=${SPICE_VERSION}`;

/** Names of the groups on the rack's shelves, in the color of their lids. Columns count from 0. */
export const SHELF_TAGS = [
  { id: 'languages', text: 'Languages', color: '#C9322B', row: 0, from: 0, to: 4 },
  { id: 'frameworks', text: 'Frameworks', color: '#15857F', row: 1, from: 0, to: 2 },
  { id: 'tools', text: 'Tools', color: '#DE7A2C', row: 1, from: 3, to: 4 },
  { id: 'platforms', text: 'Platforms', color: '#F4C542', row: 2, from: 0, to: 2 },
  { id: 'data', text: 'Data & Runtime', color: '#24508C', row: 2, from: 3, to: 4 },
];
export const COLUMN = 0.91; // from one jar to the next, in the 3D rack
export const TAG_HEIGHT = 0.13;
export const getTagWidth = ({ from, to }) => (to - from + 1) * COLUMN - 0.08;
export const getTagArt = (tag) => `/models/spices/tag_${tag.id}.webp?v=${SPICE_VERSION}`;

/** A scoop and what fell out of it, in front of the lowest shelf. */
export const SPILL = { width: 1.16, height: 0.42, art: `/models/spices/spill.webp?v=${SPICE_VERSION}` };
export const RACK_SIGN = `/models/spices/sign.webp?v=${SPICE_VERSION}`;
