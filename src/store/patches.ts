import { create } from 'zustand';
import type { UnitName, DrumSound } from './sequencer';
import type { DrumsParams, BassParams, PadsParams, LeadParams } from './voices';
import { useTransportStore } from './transport';
import { useSequencerStore } from './sequencer';
import { useVoicesStore } from './voices';
import { setPatternIndex } from '../audio/engine';
import { patches } from '../patches/defaultPatches';

export interface Patch {
  name: string;
  tempo: number;
  patterns: Record<UnitName, boolean[]>;
  drumLanes: Record<DrumSound, boolean[]>;
  mutes: Record<UnitName, boolean>;
  drums: DrumsParams;
  bass: BassParams;
  pads: PadsParams;
  lead: LeadParams;
}

interface PatchesState {
  patches: Patch[];
  activePatchIndex: number;
  loadPatch: (index: number) => void;
  getActivePatch: () => Patch;
}

export const usePatchesStore = create<PatchesState>((set, get) => ({
  patches,
  activePatchIndex: 0,
  loadPatch: (index) => {
    const patch = get().patches[index];
    if (!patch) return;
    set({ activePatchIndex: index });

    useTransportStore.getState().setTempo(patch.tempo);
    useSequencerStore.getState().setAllPatterns(patch.patterns);
    useSequencerStore.getState().setDrumLanes(patch.drumLanes);
    useSequencerStore.getState().setAllMutes(patch.mutes);
    setPatternIndex(index);
    useVoicesStore.getState().setAllVoices({
      drums: patch.drums,
      bass: patch.bass,
      pads: patch.pads,
      lead: patch.lead,
    });
  },
  getActivePatch: () => get().patches[get().activePatchIndex],
}));