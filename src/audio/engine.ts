import * as Tone from 'tone';
import { useTransportStore } from '../store/transport';
import { useSequencerStore } from '../store/sequencer';
import type { UnitName } from '../store/sequencer';
import { useVoicesStore } from '../store/voices';
import type { DrumsParams, BassParams, PadsParams, LeadParams } from '../store/voices';

let initialized = false;

let kickSynth: Tone.MembraneSynth;
let snareNoise: Tone.NoiseSynth;
let snareEnv: Tone.AmplitudeEnvelope;
let hatSynth: Tone.MetalSynth;
let hatHpf: Tone.Filter;
let clapNoise: Tone.NoiseSynth;
let clapEnv: Tone.AmplitudeEnvelope;
let drumCh: Tone.Channel;

let bassSynth: Tone.MonoSynth;
let bassCh: Tone.Channel;

let padsSynth: Tone.PolySynth;
let padsChorus: Tone.Chorus;
let padsCh: Tone.Channel;

let leadSynth: Tone.MonoSynth;
let leadDist: Tone.Distortion;
let leadCh: Tone.Channel;

let masterLimiter: Tone.Limiter;

let repeatId: number | null = null;
let stepIndex = -1;

const BASS_NOTES = [
  ['C2','Eb2','G2','Bb2','C3','Bb2','G2','Eb2','F2','Ab2','C3','Eb3','C3','Ab2','F2','Eb2'],
  ['C2','C2','Eb2','Eb2','G2','G2','C3','Eb3','D3','Bb2','G2','F2','Eb2','C2','Bb1','G1'],
  ['C2','F2','G2','C3','Bb2','G2','F2','Eb2','C2','Eb2','F2','G2','Bb2','C3','F3','Eb3'],
];

const PAD_CHORDS: string[][] = [
  ['C4','E4','G4','B4'], ['F4','A4','C5','E5'], ['G4','B4','D5','F5'], ['A4','C5','E5','G5'],
  ['D4','F4','A4','C5'], ['E4','G4','B4','D5'], ['F4','A4','C5','E5'], ['G4','B4','D5','F5'],
];

const LEAD_NOTES = [
  ['C5','E5','G5','C6','G5','E5','C5','G5','D5','F5','A5','D6','A5','F5','D5','A5'],
  ['C5','Eb5','G5','Bb5','C6','Bb5','G5','Eb5','F5','Ab5','C6','Eb6','C6','Ab5','F5','Eb5'],
  ['C5','D5','Eb5','G5','Bb5','C6','D6','Eb6','F6','Eb6','D6','C6','Bb5','G5','Eb5','D5'],
];

let bassPat = 0, padsPat = 0, leadPat = 0;

export function initAudio(): Promise<void> {
  if (initialized) return Promise.resolve();
  return Tone.start().then(() => {
    masterLimiter = new Tone.Limiter(-0.5).toDestination();

    drumCh = new Tone.Channel(0.9).connect(masterLimiter);
    bassCh = new Tone.Channel(0.85).connect(masterLimiter);
    padsCh = new Tone.Channel(0.75).connect(masterLimiter);
    leadCh = new Tone.Channel(0.8).connect(masterLimiter);

    kickSynth = new Tone.MembraneSynth({
      pitchDecay: 0.03, octaves: 10,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.4, sustain: 0 },
    }).connect(drumCh);

    snareEnv = new Tone.AmplitudeEnvelope({
      attack: 0.001, decay: 0.15, sustain: 0,
    }).connect(drumCh);
    snareNoise = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.001, decay: 0.1, sustain: 0 },
    }).connect(snareEnv);

    hatHpf = new Tone.Filter(9000, 'highpass').connect(drumCh);
    hatSynth = new Tone.MetalSynth({
      harmonicity: 8, modulationIndex: 40,
      resonance: 8000, octaves: 0,
      envelope: { attack: 0.001, decay: 0.04, sustain: 0 },
    }).connect(hatHpf);

    clapEnv = new Tone.AmplitudeEnvelope({
      attack: 0.001, decay: 0.1, sustain: 0,
    }).connect(drumCh);
    clapNoise = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.06, sustain: 0 },
    }).connect(clapEnv);

    bassSynth = new Tone.MonoSynth({
      oscillator: { type: 'sawtooth' },
      filter: { type: 'lowpass', rolloff: -24 },
      envelope: { attack: 0.002, decay: 0.25, sustain: 0.4 },
      filterEnvelope: { attack: 0.01, decay: 0.2, sustain: 0.2, baseFrequency: 600, octaves: 5, exponent: 2 },
    }).connect(bassCh);

    padsSynth = new Tone.PolySynth(Tone.Synth);
    padsSynth.maxPolyphony = 8;
    padsSynth.set({
      oscillator: { type: 'fatsawtooth', count: 3, spread: 20 },
      envelope: { attack: 0.08, decay: 0.4, sustain: 0.7, release: 1.0 },
    });
    padsChorus = new Tone.Chorus(4, 2.5, 0.5).connect(padsCh);
    padsSynth.connect(padsChorus);

    leadSynth = new Tone.MonoSynth({
      oscillator: { type: 'square' },
      filter: { type: 'lowpass', rolloff: -12 },
      envelope: { attack: 0.002, decay: 0.25, sustain: 0.35 },
      filterEnvelope: { attack: 0.01, decay: 0.2, sustain: 0.15, baseFrequency: 4000, octaves: 4, exponent: 2 },
    });
    leadDist = new Tone.Distortion(0.3).connect(leadCh);
    leadSynth.connect(leadDist);

    syncParamsToVoices();
    initialized = true;
  });
}

