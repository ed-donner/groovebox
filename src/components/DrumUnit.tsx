import { useCallback } from 'react';
import { useSequencerStore } from '../store/sequencer';
import { useVoicesStore } from '../store/voices';
import { useTransportStore } from '../store/transport';
import type { DrumSound } from '../store/sequencer';
import { setDrumMute, updateVoicesLive } from '../audio/engine';
import { Knob } from './Knob';

function DrumLane({ drum, color }: { drum: DrumSound; color: string }) {
  const lane = useSequencerStore((s) => s.drumLanes[drum]);
  const toggle = useSequencerStore((s) => s.toggleDrum);
  const cur = useTransportStore((s) => s.currentStep);

  const label = drum === 'kick' ? 'KICK' : drum === 'snare' ? 'SNR' : drum === 'hat' ? 'HAT' : 'CLP';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      <span style={{
        fontFamily: 'var(--font)', fontSize: 'clamp(7px,0.9vh,10px)', fontWeight: 600,
        color: color, minWidth: '26px', textAlign: 'right',
        letterSpacing: '0.05em', textTransform: 'uppercase',
      }}>{label}</span>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(16,1fr)', gap: 'clamp(1px,0.15vw,2px)', flex: 1 }}>
        {lane.map((on, i) => (
          <button key={i}
            className={`step ${on ? 'on drums' : ''} ${i === cur ? 'cur' : ''}`}
            style={{ minHeight: 'clamp(14px,2.5vh,22px)', aspectRatio: '1', borderRadius: '1px' }}
            onClick={() => toggle(drum, i)}
            aria-label={`${drum} step ${i + 1} ${on ? 'on' : 'off'}`}
          />
        ))}
      </div>
    </div>
  );
}

export function DrumUnit() {
  const muted = useSequencerStore((s) => s.mutes.drums);
  const setMute = useSequencerStore((s) => s.setMute);
  const p = useVoicesStore((s) => s.drums);
  const sp = useVoicesStore((s) => s.setDrumsParam);

  const mute = useCallback(() => {
    const n = !muted; setMute('drums', n); setDrumMute(n);
  }, [muted, setMute]);

  const k = (key: keyof typeof p, label: string) => (
    <Knob key={key} value={p[key] as number} onChange={(v) => { sp(key, v as never); updateVoicesLive(); }} label={label} color="#ff3355" size={56} />
  );

  return (
    <div className="unit">
      <div className="unit-head">
        <span className="unit-name drums">DRUMS</span>
        <button className={`mute-btn ${muted ? 'muted' : ''}`} onClick={mute}>M</button>
      </div>
      <div className="unit-body">
        <DrumLane drum="kick" color="#ff5577" />
        <DrumLane drum="snare" color="#ff8899" />
        <DrumLane drum="hat" color="#ff99aa" />
        <DrumLane drum="clap" color="#ffaabb" />
        <span className="voice-label">VOICE</span>
        <div className="controls-row">
          {k('kickLevel','KICK')}{k('snareLevel','SNR')}{k('hatLevel','HAT')}{k('clapLevel','CLAP')}
          {k('kickDecay','DCAY')}{k('snareDecay','S-DCY')}{k('hatDecay','H-DCY')}
        </div>
      </div>
    </div>
  );
}