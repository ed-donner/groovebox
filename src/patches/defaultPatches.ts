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
      bass:   p(0, 2, 4, 6, 7, 8, 10, 12, 14, 15),
      pads:   p(0, 4, 8, 12),
      lead:   p(2, 6, 10, 14),
    },
    drumLanes: {
      kick:  p(0, 4, 8, 12),
      snare: p(2, 6, 10, 14),
      hat:   p(1, 3, 5, 7, 9, 11, 13, 15),
      clap:  p(4, 12),
    },
    mutes: { drums: false, bass: false, pads: false, lead: false },
    drums: { kickLevel: 0.9, snareLevel: 0.8, hatLevel: 0.7, clapLevel: 0.7, kickDecay: 0.35, snareDecay: 0.14, hatDecay: 0.04 },
    bass: { cutoff: 800, resonance: 6, decay: 0.25, glide: 0.04, volume: 0.75 },
    pads: { cutoff: 3000, resonance: 1, attack: 0.06, release: 0.7, detune: 12, volume: 0.55 },
    lead: { cutoff: 5000, resonance: 1, portamento: 0.04, distortion: 0.15, volume: 0.55, decay: 0.2 },
  },
  {
    name: 'Dust & Dirt',
    tempo: 82,
    patterns: {
      drums:  p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      bass:   p(0, 3, 4, 7, 8, 10, 12, 14),
      pads:   p(0, 4, 8, 12),
      lead:   p(3, 7, 11, 15),
    },
    drumLanes: {
      kick:  p(0, 6, 10, 14),
      snare: p(4, 12),
      hat:   p(2, 8),
      clap:  p(12),
    },
    mutes: { drums: false, bass: false, pads: false, lead: false },
    drums: { kickLevel: 0.95, snareLevel: 0.7, hatLevel: 0.5, clapLevel: 0.55, kickDecay: 0.45, snareDecay: 0.18, hatDecay: 0.06 },
    bass: { cutoff: 350, resonance: 8, decay: 0.45, glide: 0.08, volume: 0.8 },
    pads: { cutoff: 1500, resonance: 2, attack: 0.15, release: 1.0, detune: 8, volume: 0.6 },
    lead: { cutoff: 2500, resonance: 3, portamento: 0.1, distortion: 0.35, volume: 0.5, decay: 0.35 },
  },
  {
    name: 'Circuit',
    tempo: 128,
    patterns: {
      drums:  p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      bass:   p(0, 1, 4, 5, 8, 9, 12, 13),
      pads:   p(0, 4, 8, 12),
      lead:   p(2, 6, 10, 14),
    },
    drumLanes: {
      kick:  p(0, 2, 8, 10),
      snare: p(4, 6, 12, 14),
      hat:   p(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      clap:  p(4, 12),
    },
    mutes: { drums: false, bass: false, pads: false, lead: false },
    drums: { kickLevel: 0.95, snareLevel: 0.75, hatLevel: 0.8, clapLevel: 0.6, kickDecay: 0.22, snareDecay: 0.1, hatDecay: 0.03 },
    bass: { cutoff: 600, resonance: 9, decay: 0.18, glide: 0.02, volume: 0.82 },
    pads: { cutoff: 4000, resonance: 0.5, attack: 0.3, release: 0.5, detune: 20, volume: 0.45 },
    lead: { cutoff: 6000, resonance: 0.5, portamento: 0.03, distortion: 0.45, volume: 0.5, decay: 0.18 },
  },
];