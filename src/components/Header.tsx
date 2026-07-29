import { useTransportStore } from '../store/transport';
import { usePatchesStore } from '../store/patches';

export function Header() {
  const patches = usePatchesStore((s) => s.patches);
  const activeIndex = usePatchesStore((s) => s.activePatchIndex);
  const loadPatch = usePatchesStore((s) => s.loadPatch);
  const tempo = useTransportStore((s) => s.tempo);

  return (
    <div className="header">
      <span className="header-brand">GROOVEBOX</span>
      <div className="patch-tabs">
        {patches.map((patch, i) => (
          <button
            key={patch.name}
            className={`patch-tab ${i === activeIndex ? 'active' : ''}`}
            onClick={() => loadPatch(i)}
          >
            {patch.name}
          </button>
        ))}
      </div>
      <div className="tempo-display">
        <span className="tempo-label">BPM</span>
        <span className="tempo-value">{tempo}</span>
      </div>
    </div>
  );
}