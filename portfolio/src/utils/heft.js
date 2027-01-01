/**
 * How an opened product moves: like a box in your hand, not a slider. It has a speed, so
 * a flick keeps going, a turn swings a little past and settles, and everything in between
 * can be interrupted without a jump. No imports, so it runs (and can be checked) anywhere.
 *
 * Angles are in degrees. `angle` names a side: 0 is the front, 180 the back, and so on.
 */

// At rest it stands slightly turned, or a 3D box facing you looks like a flat picture. The
// back has the small print, so it stands straighter.
const REST = { front: -18, back: -8, pitch: 4 };

// Springs: how fast each move is, and how much it swings past (1 = not at all)
const SETTLE = { speed: 9, damping: 0.45 };  // off the shelf, into your hand
const TURN = { speed: 11, damping: 0.68 };
const FLICK = { speed: 4.5, damping: 1 };    // exactly like friction, but it can aim
const HOME = { speed: 15, damping: 1 };      // back to the shelf: quick and dead straight
const FOLLOW = { speed: 12, damping: 0.7 };  // tilting toward the pointer

const MAX_FLICK = 720;          // degrees, two whole spins
const FACE_PULL = 25;           // a side this close to facing you swings into place
const REAL_FLICK = 60;          // a flick that glides this far always stops on a side
const MAX_DRAG_PITCH = 16;
const TILT = { yaw: 9, pitch: 6 };
const CLOSE_TILT = 0.2;         // up close it stands flat and nearly still, for reading
const LEAN = 2.5;               // degrees it rolls into a fast turn
const LIFT = 0.04;              // and how far it rises, in scene units
const FULL_SPEED = 500;         // degrees a second at which lean and lift are full
const STEP = 1 / 240;           // seconds; small enough for the springs to stay exact

// Dragging, in degrees per pixel
export const DEGREES_PER_PX = 0.5;
export const PITCH_PER_PX = 0.2;
const FLICK_MS = 80;            // the speed of a flick is measured over its last moments

/** How fast a drag was let go, in degrees a second. `trail` lists its points: { time, x }. */
export function getFlickSpeed(trail, time) {
  // From the last known point before those moments: a slow computer reports only a few
  const from = trail.findLast((point) => time - point.time >= FLICK_MS) ?? trail[0];
  return ((trail.at(-1).x - from.x) / (Math.max(time - from.time, 1) / 1000)) * DEGREES_PER_PX;
}

const clamp = (min, value, max) => Math.min(max, Math.max(min, value));
const isFront = (angle) => angle % 360 === 0;

