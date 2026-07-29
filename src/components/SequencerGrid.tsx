import { useTransportStore } from '../store/transport';
import { useSequencerStore } from '../store/sequencer';
import type { UnitName } from '../store/sequencer';

interface SeqGridProps { unit: UnitName; }

export function SequencerGrid({ unit }: SeqGridProps) {
  const pat = useSequencerStore((s) => s.patterns[unit]);
  const toggle = useSequencerStore((s) => s.toggleStep);
  const cur = useTransportStore((s) => s.currentStep);

  return (
    <div className="seq-grid">
      {pat.map((on, i) => (
        <button key={i}
          className={`step ${on ? 'on' : ''} ${unit} ${i === cur ? 'cur' : ''}`}
          onClick={() => toggle(unit, i)}
          aria-label={`Step ${i + 1} ${on ? 'on' : 'off'}`}
        />
      ))}
    </div>
  );
}