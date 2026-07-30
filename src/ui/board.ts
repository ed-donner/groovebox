// Builds the entire hardware-style UI: master strip (transport, LCD, patch
// select, mixer), the FILTER SWEEP / SIDECHAIN FX rack, and the four unit
// panels with knobs, switches and step pads.

import { PATCHES } from '../patches';
import {
  state,
  noteName,
  DEGREE_NUMERALS,
  RATE_LABELS,
  type ChordStep,
  type DrumLane,
  type NoteStep,
  type Patch,
  type UnitId,
} from '../state';
import type { Engine } from '../audio/engine';
import type { Voices } from '../audio/voices';
import type { Transport } from '../transport';
import { el, Knob, Fader, LedButton, LCD, HSlider } from './components';

const DRUM_LANES: DrumLane[] = ['kick', 'snare', 'hat', 'clap'];
const LANE_LABEL: Record<DrumLane, string> = { kick: 'KICK', snare: 'SNARE', hat: 'HAT', clap: 'CLAP' };
const LANE_MOD_LABEL: Record<DrumLane, string> = { kick: 'PUNCH', snare: 'SNAP', hat: 'METAL', clap: 'SPREAD' };
const UNIT_LABEL: Record<UnitId, string> = { drums: 'DRUMS', bass: 'BASS', pads: 'PADS', lead: 'LEAD' };