/** `rest` replaces how it stands: a round jar needs less of a turn than a box. */
export function createHeft(rest = REST) {
  const yaw = { at: 0, speed: 0, to: 0, spring: SETTLE };
  const pitch = { at: 0, speed: 0, to: 0, spring: SETTLE };
  const tiltYaw = { at: 0, speed: 0, to: 0, spring: FOLLOW };
  const tiltPitch = { at: 0, speed: 0, to: 0, spring: FOLLOW };
  const lean = { at: 0, speed: 0, to: 0, spring: FOLLOW };
  const parts = [yaw, pitch, tiltYaw, tiltPitch, lean];
  let isHeld = false;
  let isClose = false;
  let look = { x: 0, y: 0 };

  // Up close the narrow sides have something to read too, so it can rest on those.
  const faces = () => (isClose ? [0, 90, 180, 270] : [0, 180]);
  const isFace = (angle) => angle % (isClose ? 90 : 180) === 0;
  const restingYaw = (angle) => angle + (isFace(angle) && !isClose ? (isFront(angle) ? rest.front : rest.back) : 0);
  const restingPitch = () => (isClose ? 0 : rest.pitch);
  const follow = () => {
    const share = isClose ? CLOSE_TILT : 1;
    tiltYaw.to = TILT.yaw * look.x * share;
    tiltPitch.to = TILT.pitch * look.y * share;
  };

  const isStill = (part) => Math.abs(part.to - part.at) < 0.05 && Math.abs(part.speed) < 0.5;

  return {
    /** Stand flat at an angle at once, as in the still picture. */
    place(angle) {
      parts.forEach((part) => Object.assign(part, { at: 0, speed: 0, to: 0 }));
      yaw.at = angle;
      yaw.to = angle;
    },
    /** Swing to an angle, a turn or the first settle. */
    turnTo(angle) {
      const to = restingYaw(angle);
      if (yaw.to === to) return; // a flick is already on its way there
      const isTurn = Math.abs(to - yaw.at) > 45;
      Object.assign(yaw, { to, spring: isTurn ? TURN : SETTLE });
      Object.assign(pitch, { to: restingPitch(), spring: SETTLE });
    },
    /** Hold it up close to read, or at arm's length again. Follow with turnTo. */
    bringClose(isNear) {
      isClose = isNear;
      pitch.to = restingPitch();
      follow();
    },
    /** Where it is now, to start a drag from. */
    grab() {
      isHeld = true;
      Object.assign(yaw, { speed: 0, to: yaw.at });
      return { yaw: yaw.at, pitch: pitch.at };
    },
    hold(toYaw, toPitch) {
      Object.assign(yaw, { at: toYaw, to: toYaw, speed: 0 });
      const push = toPitch - restingPitch();
      pitch.at = restingPitch() + MAX_DRAG_PITCH * Math.tanh(push / MAX_DRAG_PITCH); // gets stiffer
      Object.assign(pitch, { to: pitch.at, speed: 0 });
    },
    /** Let go at a speed. Returns the angle it will stop at. */
    release(speed) {
      isHeld = false;
      const glide = clamp(-MAX_FLICK, speed / FLICK.speed, MAX_FLICK);
      const stop = yaw.at + glide;
      const side = faces().map((face) => face + 360 * Math.round((stop - restingYaw(face)) / 360))
        .find((angle) => Math.abs(stop - restingYaw(angle)) <= (Math.abs(glide) > REAL_FLICK ? 180 / faces().length : FACE_PULL));
      const angle = side ?? stop;
      Object.assign(yaw, { speed: glide * FLICK.speed, to: restingYaw(angle), spring: FLICK });
      if (Math.abs(glide) < 20) yaw.spring = SETTLE; // barely moving: swing into place
      Object.assign(pitch, { to: restingPitch(), spring: SETTLE });
      return angle;
    },
    /** Tilt toward the pointer: x and y run from -1 to 1 across the window. */
    lookAt(x, y) {
      look = { x: clamp(-1, x, 1), y: clamp(-1, y, 1) };
      follow();
    },
    /** Face front, flat, the short way round, for the flight back to the shelf. */
    goHome() {
      isHeld = false;
      parts.forEach((part) => Object.assign(part, { to: 0, spring: HOME }));
      yaw.to = 360 * Math.round(yaw.at / 360);
    },
    /** Moves on by some seconds. Returns false once it has come to rest. */
    step(seconds) {
      const count = Math.max(1, Math.ceil(Math.min(seconds, 0.1) / STEP));
      for (let i = 0; i < count; i += 1) {
        if (lean.spring !== HOME) lean.to = clamp(-1, -yaw.speed / FULL_SPEED, 1) * LEAN;
        parts.forEach((part) => {
          if (isHeld && (part === yaw || part === pitch)) return;
          const { speed, damping } = part.spring;
          part.speed += (speed * speed * (part.to - part.at) - 2 * damping * speed * part.speed) * STEP;
          part.at += part.speed * STEP;
        });
      }
      if (!parts.every(isStill)) return true;
      parts.forEach((part) => Object.assign(part, { at: part.to, speed: 0 }));
      return false;
    },
    pose: () => ({
      yaw: yaw.at + tiltYaw.at,
      pitch: pitch.at + tiltPitch.at,
      roll: lean.at,
      lift: LIFT * Math.min(1, Math.abs(lean.at) / LEAN),
    }),
  };
}
