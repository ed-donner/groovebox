"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";

type UnitId = "drums" | "bass" | "pads" | "lead";
type DrumVoice = "kick" | "snare" | "hat" | "perc";
type StepLevel = 0 | 1 | 2;

type UnitParams = Record<UnitId, Record<string, number>>;
type UnitPatterns = Record<UnitId, StepLevel[]>;

interface Patch {
  name: string;
  index: string;
  genre: string;
  key: string;
  bpm: number;
  mood: string;
  masterFx: {
    cutoff: number;
    resonance: number;
    motion: number;
    pump: number;
  };
  params: UnitParams;
  patterns: UnitPatterns;
  drumMap: DrumVoice[];
  bassNotes: number[];
  padChords: number[][];
  leadNotes: number[];
  programs: Record<UnitId, string>;
}

interface AudioEngine {
  context: AudioContext;
  master: GainNode;
  masterFilter: BiquadFilterNode;
  outputGain: GainNode;
  reverb: ConvolverNode;
  reverbGain: GainNode;
  noise: AudioBuffer;
  sources: Set<AudioScheduledSourceNode>;
}

interface KnobProps {
  label: string;
  value: number;
  accent: string;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  valueText?: string;
}

const UNIT_IDS: UnitId[] = ["drums", "bass", "pads", "lead"];

const UNIT_INFO: Record<
  UnitId,
  {
    number: string;
    title: string;
    role: string;
    model: string;
    accent: string;
    controls: { key: string; label: string; kind?: "fader" }[];
  }
> = {
  drums: {
    number: "01",
    title: "PULSE",
    role: "DRUM SYNTH",
    model: "GR–04",
    accent: "#ff6a45",
    controls: [
      { key: "punch", label: "PUNCH" },
      { key: "snap", label: "SNAP" },
      { key: "tone", label: "TONE" },
      { key: "crush", label: "CRUSH" },
      { key: "hat", label: "HAT LEN", kind: "fader" },
      { key: "room", label: "ROOM", kind: "fader" },
    ],
  },
  bass: {
    number: "02",
    title: "SUBLINE",
    role: "BASS VOICE",
    model: "SB–16",
    accent: "#c9ff45",
    controls: [
      { key: "cutoff", label: "CUTOFF" },
      { key: "resonance", label: "RESO" },
      { key: "envelope", label: "ENV" },
      { key: "drive", label: "DRIVE" },
      { key: "decay", label: "DECAY", kind: "fader" },
      { key: "glide", label: "GLIDE", kind: "fader" },
    ],
  },
  pads: {
    number: "03",
    title: "AETHER",
    role: "POLY CLOUD",
    model: "PL–08",
    accent: "#45d6ff",
    controls: [
      { key: "color", label: "COLOR" },
      { key: "shimmer", label: "SHIMMER" },
      { key: "motion", label: "MOTION" },
      { key: "detune", label: "DETUNE" },
      { key: "attack", label: "ATTACK", kind: "fader" },
      { key: "width", label: "WIDTH", kind: "fader" },
    ],
  },
  lead: {
    number: "04",
    title: "SPARK",
    role: "LEAD VOICE",
    model: "LD–01",
    accent: "#c47bff",
    controls: [
      { key: "shape", label: "SHAPE" },
      { key: "bite", label: "BITE" },
      { key: "pulse", label: "PULSE" },
      { key: "decay", label: "DECAY" },
      { key: "echo", label: "ECHO", kind: "fader" },
      { key: "octave", label: "OCTAVE", kind: "fader" },
    ],
  },
};

function levels(values: number[]): StepLevel[] {
  return Array.from({ length: 16 }, (_, index) => {
    const value = values[index] ?? 0;
    return (value > 1 ? 2 : value > 0 ? 1 : 0) as StepLevel;
  });
}

function notes(values: number[]): number[] {
  return Array.from({ length: 16 }, (_, index) => values[index] ?? values[0] ?? 48);
}

