// Shared types for the groovebox state and patches.

export type UnitId = 'drums' | 'bass' | 'pads' | 'lead';
export type DrumLane = 'kick' | 'snare' | 'hat' | 'clap';

export interface DrumVoiceParams {
  tune: number; // 0..1
  decay: number; // seconds
  mod: number; // 0..1 — per-lane sound shaper: kick PUNCH / snare SNAP / hat METAL / clap SPREAD
}
export type DrumParams = Record<DrumLane, DrumVoiceParams>;

export interface BassParams {
  cutoff: number; // Hz
  reso: number; // 0..1
  envMod: number; // 0..1 filter envelope amount
  decay: number; // seconds
  drive: number; // 0..1
  sub: number; // 0..1 sub-oscillator level
  glide: number; // 0..1 portamento
  wave: 'sawtooth' | 'square';
}

export interface PadParams {
  cutoff: number; // Hz
  reso: number; // 0..1
  attack: number; // seconds
  release: number; // seconds
  detune: number; // 0..1
  chorus: number; // 0..1 slow LFO on detune
  space: number; // 0..1 reverb send
}

export interface LeadParams {
  cutoff: number; // Hz
  reso: number; // 0..1
  glide: number; // 0..1
  vib: number; // 0..1 vibrato depth
  release: number; // seconds
  delay: number; // 0..1 delay send
  space: number; // 0..1 reverb send
  wave: 'sawtooth' | 'square';
}

/** Master filter sweep + sidechain pump settings (stored per patch). */
export interface FxParams {
  cutoff: number; // Hz, master low-pass base frequency
  res: number; // 0..1
  depth: number; // 0..1 LFO depth (in octaves around cutoff)
  rate: number; // index into RATE_STEPS
  pump: number; // 0..1 sidechain duck depth
  lfo: boolean; // sweep LFO enabled
}

export const RATE_STEPS = [4, 2, 1, 0.5, 0.25, 0.125]; // bars per LFO cycle
export const RATE_LABELS = ['4 BAR', '2 BAR', '1 BAR', '1/2', '1/4', '1/8'];

export interface NoteStep {
  on: boolean;
  note: number; // semitone offset (bass: root+note, lead: root+24+note)
}

export interface ChordStep {
  on: boolean;
  degree: number; // 0..6 scale degree in natural minor
}

export type DrumLanes = Record<DrumLane, boolean[]>;

export interface Patch {
  name: string;
  tempo: number; // bpm
  swing: number; // 0..1 (fraction of a 16th shifted, scaled 0..0.5)
  root: number; // MIDI note of the key root (bass register)
  fx: FxParams;
  drums: { params: DrumParams; room: number; lanes: DrumLanes };
  bass: { params: BassParams; steps: NoteStep[] };
  pads: { params: PadParams; steps: ChordStep[] };
  lead: { params: LeadParams; steps: NoteStep[] };
}

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function noteName(midi: number): string {
  const m = Math.round(midi);
  return NOTE_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
}

export const mtof = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

/** Natural-minor scale intervals. */
export const MINOR_SCALE = [0, 2, 3, 5, 7, 8, 10];

/** Roman numerals for degrees of the natural minor scale. */
export const DEGREE_NUMERALS = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'];

/** Build a 5-note minor-key 7th-add9 chord for a scale degree. Returns MIDI offsets from chord root. */
export function chordOffsets(degree: number): number[] {
  const s = MINOR_SCALE;
  const t = (i: number) => s[(degree + i) % 7] + 12 * Math.floor((degree + i) / 7);
  // root, third, fifth, seventh, ninth — voiced tight then opened
  return [t(0), t(2), t(4), t(6), t(1) + 12];
}

// ---------------------------------------------------------------------------

export interface MixerState {
  drums: number;
  bass: number;
  pads: number;
  lead: number;
  master: number;
}

export interface AppState {
  patchIndex: number;
  patch: Patch;
  muted: Record<UnitId, boolean>;
  mixer: MixerState;
  playing: boolean;
}

export const state: AppState = {
  patchIndex: 0,
  patch: null as unknown as Patch, // set by loadPatch at boot
  muted: { drums: false, bass: false, pads: false, lead: false },
  mixer: { drums: 0.85, bass: 0.8, pads: 0.82, lead: 0.8, master: 0.85 },
  playing: false,
};
