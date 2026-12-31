/**
 * Phones get their own arrangement: two products on a shelf when held upright, and two
 * shelves instead of three when held sideways. Keep the sizes in step with the media
 * queries marked "phone" in the CSS files.
 */
const PHONE_WIDTH = 640;
const SHORT_HEIGHT = 500;

/** @returns {'phone' | 'short' | 'full'} upright phone, sideways phone, or anything bigger */
export function getWindowShape() {
  const { innerWidth: width, innerHeight: height } = window;
  if (width < PHONE_WIDTH && height >= width) return 'phone';
  return height < SHORT_HEIGHT ? 'short' : 'full';
}

export const isTouchScreen = () => window.matchMedia('(pointer: coarse)').matches;