const DEFAULT_PATCHES: Patch[] = [
  {
    name: "NEON TIDES",
    index: "A1",
    genre: "MIDNIGHT ELECTRO",
    key: "C MINOR",
    bpm: 116,
    mood: "CHROME / DEEP / LUMINOUS",
    masterFx: { cutoff: 0.84, resonance: 0.24, motion: 0.18, pump: 0.38 },
    params: {
      drums: { punch: 0.78, snap: 0.62, tone: 0.47, crush: 0.18, hat: 0.44, room: 0.34 },
      bass: { cutoff: 0.42, resonance: 0.54, envelope: 0.62, drive: 0.32, decay: 0.58, glide: 0.32 },
      pads: { color: 0.46, shimmer: 0.67, motion: 0.28, detune: 0.48, attack: 0.38, width: 0.88 },
      lead: { shape: 0.34, bite: 0.52, pulse: 0.38, decay: 0.46, echo: 0.58, octave: 0.33 },
    },
    patterns: {
      drums: levels([2, 0, 1, 1, 2, 0, 1, 0, 2, 1, 1, 0, 2, 0, 1, 1]),
      bass: levels([2, 0, 0, 1, 1, 0, 1, 0, 2, 0, 0, 1, 1, 0, 2, 0]),
      pads: levels([2, 0, 0, 0, 0, 0, 1, 0, 2, 0, 0, 0, 0, 0, 1, 0]),
      lead: levels([0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 2, 0, 1, 0, 0, 1]),
    },
    drumMap: [
      "kick", "hat", "hat", "hat", "snare", "hat", "kick", "hat",
      "kick", "hat", "perc", "hat", "snare", "hat", "kick", "hat",
    ],
    bassNotes: notes([36, 36, 43, 43, 46, 46, 43, 43, 34, 34, 41, 41, 43, 43, 31, 31]),
    padChords: [
      [48, 55, 63], [], [], [], [], [], [46, 53, 60], [],
      [43, 51, 58], [], [], [], [], [], [41, 48, 55], [],
    ],
    leadNotes: notes([72, 75, 79, 75, 70, 72, 67, 70, 75, 79, 82, 79, 75, 72, 70, 67]),
    programs: {
      drums: "GLASS KICKS",
      bass: "TIDAL SUB",
      pads: "BLUE HORIZON",
      lead: "SIGNAL BLOOM",
    },
  },
  {
    name: "VELVET TRANSIT",
    index: "B2",
    genre: "BROKEN SOUL",
    key: "F DORIAN",
    bpm: 94,
    mood: "DUST / WARMTH / POCKET",
    masterFx: { cutoff: 0.71, resonance: 0.16, motion: 0.08, pump: 0.24 },
    params: {
      drums: { punch: 0.51, snap: 0.82, tone: 0.31, crush: 0.42, hat: 0.66, room: 0.57 },
      bass: { cutoff: 0.28, resonance: 0.22, envelope: 0.34, drive: 0.22, decay: 0.81, glide: 0.16 },
      pads: { color: 0.29, shimmer: 0.24, motion: 0.12, detune: 0.38, attack: 0.68, width: 0.72 },
      lead: { shape: 0.08, bite: 0.31, pulse: 0.18, decay: 0.72, echo: 0.36, octave: 0.05 },
    },
    patterns: {
      drums: levels([2, 0, 1, 0, 0, 1, 2, 0, 1, 0, 0, 1, 2, 1, 0, 1]),
      bass: levels([2, 0, 0, 1, 0, 0, 2, 0, 0, 1, 0, 1, 0, 0, 2, 0]),
      pads: levels([2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0]),
      lead: levels([0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0]),
    },
    drumMap: [
      "kick", "hat", "hat", "perc", "snare", "hat", "snare", "hat",
      "kick", "hat", "perc", "hat", "snare", "kick", "hat", "perc",
    ],
    bassNotes: notes([41, 41, 44, 48, 48, 46, 44, 44, 39, 39, 43, 46, 48, 48, 36, 36]),
    padChords: [
      [53, 60, 68], [], [], [], [], [], [], [],
      [], [], [51, 58, 65], [], [], [], [], [],
    ],
    leadNotes: notes([65, 68, 72, 75, 72, 68, 65, 63, 67, 70, 74, 70, 68, 65, 63, 60]),
    programs: {
      drums: "DUST POCKET",
      bass: "FELT LOW",
      pads: "VELVET ROOM",
      lead: "TAPE FLUTE",
    },
  },
  {
    name: "SOLAR FLARE",
    index: "C3",
    genre: "PRISMATIC ACID",
    key: "E PHRYGIAN",
    bpm: 132,
    mood: "HEAT / MOTION / RELEASE",
    masterFx: { cutoff: 0.76, resonance: 0.48, motion: 0.44, pump: 0.62 },
    params: {
      drums: { punch: 0.91, snap: 0.45, tone: 0.78, crush: 0.58, hat: 0.28, room: 0.19 },
      bass: { cutoff: 0.68, resonance: 0.9, envelope: 0.84, drive: 0.72, decay: 0.32, glide: 0.64 },
      pads: { color: 0.75, shimmer: 0.91, motion: 0.64, detune: 0.71, attack: 0.12, width: 0.96 },
      lead: { shape: 0.82, bite: 0.86, pulse: 0.74, decay: 0.24, echo: 0.72, octave: 0.92 },
    },
    patterns: {
      drums: levels([2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 2, 2, 1, 1, 1]),
      bass: levels([2, 1, 0, 1, 2, 0, 1, 1, 2, 1, 0, 1, 2, 0, 2, 1]),
      pads: levels([2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0]),
      lead: levels([1, 0, 2, 1, 0, 1, 2, 0, 1, 1, 0, 2, 0, 1, 2, 1]),
    },
    drumMap: [
      "kick", "hat", "hat", "hat", "snare", "hat", "perc", "hat",
      "kick", "hat", "hat", "perc", "snare", "hat", "kick", "hat",
    ],
    bassNotes: notes([40, 41, 40, 46, 40, 43, 41, 40, 52, 46, 43, 41, 40, 38, 35, 40]),
    padChords: [
      [52, 59, 65], [], [], [], [53, 59, 64], [], [], [],
      [47, 54, 60], [], [], [], [50, 57, 64], [], [], [],
    ],
    leadNotes: notes([76, 77, 83, 80, 76, 88, 86, 83, 80, 77, 76, 74, 71, 74, 77, 83]),
    programs: {
      drums: "FURNACE KIT",
      bass: "SOLAR ACID",
      pads: "PRISM STAB",
      lead: "CORONA WIRE",
    },
  },
  {
    name: "PARALLAX BLOOM",
    index: "D4",
    genre: "PULSED PROGRESSIVE",
    key: "D MINOR",
    bpm: 126,
    mood: "GRAVITY / TENSION / BLOOM",
    masterFx: { cutoff: 0.27, resonance: 0.78, motion: 0.96, pump: 0.86 },
    params: {
      drums: { punch: 0.84, snap: 0.58, tone: 0.55, crush: 0.3, hat: 0.36, room: 0.28 },
      bass: { cutoff: 0.36, resonance: 0.72, envelope: 0.91, drive: 0.56, decay: 0.44, glide: 0.48 },
      pads: { color: 0.41, shimmer: 0.54, motion: 0.82, detune: 0.62, attack: 0.16, width: 0.94 },
      lead: { shape: 0.56, bite: 0.68, pulse: 0.76, decay: 0.38, echo: 0.64, octave: 0.48 },
    },
    patterns: {
      drums: levels([2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 2]),
      bass: levels([2, 0, 1, 0, 2, 0, 1, 1, 2, 0, 1, 0, 2, 1, 0, 1]),
      pads: levels([2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0]),
      lead: levels([0, 1, 0, 2, 0, 1, 0, 1, 0, 2, 0, 1, 0, 1, 2, 0]),
    },
    drumMap: [
      "kick", "hat", "hat", "hat", "snare", "hat", "kick", "hat",
      "kick", "hat", "perc", "hat", "snare", "hat", "kick", "perc",
    ],
    bassNotes: notes([38, 38, 45, 45, 50, 50, 45, 48, 36, 36, 43, 43, 48, 41, 45, 33]),
    padChords: [
      [50, 57, 65], [], [], [], [48, 55, 62], [], [], [],
      [45, 53, 60], [], [], [], [53, 60, 69], [], [], [],
    ],
    leadNotes: notes([74, 77, 81, 84, 81, 77, 86, 84, 79, 81, 86, 89, 86, 84, 81, 77]),
    programs: {
      drums: "VECTOR DRIVE",
      bass: "GRAVITY PLUCK",
      pads: "PHASE HALO",
      lead: "ORBIT SIGNAL",
    },
  },
];

