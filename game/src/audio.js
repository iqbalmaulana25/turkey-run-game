// Tiny WebAudio sound effects, synthesised in code — no audio files. Everything is a short
// oscillator/noise burst: a gobble, a jump whoosh, a pickup chirp, a stumble thud, a fanfare.
// The AudioContext is created on the first user gesture (browsers demand that) and the
// sound toggle (M) is remembered between visits. Sound is on by default once the player
// has interacted; it never starts before a gesture.

import { SOUND_KEY } from './config.js';

function readSound() {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function createAudio() {
  let context = null;
  let enabled = readSound();
  let master = null;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
    } catch {
      context = null;
    }
    return context;
  }

  /** Call from a user gesture so the browser lets audio start. */
  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!enabled) return;
    const ctx = ensure();
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noise(dur, vol, low) {
    if (!enabled) return;
    const ctx = ensure();
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  return {
    unlock,
    isEnabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      try {
        window.localStorage.setItem(SOUND_KEY, enabled ? 'on' : 'off');
      } catch {
        // Storage can be off: the setting then lasts this visit only.
      }
      return enabled;
    },
    /** Two-note gobble: the turkey's happy honk. */
    gobble() {
      tone(520, 0.09, 'square', 0.16, 380);
      setTimeout(() => tone(660, 0.12, 'square', 0.16, 430), 90);
    },
    jump() {
      noise(0.16, 0.12, 2600);
      tone(280, 0.16, 'sine', 0.1, 560);
    },
    slide() {
      noise(0.2, 0.1, 900);
    },
    pickup() {
      tone(880, 0.08, 'sine', 0.14, 1320);
    },
    feather() {
      tone(660, 0.1, 'sine', 0.14, 990);
      setTimeout(() => tone(990, 0.14, 'sine', 0.14, 1480), 90);
    },
    stumble() {
      noise(0.25, 0.3, 500);
      tone(160, 0.3, 'sawtooth', 0.2, 60);
    },
    stage() {
      tone(523, 0.12, 'triangle', 0.16);
      setTimeout(() => tone(659, 0.12, 'triangle', 0.16), 120);
      setTimeout(() => tone(784, 0.2, 'triangle', 0.16), 240);
    },
    fanfare() {
      [523, 659, 784, 1047].forEach((freq, i) => setTimeout(() => tone(freq, 0.28, 'triangle', 0.18), i * 130));
    },
    caught() {
      [392, 330, 262, 196].forEach((freq, i) => setTimeout(() => tone(freq, 0.3, 'sawtooth', 0.14), i * 160));
    },
  };
}
