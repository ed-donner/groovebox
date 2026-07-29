import { useCallback } from 'react';
import { useSequencerStore } from '../store/sequencer';
import { useVoicesStore } from '../store/voices';
import { setPadsMute, updateVoicesLive } from '../audio/engine';
import { SequencerGrid } from './SequencerGrid';
import { Knob } from './Knob';

export function PadsUnit() {
  const muted = useSequencerStore((s) => s.mutes.pads);
  const setMute = useSequencerStore((s) => s.setMute);
  const p = useVoicesStore((s) => s.pads);
  const sp = useVoicesStore((s) => s.setPadsParam);

  const mute = useCallback(() => {
    const n = !muted; setMute('pads', n); setPadsMute(n);
  }, [muted, setMute]);

  return (
    <div className="unit">
      <div className="unit-head">
        <span className="unit-name pads">PADS</span>
        <button className={`mute-btn ${muted ? 'muted' : ''}`} onClick={mute}>M</button>
      </div>
      <div className="unit-body">
        <SequencerGrid unit="pads" />
        <span className="voice-label">VOICE</span>
        <div className="controls-row">
          <Knob value={p.cutoff/5000} onChange={(v) => { sp('cutoff', v*5000); updateVoicesLive(); }} label="FREQ" color="#ffbb00" />
          <Knob value={p.resonance/20} onChange={(v) => { sp('resonance', v*20); updateVoicesLive(); }} label="RES" color="#ffbb00" />
          <Knob value={p.attack} onChange={(v) => { sp('attack', v); updateVoicesLive(); }} label="ATK" color="#ffbb00" />
          <Knob value={p.release} onChange={(v) => { sp('release', v); updateVoicesLive(); }} label="REL" color="#ffbb00" />
          <Knob value={p.detune/50} onChange={(v) => { sp('detune', v*50); updateVoicesLive(); }} label="DET" color="#ffbb00" />
          <Knob value={p.volume} onChange={(v) => { sp('volume', v); updateVoicesLive(); }} label="VOL" color="#ffbb00" />
        </div>
      </div>
    </div>
  );
}