/**
 * The store's sounds, made in code, so there is nothing to download. Each one gets `play`,
 * a pair of instruments that share one output, and schedules itself from time `t`:
 *
 * - play.tone: a note that can slide in pitch and always fades out
 * - play.noise: filtered hiss, for anything that rubs, rolls or knocks
 *
 * Times are in seconds. Loudness is 0 to 1; keep single sounds under about 0.3.
 */
function createInstruments(ctx, output) {
  const shape = (source, { t, length, loud, attack = 0.003 }) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(loud, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    source.connect(gain).connect(output);
  };

  const hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = hiss.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  return {
    tone({ t, length, loud, attack, pitch, slideTo = pitch, wave = 'sine' }) {
      const source = ctx.createOscillator();
      source.type = wave;
      source.frequency.setValueAtTime(pitch, t);
      source.frequency.exponentialRampToValueAtTime(slideTo, t + length);
      shape(source, { t, length, loud, attack });
      source.start(t);
      source.stop(t + length);
    },
    noise({ t, length, loud, attack, filter, pitch, slideTo = pitch, width = 1 }) {
      const source = ctx.createBufferSource();
      source.buffer = hiss;
      source.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = filter;
      band.Q.value = width;
      band.frequency.setValueAtTime(pitch, t);
      band.frequency.exponentialRampToValueAtTime(slideTo, t + length);
      source.connect(band);
      shape(band, { t, length, loud, attack });
      source.start(t, Math.random());
      source.stop(t + length);
    },
  };
}

const vary = (value, by = 0.06) => value * (1 + (Math.random() * 2 - 1) * by);

function bell(play, t, pitch, loud, length) {
  // Bells ring at uneven multiples of their note, and the high ones die first.
  [[1, 1], [2.76, 0.45], [5.4, 0.18]].forEach(([multiple, share]) => {
    play.tone({ t, pitch: pitch * multiple, loud: loud * share, length: length / multiple ** 0.6 });
  });
}

function footstep(play, t, loud = 1) {
  play.tone({ t, pitch: vary(120), slideTo: 55, loud: 0.2 * loud, length: 0.09 });
  play.noise({ t, filter: 'bandpass', pitch: vary(1500), loud: 0.07 * loud, length: 0.05 });
}

function footsteps(play, t, count, seconds) {
  for (let i = 0; i < count; i++) {
    const at = (i + 0.5) / count;
    footstep(play, t + at * seconds, 0.6 + 0.4 * Math.sin(Math.PI * at)); // starts and ends softly
  }
}

const PRINTED_LINES = 22; // steps() of the receipt in CheckoutContact.css

