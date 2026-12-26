import React from 'react';
import { soundEngine } from '../../lib/soundEngine';

export type GridPlateState = 'OPEN' | 'TAKEN' | 'YOURS' | 'SELECTED';

export interface GridPlateProps {
  /** Starting grid position from 1 to 100 */
  position: number;
  state: GridPlateState;
  runnerName?: string;
  runnerHandle?: string;
  /** Optional 5K qualifier time e.g. "18:42" */
  fiveKTime?: string;
  /** Triggers a single subtle border pulse on OPEN plates */
  pulseOnce?: boolean;
  onSelect?: (position: number) => void;
  className?: string;
  style?: React.CSSProperties;
}

const STYLE_ID = 'bhag-grid-plate-styles';

const COMPONENT_CSS = `
.bhag-grid-plate {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-start;
  width: 100%;
  min-width: 56px;
  min-height: 56px;
  padding: 8px;
  border-radius: 0;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color 140ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 140ms cubic-bezier(0.22, 1, 0.36, 1),
    color 140ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 100ms cubic-bezier(0.22, 1, 0.36, 1);
}

.bhag-grid-plate:active {
  transform: scale(0.97);
}

.bhag-grid-plate:focus-visible {
  outline: 2px solid #E8E4E2;
  outline-offset: -2px;
  z-index: 2;
}

/* OPEN state */
.bhag-grid-plate[data-state='OPEN'] {
  background: #0b0b0b;
  border: 1px solid #333333;
  color: #E8E4E2;
}

.bhag-grid-plate[data-state='OPEN']:hover {
  border-color: #E4573D;
  background: #0e0a09;
}

.bhag-grid-plate[data-state='OPEN'][data-pulse='true'] {
  animation: bhag-pulse-once 520ms cubic-bezier(0.22, 1, 0.36, 1) 1;
}

/* TAKEN state — dimmed but clickable to challenge or inspect adjacent */
.bhag-grid-plate[data-state='TAKEN'] {
  background: #0a0a0a;
  border: 1px solid #2a2625;
  color: #C4BEB8;
}

.bhag-grid-plate[data-state='TAKEN']:hover {
  border-color: #7A2216;
  color: #E8E4E2;
}

/* YOURS state — solid coral locked slot */
.bhag-grid-plate[data-state='YOURS'] {
  background: #E4573D;
  border: 1px solid #E4573D;
  color: #050505;
}

.bhag-grid-plate[data-state='YOURS']:hover {
  background: #F07159;
  border-color: #F07159;
}

/* SELECTED state — coral outer border + crisp inner hairline frame */
.bhag-grid-plate[data-state='SELECTED'] {
  background: #0e0a09;
  border: 1px solid #E4573D;
  color: #E8E4E2;
}

.bhag-grid-plate[data-state='SELECTED']::after {
  content: '';
  position: absolute;
  inset: 3px;
  border: 1px solid #E4573D;
  pointer-events: none;
}

.bhag-grid-plate__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  gap: 4px;
}

.bhag-grid-plate__pos {
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.1em;
}

.bhag-grid-plate__badge {
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  padding: 2px 4px;
  background: #050505;
  color: #E4573D;
}

.bhag-grid-plate__time {
  font-size: 12px;
  line-height: 1;
  letter-spacing: 0.08em;
  color: #C4BEB8;
  opacity: 0.85;
}

.bhag-grid-plate[data-state='YOURS'] .bhag-grid-plate__time {
  color: #050505;
  opacity: 0.9;
}

.bhag-grid-plate__bottom {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 6px;
}

.bhag-grid-plate__status {
  font-size: 12px;
  line-height: 1.1;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #C4BEB8;
}

.bhag-grid-plate[data-state='SELECTED'] .bhag-grid-plate__status {
  color: #E4573D;
}

.bhag-grid-plate__name {
  width: 100%;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.15;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bhag-grid-plate__handle {
  width: 100%;
  font-size: 12px;
  line-height: 1.1;
  letter-spacing: 0.04em;
  text-transform: lowercase;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 0.72;
}
`;

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = COMPONENT_CSS;
  document.head.appendChild(el);
}

export function formatGridPosition(position: number): string {
  return `P${String(position).padStart(2, '0')}`;
}

export const GridPlate: React.FC<GridPlateProps> = ({
  position,
  state,
  runnerName,
  runnerHandle,
  fiveKTime,
  pulseOnce = false,
  onSelect,
  className = '',
  style,
}) => {
  injectStyles();

  const label = formatGridPosition(position);

  const handleClick = () => {
    soundEngine.playTick(state === 'TAKEN' ? 380 : state === 'YOURS' ? 740 : 620, 0.03);
    onSelect?.(position);
  };

  const ariaLabel = (() => {
    if (state === 'YOURS') return `${label}, locked by you${runnerName ? `, ${runnerName}` : ''}`;
    if (state === 'SELECTED') return `${label}, selected starting slot`;
    if (state === 'TAKEN') {
      const who = runnerName || runnerHandle || 'another runner';
      return `${label}, taken by ${who}. Select to challenge or choose adjacent slot`;
    }
    return `${label}, open starting slot`;
  })();

  return (
    <button
      type="button"
      data-state={state}
      data-pulse={pulseOnce ? 'true' : undefined}
      aria-label={ariaLabel}
      aria-pressed={state === 'SELECTED' || state === 'YOURS'}
      className={`bhag-grid-plate ${className}`.trim()}
      style={style}
      onClick={handleClick}
    >
      <span className="bhag-grid-plate__top">
        <span className="bhag-grid-plate__pos">{label}</span>
        {state === 'YOURS' && <span className="bhag-grid-plate__badge">LOCKED</span>}
        {state === 'TAKEN' && fiveKTime && (
          <span className="bhag-grid-plate__time">{fiveKTime}</span>
        )}
      </span>

      <span className="bhag-grid-plate__bottom">
        {state === 'OPEN' && <span className="bhag-grid-plate__status">OPEN</span>}
        {state === 'SELECTED' && <span className="bhag-grid-plate__status">SELECTED</span>}
        {state === 'TAKEN' && (
          <>
            <span className="bhag-grid-plate__name">{runnerName || 'TAKEN'}</span>
            {runnerHandle && (
              <span className="bhag-grid-plate__handle">
                {runnerHandle.startsWith('@') ? runnerHandle : `@${runnerHandle}`}
              </span>
            )}
          </>
        )}
        {state === 'YOURS' && (
          <>
            <span className="bhag-grid-plate__name">{runnerName || 'YOUR SLOT'}</span>
            {runnerHandle && (
              <span className="bhag-grid-plate__handle">
                {runnerHandle.startsWith('@') ? runnerHandle : `@${runnerHandle}`}
              </span>
            )}
          </>
        )}
      </span>
    </button>
  );
};

export default GridPlate;
