import { create } from 'zustand';

export interface DrumsParams {
  kickLevel: number;
  snareLevel: number;
  hatLevel: number;
  clapLevel: number;
  kickDecay: number;
  snareDecay: number;
  hatDecay: number;
}

export interface BassParams {
  cutoff: number;
  resonance: number;
  envMod: number;
  decay: number;
  glide: number;
  volume: number;
  oscType: string;
}

export interface PadsParams {
  cutoff: number;
  resonance: number;
  attack: number;
  release: number;
  detune: number;
  volume: number;
}

export interface LeadParams {
  cutoff: number;
  resonance: number;
  envMod: number;
  portamento: number;
  distortion: number;
  volume: number;
  decay: number;
  oscType: string;
}

export interface VoicesState {
  drums: DrumsParams;
  bass: BassParams;
  pads: PadsParams;
  lead: LeadParams;
  setDrumsParam: <K extends keyof DrumsParams>(key: K, value: DrumsParams[K]) => void;
  setBassParam: <K extends keyof BassParams>(key: K, value: BassParams[K]) => void;
  setPadsParam: <K extends keyof PadsParams>(key: K, value: PadsParams[K]) => void;
  setLeadParam: <K extends keyof LeadParams>(key: K, value: LeadParams[K]) => void;
  setAllDrums: (params: DrumsParams) => void;
  setAllBass: (params: BassParams) => void;
  setAllPads: (params: PadsParams) => void;
  setAllLead: (params: LeadParams) => void;
  setAllVoices: (voices: { drums: DrumsParams; bass: BassParams; pads: PadsParams; lead: LeadParams }) => void;
}

const defaultDrums: DrumsParams = { kickLevel: 0.8, snareLevel: 0.7, hatLevel: 0.5, clapLevel: 0.6, kickDecay: 0.3, snareDecay: 0.15, hatDecay: 0.05 };
const defaultBass: BassParams = { cutoff: 800, resonance: 4, envMod: 0.5, decay: 0.3, glide: 0.05, volume: 0.7, oscType: 'sawtooth' };
const defaultPads: PadsParams = { cutoff: 2000, resonance: 2, attack: 0.1, release: 0.8, detune: 8, volume: 0.5 };
const defaultLead: LeadParams = { cutoff: 3000, resonance: 3, envMod: 0.5, portamento: 0.08, distortion: 0.3, volume: 0.6, decay: 0.3, oscType: 'square' };

export const useVoicesStore = create<VoicesState>((set) => ({
  drums: { ...defaultDrums },
  bass: { ...defaultBass },
  pads: { ...defaultPads },
  lead: { ...defaultLead },
  setDrumsParam: (key, value) => set((s) => ({ drums: { ...s.drums, [key]: value } })),
  setBassParam: (key, value) => set((s) => ({ bass: { ...s.bass, [key]: value } })),
  setPadsParam: (key, value) => set((s) => ({ pads: { ...s.pads, [key]: value } })),
  setLeadParam: (key, value) => set((s) => ({ lead: { ...s.lead, [key]: value } })),
  setAllDrums: (drums) => set({ drums }),
  setAllBass: (bass) => set({ bass }),
  setAllPads: (pads) => set({ pads }),
  setAllLead: (lead) => set({ lead }),
  setAllVoices: (voices) => set(voices),
}));