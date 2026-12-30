import { getShelfFrame } from '../data/shelfFrames';

/**
 * Where an opened product and its info panel go for the current window size.
 * At 1600px wide and up this is the full-size design; smaller windows shrink both so
 * they never overlap each other or the turn button.
 */
const FULL_SCALE = 2;
const CENTER_X = 0.28;      // product center, as a fraction of the window width
const TURN_BUTTON_SPACE = 90; // kept clear at the bottom
const TOP_SPACE = 20;
const GAP = 20;

const clamp = (min, value, max) => Math.min(max, Math.max(min, value));

export function getPanelLayout() {
  const vw = window.innerWidth;
  return {
    width: clamp(300, vw * 0.36, 500),
    right: Math.min(vw * 0.2, Math.max(24, 24 + (vw - 1024) * 0.555)),
  };
}

/** GSAP values that place the card, relative to the middle of the window. */
export function getOpenPosition(product) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const panel = getPanelLayout();
  const center = vw * CENTER_X;
  const halfWidth = Math.min(center, vw - panel.right - panel.width - center) - GAP;
  const size = getShelfFrame(product).openedSize;
  const scale = clamp(
    0.5,
    Math.min((2 * halfWidth) / size.width, (vh - TURN_BUTTON_SPACE - TOP_SPACE) / size.height),
    FULL_SCALE,
  );
  const lowestCenter = vh - TURN_BUTTON_SPACE - (size.height * scale) / 2;
  return { x: center - vw / 2, y: Math.min(0, lowestCenter - vh / 2), scale };
}

export const TURN_BUTTON_LEFT = `${CENTER_X * 100}%`;
