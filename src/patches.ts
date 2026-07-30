// The four factory patches — original compositions demonstrating the range
// of the instrument: synthwave, acid techno, swung lo-fi soul, and a
// progressive-house workout built around the master filter sweep + pump.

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
// pads and a wistful dotted-eighth delay lead. Gentle 2-bar filter breathe.
// ---------------------------------------------------------------------------
const midnightDrive: Patch = {
  name: 'MIDNIGHT DRIVE',
  tempo: 102,
  swing: 0.1,
  root: 33, // A1
  fx: { cutoff: 12000, res: 0.3, depth: 0.18, rate: 1, pump: 0.3, lfo: true },
  drums: {
    params: {
      kick: { tune: 0.52, decay: 0.42, mod: 0.5 },
      snare: { tune: 0.5, decay: 0.3, mod: 0.5 },
      hat: { tune: 0.6, decay: 0.07, mod: 0.25 },
      clap: { tune: 0.45, decay: 0.32, mod: 0.4 },
    },
    room: 0.22,
    lanes: lanes(
      'x...x...x...xx..',
      '....x.......x...',
      'x.x.x.x.xx.x.xxx',
      '....x.......x...',
    ),
  },
  bass: {
    params: { cutoff: 420, reso: 0.42, envMod: 0.52, decay: 0.26, drive: 0.34, sub: 0.55, glide: 0, wave: 'sawtooth' },
    steps: notes([[0, 0], [2, 0], [4, 12], [6, 0], [8, -4], [10, 8], [12, -2], [14, 10]]),
  },
  pads: {
    params: { cutoff: 1500, reso: 0.15, attack: 0.3, release: 1.5, detune: 0.5, chorus: 0.3, space: 0.5 },
    steps: chords([[0, 0], [8, 5], [12, 6]]),
  },
  lead: {
    params: { cutoff: 3400, reso: 0.28, glide: 0.22, vib: 0.15, release: 0.3, delay: 0.55, space: 0.15, wave: 'sawtooth' },
    steps: notes([[2, 7], [4, 10], [6, 12], [10, 19], [12, 17], [14, 15]]),
  },
};

