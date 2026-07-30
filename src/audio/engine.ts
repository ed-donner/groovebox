// Core audio engine: AudioContext, master chain, tempo-synced ping-pong
// delay, generated-impulse convolution reverb, per-unit channel strips.

import { state, RATE_STEPS, type UnitId } from '../state';

export interface Channel {
  input: GainNode; // voices connect here
  level: GainNode; // mixer fader
  mute: GainNode; // mute gate
  delaySend: GainNode;
  reverbSend: GainNode;
}

const FILTER_MIN = 30;
const FILTER_MAX = 16000;

export class Engine {
  readonly ctx: AudioContext;
  readonly master: GainNode;
  readonly mFilter1: BiquadFilterNode;
  readonly mFilter2: BiquadFilterNode;
  readonly comp: DynamicsCompressorNode;
  readonly analyser: AnalyserNode;
  readonly noise: AudioBuffer;
  readonly channels: Record<UnitId, Channel>;
  /** Sidechain duck gate: bass/pads/lead route through here. */
  readonly duckGain: GainNode;

  private readonly delayIn: GainNode;
  private readonly delayWet: GainNode;
  private readonly dL: DelayNode;
  private readonly dR: DelayNode;
  private readonly reverbConv: ConvolverNode;
  private readonly reverbWet: GainNode;

  private filterBase = 12000; // Hz, from the CUTOFF knob
  private lfoPhase = 0;
  private lastSweep = 0;
  /** 0..1 normalized sweep position, read by the UI meter. */
  sweepNorm = 1;

  constructor() {
    this.ctx = new AudioContext();
    const ctx = this.ctx;

    // Master chain: master -> 24dB low-pass (sweep) -> compressor -> analyser
    this.master = ctx.createGain();
    this.master.gain.value = 0.85;
    this.mFilter1 = ctx.createBiquadFilter();
    this.mFilter2 = ctx.createBiquadFilter();
    this.mFilter1.type = this.mFilter2.type = 'lowpass';
    this.mFilter1.frequency.value = this.filterBase;
    this.mFilter2.frequency.value = this.filterBase;
    this.mFilter1.Q.value = 0.8;
    this.mFilter2.Q.value = 0.5;
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -14;
    this.comp.knee.value = 24;
    this.comp.ratio.value = 4;
    this.comp.attack.value = 0.003;
    this.comp.release.value = 0.24;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.master.connect(this.mFilter1);
    this.mFilter1.connect(this.mFilter2);
    this.mFilter2.connect(this.comp);
    this.comp.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    // Shared noise buffer (2s white noise)
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;

    // --- Ping-pong tempo delay -------------------------------------------
    this.delayIn = ctx.createGain();
    this.dL = ctx.createDelay(2);
    this.dR = ctx.createDelay(2);
    const panL = ctx.createStereoPanner();
    const panR = ctx.createStereoPanner();
    panL.pan.value = -0.65;
    panR.pan.value = 0.65;
    const fbA = ctx.createGain();
    const fbB = ctx.createGain();
    fbA.gain.value = 0.34;
    fbB.gain.value = 0.34;
    const lpA = ctx.createBiquadFilter();
    const lpB = ctx.createBiquadFilter();
    lpA.type = lpB.type = 'lowpass';
    lpA.frequency.value = lpB.frequency.value = 2600;
    lpA.Q.value = lpB.Q.value = 0.4;
    this.delayWet = ctx.createGain();
    this.delayWet.gain.value = 0.85;

    this.delayIn.connect(this.dL);
    this.dL.connect(panL);
    this.dL.connect(fbA);
    fbA.connect(lpA);
    lpA.connect(this.dR);
    this.dR.connect(panR);
    this.dR.connect(fbB);
    fbB.connect(lpB);
    lpB.connect(this.dL);
    panL.connect(this.delayWet);
    panR.connect(this.delayWet);
    this.delayWet.connect(this.master);

    // --- Convolution reverb ----------------------------------------------
    this.reverbConv = ctx.createConvolver();
    this.reverbConv.buffer = this.makeImpulse(2.4, 3.2);
    this.reverbWet = ctx.createGain();
    this.reverbWet.gain.value = 0.8;
    this.reverbConv.connect(this.reverbWet);
    this.reverbWet.connect(this.master);

    // --- Per-unit channel strips ------------------------------------------
    // bass/pads/lead pass through the sidechain duck gate; drums stay solid.
    this.duckGain = ctx.createGain();
    this.duckGain.gain.value = 1;
    this.duckGain.connect(this.master);
    const mk = (ducked: boolean): Channel => {
      const input = ctx.createGain();
      const level = ctx.createGain();
      const mute = ctx.createGain();
      const delaySend = ctx.createGain();
      const reverbSend = ctx.createGain();
      delaySend.gain.value = 0;
      reverbSend.gain.value = 0;
      input.connect(level);
      level.connect(mute);
      mute.connect(ducked ? this.duckGain : this.master);
      input.connect(delaySend);
      delaySend.connect(this.delayIn);
      input.connect(reverbSend);
      reverbSend.connect(this.reverbConv);
      return { input, level, mute, delaySend, reverbSend };
    };
    this.channels = { drums: mk(false), bass: mk(true), pads: mk(true), lead: mk(true) };

    // --- Sweep LFO driver (JS-ticked, exponential, tempo-synced) ----------
    window.setInterval(() => this.sweepTick(), 40);
  }

