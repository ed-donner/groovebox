import { useCallback } from 'react';
import { useSequencerStore } from '../store/sequencer';
import { useVoicesStore } from '../store/voices';
import { setLeadMute, updateVoicesLive } from '../audio/engine';
import { SequencerGrid } from './SequencerGrid';
import { Knob } from './Knob';

export function LeadUnit() {
  const muted = useSequencerStore((s) => s.mutes.lead);
  const setMute = useSequencerStore((s) => s.setMute);
  const p = useVoicesStore((s) => s.lead);
  const sp = useVoicesStore((s) => s.setLeadParam);

  const mute = useCallback(() => {
    const n = !muted; setMute('lead', n); setLeadMute(n);
  }, [muted, setMute]);

  return (
    <div className="unit">
      <div className="unit-head">
        <span className="unit-name lead">LEAD</span>
        <button className={`mute-btn ${muted ? 'muted' : ''}`} onClick={mute}>M</button>
      </div>
      <div className="unit-body">
        <SequencerGrid unit="lead" />
        <span className="voice-label">VOICE</span>
        <div className="controls-row">
          <Knob value={p.cutoff/8000} onChange={(v) => { sp('cutoff', v*8000); updateVoicesLive(); }} label="FREQ" color="#9b6dff" />
          <Knob value={p.resonance/30} onChange={(v) => { sp('resonance', v*30); updateVoicesLive(); }} label="RES" color="#9b6dff" />
          <Knob value={p.envMod} onChange={(v) => { sp('envMod', v); updateVoicesLive(); }} label="ENV" color="#9b6dff" />
          <Knob value={p.portamento} onChange={(v) => { sp('portamento', v); updateVoicesLive(); }} label="GLIDE" color="#9b6dff" />
          <Knob value={p.distortion} onChange={(v) => { sp('distortion', v); updateVoicesLive(); }} label="DIST" color="#9b6dff" />
          <Knob value={p.decay} onChange={(v) => { sp('decay', v); updateVoicesLive(); }} label="DCAY" color="#9b6dff" />
          <Knob value={p.volume} onChange={(v) => { sp('volume', v); updateVoicesLive(); }} label="VOL" color="#9b6dff" />
        </div>
      </div>
    </div>
  );
}