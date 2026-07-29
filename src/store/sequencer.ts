import { create } from 'zustand';

export type UnitName = 'drums' | 'bass' | 'pads' | 'lead';
export type DrumSound = 'kick' | 'snare' | 'hat' | 'clap';

const emptyPattern = (): boolean[] => Array(16).fill(false);

export interface SequencerState {
  patterns: Record<UnitName, boolean[]>;
  drumLanes: Record<DrumSound, boolean[]>;
  mutes: Record<UnitName, boolean>;
  toggleStep: (unit: UnitName, step: number) => void;
  toggleDrum: (drum: DrumSound, step: number) => void;
  setPattern: (unit: UnitName, pattern: boolean[]) => void;
  setDrumLanes: (lanes: Record<DrumSound, boolean[]>) => void;
  setMute: (unit: UnitName, muted: boolean) => void;
  setAllMutes: (mutes: Record<UnitName, boolean>) => void;
  setAllPatterns: (patterns: Record<UnitName, boolean[]>) => void;
}

export const useSequencerStore = create<SequencerState>((set) => ({
  patterns: {
    drums: emptyPattern(),
    bass: emptyPattern(),
    pads: emptyPattern(),
    lead: emptyPattern(),
  },
  drumLanes: {
    kick: emptyPattern(),
    snare: emptyPattern(),
    hat: emptyPattern(),
    clap: emptyPattern(),
  },
  mutes: {
    drums: false,
    bass: false,
    pads: false,
    lead: false,
  },
  toggleStep: (unit, step) =>
    set((state) => {
      const pattern = [...state.patterns[unit]];
      pattern[step] = !pattern[step];
      return { patterns: { ...state.patterns, [unit]: pattern } };
    }),
  toggleDrum: (drum, step) =>
    set((state) => {
      const lane = [...state.drumLanes[drum]];
      lane[step] = !lane[step];
      return { drumLanes: { ...state.drumLanes, [drum]: lane } };
    }),
  setPattern: (unit, pattern) =>
    set((state) => ({ patterns: { ...state.patterns, [unit]: pattern } })),
  setDrumLanes: (lanes) => set({ drumLanes: lanes }),
  setMute: (unit, muted) =>
    set((state) => ({ mutes: { ...state.mutes, [unit]: muted } })),
  setAllMutes: (mutes) => set({ mutes }),
  setAllPatterns: (patterns) => set({ patterns }),
}));