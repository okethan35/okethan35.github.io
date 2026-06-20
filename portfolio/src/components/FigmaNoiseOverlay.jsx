import { memo } from 'react';

// Generated once at module load — outside render to avoid impure Math.random during render.
function _buildNoiseUrl() {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const size = 128;
  canvas.width = size;
  canvas.height = size;
  const imageData = ctx.createImageData(size, size);
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const noise = Math.random() * 255;
    data[i] = noise;
    data[i + 1] = noise;
    data[i + 2] = noise;
    data[i + 3] = 25;
  }
  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}
const NOISE_DATA_URL = _buildNoiseUrl();

export const FigmaNoiseOverlay = memo(function FigmaNoiseOverlay() {
  const noiseDataUrl = NOISE_DATA_URL;

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10"
      aria-hidden="true"
      style={{
        backgroundImage: noiseDataUrl ? `url(${noiseDataUrl})` : 'none',
        backgroundRepeat: 'repeat',
        opacity: 0.4,
        mixBlendMode: 'overlay',
      }}
    />
  );
});
