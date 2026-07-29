import { useCallback } from 'react';
import { useTransportStore } from '../store/transport';
import { initAudio, startTransport, stopTransport, updateTempo } from '../audio/engine';
import { Knob } from './Knob';

export function TransportBar() {
  const isPlaying = useTransportStore((s) => s.isPlaying);
  const tempo = useTransportStore((s) => s.tempo);
  const step = useTransportStore((s) => s.currentStep);
  const setPlaying = useTransportStore((s) => s.setPlaying);
  const setTempo = useTransportStore((s) => s.setTempo);

  const toggle = useCallback(async () => {
    await initAudio();
    if (isPlaying) { stopTransport(); setPlaying(false); }
    else { setPlaying(true); startTransport(); }
  }, [isPlaying, setPlaying]);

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
        size={44}
        color="#00ddcc"
      />
      <button className={`play-btn ${isPlaying ? 'playing' : ''}`} onClick={toggle}>
        {isPlaying ? '■' : '▶'}
      </button>
      <div className="step-indicator">
        <span className="step-label">STEP</span>
        <span className="step-num">{step >= 0 ? step + 1 : '--'}</span>
      </div>
    </div>
  );
}