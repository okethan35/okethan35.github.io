/** Try a dynamic import again after a second, so one dropped request isn't permanent. */
export const retryImport = (load) => () => load().catch(
  () => new Promise((resolve) => setTimeout(resolve, 1000)).then(load),
);
