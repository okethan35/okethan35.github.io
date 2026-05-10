import { useGLTF } from '@react-three/drei';

const WARM_CACHE_KEY = 'portfolio_3d_models_warm_v1';

export function getUniqueModelPaths(aisles = []) {
  const paths = new Set();
  aisles.forEach((aisle) => {
    aisle.products?.forEach((product) => {
      if (product.modelPath) paths.add(product.modelPath);
    });
  });
  return [...paths];
}

export function is3DModelCacheWarm() {
  try {
    return localStorage.getItem(WARM_CACHE_KEY) === '1';
  } catch {
    return false;
  }
}

export function mark3DModelCacheWarm() {
  try {
    localStorage.setItem(WARM_CACHE_KEY, '1');
  } catch {
    // no-op
  }
}

export async function preloadModelAssets(modelPaths, onProgress) {
  const uniquePaths = [...new Set(modelPaths.filter(Boolean))];
  if (uniquePaths.length === 0) {
    onProgress?.(1);
    return;
  }

  let completed = 0;
  const update = () => onProgress?.(completed / uniquePaths.length);

  await Promise.all(
    uniquePaths.map(async (path) => {
      try {
        // Warm browser cache and parse cache. Any failures are tolerated.
        await fetch(path, { cache: 'force-cache' });
        useGLTF.preload(path);
      } catch {
        // Keep progressing even if one preload fails.
      } finally {
        completed += 1;
        update();
      }
    })
  );

  mark3DModelCacheWarm();
}