function midiToFrequency(note: number) {
  return 440 * 2 ** ((note - 69) / 12);
}

function createEngine(): AudioEngine {
  const AudioContextClass =
    window.AudioContext ||
    (window as typeof window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioContextClass) {
    throw new Error("Web Audio is not supported in this browser.");
  }

  const context = new AudioContextClass();
  const master = context.createGain();
  const masterFilter = context.createBiquadFilter();
  const outputGain = context.createGain();
  const compressor = context.createDynamicsCompressor();
  const reverb = context.createConvolver();
  const reverbGain = context.createGain();

  master.gain.value = 1;
  masterFilter.type = "lowpass";
  masterFilter.frequency.value = 18000;
  masterFilter.Q.value = 0.7;
  outputGain.gain.value = 0.68;
  compressor.threshold.value = -13;
  compressor.knee.value = 18;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.22;
  master.connect(masterFilter);
  masterFilter.connect(outputGain);
  outputGain.connect(compressor);
  reverb.connect(reverbGain);
  reverbGain.gain.value = 0.28;
  reverbGain.connect(master);
  compressor.connect(context.destination);

  const impulseLength = Math.floor(context.sampleRate * 2.2);
  const impulse = context.createBuffer(2, impulseLength, context.sampleRate);
  for (let channel = 0; channel < impulse.numberOfChannels; channel += 1) {
    const data = impulse.getChannelData(channel);
    for (let index = 0; index < impulseLength; index += 1) {
      const decay = (1 - index / impulseLength) ** 2.8;
      data[index] = (Math.random() * 2 - 1) * decay;
    }
  }
  reverb.buffer = impulse;

  const noise = context.createBuffer(
    1,
    Math.floor(context.sampleRate * 1.5),
    context.sampleRate,
  );
  const noiseData = noise.getChannelData(0);
  for (let index = 0; index < noiseData.length; index += 1) {
    noiseData[index] = Math.random() * 2 - 1;
  }

  return {
    context,
    master,
    masterFilter,
    outputGain,
    reverb,
    reverbGain,
    noise,
    sources: new Set(),
  };
}

function createSaturator(context: AudioContext, amount: number) {
  const saturator = context.createWaveShaper();
  const curve = new Float32Array(1024);
  const drive = 1 + amount * 22;
  for (let index = 0; index < curve.length; index += 1) {
    const input = (index * 2) / (curve.length - 1) - 1;
    curve[index] = Math.tanh(input * drive) / Math.tanh(drive);
  }
  saturator.curve = curve;
  saturator.oversample = "2x";
  return saturator;
}

function masterCutoffToHz(value: number) {
  return Math.min(18000, 90 * 2 ** (value * 7.45));
}

function syncMasterFx(
  engine: AudioEngine,
  masterFx: Patch["masterFx"],
  immediate = false,
) {
  const now = engine.context.currentTime;
  const cutoff = masterCutoffToHz(masterFx.cutoff);
  engine.masterFilter.frequency.cancelScheduledValues(now);
  engine.masterFilter.Q.cancelScheduledValues(now);
  if (immediate) {
    engine.masterFilter.frequency.setValueAtTime(cutoff, now);
    engine.masterFilter.Q.setValueAtTime(
      0.7 + masterFx.resonance * 17,
      now,
    );
  } else {
    engine.masterFilter.frequency.setTargetAtTime(cutoff, now, 0.025);
    engine.masterFilter.Q.setTargetAtTime(
      0.7 + masterFx.resonance * 17,
      now,
      0.025,
    );
  }
}

function scheduleMasterMotion(
  engine: AudioEngine,
  masterFx: Patch["masterFx"],
  step: number,
  time: number,
  stepDuration: number,
  bloomUntil: number,
) {
  const phase = step / 15;
  const arc = 0.5 - Math.cos(phase * Math.PI * 2) * 0.5;
  const pulse = (step % 4) / 3;
  const motionShape = arc * 0.72 + pulse * 0.28;
  const baseCutoff = masterCutoffToHz(masterFx.cutoff);
  const targetCutoff = Math.min(
    18000,
    Math.max(
      80,
      baseCutoff *
        (1 - masterFx.motion * 0.7 + motionShape * masterFx.motion * 4.6),
    ),
  );

  if (time >= bloomUntil) {
    engine.masterFilter.frequency.setTargetAtTime(
      targetCutoff,
      time,
      0.018 + (1 - masterFx.motion) * 0.035,
    );
    engine.masterFilter.Q.setTargetAtTime(
      0.7 + masterFx.resonance * 17,
      time,
      0.02,
    );
  }

  if (step % 4 === 0 && masterFx.pump > 0.01) {
    const floor = 0.68 * (1 - masterFx.pump * 0.82);
    engine.outputGain.gain.cancelScheduledValues(time);
    engine.outputGain.gain.setValueAtTime(Math.max(0.08, floor), time);
    engine.outputGain.gain.exponentialRampToValueAtTime(
      0.68,
      time + stepDuration * 2.85,
    );
  }
}

function trackSource(engine: AudioEngine, source: AudioScheduledSourceNode) {
  engine.sources.add(source);
  source.addEventListener("ended", () => engine.sources.delete(source), {
    once: true,
  });
}

function connectVoice(
  engine: AudioEngine,
  node: AudioNode,
  reverbAmount = 0,
) {
  node.connect(engine.master);
  if (reverbAmount > 0) {
    const send = engine.context.createGain();
    send.gain.value = reverbAmount;
    node.connect(send);
    send.connect(engine.reverb);
  }
}

