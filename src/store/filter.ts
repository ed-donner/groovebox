import { create } from 'zustand';

export interface FilterState {
  cutoff: number;    /* 0-1 normalized */
  resonance: number; /* 0-1 normalized */
  type: 'lowpass' | 'highpass' | 'off';
  setCutoff: (v: number) => void;
  setResonance: (v: number) => void;
  setType: (t: 'lowpass' | 'highpass' | 'off') => void;
}

export const useFilterStore = create<FilterState>((set) => ({
  cutoff: 0.9,
  resonance: 0.1,
  type: 'off',
  setCutoff: (cutoff) => set({ cutoff }),
  setResonance: (resonance) => set({ resonance }),
  setType: (type) => set({ type }),
}));