import * as THREE from 'three';
import { COLUMN } from '../data/spiceArt';
import { getShelfFrame } from '../data/shelfFrames';
import { getOpenPosition } from './openedLayout';
import { getWindowShape } from './windowShape';

/** The opened spice rack's sizes, in scene units, and where its parts are in the window. */
export const JAR_HEIGHT = 1.2;
export const JAR_WIDTH = (JAR_HEIGHT * 400) / 590;
export const OPEN_RISE = 1.5;   // from one shelf to the next
export const SIDE = 0.06;        // the shelf beyond its outer jars
export const BASE = 0.24;        // the board under the lowest jars
export const LIP = 0.17;         // the front of the other shelves, with their group's name
export const SIGN = { gap: 0.1, height: 0.72 }; // above the highest ones

const FOV = 20;
const LOOKS_DOWN = 0.03;         // almost level, so the shelves all look alike
// Kept clear around the rack: [top, bottom, side] in px
const MARGINS = { full: [102, 58, 24], phone: [66, 52, 8], short: [10, 10, 190] };
const PICKED_DEPTH = 0.55;       // how far away a picked jar is, as a part of the rack's distance
const SCRIM_DEPTH = 0.75;

/** Camera at -z: the jars' labels face that way, so higher x is further left. */
export function getRackView(spices, width, height) {
  const columns = Math.max(...spices.map((s) => s.rackSlot.col)) + 1;
  const rows = Math.max(...spices.map((s) => s.rackSlot.row)) + 1;
  const rackWidth = columns * COLUMN + 2 * SIDE + 0.36;
  const rackHeight = (rows - 1) * OPEN_RISE + JAR_HEIGHT + SIGN.gap + SIGN.height + BASE;
  const [top, bottom, side] = MARGINS[getWindowShape()];
  const unitsPerPx = Math.max(rackWidth / (width - 2 * side), rackHeight / (height - top - bottom));
  const distance = (unitsPerPx * height) / (2 * Math.tan((FOV * Math.PI) / 360));
  const centerY = (top + height - bottom) / 2;

  const camera = new THREE.PerspectiveCamera(FOV, width / height, 0.1, distance * 3);
  camera.position.set(0, distance * LOOKS_DOWN, -distance);
  camera.lookAt(0, 0, 0);
  camera.setViewOffset(width, height, 0, height / 2 - centerY, width, height);
  camera.manual = true; // or the canvas would change its shape
  camera.updateMatrixWorld();

  const baseY = BASE - rackHeight / 2; // the lowest shelf, with the rack centered on 0
  const toPx = (x, y, z) => {
    const point = new THREE.Vector3(x, y, z).project(camera);
    return [((point.x + 1) / 2) * width, ((1 - point.y) / 2) * height];
  };
  const getSlot = ({ rackSlot: { row, col } }) => [((columns - 1) / 2 - col) * COLUMN, baseY + row * OPEN_RISE];
  const box = (x, y, w, h, z) => {
    const [left, upper] = toPx(x + w / 2, y + h, z);
    const [right, lower] = toPx(x - w / 2, y, z);
    return { left, top: upper, width: right - left, height: lower - upper };
  };

  const { x, y, scale } = getOpenPosition({});
  const pickedHeight = getShelfFrame({}).openedSize.height * scale * 0.95;
  const picked = { left: width / 2 + x, top: height / 2 + y, height: pickedHeight, width: (pickedHeight * JAR_WIDTH) / JAR_HEIGHT };
  const forward = camera.getWorldDirection(new THREE.Vector3());
  const atDepth = (px, py, depth) => {
    const ray = new THREE.Vector3((px / width) * 2 - 1, 1 - (py / height) * 2, 0.5).unproject(camera).sub(camera.position);
    return ray.multiplyScalar(depth / ray.dot(forward)).add(camera.position);
  };
  const pickedDepth = distance * PICKED_DEPTH;

  return {
    camera,
    baseY,
    rows,
    columns,
    rackWidth,
    center: [width / 2, centerY],
    rackPx: rackWidth / unitsPerPx,
    picked,
    target: {
      position: atDepth(picked.left, picked.top, pickedDepth),
      scale: (pickedHeight * ((pickedDepth * unitsPerPx) / distance)) / JAR_HEIGHT,
    },
    scrim: { position: atDepth(width / 2, height / 2, distance * SCRIM_DEPTH), quaternion: camera.quaternion, size: distance * 3 },
    rackBox: box(0, baseY - BASE, rackWidth, rackHeight, -0.3),
    jarBoxes: Object.fromEntries(spices.map((spice) => {
      const [slotX, slotY] = getSlot(spice);
      return [spice.id, box(slotX, slotY, COLUMN, JAR_HEIGHT, -JAR_WIDTH / 2)];
    })),
  };
}
