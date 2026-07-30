import { useCallback } from 'react';
import { useSequencerStore } from '../store/sequencer';
import { useVoicesStore } from '../store/voices';
import { setBassMute, updateVoicesLive } from '../audio/engine';
import { SequencerGrid } from './SequencerGrid';
import { Knob } from './Knob';

export function BassUnit() {
  const muted = useSequencerStore((s) => s.mutes.bass);
  const setMute = useSequencerStore((s) => s.setMute);
  const p = useVoicesStore((s) => s.bass);
  const sp = useVoicesStore((s) => s.setBassParam);

  const mute = useCallback(() => {
    const n = !muted; setMute('bass', n); setBassMute(n);
  }, [muted, setMute]);

  return (
    <div className="unit">
      <div className="unit-head">
        <span className="unit-name bass">BASS</span>
        <button className={`mute-btn ${muted ? 'muted' : ''}`} onClick={mute}>M</button>
      </div>
      <div className="unit-body">
        <SequencerGrid unit="bass" />
        <span className="voice-label">VOICE</span>
        <div className="controls-row">
          <Knob value={p.cutoff/5000} onChange={(v) => { sp('cutoff', v*5000); updateVoicesLive(); }} label="FREQ" color="#00ddcc" />
          <Knob value={p.resonance/30} onChange={(v) => { sp('resonance', v*30); updateVoicesLive(); }} label="RES" color="#00ddcc" />
          <Knob value={p.envMod} onChange={(v) => { sp('envMod', v); updateVoicesLive(); }} label="ENV" color="#00ddcc" />
          <Knob value={p.decay} onChange={(v) => { sp('decay', v); updateVoicesLive(); }} label="DCAY" color="#00ddcc" />
          <Knob value={p.glide} onChange={(v) => { sp('glide', v); updateVoicesLive(); }} label="GLIDE" color="#00ddcc" />
          <Knob value={p.volume} onChange={(v) => { sp('volume', v); updateVoicesLive(); }} label="VOL" color="#00ddcc" />
        </div>
      </div>
    </div>
  );
}