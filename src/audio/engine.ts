import * as Tone from 'tone';
import { useTransportStore } from '../store/transport';
import { useSequencerStore } from '../store/sequencer';
import type { UnitName } from '../store/sequencer';
import { useVoicesStore } from '../store/voices';
import type { DrumsParams, BassParams, PadsParams, LeadParams } from '../store/voices';

let initialized = false;

let kickSynth: Tone.MembraneSynth;
let kickNoise: Tone.NoiseSynth;
let snareNoise: Tone.NoiseSynth;
let snareFilter: Tone.Filter;
let snareEnv: Tone.AmplitudeEnvelope;
let hatSynth: Tone.MetalSynth;
let hatFilter: Tone.Filter;
let clapNoise: Tone.NoiseSynth;
let clapFilter: Tone.Filter;
let clapEnv: Tone.AmplitudeEnvelope;
let drumCh: Tone.Channel;

let bassSynth: Tone.MonoSynth;
let bassToneFilter: Tone.Filter;
let bassCh: Tone.Channel;

let padsSynth: Tone.PolySynth;
let padsToneFilter: Tone.Filter;
let padsChorus: Tone.Chorus;
let padsCh: Tone.Channel;

let leadSynth: Tone.MonoSynth;
let leadDist: Tone.Distortion;
let leadToneFilter: Tone.Filter;
let leadCh: Tone.Channel;

let masterLimiter: Tone.Limiter;

let repeatId: number | null = null;
let stepIndex = -1;

const BASS_NOTES = [
  ['C2','Eb2','G2','Bb2','C3','Bb2','G2','Eb2','F2','Ab2','C3','Eb3','C3','Ab2','F2','Eb2'],
  ['C2','C2','Eb2','Eb2','G2','G2','Bb2','Bb2','F2','F2','Ab2','Ab2','C3','C3','Eb3','Eb3'],
  ['C2','F2','G2','C3','Bb2','G2','F2','Eb2','C2','Eb2','F2','G2','Bb2','C3','F3','Eb3'],
];

const PAD_CHORDS: string[][] = [
  ['C3','E3','G3','B3'], ['F3','A3','C4','E4'], ['G3','B3','D4','F4'], ['A3','C4','E4','G4'],
  ['D3','F3','A3','C4'], ['E3','G3','B3','D4'], ['F3','A3','C4','E4'], ['G3','B3','D4','F4'],
];

const LEAD_NOTES = [
  ['C4','E4','G4','C5','G4','E4','C4','G4','D4','F4','A4','D5','A4','F4','D4','A4'],
  ['C4','Eb4','G4','Bb4','C5','Bb4','G4','Eb4','F4','Ab4','C5','Eb5','C5','Ab4','F4','Eb4'],
  ['C4','D4','Eb4','G4','Bb4','C5','D5','Eb5','F5','Eb5','D5','C5','Bb4','G4','Eb4','D4'],
];

let bassPat = 0, padsPat = 0, leadPat = 0;

let recentlyPlayedKick = 0;
let recentlyPlayedSnare = 0;
let recentlyPlayedHat = 0;
let recentlyPlayedClap = 0;

export function getDrumStats() {
  return { kick: recentlyPlayedKick, snare: recentlyPlayedSnare, hat: recentlyPlayedHat, clap: recentlyPlayedClap };
}

