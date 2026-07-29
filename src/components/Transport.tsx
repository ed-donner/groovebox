import { useCallback, useRef } from 'react'
import type { ParamSpec, Patch } from '../types'
import { Knob } from './Knob'
import { LedStrip } from './LedStrip'

interface Props {
  patches: Patch[]
  index: number
  onSelect: (i: number) => void
  playing: boolean
  onPlay: () => void
  bpm: number
  onBpm: (v: number) => void
  swing: number
  onSwing: (v: number) => void
  volume: number
  onVolume: (v: number) => void
  fx: Patch['fx']
  onFx: (key: keyof Patch['fx'], value: number) => void
  current: number
  edited: boolean
  onRevert: () => void
}

const FX_SPECS: Record<keyof Patch['fx'], ParamSpec> = {
  delaySteps: { key: 'delaySteps', label: 'DELAY', kind: 'knob', min: 1, max: 8, integer: true },
  delayFeedback: { key: 'delayFeedback', label: 'REPEATS', kind: 'knob', min: 0, max: 0.85 },
  delayTone: { key: 'delayTone', label: 'TONE', kind: 'knob', min: 0, max: 1 },
  reverbSize: { key: 'reverbSize', label: 'REVERB', kind: 'knob', min: 0, max: 1 },
}

function TempoDial({ bpm, onBpm }: { bpm: number; onBpm: (v: number) => void }) {
  const drag = useRef<{ y: number; start: number } | null>(null)
  const down = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault()
      ;(e.target as Element).setPointerCapture(e.pointerId)
      drag.current = { y: e.clientY, start: bpm }
    },
    [bpm],
  )
  const move = useCallback(
    (e: React.PointerEvent) => {
      const d = drag.current
      if (!d) return
      const next = d.start + (d.y - e.clientY) / (e.shiftKey ? 12 : 3)
      onBpm(Math.max(60, Math.min(180, Math.round(next))))
    },
    [onBpm],
  )
  const up = useCallback(() => {
    drag.current = null
  }, [])

  return (
    <div className="tempo">
      <button type="button" className="tempo-step" onClick={() => onBpm(Math.max(60, bpm - 1))}>
        −
      </button>
      <div
        className="tempo-read"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <span className="tempo-value">{bpm}</span>
        <span className="tempo-unit">BPM</span>
      </div>
      <button type="button" className="tempo-step" onClick={() => onBpm(Math.min(180, bpm + 1))}>
        +
      </button>
    </div>
  )
}

export function Transport(p: Props) {
  return (
    <header className="transport">
      <div className="brand">
        <span className="brand-mark" />
        <span className="brand-name">GROOVEBOX</span>
        <span className="brand-model">GX-4</span>
      </div>

      <button
        type="button"
        className={`play-btn${p.playing ? ' playing' : ''}`}
        title="Spacebar"
        onClick={p.onPlay}
      >
        <span className="play-glyph">{p.playing ? '■' : '▶'}</span>
        {p.playing ? 'STOP' : 'PLAY'}
      </button>

      <TempoDial bpm={p.bpm} onBpm={p.onBpm} />

      <div className="fx-bank">
        <span className="bank-label">GLOBAL</span>
        <div className="fx-knobs">
          <Knob
            spec={{ key: 'swing', label: 'SWING', kind: 'knob', min: 0, max: 1 }}
            value={p.swing}
            onChange={p.onSwing}
          />
          <Knob
            spec={{ key: 'volume', label: 'VOLUME', kind: 'knob', min: 0, max: 1 }}
            value={p.volume}
            onChange={p.onVolume}
          />
        </div>
      </div>

      <div className="fx-bank">
        <span className="bank-label">MASTER FX</span>
        <div className="fx-knobs">
          {(Object.keys(FX_SPECS) as (keyof typeof FX_SPECS)[]).map((key) => (
            <Knob key={key} spec={FX_SPECS[key]} value={p.fx[key]} onChange={(v) => p.onFx(key, v)} />
          ))}
        </div>
      </div>

      <div className="master-leds">
        <LedStrip current={p.current} />
        <span className="master-leds-label">STEP</span>
      </div>

      <div className="patch-bank">
        {p.patches.map((patch, i) => (
          <button
            key={patch.name}
            type="button"
            className={`patch-btn${i === p.index ? ' active' : ''}`}
            title={`${patch.name} — ${patch.subtitle} (key ${i + 1})`}
            onClick={() => p.onSelect(i)}
          >
            <span className="patch-slot">{'ABC'[i]}</span>
            <span className="patch-text">
              <span className="patch-name">{patch.name}</span>
              <span className="patch-sub">{patch.subtitle}</span>
            </span>
          </button>
        ))}
        <button
          type="button"
          className="revert-btn"
          onClick={p.onRevert}
          disabled={!p.edited}
          title="Restore this patch to its factory settings"
        >
          {p.edited ? 'REVERT' : 'SAVED'}
        </button>
      </div>
    </header>
  )
}
