import { canHandle3D } from './deviceDetection';
import { isForced3D } from './forced3D';
import { retryImport } from './retryImport';
import { getStillUrl } from '../data/shelfFrames';

const FORCED_FOR_TESTS = import.meta.env.VITE_PERF_MATRIX_FORCE_3D === 'true';

/** Whether to load live models. Without them, opened products use front/back stills. */
export function canUseLive3D() {
  return FORCED_FOR_TESTS || isForced3D() || canHandle3D();
}

// Three.js lives behind these imports, so nothing here slows down the storefront.
export const loadFocusedProduct = retryImport(() => import('../components/3D/FocusedProduct3D'));
export const loadSpiceRack = retryImport(() => import('../components/3D/SpiceRack3D'));
const loadModelCache = () => import('./modelCache');

const ignoreFailure = () => {}; // opening the product reports the failure and falls back

/** Fetch the 3D code while the browser is idle, before anyone opens a product. */
export function warmLive3D() {
  if (!canUseLive3D()) return undefined;
  const load = () => {
    Promise.all([loadFocusedProduct(), loadSpiceRack(), loadModelCache()]).catch(ignoreFailure);
  };
  if (!window.requestIdleCallback) {
    const id = setTimeout(load, 1500);
    return () => clearTimeout(id);
  }
  const id = window.requestIdleCallback(load, { timeout: 4000 });
  return () => window.cancelIdleCallback(id);
}

/** Drop a model that failed to load, so the next attempt downloads it again. */
export function forgetModel(modelPath) {
  loadModelCache().then((m) => m.clearModel(modelPath)).catch(ignoreFailure);
}

/** Fetch what one product needs to open. Called on hover, so it is usually ready by the click. */
export function preloadProduct(product) {
  const isLive = canUseLive3D();
  if (product.modelPath) {
    new Image().src = getStillUrl(product, 'front');
    if (!isLive) new Image().src = getStillUrl(product, 'back');
  }
  if (!isLive) return;
  if (product.kind === 'spice-rack') {
    loadSpiceRack().then((m) => m.preloadSpiceRackAssets(product)).catch(ignoreFailure);
  } else if (product.modelPath) {
    loadModelCache().then((m) => m.preloadModel(product.modelPath)).catch(ignoreFailure);
  }
}