export function initAudio(): Promise<void> {
  if (initialized) return Promise.resolve();
  return Tone.start().then(() => {
    masterLimiter = new Tone.Limiter(-0.5).toDestination();

    drumCh = new Tone.Channel(3.0).connect(masterLimiter);
    bassCh = new Tone.Channel(-1.0).connect(masterLimiter);
    padsCh = new Tone.Channel(-2.0).connect(masterLimiter);
    leadCh = new Tone.Channel(-1.0).connect(masterLimiter);

    kickSynth = new Tone.MembraneSynth({
      pitchDecay: 0.03,
      octaves: 6,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.35, sustain: 0 },
    }).connect(drumCh);

    kickNoise = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.015, sustain: 0 },
    }).connect(drumCh);

    snareFilter = new Tone.Filter({
      type: 'bandpass',
      frequency: 2000,
      Q: 0.6,
    }).connect(drumCh);
    snareEnv = new Tone.AmplitudeEnvelope({
      attack: 0.001, decay: 0.12, sustain: 0,
    }).connect(snareFilter);
    snareNoise = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.001, decay: 0.06, sustain: 0 },
    }).connect(snareEnv);

    hatFilter = new Tone.Filter({
      type: 'bandpass',
      frequency: 6000,
      Q: 0.8,
    }).connect(drumCh);
    hatSynth = new Tone.MetalSynth({
      harmonicity: 12,
      modulationIndex: 50,
      resonance: 6000,
      octaves: 0.05,
      envelope: { attack: 0.001, decay: 0.02, sustain: 0 },
    }).connect(hatFilter);

    clapFilter = new Tone.Filter({
      type: 'highpass',
      frequency: 2000,
      Q: 0.5,
    }).connect(drumCh);
    clapEnv = new Tone.AmplitudeEnvelope({
      attack: 0.001, decay: 0.08, sustain: 0,
    }).connect(clapFilter);
    clapNoise = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.03, sustain: 0 },
    }).connect(clapEnv);

    bassSynth = new Tone.MonoSynth({
      oscillator: { type: 'sawtooth' },
      filter: { type: 'lowpass', rolloff: -24 },
      envelope: { attack: 0.002, decay: 0.3, sustain: 0.45 },
      filterEnvelope: { attack: 0.01, decay: 0.2, sustain: 0.2, baseFrequency: 600, octaves: 5, exponent: 2 },
    });
    bassToneFilter = new Tone.Filter({ type: 'lowpass', frequency: 800, rolloff: -12 });
    bassSynth.connect(bassToneFilter);
    bassToneFilter.connect(bassCh);

    padsSynth = new Tone.PolySynth(Tone.Synth);
    padsSynth.maxPolyphony = 8;
    padsSynth.set({
      oscillator: { type: 'fatsawtooth', count: 3, spread: 25 },
      envelope: { attack: 0.08, decay: 0.5, sustain: 0.7, release: 1.2 },
    });
    padsToneFilter = new Tone.Filter({ type: 'lowpass', frequency: 2500, rolloff: -12 });
    padsSynth.connect(padsToneFilter);
    padsChorus = new Tone.Chorus(4, 2.5, 0.5).connect(padsCh);
    padsToneFilter.connect(padsChorus);

    leadSynth = new Tone.MonoSynth({
      oscillator: { type: 'square' },
      filter: { type: 'lowpass', rolloff: -12 },
      envelope: { attack: 0.002, decay: 0.3, sustain: 0.4 },
      filterEnvelope: { attack: 0.01, decay: 0.2, sustain: 0.15, baseFrequency: 4000, octaves: 4, exponent: 2 },
    });
    leadDist = new Tone.Distortion(0.3);
    leadToneFilter = new Tone.Filter({ type: 'lowpass', frequency: 2000, rolloff: -12 });
    leadSynth.connect(leadDist);
    leadDist.connect(leadToneFilter);
    leadToneFilter.connect(leadCh);

    syncParamsToVoices();
    initialized = true;

    (window as unknown as Record<string, unknown>).__GROOVEBOX_AUDIO = {
      synths: {
        kick: kickSynth, kickNoise, snare: snareNoise, hat: hatSynth, clap: clapNoise,
        bass: bassSynth, pads: padsSynth, lead: leadSynth,
      },
      channels: { drum: drumCh, bass: bassCh, pads: padsCh, lead: leadCh },
      filters: { bassTone: bassToneFilter, padsTone: padsToneFilter, leadTone: leadToneFilter },
      limiter: masterLimiter,
      getStats: getDrumStats,
    };
  });
}

function syncParamsToVoices() {
  const v = useVoicesStore.getState();
  const d = v.drums;
  kickSynth.volume.value = -1 + d.kickLevel * 9;
  kickSynth.envelope.decay = d.kickDecay * 0.3 + 0.06;
  kickSynth.pitchDecay = d.kickDecay * 0.04 + 0.008;
  snareNoise.volume.value = -3 + d.snareLevel * 10;
  snareEnv.decay = d.snareDecay * 0.15 + 0.04;
  hatSynth.volume.value = -6 + d.hatLevel * 10;
  hatSynth.envelope.decay = d.hatDecay * 0.04 + 0.003;
  clapNoise.volume.value = -6 + d.clapLevel * 10;
  clapEnv.decay = d.hatDecay * 0.08 + 0.04;

  const b = v.bass;
  bassSynth.volume.value = -3 + b.volume * 13;
  bassSynth.envelope.decay = b.decay * 0.45 + 0.07;
  bassSynth.portamento = b.glide * 0.15;
  bassSynth.filterEnvelope.baseFrequency = b.cutoff;
  bassSynth.filterEnvelope.octaves = b.resonance * 0.6;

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
  const lanes = useSequencerStore.getState().drumLanes;

  if (lanes.kick[step]) {
    kickSynth.triggerAttackRelease('C3', params.kickDecay * 0.4 + 0.08, time, params.kickLevel * 0.9);
    kickNoise.triggerAttackRelease(0.015, time, 0.15);
    recentlyPlayedKick = Date.now();
  }

  if (lanes.snare[step]) {
    const vel = step % 4 === 0 ? 0.55 : 0.85;
    snareNoise.triggerAttackRelease(params.snareDecay * 0.14 + 0.04, time, params.snareLevel * vel);
    recentlyPlayedSnare = Date.now();
  }

  if (lanes.hat[step]) {
    hatSynth.triggerAttackRelease('C3', params.hatDecay * 0.04 + 0.004, time, params.hatLevel * 0.55);
    recentlyPlayedHat = Date.now();
  }

  if (lanes.clap[step]) {
    clapNoise.triggerAttackRelease(params.hatDecay * 0.06 + 0.03, time, params.clapLevel * 0.8);
    recentlyPlayedClap = Date.now();
  }
}

function triggerBass(step: number, time: number, params: BassParams) {
  const pat = useSequencerStore.getState().patterns.bass;
  if (!pat[step]) return;
  const vel = step % 4 === 0 ? 1.0 : step % 4 === 2 ? 0.75 : 0.55;
  bassSynth.triggerAttackRelease(BASS_NOTES[bassPat][step], '8n', time, params.volume * 0.9 * vel);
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
  const vel = step % 4 === 0 ? 1.0 : step % 4 === 2 ? 0.7 : 0.5;
  leadSynth.triggerAttackRelease(LEAD_NOTES[leadPat][step], '8n', time, params.volume * 0.85 * vel);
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