  private sweepTick(): void {
    const now = this.ctx.currentTime;
    const dt = Math.max(0, now - this.lastSweep);
    this.lastSweep = now;
    const fx = state.patch?.fx;
    if (!fx) return;

    let target = this.filterBase;
    if (fx.lfo && fx.depth > 0.001 && now > 0) {
      const period = RATE_STEPS[fx.rate] * 4 * (60 / state.patch.tempo);
      this.lfoPhase = (this.lfoPhase + dt / period) % 1;
      const mod = Math.sin(this.lfoPhase * Math.PI * 2) * fx.depth * 3.2; // ±octaves
      target = this.filterBase * Math.pow(2, mod);
    }
    target = Math.min(FILTER_MAX, Math.max(FILTER_MIN, target));
    this.mFilter1.frequency.setTargetAtTime(target, now, 0.035);
    this.mFilter2.frequency.setTargetAtTime(target, now, 0.035);
    this.sweepNorm =
      (Math.log(target) - Math.log(FILTER_MIN)) / (Math.log(FILTER_MAX) - Math.log(FILTER_MIN));
  }

  /** Kick-triggered sidechain duck on bass/pads/lead. */
  duck(t: number, depth: number, release: number): void {
    if (depth < 0.01) return;
    const g = this.duckGain.gain;
    const v = g.value;
    g.cancelScheduledValues(t);
    g.setValueAtTime(v, t);
    g.linearRampToValueAtTime(1 - depth * 0.82, t + 0.006);
    g.linearRampToValueAtTime(1, t + release);
  }

  setFilterBase(hz: number): void {
    this.filterBase = hz;
  }

  setFilterRes(v: number): void {
    const now = this.ctx.currentTime;
    this.mFilter1.Q.setTargetAtTime(0.5 + v * 10, now, 0.03);
    this.mFilter2.Q.setTargetAtTime(0.4 + v * 5, now, 0.03);
  }

  private makeImpulse(seconds: number, decay: number): AudioBuffer {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * 0.55;
      }
    }
    return buf;
  }

  /** Update delay times from tempo (dotted-8th echoes). */
  setTempo(bpm: number): void {
    const t = (60 / bpm) * 0.75;
    const now = this.ctx.currentTime;
    this.dL.delayTime.setTargetAtTime(t, now, 0.05);
    this.dR.delayTime.setTargetAtTime(t, now, 0.05);
  }

  setMasterLevel(v: number): void {
    this.master.gain.setTargetAtTime(v * v * 1.15, this.ctx.currentTime, 0.02);
  }

  setUnitLevel(unit: UnitId, v: number): void {
    this.channels[unit].level.gain.setTargetAtTime(v * v * 1.35, this.ctx.currentTime, 0.02);
  }

  setMute(unit: UnitId, muted: boolean): void {
    this.channels[unit].mute.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.008);
  }

  setDelaySend(unit: UnitId, v: number): void {
    this.channels[unit].delaySend.gain.setTargetAtTime(v * 0.9, this.ctx.currentTime, 0.03);
  }

  setReverbSend(unit: UnitId, v: number): void {
    this.channels[unit].reverbSend.gain.setTargetAtTime(v * 0.95, this.ctx.currentTime, 0.03);
  }
}
