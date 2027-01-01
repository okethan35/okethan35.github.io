import { AISLES } from '../data/aisles';

/**
 * Every aisle and product has a link: #experience, #dayger. GitHub Pages serves one page,
 * so the part after the # says where to go.
 */
const toSlug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const PLACES = new Map(AISLES.flatMap((aisle, idx) => [
  [`#${toSlug(aisle.label)}`, { idx, product: null }],
  ...(aisle.products ?? []).filter((p) => !p.decorative).map((product) => [`#${toSlug(product.title)}`, { idx, product }]),
]));

/** @returns {{ idx: number, product: object | null } | undefined} */
export const findPlace = (hash) => PLACES.get(hash.toLowerCase());

export const getHash = (idx, product) => `#${toSlug(product?.title ?? AISLES[idx].label)}`;

/** @returns {{ idx: number, product: object } | undefined} */
export const findProduct = (id) => [...PLACES.values()].find(({ product }) => product?.id === id);

/** Where a jar is: its rack, with `jarId` to take out of it. */
export const findJar = (jarId) => {
  const place = [...PLACES.values()].find(({ product }) => product?.spices?.some(({ id }) => id === jarId));
  return place && { ...place, jarId };
};
