import { useCallback, useEffect, useRef, useState } from 'react'
import type { DrumLane, MelodicStep, Patch, UnitId } from '../types'
import { DRUM_LANES } from '../types'
import { UNIT_META, UNIT_PARAMS } from '../params'
import { Knob } from './Knob'
import { Fader } from './Fader'
import { LedStrip } from './LedStrip'
import { DrumGrid } from './DrumGrid'
import { NoteGrid } from './NoteGrid'
import { VelocityLane } from './VelocityLane'

interface Props {
  id: UnitId
  patch: Patch
  current: number
  muted: boolean
  onMute: () => void
  onParam: (key: string, value: number) => void
  onDrumStep: (lane: DrumLane, index: number, value: number, audition: boolean) => void
  onNoteStep: (index: number, step: MelodicStep) => void
  onAudition: (step: MelodicStep) => void
}

function activeCount(patch: Patch, id: UnitId): number {
  if (id === 'drums') {
    return DRUM_LANES.reduce((n, lane) => n + patch.drums.steps[lane].filter(Boolean).length, 0)
  }
  return patch[id].steps.filter((s) => s.on).length
}

function isHitting(patch: Patch, id: UnitId, current: number): boolean {
  if (current < 0) return false
  if (id === 'drums') return DRUM_LANES.some((lane) => patch.drums.steps[lane][current] > 0)
  return patch[id].steps[current].on
}

export function Unit(props: Props) {
  const { id, patch, current, muted, onMute, onParam } = props
  const meta = UNIT_META[id]
  const specs = UNIT_PARAMS[id]
  const params = patch[id].params
  const [readout, setReadout] = useState<{ label: string; value: string } | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const show = useCallback((label: string, value: string) => {
    setReadout({ label, value })
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setReadout(null), 1600)
  }, [])

  const knobs = specs.filter((s) => s.kind === 'knob')
  const faders = specs.filter((s) => s.kind === 'slider')
  const hits = activeCount(patch, id)

  return (
    <section className={`unit u-${id}${muted ? ' muted' : ''}`}>
      <header className="unit-head">
        <span className={`sig-led${isHitting(patch, id, current) ? ' on' : ''}`} />
        <span className="unit-name">{meta.name}</span>
        <span className="unit-model">{meta.model}</span>
        <div className="unit-display">
          <span className="disp-label">{readout ? readout.label : id === 'drums' ? 'HITS' : 'STEPS'}</span>
          <span className="disp-value">
            {readout ? readout.value : id === 'drums' ? `${hits}` : `${hits}/16`}
          </span>
        </div>
        <button type="button" className={`mute-btn${muted ? ' active' : ''}`} onClick={onMute}>
          MUTE
        </button>
      </header>

      <div className="unit-controls">
        <div className="knob-bank">
          {knobs.map((spec) => (
            <Knob
              key={spec.key}
              spec={spec}
              value={params[spec.key]}
              onChange={(v) => {
                onParam(spec.key, v)
                show(spec.label, spec.format ? spec.format(v) : v.toFixed(2))
              }}
            />
          ))}
        </div>
        <div className="fader-bank">
          {faders.map((spec) => (
            <Fader
              key={spec.key}
              spec={spec}
              value={params[spec.key]}
              onChange={(v) => {
                onParam(spec.key, v)
                show(spec.label, spec.format ? spec.format(v) : v.toFixed(2))
              }}
            />
          ))}
        </div>
      </div>

      <div className="unit-seq">
        <LedStrip current={current} />
        {id === 'drums' ? (
          <DrumGrid pattern={patch.drums.steps} current={current} onSet={props.onDrumStep} />
        ) : (
          <>
            <NoteGrid
              steps={patch[id].steps}
              current={current}
              showChord={id === 'pads'}
              onChange={props.onNoteStep}
              onAudition={props.onAudition}
            />
            <VelocityLane steps={patch[id].steps} current={current} onChange={props.onNoteStep} />
          </>
        )}
      </div>
    </section>
  )
}
