// Voice synthesis for the four units: drum kit, mono bass, poly pads, mono lead.

import { mtof, chordOffsets } from '../state';
import type { BassParams, DrumLane, DrumParams, LeadParams, PadParams } from '../state';
import type { Engine } from './engine';

const FLOOR = 0.0008; // exponential ramps can never hit 0

export class Voices {
  private readonly eng: Engine;

  // Persistent lead voice (true mono w/ glide)
  private leadOsc: OscillatorNode | null = null;
  private leadFilter: BiquadFilterNode | null = null;
  private leadAmp: GainNode | null = null;

  constructor(eng: Engine) {
    this.eng = eng;
  }

  private get ctx(): AudioContext {
    return this.eng.ctx;
  }

  private noiseSrc(t: number, dur: number): AudioBufferSourceNode {
    const s = this.ctx.createBufferSource();
    s.buffer = this.eng.noise;
    s.loop = true;
    s.start(t);
    s.stop(t + dur + 0.05);
    return s;
  }

  // ---------------------------------------------------------------- DRUMS
  triggerDrum(lane: DrumLane, t: number, p: DrumParams): void {
    switch (lane) {
      case 'kick': return this.kick(t, p.kick.tune, p.kick.decay, p.kick.mod);
      case 'snare': return this.snare(t, p.snare.tune, p.snare.decay, p.snare.mod);
      case 'hat': return this.hat(t, p.hat.tune, p.hat.decay, p.hat.mod);
      case 'clap': return this.clap(t, p.clap.tune, p.clap.decay, p.clap.mod);
    }
  }

  private kick(t: number, tune: number, decay: number, punch: number): void {
    const ctx = this.ctx;
    const out = this.eng.channels.drums.input;
    const startF = 110 + tune * 110 + punch * 70;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startF, t);
    osc.frequency.exponentialRampToValueAtTime(43, t + 0.1 - punch * 0.03);

    const g = ctx.createGain();
    g.gain.setValueAtTime(1.0, t);
    g.gain.exponentialRampToValueAtTime(FLOOR, t + decay);

