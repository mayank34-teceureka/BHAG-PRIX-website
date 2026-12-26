import React from 'react';
import { Move, Compass } from 'lucide-react';
import { COORDINATES, VENUE_NAME } from '../../data/raceData';

export interface Ch02ArenaProps {
  hasWebGL?: boolean;
}

const ARENA_FACTS = [
  { value: '48', label: 'ROOF SAILS', detail: 'CANTILEVERED PETAL CANOPY' },
  { value: '4,000', label: 'RACERS', detail: '5K QUALIFIER HEAT CAPACITY' },
  { value: '5,000', label: 'STANDS', detail: 'BOWL SPECTATORS AT NIGHT' },
];

const CH02_STYLES = `
.bp-ch02 {
  position: relative;
  min-height: 120svh;
  justify-content: space-between;
  background: transparent;
  border-top: 1px solid #2A2625;
  overflow: hidden;
}
.bp-ch02-fallback {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background: #050505;
}
.bp-ch02-fallback img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.55;
}
.bp-ch02-fallback-scrim {
  position: absolute;
  inset: 0;
  background: rgba(5, 5, 5, 0.52);
}
.bp-ch02-top {
  position: relative;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
}
.bp-ch02-rail {
  max-width: 420px;
  border-left: 2px solid #E4573D;
  padding-left: 16px;
  background: rgba(5, 5, 5, 0.65);
  padding-top: 8px;
  padding-bottom: 8px;
  padding-right: 12px;
}
.bp-ch02-hint {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid #3A3533;
  background: rgba(5, 5, 5, 0.8);
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.14em;
  color: #E8E4E2;
  text-transform: uppercase;
}
.bp-ch02-facts {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1px;
  background: #2A2625;
  border: 1px solid #3A3533;
  margin-top: auto;
}
.bp-ch02-fact {
  background: rgba(5, 5, 5, 0.88);
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.bp-ch02-fact-val {
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 3vw, 2.5rem);
  color: #E8E4E2;
  font-variant-numeric: tabular-nums;
}
.bp-ch02-fact-label {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.14em;
  color: #E4573D;
}
.bp-ch02-fact-detail {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.12em;
  color: #9A9590;
}
@media (max-width: 767px) {
  .bp-ch02 {
    min-height: 100svh;
  }
  .bp-ch02-facts {
    grid-template-columns: 1fr;
  }
  .bp-ch02-fact {
    padding: 16px;
  }
}
`;

export const Ch02Arena: React.FC<Ch02ArenaProps> = ({ hasWebGL = true }) => {
  return (
    <section id="arena" className="chapter bp-ch02" aria-label="The Arena — JLN Stadium">
      <style>{CH02_STYLES}</style>

      {!hasWebGL && (
        <div className="bp-ch02-fallback">
          <img
            src="/assets/images/jln-poster.jpg"
            alt="Jawaharlal Nehru Stadium coral crosshatch view"
            loading="lazy"
          />
          <div className="bp-ch02-fallback-scrim" />
        </div>
      )}

      <div className="chapter-inner bp-ch02-top">
        <div className="bp-ch02-rail">
          <div className="mono" style={{ fontSize: 11, color: '#E4573D' }}>
            02 / THE ARENA
          </div>
          <h2 className="display" style={{ fontSize: 'clamp(1.6rem, 3.8vw, 3.2rem)', color: '#E8E4E2', marginTop: 8 }}>
            {VENUE_NAME}
          </h2>
          <div className="mono" style={{ fontSize: 11, color: '#9A9590', marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Compass size={13} strokeWidth={1.5} color="#E4573D" />
            <span>{COORDINATES}</span>
          </div>
        </div>

        <div className="bp-ch02-hint">
          <Move size={13} strokeWidth={1.5} color="#E4573D" />
          <span>DRAG TO EXPLORE · MOVE TO FLOW</span>
        </div>
      </div>

      {/* Central viewport stays wide open so the 3D dot-matrix JLN Stadium shines */}
      <div style={{ flex: 1, minHeight: 240 }} aria-hidden="true" />

      <div className="chapter-inner bp-ch02-facts">
        {ARENA_FACTS.map((fact) => (
          <div key={fact.label} className="bp-ch02-fact">
            <div className="bp-ch02-fact-val">{fact.value}</div>
            <div className="bp-ch02-fact-label">{fact.label}</div>
            <div className="bp-ch02-fact-detail">{fact.detail}</div>
          </div>
        ))}
      </div>
    </section>
  );
};
