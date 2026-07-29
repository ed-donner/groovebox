import { useCallback, useRef } from 'react';

interface KnobProps {
  value: number; onChange: (value: number) => void;
  label: string; size?: number; color?: string;
}

export function Knob({ value, onChange, label, size = 44, color = '#00ddcc' }: KnobProps) {
  const drag = useRef(false);
  const sY = useRef(0);
  const sV = useRef(0);
  const oc = useRef(onChange);
  const vc = useRef(value);
  oc.current = onChange; vc.current = value;

  const down = useCallback((e: React.PointerEvent) => {
    e.preventDefault(); (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = true; sY.current = e.clientY; sV.current = vc.current;
  }, []);
  const move = useCallback((e: React.PointerEvent) => {
    if (!drag.current) return;
    oc.current(Math.max(0, Math.min(1, sV.current + (sY.current - e.clientY) / 120)));
  }, []);
  const up = useCallback(() => { drag.current = false; }, []);

  return (
    <div className="knob-wrap">
      <div className="knob-ring" style={{ width:size, height:size, touchAction:'none' }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up}>
        <div className="knob-dot" style={{ backgroundColor:color, transform:`rotate(${-135 + value * 270}deg)` }} />
      </div>
      <span className="knob-lbl">{label}</span>
    </div>
  );
}