import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'store-glasses';
const listeners = new Set();
let isOn = readChoice();
document.documentElement.classList.toggle('glasses', isOn);

function readChoice() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'yes';
  } catch {
    return false; // storage is blocked
  }
}

function setGlasses(value) {
  isOn = value;
  document.documentElement.classList.toggle('glasses', value); // the styles are in ReadingGlasses.css
  try {
    localStorage.setItem(STORAGE_KEY, value ? 'yes' : 'no');
  } catch {
    // They stay on until the page closes
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Whether the visitor has the reading glasses on, and a function that changes it. */
export function useGlasses() {
  return [useSyncExternalStore(subscribe, () => isOn), setGlasses];
}
