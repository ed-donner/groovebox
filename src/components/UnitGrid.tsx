import { DrumUnit } from './DrumUnit';
import { BassUnit } from './BassUnit';
import { PadsUnit } from './PadsUnit';
import { LeadUnit } from './LeadUnit';

export function UnitGrid() {
  return (
    <div className="unit-grid">
      <DrumUnit />
      <BassUnit />
      <PadsUnit />
      <LeadUnit />
    </div>
  );
}