const DEV = import.meta.env.DEV;
const PERF_GLOBAL_KEY = '__PERF_EVENTS';

function now() {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function storePerfEvent(name, payload = {}) {
  if (typeof window === 'undefined') return;
  const event = {
    name,
    payload,
    at: now(),
  };
  const target = window;
  if (!Array.isArray(target[PERF_GLOBAL_KEY])) {
    target[PERF_GLOBAL_KEY] = [];
  }
  target[PERF_GLOBAL_KEY].push(event);
}

export function createPerfTimer(name) {
  const startedAt = now();
  return {
    end(extra = {}) {
      const durationMs = Math.round((now() - startedAt) * 100) / 100;
      const payload = { durationMs, ...extra };
      if (DEV) {
        console.info(`[perf] ${name}`, payload);
      }
      storePerfEvent(name, payload);
      return durationMs;
    },
  };
}

export function logPerfEvent(name, payload = {}) {
  if (!DEV) return;
  console.info(`[perf] ${name}`, payload);
  storePerfEvent(name, payload);
}

export function logDeviceRouting(payload = {}) {
  if (!DEV) return;
  console.info('[perf] device-routing', payload);
  storePerfEvent('device-routing', payload);
}

export function logPerfProfile(payload = {}) {
  if (!DEV) return;
  console.info('[perf] test-profile', payload);
  storePerfEvent('test-profile', payload);
}
