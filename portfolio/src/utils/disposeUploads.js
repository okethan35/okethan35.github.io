/** Free a cached model's GPU copies. The CPU data stays, so it can be drawn again. */
export function disposeUploads(scene) {
  scene?.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    [o.material].flat().forEach((material) => {
      Object.values(material).forEach((value) => value?.isTexture && value.dispose());
      material.dispose();
    });
  });
}
