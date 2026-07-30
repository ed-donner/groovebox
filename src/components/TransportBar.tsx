import { useCallback } from 'react';
import { useTransportStore } from '../store/transport';
import { useFilterStore } from '../store/filter';
import { initAudio, startTransport, stopTransport, updateTempo, updateFilter } from '../audio/engine';
import { Knob } from './Knob';

export function TransportBar() {
  const isPlaying = useTransportStore((s) => s.isPlaying);
  const tempo = useTransportStore((s) => s.tempo);
  const step = useTransportStore((s) => s.currentStep);
  const setPlaying = useTransportStore((s) => s.setPlaying);
  const setTempo = useTransportStore((s) => s.setTempo);
  const filter = useFilterStore();

  const toggle = useCallback(async () => {
    await initAudio();
    if (isPlaying) { stopTransport(); setPlaying(false); }
    else { setPlaying(true); startTransport(); }
  }, [isPlaying, setPlaying]);

  const cycleFilter = useCallback(() => {
    const types: ('lowpass' | 'highpass' | 'off')[] = ['off', 'lowpass', 'highpass'];
    const idx = types.indexOf(filter.type);
    filter.setType(types[(idx + 1) % 3]);
    updateFilter();
  }, [filter]);

  return (
    <div className="transport-bar">
      <div className="transport-info">
        <span className="transport-label">TEMPO</span>
        <span className="transport-bpm">{tempo}</span>
      </div>
      <Knob
        value={(tempo - 40) / 160}
        onChange={(v) => { const t = Math.round(40 + v * 160); setTempo(t); updateTempo(t); }}
        label="BPM"
        size={72}
        color="#00ddcc"
      />
      <button className={`play-btn ${isPlaying ? 'playing' : ''}`} onClick={toggle}>
        {isPlaying ? '■' : '▶'}
      </button>
      <div className="step-indicator">
        <span className="step-label">STEP</span>
        <span className="step-num">{step >= 0 ? step + 1 : '--'}</span>
      </div>
      <div className="filter-section">
        <div className="filter-label">FILTER</div>
        <button className={`filter-type-btn ${filter.type !== 'off' ? 'active' : ''}`} onClick={cycleFilter}>
          {filter.type === 'off' ? 'OFF' : filter.type === 'lowpass' ? 'LP' : 'HP'}
        </button>
        <Knob
          value={filter.cutoff}
          onChange={(v) => { filter.setCutoff(v); updateFilter(); }}
          label="FREQ"
          size={72}
          color="#ff5577"
        />
        <div className="filter-hz">{Math.round(30 + filter.cutoff * (18000 - 30))}Hz</div>
        <Knob
          value={filter.resonance}
          onChange={(v) => { filter.setResonance(v); updateFilter(); }}
          label="RES"
          size={48}
          color="#ff8899"
        />
      </div>
    </div>
  );
}