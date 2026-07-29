export type UnitId = 'drums' | 'bass' | 'pads' | 'lead'

export const UNIT_IDS: UnitId[] = ['drums', 'bass', 'pads', 'lead']

export const DRUM_LANES = ['kick', 'snare', 'clap', 'hat', 'ohat', 'perc'] as const
export type DrumLane = (typeof DRUM_LANES)[number]

/** 0 = off, 1 = normal, 2 = accent */
export type DrumPattern = Record<DrumLane, number[]>

export interface MelodicStep {
  on: boolean
  /** MIDI note number */
  note: number
  /** index into CHORD_SHAPES, used by the pads unit only */
  chord: number
  /** 0..1 */
  vel: number
}

/** Flat bag of normalised control values, keyed by param spec id. */
export type Params = Record<string, number>

export interface Patch {
  name: string
  subtitle: string
  bpm: number
  swing: number
  drums: { params: Params; steps: DrumPattern }
  bass: { params: Params; steps: MelodicStep[] }
  pads: { params: Params; steps: MelodicStep[] }
  lead: { params: Params; steps: MelodicStep[] }
  fx: { delaySteps: number; delayFeedback: number; delayTone: number; reverbSize: number }
}

export interface ParamSpec {
  key: string
  label: string
  /** knobs sit on the panel face, sliders in the mixer strip */
  kind: 'knob' | 'slider'
  min: number
  max: number
  /** discrete option names; when present the value is an index */
  options?: string[]
  /** snap to whole numbers without naming each position */
  integer?: boolean
  /** formats the value for the unit display */
  format?: (v: number) => string
}

export const STEPS = 16
