// Lookahead transport scheduler. Locks all four units to one clock with
// global tempo + swing, and emits UI events so LEDs chase the playhead.

import { state } from './state';
import type { UnitId } from './state';
import type { Engine } from './audio/engine';
import type { Voices } from './audio/voices';

export interface StepEvent {
  abs: number; // absolute 16th counter
  step: number; // 0..15
  time: number; // audio time
  units: Partial<Record<UnitId, boolean>>; // which units fired
}

export class Transport {
  playing = false;
  private step = 0;
  private abs = 0;
  private nextTime = 0;
  private timer: number | null = null;
  /** Ring buffer of recent scheduled events for the UI to consume. */
  readonly events: StepEvent[] = [];

  constructor(
    private readonly eng: Engine,
    private readonly voices: Voices,
  ) {}

  get sp16(): number {
    return 60 / state.patch.tempo / 4;
  }

  async start(): Promise<void> {
    if (this.playing) return;
    await this.eng.ctx.resume();
    this.playing = true;
    state.playing = true;
    this.step = 0;
    this.abs = 0;
    this.nextTime = this.eng.ctx.currentTime + 0.08;
    this.timer = window.setInterval(() => this.tick(), 25);
  }

  stop(): void {
    this.playing = false;
    state.playing = false;
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.voices.leadOff();
    this.events.length = 0;
  }

  private tick(): void {
    const horizon = this.eng.ctx.currentTime + 0.14;
    while (this.nextTime < horizon) {
      this.scheduleStep(this.step, this.abs, this.nextTime);
      this.nextTime += this.sp16;
      this.step = (this.step + 1) % 16;
      this.abs++;
    }
    // keep the ring buffer small
    while (this.events.length > 64) this.events.shift();
  }

  private scheduleStep(step: number, abs: number, t0: number): void {
    const p = state.patch;
    const sp16 = this.sp16;
    // swing: push odd 16ths late
    const t = t0 + (step % 2 === 1 ? state.patch.swing * 0.5 * sp16 : 0);
    const fired: StepEvent['units'] = {};

    if (!state.muted.drums) {
      const lanes = p.drums.lanes;
      let any = false;
      (Object.keys(lanes) as (keyof typeof lanes)[]).forEach((laneId) => {
        if (lanes[laneId][step]) {
          this.voices.triggerDrum(laneId, t, p.drums.params);
          any = true;
        }
      });
      if (any) fired.drums = true;
      // sidechain pump: every kick hit ducks the harmonic units
      if (lanes.kick[step]) this.eng.duck(t, p.fx.pump, sp16 * 2.3);
    }

    if (!state.muted.bass) {
      const s = p.bass.steps[step];
      if (s.on) {
        this.voices.triggerBass(t, p.root + s.note, p.bass.params);
        fired.bass = true;
      }
    }

    if (!state.muted.pads) {
      const s = p.pads.steps[step];
      if (s.on) {
        this.voices.triggerPads(t, p.root + 24, s.degree, p.pads.params, sp16);
        fired.pads = true;
      }
    }

    if (!state.muted.lead) {
      const s = p.lead.steps[step];
      if (s.on) {
        const prev = p.lead.steps[(step + 15) % 16];
        const next = p.lead.steps[(step + 1) % 16];
        const legato = prev.on; // tie from previous step: glide, no re-attack
        const gate = next.on ? sp16 * 1.02 : sp16 * 0.85; // hold if tied
        this.voices.triggerLead(t, p.root + 24 + s.note, legato, gate, p.lead.params);
        fired.lead = true;
      }
    }

    this.events.push({ abs, step, time: t, units: fired });
  }
}