// ---------------------------------------------------------------------------
// PATCH 2 — ACID RAIN: relentless techno in C minor, 128 BPM.
// Squelchy resonant acid bass with slide, rimshot groove, dark detroit stabs
// and a hypnotic ping-pong lead sequence. Harder sidechain shove.
// ---------------------------------------------------------------------------
const acidRain: Patch = {
  name: 'ACID RAIN',
  tempo: 128,
  swing: 0,
  root: 36, // C2
  fx: { cutoff: 14000, res: 0.35, depth: 0.12, rate: 2, pump: 0.4, lfo: true },
  drums: {
    params: {
      kick: { tune: 0.58, decay: 0.38, mod: 0.6 },
      snare: { tune: 0.72, decay: 0.16, mod: 0.62 },
      hat: { tune: 0.66, decay: 0.06, mod: 0.35 },
      clap: { tune: 0.5, decay: 0.3, mod: 0.3 },
    },
    room: 0.15,
    lanes: lanes(
      'x...x...x...x...',
      '...x......x.....',
      'x.x.x.x.x.x.x.xx',
      '....x.......x...',
    ),
  },
  bass: {
    params: { cutoff: 300, reso: 0.74, envMod: 0.72, decay: 0.2, drive: 0.5, sub: 0.4, glide: 0.35, wave: 'sawtooth' },
    steps: notes([[0, 0], [2, 0], [3, 12], [6, 0], [8, 0], [10, 3], [11, 12], [14, 10]]),
  },
  pads: {
    params: { cutoff: 1200, reso: 0.3, attack: 0.012, release: 0.22, detune: 0.35, chorus: 0.15, space: 0.42 },
    steps: chords([[2, 0], [9, 3]]),
  },
  lead: {
    params: { cutoff: 4600, reso: 0.55, glide: 0.4, vib: 0.1, release: 0.16, delay: 0.62, space: 0.2, wave: 'square' },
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
  fx: { cutoff: 8000, res: 0.25, depth: 0.1, rate: 0, pump: 0.15, lfo: true },
  drums: {
    params: {
      kick: { tune: 0.4, decay: 0.5, mod: 0.35 },
      snare: { tune: 0.42, decay: 0.34, mod: 0.4 },
      hat: { tune: 0.5, decay: 0.05, mod: 0.15 },
      clap: { tune: 0.4, decay: 0.4, mod: 0.5 },
    },
    room: 0.3,
    lanes: lanes(
      'x......x..x.....',
      '....x.......x...',
      'x.x.x.x.x.x.x.xx',
      '................',
    ),
  },
  bass: {
    params: { cutoff: 300, reso: 0.2, envMod: 0.35, decay: 0.5, drive: 0.16, sub: 0.7, glide: 0, wave: 'sawtooth' },
    steps: notes([[0, 0], [6, 2], [8, 5], [14, 7]]),
  },
  pads: {
    params: { cutoff: 950, reso: 0.1, attack: 0.35, release: 2.1, detune: 0.62, chorus: 0.55, space: 0.66 },
    steps: chords([[0, 0], [8, 5], [12, 6]]),
  },
  lead: {
    params: { cutoff: 2600, reso: 0.22, glide: 0.34, vib: 0.25, release: 0.42, delay: 0.5, space: 0.35, wave: 'square' },
    steps: notes([[2, 3], [5, 5], [8, 7], [10, 10], [12, 12], [14, 10]]),
  },
};

// ---------------------------------------------------------------------------
// PATCH 4 — GHOST FREQUENCY: progressive house in F# minor, 126 BPM.
// Built around the FILTER SWEEP: the whole mix breathes from a dark rumble
// to full brightness over a slow 2-bar cycle, sidechain pump shoving against
// every kick. The lead arp emerges note-by-note as the filter opens.
// ---------------------------------------------------------------------------
const ghostFrequency: Patch = {
  name: 'GHOST FREQUENCY',
  tempo: 126,
  swing: 0.05,
  root: 30, // F#1
  fx: { cutoff: 750, res: 0.45, depth: 0.82, rate: 1, pump: 0.55, lfo: true },
  drums: {
    params: {
      kick: { tune: 0.45, decay: 0.5, mod: 0.55 },
      snare: { tune: 0.62, decay: 0.46, mod: 0.85 },
      hat: { tune: 0.62, decay: 0.08, mod: 0.3 },
      clap: { tune: 0.48, decay: 0.34, mod: 0.45 },
    },
    room: 0.24,
    lanes: lanes(
      'x...x...x...x...',
      '...............x',
      'x.x.x.x.xx.x.x.x',
      '....x.......x..x',
    ),
  },
  bass: {
    params: { cutoff: 480, reso: 0.32, envMod: 0.55, decay: 0.17, drive: 0.3, sub: 0.6, glide: 0, wave: 'sawtooth' },
    steps: notes([[0, 0], [2, 0], [4, 0], [6, 12], [8, 0], [10, 0], [12, 0], [14, 12]]),
  },
  pads: {
    params: { cutoff: 1500, reso: 0.2, attack: 0.55, release: 2.3, detune: 0.55, chorus: 0.5, space: 0.6 },
    steps: chords([[0, 0], [8, 5]]),
  },
  lead: {
    params: { cutoff: 4200, reso: 0.3, glide: 0.14, vib: 0.3, release: 0.2, delay: 0.55, space: 0.3, wave: 'square' },
    steps: notes([[8, 12], [10, 15], [11, 17], [12, 19], [14, 22], [15, 24]]),
  },
};

export const PATCHES: Patch[] = [midnightDrive, acidRain, goldenHour, ghostFrequency];
