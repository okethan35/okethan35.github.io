import { useGLTF } from '@react-three/drei';

/**
 * Load a model ahead of time. The plain fetch comes first because useGLTF remembers a
 * failed download, and would keep failing after the network returns.
 */
export async function preloadModel(modelPath) {
  const response = await fetch(modelPath);
  if (!response.ok) return;
  await response.arrayBuffer();
  useGLTF.preload(modelPath);
}

export function clearModel(modelPath) {
  useGLTF.clear(modelPath);
}
