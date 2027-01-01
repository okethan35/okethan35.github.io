import { getShelfFrame } from '../data/shelfFrames';
import { getWindowShape } from './windowShape';

/**
 * Where an opened product and its info panel go for the current window size.
 * At 1600px wide and up this is the full-size design; smaller windows shrink both so
 * they never overlap each other or the turn button. An upright phone has no room side by
 * side, so the product goes above and the panel becomes a sheet below it.
 */
const FULL_SCALE = 2;
const CENTER_X = 0.28;      // product center, as a fraction of the window width
const TURN_BUTTON_SPACE = 90; // kept clear at the bottom
const TOP_SPACE = 20;
const GAP = 20;
const SHEET_HEIGHT = 0.42;  // of an upright phone
const SHORT_CENTER_X = 0.36; // sideways phones: right of the back button
const SHORT_PANEL = { width: 'min(300px, 40vw)', right: 62, top: 10, bottom: 10 }; // left of the sound button
const SHEET_MARGIN = 10;
const PHONE_TOP = 62;       // under the back button
const PHONE_TURN_SPACE = 60; // the turn button, between the product and the sheet

const clamp = (min, value, max) => Math.min(max, Math.max(min, value));

export function getPanelLayout() {
  const vw = window.innerWidth;
  if (getWindowShape() === 'phone') {
    const height = Math.round(window.innerHeight * SHEET_HEIGHT);
    return {
      isSmall: true,
      height,
      panel: { left: SHEET_MARGIN, right: SHEET_MARGIN, bottom: SHEET_MARGIN },
      turnButton: { left: '50%', bottom: height + SHEET_MARGIN + 12 },
    };
  }
  if (getWindowShape() === 'short') {
    return {
      isSmall: true,
      height: window.innerHeight - SHORT_PANEL.top - SHORT_PANEL.bottom,
      panel: SHORT_PANEL,
      turnButton: { left: `${SHORT_CENTER_X * 100}%`, bottom: 12 },
    };
  }
  return {
    isSmall: false,
    panel: { ...getSidePanel(vw), top: 0, bottom: 0 },
    turnButton: { left: `${CENTER_X * 100}%`, bottom: 20 },
  };
}

function getSidePanel(vw) {
  return {
    width: clamp(300, vw * 0.36, 500),
    right: Math.min(vw * 0.2, Math.max(24, 24 + (vw - 1024) * 0.555)),
  };
}

const CLOSE_TOP = 14;
const CLOSE_BUTTONS = 66;   // the row of buttons under it
const CLOSE_SIDE = 12;
const PRINT = { width: 160, height: 240 }; // the printed face inside openedSize, facing you

/** The same, but as large as the window allows, for reading the print. */
export function getClosePosition(product) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isBag = product.placement === 'hanging-left';
  const { width, height } = isBag ? getShelfFrame(product).openedSize : PRINT;
  const top = getWindowShape() === 'phone' ? PHONE_TOP : CLOSE_TOP;
  const bottom = vh - CLOSE_BUTTONS;
  return {
    x: 0,
    y: (top + bottom) / 2 - vh / 2,
    scale: Math.min((vw - 2 * CLOSE_SIDE) / width, (bottom - top) / height),
  };
}

/** GSAP values that place the card, relative to the middle of the window. */
export function getOpenPosition(product) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const size = getShelfFrame(product).openedSize;
  if (getWindowShape() === 'phone') {
    const bottom = vh - getPanelLayout().height - SHEET_MARGIN - PHONE_TURN_SPACE;
    const scale = clamp(0.5, Math.min((vw - 4 * GAP) / size.width, (bottom - PHONE_TOP) / size.height), FULL_SCALE);
    return { x: 0, y: (PHONE_TOP + bottom) / 2 - vh / 2, scale };
  }
  const isShort = getWindowShape() === 'short';
  const panel = isShort ? { ...SHORT_PANEL, width: Math.min(300, vw * 0.4) } : getSidePanel(vw);
  const turnSpace = isShort ? 60 : TURN_BUTTON_SPACE;
  const center = vw * (isShort ? SHORT_CENTER_X : CENTER_X);
  const halfWidth = Math.min(center, vw - panel.right - panel.width - center) - GAP;
  const scale = clamp(
    0.5,
    Math.min((2 * halfWidth) / size.width, (vh - turnSpace - TOP_SPACE) / size.height),
    FULL_SCALE,
  );
  const lowestCenter = vh - turnSpace - (size.height * scale) / 2;
  return { x: center - vw / 2, y: Math.min(0, lowestCenter - vh / 2), scale };
}