const fmtHz = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}K` : `${Math.round(v)}`);
const fmtMs = (v: number) => `${Math.round(v * 1000)}`;
const fmtPct = (v: number) => `${Math.round(v * 100)}`;

interface StepPad {
  el: HTMLElement;
  label?: HTMLElement;
}

export class Board {
  private readonly eng: Engine;
  private readonly voices: Voices;
  private readonly transport: Transport;

  private lcd!: LCD;
  private playBtn!: LedButton;
  private patchBtns: LedButton[] = [];
  private muteBtns = new Map<UnitId, LedButton>();
  private actLeds = new Map<UnitId, HTMLElement>();
  private beatLeds: HTMLElement[] = [];
  private vuCanvas!: HTMLCanvasElement;

  // FX rack
  private cutoffKnob!: Knob;
  private cutoffSlider!: HSlider;
  private lfoBtn!: LedButton;
  private sweepCanvas!: HTMLCanvasElement;
  private duckLed!: HTMLElement;

  private knobs: { knob: Knob; get: (p: Patch) => number }[] = [];
  private faders = new Map<UnitId, Fader>();
  private drumPads: Record<DrumLane, StepPad[]> = { kick: [], snare: [], hat: [], clap: [] };
  private pitchedPads: Record<'bass' | 'pads' | 'lead', StepPad[]> = { bass: [], pads: [], lead: [] };
  private allRows: StepPad[][] = [];

  private lastShownAbs = -1;
  private actUntil = new Map<UnitId, number>();

  constructor(root: HTMLElement, eng: Engine, voices: Voices, transport: Transport) {
    this.eng = eng;
    this.voices = voices;
    this.transport = transport;
    this.build(root);
    requestAnimationFrame(this.frame);
  }

  // ------------------------------------------------------------- patching
  loadPatch(i: number): void {
    state.patchIndex = i;
    state.patch = structuredClone(PATCHES[i]);
    const p = state.patch;
    this.eng.setTempo(p.tempo);
    this.eng.setReverbSend('pads', p.pads.params.space);
    this.eng.setReverbSend('lead', p.lead.params.space);
    this.eng.setReverbSend('drums', p.drums.room);
    this.eng.setDelaySend('lead', p.lead.params.delay);
    this.eng.setFilterBase(p.fx.cutoff);
    this.eng.setFilterRes(p.fx.res);
    this.voices.setLeadFilter(p.lead.params);
    this.syncAll();
    this.patchBtns.forEach((b, j) => b.setOn(j === i));
    this.lfoBtn.setOn(p.fx.lfo);
    this.lcd.show(`${String(i + 1).padStart(2, '0')} ${p.name}`, this.tempoLine());
  }

  private tempoLine(): string {
    const p = state.patch;
    return `${Math.round(p.tempo)} BPM  SWG ${Math.round(p.swing * 100)}`;
  }

  private syncAll(): void {
    const p = state.patch;
    for (const k of this.knobs) k.knob.sync(k.get(p));
    this.cutoffSlider.sync(p.fx.cutoff);
    // step pads
    for (const lane of DRUM_LANES) {
      this.drumPads[lane].forEach((pad, i) => pad.el.classList.toggle('on', p.drums.lanes[lane][i]));
    }
    (['bass', 'pads', 'lead'] as const).forEach((u) => {
      this.pitchedPads[u].forEach((pad, i) => this.renderPitchedPad(u, pad, i));
    });
  }

  private renderPitchedPad(u: 'bass' | 'pads' | 'lead', pad: StepPad, i: number): void {
    const p = state.patch;
    const s = u === 'pads' ? p.pads.steps[i] : p[u].steps[i];
    pad.el.classList.toggle('on', s.on);
    if (!pad.label) return;
    if (u === 'pads') {
      pad.label.textContent = s.on ? DEGREE_NUMERALS[(s as ChordStep).degree] : '';
    } else {
      const base = u === 'bass' ? p.root : p.root + 24;
      pad.label.textContent = s.on ? noteName(base + (s as NoteStep).note) : '';
    }
  }

  private setCutoff(v: number, source: 'knob' | 'slider'): void {
    state.patch.fx.cutoff = v;
    this.eng.setFilterBase(v);
    if (source === 'knob') this.cutoffSlider.sync(v);
    else this.cutoffKnob.sync(v);
    this.lcd.flash(`SWEEP CUTOFF ${fmtHz(v)}`, 'HZ');
  }

  // ---------------------------------------------------------------- build
  private build(root: HTMLElement): void {
    const desk = el('div', 'desk', root);
    this.buildMaster(el('section', 'master panel', desk));
    this.buildFx(el('section', 'fx panel', desk));
    const grid = el('div', 'units', desk);
    this.buildDrums(el('section', 'unit panel unit-drums', grid));
    this.buildBass(el('section', 'unit panel unit-bass', grid));
    this.buildPads(el('section', 'unit panel unit-pads', grid));
    this.buildLead(el('section', 'unit panel unit-lead', grid));
    this.allRows = [
      ...DRUM_LANES.map((l) => this.drumPads[l]),
      this.pitchedPads.bass,
      this.pitchedPads.pads,
      this.pitchedPads.lead,
    ];
  }

  private screws(panel: HTMLElement): void {
    for (const pos of ['tl', 'tr', 'bl', 'br']) el('i', `screw screw-${pos}`, panel);
  }

  private unitHeader(panel: HTMLElement, name: string, sub: string): void {
    const h = el('header', 'unit-head', panel);
    const plate = el('div', 'name-plate', h);
    el('span', 'unit-name', plate, name);
    el('span', 'unit-sub', plate, sub);
    el('i', 'power-led', h);
  }

  // -------------------------------------------------------------- master
  private buildMaster(panel: HTMLElement): void {
    this.screws(panel);

    const brand = el('div', 'brand', panel);
    el('div', 'brand-name', brand, 'GROOVE-04');
    el('div', 'brand-sub', brand, 'QUAD GROOVEBOX');

    this.lcd = new LCD(panel);

    // patch select
    const patchBox = el('div', 'm-group patch-box', panel);
    el('div', 'm-label', patchBox, 'PATCH');
    const pRow = el('div', 'patch-row', patchBox);
    for (let i = 0; i < PATCHES.length; i++) {
      const idx = i;
      this.patchBtns.push(
        new LedButton(pRow, {
          label: `${idx + 1}`,
          color: '#ffb347',
          cls: 'patch-btn',
          onClick: () => this.loadPatch(idx),
        }),
      );
    }

    // transport
    const tBox = el('div', 'm-group transport', panel);
    el('div', 'm-label', tBox, 'TRANSPORT');
    const tRow = el('div', 't-row', tBox);
    this.playBtn = new LedButton(tRow, {
      label: 'PLAY',
      color: '#59ffa0',
      cls: 'play-btn',
      onClick: () => this.togglePlay(),
    });
    new LedButton(tRow, {
      label: 'STOP',
      color: '#ff5a5a',
      onClick: () => this.stop(),
    });
    const beats = el('div', 'beat-leds', tBox);
    for (let i = 0; i < 4; i++) this.beatLeds.push(el('i', 'beat-led', beats));

    // tempo / swing
    const tempoBox = el('div', 'm-group', panel);
    el('div', 'm-label', tempoBox, 'CLOCK');
    const clockRow = el('div', 'clock-row', tempoBox);
    this.knobs.push({
      knob: new Knob(
        {
          label: 'TEMPO', min: 60, max: 160, value: 102, size: 48, accent: '#ffb347',
          fmt: (v) => `${Math.round(v)}`,
          onChange: (v) => {
            state.patch.tempo = v;
            this.eng.setTempo(v);
            this.lcd.show(`${String(state.patchIndex + 1).padStart(2, '0')} ${state.patch.name}`, this.tempoLine());
          },
          onFlash: (t) => this.lcd.flash(t, 'BPM'),
        },
        clockRow,
      ),
      get: (p) => p.tempo,
    });
    this.knobs.push({
      knob: new Knob(
        {
          label: 'SWING', min: 0, max: 1, value: 0, size: 48, accent: '#ffb347', fmt: fmtPct,
          onChange: (v) => { state.patch.swing = v; },
          onFlash: (t) => this.lcd.flash(t, '%'),
        },
        clockRow,
      ),
      get: (p) => p.swing,
    });

    // mixer
    const mixBox = el('div', 'm-group mixer', panel);
    el('div', 'm-label', mixBox, 'MIXER');
    const strips = el('div', 'strips', mixBox);
    (Object.keys(UNIT_LABEL) as UnitId[]).forEach((u) => {
      const strip = el('div', `strip strip-${u}`, strips);
      const act = el('i', 'act-led', strip);
      this.actLeds.set(u, act);
      this.faders.set(
        u,
        new Fader(UNIT_LABEL[u], state.mixer[u], strip, (v) => {
          state.mixer[u] = v;
          this.eng.setUnitLevel(u, v);
        }),
      );
      const mute = new LedButton(strip, {
        label: 'MUTE',
        color: '#ff5a5a',
        cls: 'mute-btn',
        onClick: (b) => {
          state.muted[u] = b.isOn;
          this.eng.setMute(u, b.isOn);
        },
      });
      this.muteBtns.set(u, mute);
    });

    // master level + VU
    const outBox = el('div', 'm-group out-box', panel);
    el('div', 'm-label', outBox, 'OUTPUT');
    const outRow = el('div', 'out-row', outBox);
    this.knobs.push({
      knob: new Knob(
        {
          label: 'MASTER', min: 0, max: 1, value: state.mixer.master, size: 48, accent: '#ffb347',
          fmt: fmtPct,
          onChange: (v) => { state.mixer.master = v; this.eng.setMasterLevel(v); },
          onFlash: (t) => this.lcd.flash(t, 'MASTER'),
        },
        outRow,
      ),
      get: () => state.mixer.master,
    });
    this.vuCanvas = el('canvas', 'vu', outRow) as HTMLCanvasElement;
    this.vuCanvas.width = 46;
    this.vuCanvas.height = 64;
  }

  // ------------------------------------------------------------------ FX
  private buildFx(panel: HTMLElement): void {
    this.screws(panel);
    const fx = () => state.patch.fx;

    const filterSec = el('div', 'fx-sec', panel);
    const plate1 = el('div', 'name-plate fx-plate', filterSec);
    el('span', 'unit-name', plate1, 'FILTER SWEEP');
    el('span', 'unit-sub', plate1, '24DB LOW-PASS');

    const fKnobs = el('div', 'fx-knobs', filterSec);
    this.cutoffKnob = new Knob(
      {
        label: 'CUTOFF', min: 40, max: 16000, curve: 'log', value: 8000, size: 58,
        accent: '#ffb347', fmt: fmtHz,
        onChange: (v) => this.setCutoff(v, 'knob'),
      },
      fKnobs,
    );
    this.knobs.push({ knob: this.cutoffKnob, get: (p) => p.fx.cutoff });
    this.addKnob(fKnobs, 'RES', 0, 1, 'lin', fmtPct, (v) => {
      fx().res = v;
      this.eng.setFilterRes(v);
    }, (p) => p.fx.res, 'SWEEP', 40, '#ffb347');
    this.addKnob(fKnobs, 'DEPTH', 0, 1, 'lin', fmtPct, (v) => { fx().depth = v; }, (p) => p.fx.depth, 'SWEEP', 40, '#ffb347');
    const rateKnob = new Knob(
      {
        label: 'RATE', min: 0, max: 5, value: 2, size: 40, accent: '#ffb347',
        fmt: (v) => RATE_LABELS[Math.round(v)],
        onChange: (v) => {
          const idx = Math.max(0, Math.min(5, Math.round(v)));
          fx().rate = idx;
          rateKnob.set(idx, false);
        },
        onFlash: () => this.lcd.flash(`SWEEP RATE ${RATE_LABELS[fx().rate]}`),
      },
      fKnobs,
    );
    this.knobs.push({ knob: rateKnob, get: (p) => p.fx.rate });
    this.lfoBtn = new LedButton(fKnobs, {
      label: 'LFO',
      color: '#ffb347',
      cls: 'lfo-btn',
      onClick: (b) => { fx().lfo = b.isOn; },
    });

    // wide performance slider + animated sweep meter
    const perfBox = el('div', 'fx-perf', filterSec);
    el('div', 'm-label', perfBox, 'CUTOFF RIDE');
    this.cutoffSlider = new HSlider(perfBox, 40, 16000, 8000, (v) => this.setCutoff(v, 'slider'));
    const meterBox = el('div', 'fx-meter', perfBox);
    el('div', 'm-label', meterBox, 'SWEEP');
    this.sweepCanvas = el('canvas', 'sweep-meter', meterBox) as HTMLCanvasElement;
    this.sweepCanvas.width = 190;
    this.sweepCanvas.height = 16;

    el('div', 'fx-divider', panel);

    const pumpSec = el('div', 'fx-sec fx-pump', panel);
    const plate2 = el('div', 'name-plate fx-plate', pumpSec);
    el('span', 'unit-name', plate2, 'SIDECHAIN');
    el('span', 'unit-sub', plate2, 'KICK PUMP');
    const pKnobs = el('div', 'fx-knobs', pumpSec);
    this.addKnob(pKnobs, 'PUMP', 0, 1, 'lin', fmtPct, (v) => { fx().pump = v; }, (p) => p.fx.pump, 'PUMP', 44, '#ff7a6e');
    const duckWrap = el('div', 'duck-wrap', pKnobs);
    el('div', 'knob-label', duckWrap, 'DUCK');
    this.duckLed = el('i', 'duck-led', duckWrap);
  }

  private togglePlay(): void {
    if (this.transport.playing) {
      this.stop();
    } else {
      void this.transport.start().then(() => this.playBtn.setOn(true));
    }
  }

  private stop(): void {
    this.transport.stop();
    this.playBtn.setOn(false);
    this.clearPlayhead();
  }

  // --------------------------------------------------------------- drums
  private buildDrums(panel: HTMLElement): void {
    this.screws(panel);
    this.unitHeader(panel, 'DRUMS', 'ANALOG KIT');

    const knobRow = el('div', 'knob-row drums-knobs', panel);
    const decayMax: Record<DrumLane, [number, number]> = {
      kick: [0.12, 0.9], snare: [0.08, 0.5], hat: [0.02, 0.35], clap: [0.1, 0.7],
    };
    for (const lane of DRUM_LANES) {
      const grp = el('div', 'knob-group', knobRow);
      el('div', 'group-title', grp, LANE_LABEL[lane]);
      const trio = el('div', 'knob-trio', grp);
      this.knobs.push({
        knob: new Knob(
          {
            label: 'TUNE', min: 0, max: 1, value: 0.5, size: 34, fmt: fmtPct,
            onChange: (v) => { state.patch.drums.params[lane].tune = v; },
            onFlash: (t) => this.lcd.flash(`${LANE_LABEL[lane]} ${t}`),
          },
          trio,
        ),
        get: (p) => p.drums.params[lane].tune,
      });
      this.knobs.push({
        knob: new Knob(
          {
            label: 'DECAY', min: decayMax[lane][0], max: decayMax[lane][1], value: 0.3, size: 34, fmt: fmtMs,
            onChange: (v) => { state.patch.drums.params[lane].decay = v; },
            onFlash: (t) => this.lcd.flash(`${LANE_LABEL[lane]} ${t}`, 'MS'),
          },
          trio,
        ),
        get: (p) => p.drums.params[lane].decay,
      });
      this.knobs.push({
        knob: new Knob(
          {
            label: LANE_MOD_LABEL[lane], min: 0, max: 1, value: 0.5, size: 34, fmt: fmtPct,
            onChange: (v) => { state.patch.drums.params[lane].mod = v; },
            onFlash: (t) => this.lcd.flash(`${LANE_LABEL[lane]} ${t}`),
          },
          trio,
        ),
        get: (p) => p.drums.params[lane].mod,
      });
    }
    // kit reverb send
    const kitGrp = el('div', 'knob-group', knobRow);
    el('div', 'group-title', kitGrp, 'KIT');
    const kitRow = el('div', 'knob-trio', kitGrp);
    this.knobs.push({
      knob: new Knob(
        {
          label: 'ROOM', min: 0, max: 1, value: 0.22, size: 34, fmt: fmtPct,
          onChange: (v) => {
            state.patch.drums.room = v;
            this.eng.setReverbSend('drums', v);
          },
          onFlash: (t) => this.lcd.flash(`DRUMS ${t}`),
        },
        kitRow,
      ),
      get: (p) => p.drums.room,
    });

    const lanesBox = el('div', 'lanes', panel);
    for (const lane of DRUM_LANES) {
      const row = el('div', 'lane-row', lanesBox);
      el('div', 'lane-label', row, LANE_LABEL[lane]);
      const padsBox = el('div', 'pads', row);
      for (let i = 0; i < 16; i++) {
        const pad = this.makePad(padsBox, i, true);
        pad.el.addEventListener('pointerdown', (ev) => {
          ev.preventDefault();
          const lanes = state.patch.drums.lanes[lane];
          lanes[i] = !lanes[i];
          pad.el.classList.toggle('on', lanes[i]);
        });
        this.drumPads[lane].push(pad);
      }
    }
  }

  // -------------------------------------------------------- pitched units
  private makePitchedSteps(
    panel: HTMLElement,
    unit: 'bass' | 'pads' | 'lead',
  ): void {
    const box = el('div', 'pads pads-big', panel);
    for (let i = 0; i < 16; i++) {
      const pad = this.makePad(box, i, false);
      pad.label = el('span', 'pad-note', pad.el, '');
      this.attachStepEditor(pad, unit, i);
      this.pitchedPads[unit].push(pad);
    }
  }

  private attachStepEditor(pad: StepPad, unit: 'bass' | 'pads' | 'lead', i: number): void {
    pad.el.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      try { pad.el.setPointerCapture(ev.pointerId); } catch { /* synthetic */ }
      const startY = ev.clientY;
      const step = state.patch[unit].steps[i] as NoteStep | ChordStep;
      const startVal = unit === 'pads' ? (step as ChordStep).degree : (step as NoteStep).note;
      let edited = false;
      let lastVal = startVal;

      const move = (e: PointerEvent) => {
        const dy = startY - e.clientY;
        if (!edited && Math.abs(dy) < 5) return;
        edited = true;
        const max = unit === 'pads' ? 6 : 24;
        const v = Math.max(0, Math.min(max, startVal + Math.round(dy / 9)));
        if (v === lastVal) return;
        lastVal = v;
        step.on = true;
        if (unit === 'pads') (step as ChordStep).degree = v;
        else (step as NoteStep).note = v;
        this.renderPitchedPad(unit, pad, i);
        const p = state.patch;
        const txt =
          unit === 'pads'
            ? `${UNIT_LABEL[unit]} CHORD ${DEGREE_NUMERALS[v]}`
            : `${UNIT_LABEL[unit]} NOTE ${noteName((unit === 'bass' ? p.root : p.root + 24) + v)}`;
        this.lcd.flash(txt, `STEP ${i + 1}`);
      };
      const up = () => {
        pad.el.removeEventListener('pointermove', move);
        pad.el.removeEventListener('pointerup', up);
        pad.el.removeEventListener('pointercancel', up);
        if (!edited) {
          step.on = !step.on;
          this.renderPitchedPad(unit, pad, i);
        }
      };
      pad.el.addEventListener('pointermove', move);
      pad.el.addEventListener('pointerup', up);
      pad.el.addEventListener('pointercancel', up);
    });
  }

  private makePad(parent: HTMLElement, i: number, small: boolean): StepPad {
    const padEl = el('button', `step-pad${small ? ' small' : ''}${i % 4 === 0 ? ' beat' : ''}`, parent);
    el('i', 'step-led', padEl);
    return { el: padEl };
  }

  private buildBass(panel: HTMLElement): void {
    this.screws(panel);
    this.unitHeader(panel, 'BASS', 'MONO SYNTH');
    const row = el('div', 'knob-row', panel);
    const P = () => state.patch.bass.params;
    this.addKnob(row, 'CUTOFF', 80, 6000, 'log', fmtHz, (v) => { P().cutoff = v; }, (p) => p.bass.params.cutoff, 'BASS');
    this.addKnob(row, 'RESO', 0, 1, 'lin', fmtPct, (v) => { P().reso = v; }, (p) => p.bass.params.reso, 'BASS');
    this.addKnob(row, 'ENV', 0, 1, 'lin', fmtPct, (v) => { P().envMod = v; }, (p) => p.bass.params.envMod, 'BASS');
    this.addKnob(row, 'DECAY', 0.05, 0.8, 'lin', fmtMs, (v) => { P().decay = v; }, (p) => p.bass.params.decay, 'BASS');
    this.addKnob(row, 'DRIVE', 0, 1, 'lin', fmtPct, (v) => { P().drive = v; }, (p) => p.bass.params.drive, 'BASS');
    this.addKnob(row, 'SUB', 0, 1, 'lin', fmtPct, (v) => { P().sub = v; }, (p) => p.bass.params.sub, 'BASS');
    this.addKnob(row, 'GLIDE', 0, 1, 'lin', fmtPct, (v) => { P().glide = v; }, (p) => p.bass.params.glide, 'BASS');
    this.waveSwitch(row, 'bass');
    this.makePitchedSteps(panel, 'bass');
  }

  private buildPads(panel: HTMLElement): void {
    this.screws(panel);
    this.unitHeader(panel, 'PADS', 'CHORD MACHINE');
    const row = el('div', 'knob-row', panel);
    const P = () => state.patch.pads.params;
    this.addKnob(row, 'CUTOFF', 150, 7000, 'log', fmtHz, (v) => { P().cutoff = v; }, (p) => p.pads.params.cutoff, 'PADS');
    this.addKnob(row, 'RESO', 0, 1, 'lin', fmtPct, (v) => { P().reso = v; }, (p) => p.pads.params.reso, 'PADS');
    this.addKnob(row, 'ATTACK', 0.005, 1.5, 'lin', fmtMs, (v) => { P().attack = v; }, (p) => p.pads.params.attack, 'PADS');
    this.addKnob(row, 'RELEASE', 0.05, 3, 'lin', fmtMs, (v) => { P().release = v; }, (p) => p.pads.params.release, 'PADS');
    this.addKnob(row, 'DETUNE', 0, 1, 'lin', fmtPct, (v) => { P().detune = v; }, (p) => p.pads.params.detune, 'PADS');
    this.addKnob(row, 'CHORUS', 0, 1, 'lin', fmtPct, (v) => { P().chorus = v; }, (p) => p.pads.params.chorus, 'PADS');
    this.addKnob(row, 'SPACE', 0, 1, 'lin', fmtPct, (v) => {
      P().space = v;
      this.eng.setReverbSend('pads', v);
    }, (p) => p.pads.params.space, 'PADS');
    this.makePitchedSteps(panel, 'pads');
  }

  private buildLead(panel: HTMLElement): void {
    this.screws(panel);
    this.unitHeader(panel, 'LEAD', 'MONO SYNTH');
    const row = el('div', 'knob-row', panel);
    const P = () => state.patch.lead.params;
    this.addKnob(row, 'CUTOFF', 250, 9000, 'log', fmtHz, (v) => {
      P().cutoff = v;
      this.voices.setLeadFilter(P());
    }, (p) => p.lead.params.cutoff, 'LEAD');
    this.addKnob(row, 'RESO', 0, 1, 'lin', fmtPct, (v) => {
      P().reso = v;
      this.voices.setLeadFilter(P());
    }, (p) => p.lead.params.reso, 'LEAD');
    this.addKnob(row, 'GLIDE', 0, 1, 'lin', fmtPct, (v) => { P().glide = v; }, (p) => p.lead.params.glide, 'LEAD');
    this.addKnob(row, 'VIB', 0, 1, 'lin', fmtPct, (v) => {
      P().vib = v;
      this.voices.setLeadFilter(P());
    }, (p) => p.lead.params.vib, 'LEAD');
    this.addKnob(row, 'REL', 0.02, 1.2, 'lin', fmtMs, (v) => { P().release = v; }, (p) => p.lead.params.release, 'LEAD');
    this.addKnob(row, 'DELAY', 0, 1, 'lin', fmtPct, (v) => {
      P().delay = v;
      this.eng.setDelaySend('lead', v);
    }, (p) => p.lead.params.delay, 'LEAD');
    this.addKnob(row, 'SPACE', 0, 1, 'lin', fmtPct, (v) => {
      P().space = v;
      this.eng.setReverbSend('lead', v);
    }, (p) => p.lead.params.space, 'LEAD');
    this.waveSwitch(row, 'lead');
    this.makePitchedSteps(panel, 'lead');
  }

  private addKnob(
    parent: HTMLElement,
    label: string,
    min: number,
    max: number,
    curve: 'lin' | 'log',
    fmt: (v: number) => string,
    set: (v: number) => void,
    get: (p: Patch) => number,
    unitLabel: string,
    size = 40,
    accent?: string,
  ): void {
    this.knobs.push({
      knob: new Knob(
        {
          label, min, max, curve, fmt, value: min, size, accent,
          onChange: set,
          onFlash: (t) => this.lcd.flash(`${unitLabel} ${t}`),
        },
        parent,
      ),
      get,
    });
  }

  private waveSwitch(parent: HTMLElement, unit: 'bass' | 'lead'): void {
    const wrap = el('div', 'switch-wrap', parent);
    el('div', 'knob-label', wrap, 'WAVE');
    const btn = new LedButton(wrap, {
      label: 'SAW',
      color: '#8fd8ff',
      cls: 'wave-btn',
      toggle: false,
      onClick: (b) => {
        const p = state.patch[unit].params;
        p.wave = p.wave === 'sawtooth' ? 'square' : 'sawtooth';
        b.setLabel(p.wave === 'sawtooth' ? 'SAW' : 'SQR');
      },
    });
    btn.setOn(true);
    this.knobs.push({
      knob: {
        sync: () => {
          const w = state.patch[unit].params.wave;
          btn.setLabel(w === 'sawtooth' ? 'SAW' : 'SQR');
        },
      } as unknown as Knob,
      get: () => 0,
    });
  }

  // ---------------------------------------------------------------- frame
  private clearPlayhead(): void {
    for (const row of this.allRows) for (const pad of row) pad.el.classList.remove('now');
    for (const b of this.beatLeds) b.classList.remove('now');
    this.lastShownAbs = -1;
  }

  private readonly frame = (): void => {
    requestAnimationFrame(this.frame);
    const now = this.eng.ctx.currentTime;

    // find the most recent scheduled step that has sounded
    let current = null as { abs: number; step: number; units: Partial<Record<UnitId, boolean>> } | null;
    for (const e of this.transport.events) {
      if (e.time <= now && (!current || e.abs > current.abs)) current = e;
    }
    if (current && current.abs !== this.lastShownAbs) {
      this.lastShownAbs = current.abs;
      for (const row of this.allRows) {
        row.forEach((pad, i) => pad.el.classList.toggle('now', i === current!.step));
      }
      this.beatLeds.forEach((b, i) => b.classList.toggle('now', Math.floor(current!.step / 4) === i));
      for (const [u, fired] of Object.entries(current.units)) {
        if (fired) this.actUntil.set(u as UnitId, now + 0.13);
      }
    }
    for (const [u, led] of this.actLeds) {
      led.classList.toggle('hot', (this.actUntil.get(u) ?? 0) > now);
    }

    // duck LED: lit while the sidechain gate is below unity
    this.duckLed.classList.toggle('hot', this.eng.duckGain.gain.value < 0.985);

    this.drawVu();
    this.drawSweep();
  };

  private drawVu(): void {
    const c = this.vuCanvas;
    if (!c) return;
    const g = c.getContext('2d');
    if (!g) return;
    const data = new Uint8Array(this.eng.analyser.fftSize);
    this.eng.analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) {
      const v = (data[i] - 128) / 128;
      sum += v * v;
    }
    const rms = Math.min(1, Math.sqrt(sum / (data.length / 4)) * 2.6);
    g.clearRect(0, 0, c.width, c.height);
    const bars = 12;
    const lit = Math.round(rms * bars);
    for (let i = 0; i < bars; i++) {
      const y = c.height - (i + 1) * (c.height / bars);
      g.fillStyle = i < lit ? (i > bars - 4 ? '#ff5a5a' : i > bars - 7 ? '#ffb347' : '#59ffa0') : 'rgba(255,255,255,0.07)';
      g.fillRect(4, y + 1, c.width - 8, c.height / bars - 2);
    }
  }

  private drawSweep(): void {
    const c = this.sweepCanvas;
    if (!c) return;
    const g = c.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, c.width, c.height);
    const segs = 25;
    const lit = this.eng.sweepNorm * segs;
    for (let i = 0; i < segs; i++) {
      const x = 3 + i * ((c.width - 6) / segs);
      const w = (c.width - 6) / segs - 2;
      const on = i < lit;
      const hot = i > segs * 0.8;
      g.fillStyle = on ? (hot ? '#ff7a6e' : '#ffb347') : 'rgba(255,255,255,0.08)';
      g.fillRect(x, 3, w, c.height - 6);
    }
  }
}
