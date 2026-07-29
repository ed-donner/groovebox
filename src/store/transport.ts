import { create } from 'zustand';

export interface TransportState {
  tempo: number;
  isPlaying: boolean;
  currentStep: number;
  setTempo: (tempo: number) => void;
  setPlaying: (isPlaying: boolean) => void;
  setCurrentStep: (step: number) => void;
}

export const useTransportStore = create<TransportState>((set) => ({
  tempo: 120,
  isPlaying: false,
  currentStep: -1,
  setTempo: (tempo) => set({ tempo }),
  setPlaying: (isPlaying) => set({ isPlaying }),
  setCurrentStep: (currentStep) => set({ currentStep }),
}));