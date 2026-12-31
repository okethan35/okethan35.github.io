import { useSyncExternalStore } from 'react';
import { scheduleSound } from './sounds';

const STORAGE_KEY = 'store-muted';
const VOLUME = 0.7;
const REPEAT_MS = 60; // the same sound twice this close together is one event
const LONGEST_MS = 7000;

let ctx = null;
let isMuted = readMuted();
const listeners = new Set();
const outputs = new Set(); // sounds still playing
const lastPlayed = {};

function readMuted() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'yes';
  } catch {
    return false; // storage is blocked
  }
}

/**
 * Plays a sound from sounds.js, and returns a function that cuts it short. Browsers only
 * allow sound after a click or key press, and everything here follows one.
 */
export function playSound(name, options, delay) {
  const now = performance.now();
  const Context = window.AudioContext;
  if (isMuted || !Context || now - lastPlayed[name] < REPEAT_MS) return () => {};
  lastPlayed[name] = now;
  try {
    ctx ??= new Context();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const output = ctx.createGain();
    output.gain.value = VOLUME;
    output.connect(ctx.destination);
    outputs.add(output);
    scheduleSound(ctx, output, name, options, delay);
    const stop = () => {
      output.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      outputs.delete(output);
    };
    setTimeout(() => {
      output.disconnect();
      outputs.delete(output);
    }, LONGEST_MS);
    return stop;
  } catch {
    return () => {}; // no sound is better than no store
  }
}

function setMuted(value) {
  isMuted = value;
  try {
    localStorage.setItem(STORAGE_KEY, value ? 'yes' : 'no');
  } catch {
    // Storage is blocked, so it lasts for this visit only.
  }
  if (value) outputs.forEach((output) => output.gain.setTargetAtTime(0, ctx.currentTime, 0.02));
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** @returns {[boolean, (muted: boolean) => void]} */
export function useMuted() {
  return [useSyncExternalStore(subscribe, () => isMuted), setMuted];
}