    // transient click
    const click = this.noiseSrc(t, 0.02);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 4000;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.12 + punch * 0.5, t);
    cg.gain.exponentialRampToValueAtTime(FLOOR, t + 0.018);

    osc.connect(g); g.connect(out);
    click.connect(hp); hp.connect(cg); cg.connect(out);
    osc.start(t); osc.stop(t + decay + 0.05);
  }

  private snare(t: number, tune: number, decay: number, snap: number): void {
    const ctx = this.ctx;
    const out = this.eng.channels.drums.input;

    // noise snap
    const n = this.noiseSrc(t, decay + 0.1);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1300 + tune * 2200;
    bp.Q.value = 0.8;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.42 + snap * 0.48, t);
    ng.gain.exponentialRampToValueAtTime(FLOOR, t + decay);
    n.connect(bp); bp.connect(ng); ng.connect(out);

    // body
    const bodyG = ctx.createGain();
    bodyG.gain.setValueAtTime(0.55 - snap * 0.3, t);
    bodyG.gain.exponentialRampToValueAtTime(FLOOR, t + decay * 0.55);
    bodyG.connect(out);
    for (const f of [186 + tune * 90, 318 + tune * 130]) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      o.connect(bodyG);
      o.start(t); o.stop(t + decay);
    }
  }

  private hat(t: number, tune: number, decay: number, metal: number): void {
    const ctx = this.ctx;
    const out = this.eng.channels.drums.input;
    const n = this.noiseSrc(t, decay + 0.05);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6200 + tune * 3800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.42, t);
    g.gain.exponentialRampToValueAtTime(FLOOR, t + decay);
    n.connect(hp); hp.connect(g); g.connect(out);

    // metallic square partials (808-style hat)
    if (metal > 0.02) {
      const stretch = 0.85 + tune * 0.4;
      for (const f of [524 * stretch, 803 * stretch]) {
        const o = ctx.createOscillator();
        o.type = 'square';
        o.frequency.value = f;
        const og = ctx.createGain();
        og.gain.setValueAtTime(metal * 0.11, t);
        og.gain.exponentialRampToValueAtTime(FLOOR, t + decay * 0.7);
        o.connect(og); og.connect(hp);
        o.start(t); o.stop(t + decay);
      }
    }
  }

  private clap(t: number, tune: number, decay: number, spread: number): void {
    const ctx = this.ctx;
    const out = this.eng.channels.drums.input;
    const n = this.noiseSrc(t, decay + 0.15);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900 + tune * 900;
    bp.Q.value = 1.3 - spread * 0.5;
    const g = ctx.createGain();
    // three quick pulses then the tail; SPREAD widens the flam
    const sp = 0.008 + spread * 0.014;
    g.gain.setValueAtTime(FLOOR, t);
    for (let k = 0; k < 3; k++) {
      const pt = t + k * sp;
      g.gain.linearRampToValueAtTime(0.85, pt + 0.001);
      g.gain.exponentialRampToValueAtTime(0.12, pt + sp * 0.9);
    }
    const tail = t + 3 * sp;
    g.gain.linearRampToValueAtTime(0.9, tail + 0.002);
    if (spread > 0.25) {
      g.gain.exponentialRampToValueAtTime(0.45 * spread, tail + sp * 0.7);
      g.gain.linearRampToValueAtTime(0.6 * spread, tail + sp * 1.6);
    }
    g.gain.exponentialRampToValueAtTime(FLOOR, tail + decay);
    n.connect(bp); bp.connect(g); g.connect(out);
  }

  // ---------------------------------------------------------------- BASS
  private lastBassFreq = 0;

  triggerBass(t: number, midi: number, p: BassParams): void {
    const ctx = this.ctx;
    const out = this.eng.channels.bass.input;
    const freq = mtof(midi);
    const dec = Math.max(0.05, p.decay);

    const osc = ctx.createOscillator();
    osc.type = p.wave;
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    // portamento: start from the previous note and slide
    const canGlide = p.glide > 0.004 && this.lastBassFreq > 0;
    const from = canGlide ? this.lastBassFreq : freq;
    const glideT = t + 0.008 + p.glide * 0.16;
    osc.frequency.setValueAtTime(from, t);
    if (canGlide) osc.frequency.exponentialRampToValueAtTime(freq, glideT);
    sub.frequency.setValueAtTime(from / 2, t);
    if (canGlide) sub.frequency.exponentialRampToValueAtTime(freq / 2, glideT);
    this.lastBassFreq = freq;

    const subG = ctx.createGain();
    subG.gain.value = 0.1 + p.sub * 0.7;

    // 24dB-ish lowpass: two cascaded biquads with envelope
    const q = 0.7 + p.reso * 11;
    const f1 = ctx.createBiquadFilter();
    const f2 = ctx.createBiquadFilter();
    f1.type = f2.type = 'lowpass';
    f1.Q.value = f2.Q.value = q;
    const peak = Math.min(14000, p.cutoff * Math.pow(2, p.envMod * 4.2) + p.envMod * 800);
    f1.frequency.setValueAtTime(Math.max(40, peak), t);
    f1.frequency.exponentialRampToValueAtTime(Math.max(40, p.cutoff), t + dec);
    f2.frequency.setValueAtTime(Math.max(40, peak), t);
    f2.frequency.exponentialRampToValueAtTime(Math.max(40, p.cutoff), t + dec);

    // drive
    const shaper = ctx.createWaveShaper();
    const k = 1 + p.drive * 14;
    const curve = new Float32Array(512);
    for (let i = 0; i < 512; i++) {
      const x = (i / 255.5) * 2 - 2;
      curve[i] = Math.tanh(k * x) / Math.tanh(k * 0.85);
    }
    shaper.curve = curve;
    shaper.oversample = '2x';

    const g = ctx.createGain();
    const ampDec = 0.08 + dec * 0.75;
    g.gain.setValueAtTime(FLOOR, t);
    g.gain.linearRampToValueAtTime(0.5, t + 0.004);
    g.gain.setValueAtTime(0.5, t + Math.max(0.004, ampDec * 0.35));
    g.gain.exponentialRampToValueAtTime(FLOOR, t + ampDec);

    osc.connect(f1); sub.connect(subG); subG.connect(f1);
    f1.connect(f2); f2.connect(shaper); shaper.connect(g); g.connect(out);
    const stop = t + ampDec + 0.1;
    osc.start(t); osc.stop(stop);
    sub.start(t); sub.stop(stop);
  }

  // ---------------------------------------------------------------- PADS
  triggerPads(t: number, rootMidi: number, degree: number, p: PadParams, sp16: number): void {
    const ctx = this.ctx;
    const out = this.eng.channels.pads.input;
    const notes = chordOffsets(degree).map((o) => rootMidi + o);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = p.cutoff;
    filter.Q.value = 0.6 + p.reso * 5.5;
    filter.connect(out);

    const attack = Math.max(0.008, p.attack);
    const gate = sp16 * 3; // chord holds for 3 sixteenths, then release tail
    const rel = Math.max(0.05, p.release);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(FLOOR, t);
    amp.gain.linearRampToValueAtTime(0.46, t + attack);
    amp.gain.setValueAtTime(0.46, t + attack + gate);
    amp.gain.setTargetAtTime(FLOOR, t + attack + gate, rel / 3.5);
    amp.connect(filter);

    const spread = 3 + p.detune * 14; // cents
    const stop = t + attack + gate + rel * 4 + 0.3;

    // chorus: one slow LFO breathing through every oscillator's detune
    let chorusOut: GainNode | null = null;
    if (p.chorus > 0.01) {
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.55;
      chorusOut = ctx.createGain();
      chorusOut.gain.value = p.chorus * 26; // cents
      lfo.connect(chorusOut);
      lfo.start(t); lfo.stop(stop);
    }

    for (const m of notes) {
      for (const side of [-1, 1]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = mtof(m);
        o.detune.value = side * spread * (0.6 + Math.random() * 0.5);
        chorusOut?.connect(o.detune);
        const og = ctx.createGain();
        og.gain.value = 0.17;
        o.connect(og); og.connect(amp);
        o.start(t); o.stop(stop);
      }
    }
  }

  // ---------------------------------------------------------------- LEAD
  private vibLfo: OscillatorNode | null = null;
  private vibGain: GainNode | null = null;

  /** Lazily build the persistent lead voice (must happen after a user gesture). */
  private ensureLead(): void {
    if (this.leadOsc) return;
    const ctx = this.ctx;
    this.leadOsc = ctx.createOscillator();
    this.leadOsc.type = 'sawtooth';
    this.leadOsc.frequency.value = 220;
    this.leadFilter = ctx.createBiquadFilter();
    this.leadFilter.type = 'lowpass';
    this.leadFilter.frequency.value = 2400;
    this.leadFilter.Q.value = 2;
    this.leadAmp = ctx.createGain();
    this.leadAmp.gain.value = 0;
    this.leadOsc.connect(this.leadFilter);
    this.leadFilter.connect(this.leadAmp);
    this.leadAmp.connect(this.eng.channels.lead.input);
    this.leadOsc.start();
    // vibrato LFO
    this.vibLfo = ctx.createOscillator();
    this.vibLfo.type = 'sine';
    this.vibLfo.frequency.value = 5.4;
    this.vibGain = ctx.createGain();
    this.vibGain.gain.value = 0;
    this.vibLfo.connect(this.vibGain);
    this.vibGain.connect(this.leadOsc.detune);
    this.vibLfo.start();
  }

  /** Live filter + vibrato update from knob tweaks. */
  setLeadFilter(p: LeadParams): void {
    if (!this.leadFilter) return;
    const now = this.ctx.currentTime;
    this.leadFilter.frequency.setTargetAtTime(p.cutoff, now, 0.02);
    this.leadFilter.Q.setTargetAtTime(0.6 + p.reso * 10, now, 0.02);
    this.vibGain?.gain.setTargetAtTime(p.vib * 34, now, 0.05);
  }

  triggerLead(t: number, midi: number, legato: boolean, gateSec: number, p: LeadParams): void {
    this.ensureLead();
    const osc = this.leadOsc!;
    const amp = this.leadAmp!;
    osc.type = p.wave;
    this.setLeadFilter(p);

    const freq = mtof(midi);
    const glideTau = Math.max(0.003, p.glide * 0.22);
    osc.frequency.cancelScheduledValues(t);
    osc.frequency.setTargetAtTime(freq, t, glideTau);

    const g = amp.gain;
    if (!legato) {
      g.cancelScheduledValues(t);
      g.setTargetAtTime(0.42, t, 0.006);
    }
    // gate off (unless the next step ties, handled by scheduler passing gateSec long)
    g.setTargetAtTime(FLOOR, t + gateSec, 0.012 + p.release * 0.25);
  }

  leadOff(): void {
    if (!this.leadAmp) return;
    this.leadAmp.gain.setTargetAtTime(FLOOR, this.ctx.currentTime, 0.02);
  }
}