function scheduleDrum(
  engine: AudioEngine,
  voice: DrumVoice,
  time: number,
  params: Record<string, number>,
  accent: number,
) {
  const { context } = engine;
  const velocity = accent > 1 ? 1.18 : 0.86;
  const saturator = createSaturator(context, params.crush);

  if (voice === "kick") {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(168 + params.tone * 44, time);
    oscillator.frequency.exponentialRampToValueAtTime(
      43 + params.punch * 10,
      time + 0.09,
    );
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(
      0.8 * velocity,
      time + 0.004,
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      time + 0.25 + params.punch * 0.24,
    );
    oscillator.connect(gain);
    gain.connect(saturator);
    connectVoice(engine, saturator, params.room * 0.08);
    oscillator.start(time);
    oscillator.stop(time + 0.55);
    trackSource(engine, oscillator);
    return;
  }

  const noiseSource = context.createBufferSource();
  noiseSource.buffer = engine.noise;
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  noiseSource.connect(filter);
  filter.connect(gain);
  gain.connect(saturator);

  if (voice === "snare") {
    filter.type = "bandpass";
    filter.frequency.value = 1350 + params.snap * 2200;
    filter.Q.value = 0.7;
    gain.gain.setValueAtTime(0.42 * velocity, time);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      time + 0.12 + params.snap * 0.18,
    );
    connectVoice(engine, saturator, 0.13 + params.room * 0.45);

    const body = context.createOscillator();
    const bodyGain = context.createGain();
    body.type = "triangle";
    body.frequency.setValueAtTime(188 + params.tone * 65, time);
    bodyGain.gain.setValueAtTime(0.22 * velocity, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
    body.connect(bodyGain);
    bodyGain.connect(saturator);
    body.start(time);
    body.stop(time + 0.14);
    trackSource(engine, body);
  } else if (voice === "hat") {
    filter.type = "highpass";
    filter.frequency.value = 5200 + params.tone * 3700;
    gain.gain.setValueAtTime(0.14 * velocity, time);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      time + 0.025 + params.hat * 0.24,
    );
    connectVoice(engine, saturator, params.room * 0.15);
  } else {
    filter.type = "bandpass";
    filter.frequency.value = 720 + params.tone * 2600;
    filter.Q.value = 4.5;
    gain.gain.setValueAtTime(0.24 * velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
    connectVoice(engine, saturator, 0.1 + params.room * 0.35);
  }

  noiseSource.start(time);
  noiseSource.stop(time + 0.32 + params.hat * 0.22);
  trackSource(engine, noiseSource);
}

function scheduleBass(
  engine: AudioEngine,
  time: number,
  stepDuration: number,
  note: number,
  previousNote: number,
  params: Record<string, number>,
  accent: number,
) {
  const { context } = engine;
  const oscillator = context.createOscillator();
  const sub = context.createOscillator();
  const filter = context.createBiquadFilter();
  const amplifier = context.createGain();
  const subGain = context.createGain();
  const saturator = createSaturator(context, params.drive);
  const targetFrequency = midiToFrequency(note);
  const startFrequency = midiToFrequency(previousNote);
  const glideTime = params.glide * stepDuration * 0.8;
  const duration = stepDuration * (0.55 + params.decay * 1.65);
  const velocity = accent > 1 ? 0.4 : 0.29;
  const cutoff = 170 + params.cutoff ** 2 * 5600;

  oscillator.type = "sawtooth";
  sub.type = "square";
  oscillator.frequency.setValueAtTime(
    glideTime > 0.012 ? startFrequency : targetFrequency,
    time,
  );
  oscillator.frequency.exponentialRampToValueAtTime(
    targetFrequency,
    time + Math.max(0.006, glideTime),
  );
  sub.frequency.setValueAtTime(targetFrequency / 2, time);
  subGain.gain.value = 0.16;
  oscillator.connect(filter);
  sub.connect(subGain);
  subGain.connect(filter);
  filter.type = "lowpass";
  filter.Q.value = 1 + params.resonance * 18;
  filter.frequency.setValueAtTime(
    Math.min(
      11000,
      cutoff *
        (1.15 + params.envelope * 2.4) *
        (accent > 1 ? 1.35 : 1),
    ),
    time,
  );
  filter.frequency.exponentialRampToValueAtTime(
    Math.max(120, cutoff * 0.42),
    time + Math.max(0.06, duration * 0.72),
  );
  amplifier.gain.setValueAtTime(0.0001, time);
  amplifier.gain.exponentialRampToValueAtTime(velocity, time + 0.008);
  amplifier.gain.exponentialRampToValueAtTime(
    0.0001,
    time + Math.max(0.09, duration),
  );
  filter.connect(amplifier);
  amplifier.connect(saturator);
  connectVoice(engine, saturator, 0.025 + params.drive * 0.035);
  oscillator.start(time);
  sub.start(time);
  oscillator.stop(time + duration + 0.08);
  sub.stop(time + duration + 0.08);
  trackSource(engine, oscillator);
  trackSource(engine, sub);
}

function schedulePad(
  engine: AudioEngine,
  time: number,
  stepDuration: number,
  chord: number[],
  params: Record<string, number>,
  accent: number,
) {
  if (chord.length === 0) return;
  const { context } = engine;
  const filter = context.createBiquadFilter();
  const amplifier = context.createGain();
  const motionOscillator = context.createOscillator();
  const motionDepth = context.createGain();
  const attack = 0.025 + params.attack * 0.7;
  const duration = stepDuration * (2.8 + params.shimmer * 3.4);
  const peak = (accent > 1 ? 0.12 : 0.09) / Math.sqrt(chord.length);
  filter.type = "lowpass";
  filter.frequency.value = 650 + params.color ** 1.7 * 5900;
  filter.Q.value = 0.8 + params.shimmer * 2.2;
  motionOscillator.type = "sine";
  motionOscillator.frequency.value = 0.05 + params.motion * 1.4;
  motionDepth.gain.value = params.motion * (180 + params.color * 760);
  motionOscillator.connect(motionDepth);
  motionDepth.connect(filter.frequency);
  filter.connect(amplifier);
  amplifier.gain.setValueAtTime(0.0001, time);
  amplifier.gain.exponentialRampToValueAtTime(peak, time + attack);
  amplifier.gain.setValueAtTime(peak, time + Math.max(attack, duration * 0.62));
  amplifier.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  connectVoice(engine, amplifier, 0.55 + params.shimmer * 0.4);

  chord.forEach((note, index) => {
    const oscillator = context.createOscillator();
    const panner = context.createStereoPanner();
    oscillator.type = params.shimmer > 0.7 ? "sawtooth" : "triangle";
    oscillator.frequency.value = midiToFrequency(note);
    oscillator.detune.value =
      (index - (chord.length - 1) / 2) * (3 + params.detune * 15);
    panner.pan.value =
      (index % 2 === 0 ? -1 : 1) * params.width * (0.28 + index * 0.12);
    oscillator.connect(panner);
    panner.connect(filter);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.08);
    trackSource(engine, oscillator);
  });
  motionOscillator.start(time);
  motionOscillator.stop(time + duration + 0.08);
  trackSource(engine, motionOscillator);
}

