import type { Patch } from '../store/patches';

const p = (...steps: number[]): boolean[] => {
  const arr = Array(16).fill(false);
  steps.forEach((s) => { if (s >= 0 && s < 16) arr[s] = true; });
  return arr;
};

export const patches: Patch[] = [
  {
    name: 'Neon Nights',
    tempo: 122,
    patterns: {
      drums:  p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      bass:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      pads:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      lead:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
    },
    drumLanes: {
      kick:  p(0, 4, 8, 12),
      snare: p(2, 6, 10, 14),
      hat:   p(0, 1, 3, 4, 5, 7, 8, 9, 11, 12, 13, 15),
      clap:  p(4, 12),
    },
    mutes: { drums: false, bass: false, pads: false, lead: false },
    drums: { kickLevel: 0.85, snareLevel: 0.75, hatLevel: 0.6, clapLevel: 0.65, kickDecay: 0.35, snareDecay: 0.14, hatDecay: 0.04 },
    bass: { cutoff: 1200, resonance: 4, envMod: 0.4, decay: 0.28, glide: 0.04, volume: 0.72, oscType: 'sawtooth' },
    pads: { cutoff: 4000, resonance: 1, attack: 0.06, release: 0.9, detune: 12, volume: 0.52 },
    lead: { cutoff: 6000, resonance: 5, envMod: 0.35, portamento: 0.06, distortion: 0.2, volume: 0.58, decay: 0.22, oscType: 'square' },
  },
  {
    name: 'Dust & Dirt',
    tempo: 82,
    patterns: {
      drums:  p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      bass:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      pads:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      lead:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
    },
    drumLanes: {
      kick:  p(0, 6, 10, 14),
      snare: p(4, 12),
      hat:   p(2, 3, 8, 9),
      clap:  p(12),
    },
    mutes: { drums: false, bass: false, pads: false, lead: false },
    drums: { kickLevel: 0.95, snareLevel: 0.65, hatLevel: 0.45, clapLevel: 0.5, kickDecay: 0.5, snareDecay: 0.18, hatDecay: 0.08 },
    bass: { cutoff: 400, resonance: 7, envMod: 0.7, decay: 0.5, glide: 0.1, volume: 0.78, oscType: 'triangle' },
    pads: { cutoff: 2000, resonance: 2, attack: 0.2, release: 1.2, detune: 6, volume: 0.55 },
    lead: { cutoff: 3000, resonance: 8, envMod: 0.6, portamento: 0.12, distortion: 0.4, volume: 0.5, decay: 0.4, oscType: 'sawtooth' },
  },
  {
    name: 'Circuit',
    tempo: 128,
    patterns: {
      drums:  p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      bass:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      pads:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      lead:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
    },
    drumLanes: {
      kick:  p(0, 4, 8, 10),
      snare: p(2, 6, 12, 14),
      hat:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      clap:  p(4, 12),
    },
    mutes: { drums: false, bass: false, pads: false, lead: false },
    drums: { kickLevel: 0.9, snareLevel: 0.85, hatLevel: 0.7, clapLevel: 0.6, kickDecay: 0.18, snareDecay: 0.07, hatDecay: 0.02 },
    bass: { cutoff: 800, resonance: 10, envMod: 0.3, decay: 0.15, glide: 0.02, volume: 0.85, oscType: 'sawtooth' },
    pads: { cutoff: 5000, resonance: 0.5, attack: 0.4, release: 0.4, detune: 25, volume: 0.42 },
    lead: { cutoff: 8000, resonance: 10, envMod: 0.25, portamento: 0.02, distortion: 0.5, volume: 0.55, decay: 0.15, oscType: 'sawtooth' },
  },
  {
    name: 'Filter House',
    tempo: 126,
    patterns: {
      drums:  p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      bass:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      pads:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      lead:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
    },
    drumLanes: {
      kick:  p(0, 4, 8, 12),
      snare: p(4, 12),
      hat:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      clap:  p(4, 12),
    },
    mutes: { drums: false, bass: false, pads: false, lead: false },
    drums: { kickLevel: 0.9, snareLevel: 0.85, hatLevel: 0.55, clapLevel: 0.6, kickDecay: 0.25, snareDecay: 0.1, hatDecay: 0.03 },
    bass: { cutoff: 600, resonance: 6, envMod: 0.55, decay: 0.35, glide: 0.03, volume: 0.8, oscType: 'sawtooth' },
    pads: { cutoff: 4000, resonance: 2, attack: 0.05, release: 1.5, detune: 10, volume: 0.65 },
    lead: { cutoff: 3000, resonance: 4, envMod: 0.4, portamento: 0.04, distortion: 0.1, volume: 0.5, decay: 0.25, oscType: 'square' },
  },
];