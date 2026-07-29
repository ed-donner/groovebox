import { useCallback } from 'react';
import { useSequencerStore } from '../store/sequencer';
import { useVoicesStore } from '../store/voices';
import { setDrumMute, updateVoicesLive } from '../audio/engine';
import { SequencerGrid } from './SequencerGrid';
import { Knob } from './Knob';

export function DrumUnit() {
  const muted = useSequencerStore((s) => s.mutes.drums);
  const setMute = useSequencerStore((s) => s.setMute);
  const p = useVoicesStore((s) => s.drums);
  const sp = useVoicesStore((s) => s.setDrumsParam);

  const mute = useCallback(() => {
    const n = !muted; setMute('drums', n); setDrumMute(n);
  }, [muted, setMute]);

  const k = (key: keyof typeof p, label: string) => (
    <Knob key={key} value={p[key] as number} onChange={(v) => { sp(key, v as never); updateVoicesLive(); }} label={label} color="#ff3355" />
  );

  return (
    <div className="unit">
      <div className="unit-head">
        <span className="unit-name drums">DRUMS</span>
        <button className={`mute-btn ${muted ? 'muted' : ''}`} onClick={mute}>M</button>
      </div>
      <div className="unit-body">
        <SequencerGrid unit="drums" />
        <span className="voice-label">VOICE</span>
        <div className="controls-row">
          {k('kickLevel','KICK')}{k('snareLevel','SNR')}{k('hatLevel','HAT')}{k('clapLevel','CLAP')}
          {k('kickDecay','DCAY')}{k('snareDecay','S-DCY')}{k('hatDecay','H-DCY')}
        </div>
      </div>
    </div>
  );
}