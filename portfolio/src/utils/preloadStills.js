import { AISLES } from '../data/aisles';
import { getStillUrl } from '../data/shelfFrames';

const MAX_WAIT_MS = 5000;

/** Load the first aisle's shelf images. Missing or slow images never block the store. */
export async function preloadShelfStills(onProgress) {
  const urls = [...new Set(
    AISLES[0].products.filter((p) => !p.decorative).map((p) => (p.modelPath ? getStillUrl(p, 'shelf') : p.previewImage)).filter(Boolean),
  )];
  let done = 0;
  const images = Promise.all(urls.map((src) => new Promise((resolve) => {
    const image = new Image();
    image.onload = image.onerror = () => {
      done += 1;
      onProgress?.(done / urls.length);
      resolve();
    };
    image.src = src;
  })));
  await Promise.race([images, new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS))]);
}