function scheduleLead(
  engine: AudioEngine,
  time: number,
  stepDuration: number,
  note: number,
  params: Record<string, number>,
  accent: number,
) {
  const { context } = engine;
  const oscillator = context.createOscillator();
  const pulseOscillator = context.createOscillator();
  const pulseGain = context.createGain();
  const filter = context.createBiquadFilter();
  const amplifier = context.createGain();
  const delay = context.createDelay(1);
  const feedback = context.createGain();
  const wet = context.createGain();
  const octaveOffset = Math.round(params.octave * 2) * 12;
  const duration = stepDuration * (0.34 + params.decay * 1.42);
  const waveform: OscillatorType =
    params.shape < 0.22
      ? "sine"
      : params.shape < 0.48
        ? "triangle"
        : params.shape < 0.74
          ? "sawtooth"
          : "square";

  oscillator.type = waveform;
  oscillator.frequency.value = midiToFrequency(note + octaveOffset);
  pulseOscillator.type = "square";
  pulseOscillator.frequency.value =
    midiToFrequency(note + octaveOffset) * (params.pulse > 0.72 ? 2 : 1);
  pulseOscillator.detune.value = 4 + params.pulse * 18;
  pulseGain.gain.value = params.pulse * 0.16;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(900 + params.bite * 7200, time);
  filter.frequency.exponentialRampToValueAtTime(
    460 + params.bite * 2100,
    time + duration,
  );
  filter.Q.value = 1.2 + params.bite * 6.5;
  amplifier.gain.setValueAtTime(0.0001, time);
  amplifier.gain.exponentialRampToValueAtTime(
    accent > 1 ? 0.22 : 0.15,
    time + 0.006,
  );
  amplifier.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  oscillator.connect(filter);
  pulseOscillator.connect(pulseGain);
  pulseGain.connect(filter);
  filter.connect(amplifier);
  connectVoice(engine, amplifier, 0.08 + params.echo * 0.16);

  delay.delayTime.value = 0.12 + params.echo * 0.28;
  feedback.gain.value = 0.18 + params.echo * 0.42;
  wet.gain.value = params.echo * 0.36;
  amplifier.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(wet);
  wet.connect(engine.master);

  oscillator.start(time);
  pulseOscillator.start(time);
  oscillator.stop(time + duration + 0.04);
  pulseOscillator.stop(time + duration + 0.04);
  trackSource(engine, oscillator);
  trackSource(engine, pulseOscillator);
}

function stopScheduledSources(engine: AudioEngine | null) {
  if (!engine) return;
  const now = engine.context.currentTime;
  engine.sources.forEach((source) => {
    try {
      source.stop(now);
    } catch {
      // A source may have already ended between the set iteration and stop.
    }
  });
  engine.sources.clear();
}

function Knob({
  label,
  value,
  accent,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
  valueText,
}: KnobProps) {
  const normalized = (value - min) / (max - min);
  const angle = -132 + normalized * 264;

  return (
    <label className="control knob-control">
      <span className="control-label">{label}</span>
      <span
        className="knob"
        style={
          {
            "--knob-angle": `${angle}deg`,
            "--unit-accent": accent,
          } as CSSProperties
        }
      >
        <span className="knob-face">
          <span className="knob-marker" />
        </span>
        <input
          aria-label={label}
          className="knob-input"
          max={max}
          min={min}
          onChange={(event) => onChange(Number(event.target.value))}
          step={step}
          type="range"
          value={value}
        />
      </span>
      <span className="control-value">
        {valueText ?? `${Math.round(normalized * 100)}`}
      </span>
    </label>
  );
}

function Fader({
  label,
  value,
  accent,
  onChange,
  valueText,
}: KnobProps) {
  return (
    <label className="control fader-control">
      <span className="control-label">{label}</span>
      <span
        className="fader"
        style={
          {
            "--fader-position": `${100 - value * 100}%`,
            "--unit-accent": accent,
          } as CSSProperties
        }
      >
        <span className="fader-track" />
        <span className="fader-handle" />
        <input
          aria-label={label}
          className="fader-input"
          max="1"
          min="0"
          onChange={(event) => onChange(Number(event.target.value))}
          step="0.01"
          type="range"
          value={value}
        />
      </span>
      <span className="control-value">
        {valueText ?? `${Math.round(value * 100)}`}
      </span>
    </label>
  );
}

function MiniKeys({
  unit,
  accent,
  onTrigger,
}: {
  unit: UnitId;
  accent: string;
  onTrigger: (index: number) => void;
}) {
  const labels =
    unit === "drums"
      ? ["KICK", "SNARE", "HAT", "PERC"]
      : unit === "bass"
        ? ["ROOT", "MIN 3", "FIFTH", "OCT"]
        : unit === "pads"
          ? ["I", "III", "V", "VII"]
          : ["C", "E♭", "G", "C↑"];

  return (
    <div className={`performance-pads performance-${unit}`}>
      {labels.map((label, index) => (
        <button
          aria-label={`Preview ${label}`}
          className="performance-pad"
          key={label}
          onPointerDown={() => onTrigger(index)}
          style={{ "--unit-accent": accent } as CSSProperties}
          type="button"
        >
          <span className="pad-light" />
          {label}
        </button>
      ))}
    </div>
  );
}

