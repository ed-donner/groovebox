// The three factory patches — original compositions demonstrating the range
// of the instrument: synthwave, acid techno, and swung lo-fi soul.

import type { ChordStep, DrumLanes, NoteStep, Patch } from './state';

/** 'x...x...' pattern string -> boolean[16] */
function lane(s: string): boolean[] {
  const out = new Array<boolean>(16).fill(false);
  for (let i = 0; i < Math.min(16, s.length); i++) out[i] = s[i] === 'x';
  return out;
}

function lanes(kick: string, snare: string, hat: string, clap: string): DrumLanes {
  return { kick: lane(kick), snare: lane(snare), hat: lane(hat), clap: lane(clap) };
}

/** [step, semitoneOffset][] -> NoteStep[16] */
function notes(pairs: [number, number][]): NoteStep[] {
  const out: NoteStep[] = Array.from({ length: 16 }, () => ({ on: false, note: 0 }));
  for (const [s, n] of pairs) out[s] = { on: true, note: n };
  return out;
}

/** [step, degree][] -> ChordStep[16] */
function chords(pairs: [number, number][]): ChordStep[] {
  const out: ChordStep[] = Array.from({ length: 16 }, () => ({ on: false, degree: 0 }));
  for (const [s, d] of pairs) out[s] = { on: true, degree: d };
  return out;
}

// ---------------------------------------------------------------------------
// PATCH 1 — MIDNIGHT DRIVE: neon synthwave in A minor, 102 BPM.
// Four-on-the-floor with a pickup kick, octave-pumping bass, wide Am9–F∆7–G
// pads and a wistful dotted-eighth delay lead.
// ---------------------------------------------------------------------------
const midnightDrive: Patch = {
  name: 'MIDNIGHT DRIVE',
  tempo: 102,
  swing: 0.1,
  root: 33, // A1
  drums: {
    params: {
      kick: { tune: 0.52, decay: 0.42 },
      snare: { tune: 0.5, decay: 0.3 },
      hat: { tune: 0.6, decay: 0.07 },
      clap: { tune: 0.45, decay: 0.32 },
    },
    lanes: lanes(
      'x...x...x...xx..',
      '....x.......x...',
      'x.x.x.x.xx.x.xxx',
      '....x.......x...',
    ),
  },
  bass: {
    params: { cutoff: 420, reso: 0.42, envMod: 0.52, decay: 0.26, drive: 0.34, wave: 'sawtooth' },
    steps: notes([[0, 0], [2, 0], [4, 12], [6, 0], [8, -4], [10, 8], [12, -2], [14, 10]]),
  },
  pads: {
    params: { cutoff: 1500, attack: 0.3, release: 1.5, detune: 0.5, space: 0.5 },
    steps: chords([[0, 0], [8, 5], [12, 6]]),
  },
  lead: {
    params: { cutoff: 3400, reso: 0.28, glide: 0.22, release: 0.3, delay: 0.55, wave: 'sawtooth' },
    steps: notes([[2, 7], [4, 10], [6, 12], [10, 19], [12, 17], [14, 15]]),
  },
};

// ---------------------------------------------------------------------------
// PATCH 2 — ACID RAIN: relentless techno in C minor, 128 BPM.
// Squelchy resonant acid bass, rimshot groove, dark detroit stabs and a
// hypnotic ping-pong lead sequence.
// ---------------------------------------------------------------------------
const acidRain: Patch = {
  name: 'ACID RAIN',
  tempo: 128,
  swing: 0,
  root: 36, // C2
  drums: {
    params: {
      kick: { tune: 0.58, decay: 0.38 },
      snare: { tune: 0.72, decay: 0.16 },
      hat: { tune: 0.66, decay: 0.06 },
      clap: { tune: 0.5, decay: 0.3 },
    },
    lanes: lanes(
      'x...x...x...x...',
      '...x......x.....',
      'x.x.x.x.x.x.x.xx',
      '....x.......x...',
    ),
  },
  bass: {
    params: { cutoff: 300, reso: 0.74, envMod: 0.72, decay: 0.2, drive: 0.5, wave: 'sawtooth' },
    steps: notes([[0, 0], [2, 0], [3, 12], [6, 0], [8, 0], [10, 3], [11, 12], [14, 10]]),
  },
  pads: {
    params: { cutoff: 1200, attack: 0.012, release: 0.22, detune: 0.35, space: 0.42 },
    steps: chords([[2, 0], [9, 3]]),
  },
  lead: {
    params: { cutoff: 4600, reso: 0.55, glide: 0.4, release: 0.16, delay: 0.62, wave: 'square' },
    steps: notes([[0, 12], [3, 15], [6, 12], [8, 19], [11, 17], [14, 22]]),
  },
};

// ---------------------------------------------------------------------------
// PATCH 3 — GOLDEN HOUR: dusty swung lo-fi soul in D minor, 84 BPM.
// Boom-bap kit behind the beat, warm sub bass movements, jazzy Dm9–Bb∆7–C
// keys and a lazy pentatonic lead soaked in delay.
// ---------------------------------------------------------------------------
const goldenHour: Patch = {
  name: 'GOLDEN HOUR',
  tempo: 84,
  swing: 0.45,
  root: 38, // D2
  drums: {
    params: {
      kick: { tune: 0.4, decay: 0.5 },
      snare: { tune: 0.42, decay: 0.34 },
      hat: { tune: 0.5, decay: 0.05 },
      clap: { tune: 0.4, decay: 0.4 },
    },
    lanes: lanes(
      'x......x..x.....',
      '....x.......x...',
      'x.x.x.x.x.x.x.xx',
      '................',
    ),
  },
  bass: {
    params: { cutoff: 300, reso: 0.2, envMod: 0.35, decay: 0.5, drive: 0.16, wave: 'sawtooth' },
    steps: notes([[0, 0], [6, 2], [8, 5], [14, 7]]),
  },
  pads: {
    params: { cutoff: 950, attack: 0.35, release: 2.1, detune: 0.62, space: 0.66 },
    steps: chords([[0, 0], [8, 5], [12, 6]]),
  },
  lead: {
    params: { cutoff: 2600, reso: 0.22, glide: 0.34, release: 0.42, delay: 0.5, wave: 'square' },
    steps: notes([[2, 3], [5, 5], [8, 7], [10, 10], [12, 12], [14, 10]]),
  },
};

export const PATCHES: Patch[] = [midnightDrive, acidRain, goldenHour];