const SOUNDS = {
  // Doors slide (2.2s, most of it at once), a shop bell rings, then the walk from 0.9s to 4.6s
  enter(play, t, { isWalking }) {
    play.noise({ t, filter: 'bandpass', pitch: 420, slideTo: 1100, width: 0.8, loud: 0.13, attack: 0.12, length: 1 });
    play.tone({ t: t + 0.85, pitch: 95, slideTo: 50, loud: 0.12, length: 0.14 });
    [0, 0.13, 0.29].forEach((delay, i) => bell(play, t + 0.35 + delay, 1568 * (i % 2 ? 1.19 : 1), 0.09 / (1 + i * 0.5), 1.1));
    if (isWalking) footsteps(play, t + 1.3, 6, 3);
  },
  walk: (play, t, { seconds }) => footsteps(play, t, Math.round(seconds * 4), seconds),
  // A cart sets off: one wheel squeaks, as it always does
  cart(play, t) {
    play.noise({ t, filter: 'bandpass', pitch: 340, slideTo: 620, loud: 0.16, attack: 0.08, length: 0.45 });
    [0.05, 0.24].forEach((delay, i) => play.tone({ t: t + delay, wave: 'triangle', pitch: vary(1850 + 260 * i), slideTo: 2250 - 200 * i, loud: 0.025, attack: 0.03, length: 0.11 }));
  },
  // A box drops into a wire cart
  caught(play, t) {
    play.tone({ t, pitch: vary(150), slideTo: 62, loud: 0.26, length: 0.14 });
    [0, 0.05, 0.13].forEach((delay, i) => play.noise({ t: t + delay, filter: 'bandpass', pitch: vary(3100 - 500 * i), width: 7, loud: 0.3 / (1 + i), length: 0.12 }));
  },
  pickUp(play, t) {
    play.noise({ t, filter: 'bandpass', pitch: vary(1100), loud: 0.2, length: 0.06 });
    play.tone({ t: t + 0.02, wave: 'triangle', pitch: vary(230), slideTo: 460, loud: 0.13, length: 0.12 });
  },
  putBack(play, t) {
    play.tone({ t, pitch: vary(170), slideTo: 70, loud: 0.26, length: 0.13 });
    play.noise({ t, filter: 'lowpass', pitch: 900, loud: 0.14, length: 0.07 });
  },
  turn(play, t) {
    play.noise({ t, filter: 'bandpass', pitch: 500, slideTo: 1700, loud: 0.45, attack: 0.12, length: 0.36 });
  },
  jar(play, t) {
    const pitch = vary(2500, 0.1);
    [[1, 0.09], [1.53, 0.06], [2.17, 0.03]].forEach(([multiple, loud]) => play.tone({ t, pitch: pitch * multiple, loud, length: 0.28 }));
    play.tone({ t, pitch: 310, slideTo: 180, loud: 0.09, length: 0.06 });
  },
  tap(play, t) {
    play.tone({ t, wave: 'triangle', pitch: 900, slideTo: 620, loud: 0.1, length: 0.05 });
  },
  // Timed to the animations in CheckoutContact.css: belt from 0.35s, receipt from 1.1s
  checkout(play, t, { hasBelt }) {
    if (hasBelt) play.noise({ t: t + 0.35, filter: 'lowpass', pitch: 260, loud: 0.2, attack: 0.2, length: 1.4 });
    for (let line = 0; line < PRINTED_LINES; line++) {
      play.noise({ t: t + 1.1 + (line * 1.4) / PRINTED_LINES, filter: 'bandpass', pitch: vary(2600), width: 2, loud: 0.22, length: 0.04 });
    }
  },
  // Beep, and the register prints a line
  scan(play, t) {
    play.tone({ t, wave: 'square', pitch: 1245, loud: 0.05, length: 0.1 });
    for (let i = 0; i < 4; i++) play.noise({ t: t + 0.1 + i * 0.07, filter: 'bandpass', pitch: vary(2600), width: 2, loud: 0.2, length: 0.04 });
  },
  paid(play, t) {
    bell(play, t, 2093, 0.09, 1.2);
  },
  copied(play, t) {
    play.tone({ t, pitch: 784, loud: 0.1, length: 0.12 });
    play.tone({ t: t + 0.08, pitch: 1175, loud: 0.1, length: 0.18 });
  },
};

/**
 * The quiet room itself: air, and a hum beside the fridge. It loops until the context stops.
 * @returns {(name: 'store' | 'fridge') => void} changes the room
 */
export function startRoom(ctx, output) {
  const air = ctx.createBufferSource();
  air.buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const samples = air.buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  air.loop = true;
  const soft = ctx.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = 420;
  const airLevel = ctx.createGain();
  airLevel.gain.setValueAtTime(0, ctx.currentTime);
  airLevel.gain.linearRampToValueAtTime(0.022, ctx.currentTime + 3);
  air.connect(soft).connect(airLevel).connect(output);
  air.start();

  const hum = ctx.createGain();
  hum.gain.value = 0;
  hum.connect(output);
  [[60, 1], [120, 0.7], [240.7, 0.16]].forEach(([pitch, loud]) => {
    const tone = ctx.createOscillator();
    const level = ctx.createGain();
    tone.frequency.value = pitch;
    level.gain.value = loud;
    tone.connect(level).connect(hum);
    tone.start();
  });
  return (name) => hum.gain.setTargetAtTime(name === 'fridge' ? 0.03 : 0, ctx.currentTime, 0.4);
}

export const SOUND_NAMES = Object.keys(SOUNDS);

/** Schedules a sound on any audio context, live or offline. */
export function scheduleSound(ctx, output, name, options = {}, delay = 0) {
  SOUNDS[name](createInstruments(ctx, output), ctx.currentTime + 0.01 + delay, options);
}