export default function Home() {
  const [patches, setPatches] = useState(DEFAULT_PATCHES);
  const [activePatchIndex, setActivePatchIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(-1);
  const [isBlooming, setIsBlooming] = useState(false);
  const [mutes, setMutes] = useState<Record<UnitId, boolean>>({
    drums: false,
    bass: false,
    pads: false,
    lead: false,
  });
  const [audioError, setAudioError] = useState("");

  const engineRef = useRef<AudioEngine | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const uiTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const playingRef = useRef(false);
  const patchRef = useRef(patches[0]);
  const mutesRef = useRef(mutes);
  const stepCursorRef = useRef(0);
  const nextStepTimeRef = useRef(0);
  const bloomUntilRef = useRef(0);
  const bloomTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentPatch = patches[activePatchIndex];

  const ensureEngine = () => {
    if (!engineRef.current) {
      engineRef.current = createEngine();
      syncMasterFx(engineRef.current, patchRef.current.masterFx, true);
    }
    return engineRef.current;
  };

  const clearUiTimers = () => {
    uiTimersRef.current.forEach((timer) => clearTimeout(timer));
    uiTimersRef.current = [];
  };

  const scheduleLoop = () => {
    const engine = engineRef.current;
    if (!engine || !playingRef.current) return;

    const scheduleUntil = engine.context.currentTime + 0.1;
    while (nextStepTimeRef.current < scheduleUntil) {
      const patch = patchRef.current;
      const step = stepCursorRef.current;
      const time = nextStepTimeRef.current;
      const stepDuration = 60 / patch.bpm / 4;
      const muteState = mutesRef.current;

      scheduleMasterMotion(
        engine,
        patch.masterFx,
        step,
        time,
        stepDuration,
        bloomUntilRef.current,
      );

      if (!muteState.drums) {
        const level = patch.patterns.drums[step];
        if (level > 0) {
          scheduleDrum(
            engine,
            patch.drumMap[step],
            time,
            patch.params.drums,
            level,
          );
        }
      }

      if (!muteState.bass) {
        const level = patch.patterns.bass[step];
        if (level > 0) {
          const previousIndex = (step + 15) % 16;
          scheduleBass(
            engine,
            time,
            stepDuration,
            patch.bassNotes[step],
            patch.bassNotes[previousIndex],
            patch.params.bass,
            level,
          );
        }
      }

      if (!muteState.pads) {
        const level = patch.patterns.pads[step];
        if (level > 0) {
          const chord =
            patch.padChords[step].length > 0
              ? patch.padChords[step]
              : patch.padChords.find((candidate) => candidate.length > 0) ?? [];
          schedulePad(
            engine,
            time,
            stepDuration,
            chord,
            patch.params.pads,
            level,
          );
        }
      }

      if (!muteState.lead) {
        const level = patch.patterns.lead[step];
        if (level > 0) {
          scheduleLead(
            engine,
            time,
            stepDuration,
            patch.leadNotes[step],
            patch.params.lead,
            level,
          );
        }
      }

      const uiDelay = Math.max(
        0,
        (time - engine.context.currentTime) * 1000,
      );
      const uiTimer = setTimeout(() => setPlayhead(step), uiDelay);
      uiTimersRef.current.push(uiTimer);
      nextStepTimeRef.current += stepDuration;
      stepCursorRef.current = (step + 1) % 16;
    }
  };

  const stopPlayback = () => {
    playingRef.current = false;
    setIsPlaying(false);
    setPlayhead(-1);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    clearUiTimers();
    stopScheduledSources(engineRef.current);
  };

  const startPlayback = async () => {
    try {
      const engine = ensureEngine();
      await engine.context.resume();
      setAudioError("");
      playingRef.current = true;
      setIsPlaying(true);
      stepCursorRef.current = 0;
      nextStepTimeRef.current = engine.context.currentTime + 0.045;
      scheduleLoop();
      timerRef.current = setInterval(scheduleLoop, 25);
    } catch {
      setAudioError("AUDIO ENGINE UNAVAILABLE");
    }
  };

  const togglePlayback = () => {
    if (playingRef.current) {
      stopPlayback();
    } else {
      void startPlayback();
    }
  };

  const selectPatch = (index: number) => {
    const nextPatch = patches[index];
    patchRef.current = nextPatch;
    setActivePatchIndex(index);
    if (engineRef.current) {
      syncMasterFx(engineRef.current, nextPatch.masterFx, true);
      engineRef.current.outputGain.gain.setValueAtTime(
        0.68,
        engineRef.current.context.currentTime,
      );
    }

    if (playingRef.current && engineRef.current) {
      stopScheduledSources(engineRef.current);
      clearUiTimers();
      stepCursorRef.current = 0;
      setPlayhead(-1);
      nextStepTimeRef.current = engineRef.current.context.currentTime + 0.04;
      scheduleLoop();
    }
  };

  const setTempo = (bpm: number) => {
    const nextBpm = Math.max(72, Math.min(148, Math.round(bpm)));
    setPatches((previousPatches) => {
      const nextPatches = previousPatches.map((patch, index) =>
        index === activePatchIndex ? { ...patch, bpm: nextBpm } : patch,
      );
      patchRef.current = nextPatches[activePatchIndex];
      return nextPatches;
    });
  };

  const updateParam = (unit: UnitId, key: string, value: number) => {
    setPatches((previousPatches) => {
      const nextPatches = previousPatches.map((patch, index) =>
        index === activePatchIndex
          ? {
              ...patch,
              params: {
                ...patch.params,
                [unit]: {
                  ...patch.params[unit],
                  [key]: value,
                },
              },
            }
          : patch,
      );
      patchRef.current = nextPatches[activePatchIndex];
      return nextPatches;
    });
  };

  const updateMasterFx = (
    key: keyof Patch["masterFx"],
    value: number,
  ) => {
    setPatches((previousPatches) => {
      const nextPatches = previousPatches.map((patch, index) =>
        index === activePatchIndex
          ? {
              ...patch,
              masterFx: {
                ...patch.masterFx,
                [key]: value,
              },
            }
          : patch,
      );
      patchRef.current = nextPatches[activePatchIndex];
      if (engineRef.current) {
        syncMasterFx(engineRef.current, patchRef.current.masterFx);
      }
      return nextPatches;
    });
  };

  const triggerBloom = async () => {
    try {
      const engine = ensureEngine();
      await engine.context.resume();
      const now = engine.context.currentTime;
      const returnCutoff = masterCutoffToHz(patchRef.current.masterFx.cutoff);
      bloomUntilRef.current = now + 1.45;
      engine.masterFilter.frequency.cancelScheduledValues(now);
      engine.masterFilter.frequency.setValueAtTime(
        Math.max(80, engine.masterFilter.frequency.value),
        now,
      );
      engine.masterFilter.frequency.exponentialRampToValueAtTime(
        17500,
        now + 0.48,
      );
      engine.masterFilter.frequency.exponentialRampToValueAtTime(
        returnCutoff,
        now + 1.4,
      );
      setIsBlooming(true);
      if (bloomTimerRef.current) clearTimeout(bloomTimerRef.current);
      bloomTimerRef.current = setTimeout(() => setIsBlooming(false), 1450);
    } catch {
      setAudioError("AUDIO ENGINE UNAVAILABLE");
    }
  };

  const toggleStep = (unit: UnitId, step: number) => {
    setPatches((previousPatches) => {
      const nextPatches = previousPatches.map((patch, index) => {
        if (index !== activePatchIndex) return patch;
        const nextPattern = [...patch.patterns[unit]];
        nextPattern[step] = ((nextPattern[step] + 1) % 3) as StepLevel;
        return {
          ...patch,
          patterns: {
            ...patch.patterns,
            [unit]: nextPattern,
          },
        };
      });
      patchRef.current = nextPatches[activePatchIndex];
      return nextPatches;
    });
  };

  const toggleMute = (unit: UnitId) => {
    setMutes((previousMutes) => {
      const nextMutes = {
        ...previousMutes,
        [unit]: !previousMutes[unit],
      };
      mutesRef.current = nextMutes;
      return nextMutes;
    });
  };

  const previewVoice = async (unit: UnitId, index: number) => {
    try {
      const engine = ensureEngine();
      await engine.context.resume();
      const patch = patchRef.current;
      const now = engine.context.currentTime + 0.005;
      const stepDuration = 60 / patch.bpm / 4;

      if (unit === "drums") {
        scheduleDrum(
          engine,
          (["kick", "snare", "hat", "perc"] as DrumVoice[])[index],
          now,
          patch.params.drums,
          2,
        );
      } else if (unit === "bass") {
        const root = patch.bassNotes[0];
        const note = root + [0, 3, 7, 12][index];
        scheduleBass(
          engine,
          now,
          stepDuration,
          note,
          root,
          patch.params.bass,
          2,
        );
      } else if (unit === "pads") {
        const baseChord =
          patch.padChords.find((chord) => chord.length > 0) ?? [48, 55, 63];
        const transposition = [0, 3, 7, 10][index];
        schedulePad(
          engine,
          now,
          stepDuration,
          baseChord.map((note) => note + transposition),
          patch.params.pads,
          2,
        );
      } else {
        const root = patch.leadNotes[0];
        scheduleLead(
          engine,
          now,
          stepDuration,
          root + [0, 3, 7, 12][index],
          patch.params.lead,
          2,
        );
      }
    } catch {
      setAudioError("AUDIO ENGINE UNAVAILABLE");
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "BUTTON" ||
        event.repeat
      ) {
        return;
      }
      if (event.code === "Space") {
        event.preventDefault();
        togglePlayback();
      }
      if (
        event.key === "1" ||
        event.key === "2" ||
        event.key === "3" ||
        event.key === "4"
      ) {
        selectPatch(Number(event.key) - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (bloomTimerRef.current) clearTimeout(bloomTimerRef.current);
      clearUiTimers();
      stopScheduledSources(engineRef.current);
      void engineRef.current?.context.close();
    },
    [],
  );

  return (
    <main className="groovebox-shell">
      <div className="desk-glow" />
      <header className="transport">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div>
            <h1>GROOVEBOX</h1>
            <p>FOUR VOICE / SPECTRAL PERFORMANCE</p>
          </div>
        </div>

        <nav aria-label="Factory patches" className="patch-bank">
          <span className="bank-label">FACTORY SCENES</span>
          <div className="patch-list">
            {patches.map((patch, index) => (
              <button
                aria-pressed={index === activePatchIndex}
                className={`patch-button ${
                  index === activePatchIndex ? "active" : ""
                }`}
                key={patch.name}
                onClick={() => selectPatch(index)}
                type="button"
              >
                <span className="patch-index">{patch.index}</span>
                <span className="patch-copy">
                  <strong>{patch.name}</strong>
                  <small>{patch.genre}</small>
                </span>
              </button>
            ))}
          </div>
        </nav>

        <section aria-label="Master transport" className="master-section">
          <div className="master-display">
            <span className="status-dot" />
            <div className="display-copy">
              <span>{audioError || currentPatch.key}</span>
              <strong>{String(currentPatch.bpm).padStart(3, "0")}</strong>
              <small>BPM</small>
            </div>
            <div className={`meter ${isPlaying ? "running" : ""}`}>
              {Array.from({ length: 8 }, (_, index) => (
                <i key={index} />
              ))}
            </div>
          </div>
          <label className="tempo-control">
            <span>TEMPO</span>
            <input
              aria-label="Tempo"
              max="148"
              min="72"
              onChange={(event) => setTempo(Number(event.target.value))}
              type="range"
              value={currentPatch.bpm}
            />
          </label>
          <button
            aria-label={isPlaying ? "Stop sequencer" : "Play sequencer"}
            aria-pressed={isPlaying}
            className={`play-button ${isPlaying ? "playing" : ""}`}
            onClick={togglePlayback}
            type="button"
          >
            <span className="play-icon" />
            <span>{isPlaying ? "STOP" : "PLAY"}</span>
          </button>
        </section>
      </header>

      <div className="scene-strip">
        <div className="scene-identity">
          <span>SCENE {currentPatch.index}</span>
          <strong>{currentPatch.name}</strong>
          <small>{currentPatch.mood}</small>
        </div>
        <div className="scene-rule" />
        <section
          aria-label="Spectral Motion master effects"
          className="spectral-rack"
        >
          <div className="fx-ident">
            <span>MASTER SCULPT</span>
            <strong>SPECTRAL MOTION</strong>
          </div>
          <div
            aria-hidden="true"
            className={`filter-viz ${isPlaying ? "running" : ""}`}
          >
            {Array.from({ length: 12 }, (_, index) => (
              <i key={index} />
            ))}
          </div>
          <Knob
            accent="#ffd76a"
            label="FILTER"
            onChange={(value) => updateMasterFx("cutoff", value)}
            value={currentPatch.masterFx.cutoff}
            valueText={`${Math.round(
              masterCutoffToHz(currentPatch.masterFx.cutoff),
            )}Hz`}
          />
          <Knob
            accent="#ffd76a"
            label="RESO"
            onChange={(value) => updateMasterFx("resonance", value)}
            value={currentPatch.masterFx.resonance}
          />
          <Knob
            accent="#ffd76a"
            label="MOTION"
            onChange={(value) => updateMasterFx("motion", value)}
            value={currentPatch.masterFx.motion}
          />
          <Fader
            accent="#ffd76a"
            label="PUMP"
            onChange={(value) => updateMasterFx("pump", value)}
            value={currentPatch.masterFx.pump}
          />
          <button
            aria-label="Trigger filter bloom"
            className={`bloom-button ${isBlooming ? "active" : ""}`}
            onClick={() => void triggerBloom()}
            type="button"
          >
            <span />
            BLOOM
            <small>OPEN / RETURN</small>
          </button>
        </section>
        <span className="shortcut-hint">SPACE: PLAY · 1–4: SCENES</span>
      </div>

      <section className="units-grid" aria-label="Groovebox instruments">
        {UNIT_IDS.map((unit) => {
          const info = UNIT_INFO[unit];
          const pattern = currentPatch.patterns[unit];
          const isMuted = mutes[unit];
          return (
            <article
              className={`unit unit-${unit} ${isMuted ? "muted" : ""}`}
              key={unit}
              style={{ "--unit-accent": info.accent } as CSSProperties}
            >
              <div className="unit-screws" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </div>
              <header className="unit-header">
                <div className="unit-title">
                  <span className="unit-number">{info.number}</span>
                  <div>
                    <h2>{info.title}</h2>
                    <p>{info.role}</p>
                  </div>
                </div>
                <div className="unit-badge">{info.model}</div>
                <button
                  aria-label={`${isMuted ? "Unmute" : "Mute"} ${info.title}`}
                  aria-pressed={isMuted}
                  className="mute-button"
                  onClick={() => toggleMute(unit)}
                  type="button"
                >
                  <span className="mute-led" />
                  {isMuted ? "MUTED" : "LIVE"}
                </button>
              </header>

              <div className="unit-workspace">
                <div className="voice-panel">
                  <div className="voice-display">
                    <div className="display-topline">
                      <span>PROGRAM</span>
                      <span>{currentPatch.index}/{info.number}</span>
                    </div>
                    <strong>{currentPatch.programs[unit]}</strong>
                    <div className={`waveform waveform-${unit}`} aria-hidden="true">
                      {Array.from({ length: 18 }, (_, index) => (
                        <i
                          key={index}
                          style={
                            {
                              "--bar-index": index,
                            } as CSSProperties
                          }
                        />
                      ))}
                    </div>
                    <span className="display-footer">
                      {isMuted ? "OUTPUT DISABLED" : "VOICE READY"}
                    </span>
                  </div>
                  <MiniKeys
                    accent={info.accent}
                    onTrigger={(index) => void previewVoice(unit, index)}
                    unit={unit}
                  />
                </div>

                <div className="controls-panel">
                  {info.controls.map((control) => {
                    const value = currentPatch.params[unit][control.key];
                    const valueText =
                      unit === "lead" && control.key === "octave"
                        ? ["LOW", "MID", "HIGH"][
                            Math.min(2, Math.round(value * 2))
                          ]
                        : undefined;
                    return control.kind === "fader" ? (
                      <Fader
                        accent={info.accent}
                        key={control.key}
                        label={control.label}
                        onChange={(nextValue) =>
                          updateParam(unit, control.key, nextValue)
                        }
                        value={value}
                        valueText={valueText}
                      />
                    ) : (
                      <Knob
                        accent={info.accent}
                        key={control.key}
                        label={control.label}
                        onChange={(nextValue) =>
                          updateParam(unit, control.key, nextValue)
                        }
                        value={value}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="sequencer">
                <div className="sequencer-labels">
                  <span>16–STEP MEMORY</span>
                  <span>CLICK: ON · ACCENT · OFF</span>
                </div>
                <div className="steps" role="group" aria-label={`${info.title} pattern`}>
                  {pattern.map((level, step) => (
                    <button
                      aria-label={`${info.title} step ${step + 1}, ${
                        level === 0
                          ? "off"
                          : level === 1
                            ? "on"
                            : "accented"
                      }`}
                      aria-pressed={level > 0}
                      className={`step step-level-${level} ${
                        playhead === step ? "playhead" : ""
                      }`}
                      key={step}
                      onClick={() => toggleStep(unit, step)}
                      type="button"
                    >
                      <span className="step-led" />
                      <span className="step-number">
                        {String(step + 1).padStart(2, "0")}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <footer className="system-footer">
        <span>GBX–4V / REV. 3.1</span>
        <span>
          32–BIT FLOAT ENGINE <i /> SPECTRAL MOTION <i /> LIVE PATCH MEMORY
        </span>
        <span>DESIGNED FOR THE IN-BETWEEN HOURS</span>
      </footer>
    </main>
  );
}