function syncParamsToVoices() {
  const v = useVoicesStore.getState();
  const d = v.drums;
  kickSynth.volume.value = -6 + d.kickLevel * 12;
  kickSynth.envelope.decay = d.kickDecay * 0.5 + 0.04;
  snareNoise.volume.value = -10 + d.snareLevel * 14;
  snareEnv.decay = d.snareDecay * 0.2 + 0.04;
  hatSynth.volume.value = -16 + d.hatLevel * 14;
  hatSynth.envelope.decay = d.hatDecay * 0.08 + 0.005;
  clapNoise.volume.value = -14 + d.clapLevel * 14;
  clapEnv.decay = d.hatDecay * 0.12 + 0.05;

  const b = v.bass;
  bassSynth.volume.value = -4 + b.volume * 14;
  bassSynth.envelope.decay = b.decay * 0.5 + 0.06;
  bassSynth.portamento = b.glide * 0.2;
  bassSynth.filterEnvelope.baseFrequency = b.cutoff;
  bassSynth.filterEnvelope.octaves = b.resonance * 0.7;

  const p = v.pads;
  padsSynth.volume.value = -8 + p.volume * 16;
  padsSynth.set({
    envelope: { attack: p.attack * 0.4 + 0.01, release: p.release * 1.5 + 0.1 },
    detune: p.detune * 4,
  });

  const l = v.lead;
  leadSynth.volume.value = -6 + l.volume * 16;
  leadSynth.envelope.decay = l.decay * 0.5 + 0.06;
  leadSynth.portamento = l.portamento * 0.2;
  leadSynth.filterEnvelope.baseFrequency = l.cutoff;
  leadSynth.filterEnvelope.octaves = l.resonance * 0.6;
}

function triggerDrums(step: number, time: number, params: DrumsParams) {
  const pat = useSequencerStore.getState().patterns.drums;
  if (!pat[step]) return;
  const kickT = params.kickDecay * 0.5 + 0.05;
  kickSynth.triggerAttackRelease('C2', kickT, time, params.kickLevel * 0.9);
  if (step % 4 === 0) {
    snareNoise.triggerAttackRelease(params.snareDecay * 0.2 + 0.04, time, params.snareLevel * 0.8);
  }
  hatSynth.triggerAttackRelease('C#3', params.hatDecay * 0.08 + 0.008, time, params.hatLevel * 0.55);
  if (step === 4 || step === 12) {
    clapNoise.triggerAttackRelease(params.hatDecay * 0.12 + 0.03, time, params.clapLevel * 0.7);
  }
}

function triggerBass(step: number, time: number, params: BassParams) {
  const pat = useSequencerStore.getState().patterns.bass;
  if (!pat[step]) return;
  bassSynth.triggerAttackRelease(BASS_NOTES[bassPat][step], '8n', time, params.volume * 0.9);
}

function triggerPads(step: number, time: number, params: PadsParams) {
  const pat = useSequencerStore.getState().patterns.pads;
  if (!pat[step]) return;
  const ci = (padsPat + Math.floor(step / 4)) % PAD_CHORDS.length;
  padsSynth.triggerAttackRelease(PAD_CHORDS[ci], '2n', time, params.volume * 0.8);
}

function triggerLead(step: number, time: number, params: LeadParams) {
  const pat = useSequencerStore.getState().patterns.lead;
  if (!pat[step]) return;
  leadSynth.triggerAttackRelease(LEAD_NOTES[leadPat][step], '8n', time, params.volume * 0.85);
}

export function startTransport() {
  if (!initialized) return;

  Tone.Transport.bpm.value = useTransportStore.getState().tempo;
  Tone.Transport.loop = true;
  Tone.Transport.loopEnd = '1m';
  Tone.Transport.position = '0:0:0';

  stepIndex = -1;
  repeatId = Tone.Transport.scheduleRepeat((time) => {
    stepIndex = (stepIndex + 1) % 16;

    useTransportStore.getState().setCurrentStep(stepIndex);

    const m = useSequencerStore.getState().mutes;
    const v = useVoicesStore.getState();
    if (!m.drums) triggerDrums(stepIndex, time, v.drums);
    if (!m.bass) triggerBass(stepIndex, time, v.bass);
    if (!m.pads) triggerPads(stepIndex, time, v.pads);
    if (!m.lead) triggerLead(stepIndex, time, v.lead);
  }, '16n', 0);

  Tone.Transport.start('+0.05');
}

export function stopTransport() {
  if (repeatId !== null) {
    Tone.Transport.clear(repeatId);
    repeatId = null;
  }
  Tone.Transport.stop();
  Tone.Transport.position = '0:0:0';
  stepIndex = -1;
  useTransportStore.getState().setCurrentStep(-1);
}

export function updateTempo(t: number) { Tone.Transport.bpm.value = t; }

export function setDrumMute(v: boolean) { drumCh.mute = v; }
export function setBassMute(v: boolean) { bassCh.mute = v; }
export function setPadsMute(v: boolean) { padsCh.mute = v; }
export function setLeadMute(v: boolean) { leadCh.mute = v; }

export function updateVoicesLive() { if (initialized) syncParamsToVoices(); }