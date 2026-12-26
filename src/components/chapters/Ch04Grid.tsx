import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import type { GenderGrid, GridClaim } from '../../data/mockGridData';
import { SegmentedToggle } from '../ui/SegmentedToggle';
import { GridPlate } from '../ui/GridPlate';
import { StartingLights } from '../ui/StartingLights';

export interface Ch04GridProps {
  gender: GenderGrid;
  onGenderChange: (g: GenderGrid) => void;
  claims: Record<GenderGrid, Record<number, GridClaim>>;
  selectedPosition: number | null;
  focusingPosition?: number | null;
  onSelectPosition: (pos: number) => void;
  userClaim?: GridClaim | null;
}

const GRID_POSITIONS_DESC: number[] = Array.from({ length: 100 }, (_, i) => 100 - i);
const TOWER_POSITIONS: number[] = Array.from({ length: 10 }, (_, i) => i + 1);

const CH04_STYLES = `
.bp-ch04 {
  position: relative;
  min-height: 120svh;
  background: #050505;
  border-top: 1px solid #2A2625;
  overflow-x: clip;
}
.bp-ch04-topbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 20px;
  margin-bottom: 24px;
}
.bp-ch04-tallies {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.14em;
  color: #C4BEB8;
}
.bp-ch04-layout {
  display: grid;
  grid-template-columns: 1fr 276px;
  gap: 24px;
  align-items: start;
}
.bp-ch04-tunnel-wrap {
  position: relative;
  border: 1px solid #2A2625;
  background: #050505;
  padding: 20px 28px;
  perspective: 1400px;
  overflow: hidden;
}
.bp-ch04-tunnel-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #2A2625;
  padding-bottom: 12px;
  margin-bottom: 16px;
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.14em;
  color: #C4BEB8;
}
.bp-ch04-matrix {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  transform: rotateX(1.6deg) scale(0.96);
  transform-origin: top center;
}
.bp-ch04-plate-slot {
  position: relative;
  transition: transform 280ms cubic-bezier(0.16, 1, 0.3, 1), opacity 240ms ease;
  will-change: transform, opacity;
}
.bp-ch04-plate-slot[data-dim="true"] {
  opacity: 0.2;
  transform: scale(0.96);
}
.bp-ch04-plate-slot[data-focusing="true"] {
  z-index: 20;
  opacity: 1 !important;
  animation: bp-plate-click-move 380ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
.bp-ch04-plate-slot[data-focusing="true"]::after {
  content: '';
  position: absolute;
  inset: -4px;
  border: 2px solid #E4573D;
  pointer-events: none;
  animation: bp-plate-shock 420ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
@keyframes bp-plate-click-move {
  0% { transform: scale(1) translateY(0); }
  26% { transform: scale(0.91) translateY(2px); }
  68% { transform: scale(1.13) translateY(-10px); }
  100% { transform: scale(1.08) translateY(-6px); }
}
@keyframes bp-plate-shock {
  0% { transform: scale(0.96); opacity: 0.95; }
  100% { transform: scale(1.42); opacity: 0; }
}
.bp-ch04-tower {
  position: sticky;
  top: 104px;
  border: 1px solid #3A3533;
  border-top: 2px solid #E4573D;
  background: #0b0b0b;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.bp-ch04-tower-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #2A2625;
  padding-bottom: 8px;
}
.bp-ch04-tower-row {
  display: grid;
  grid-template-columns: 36px 1fr auto;
  gap: 8px;
  align-items: center;
  width: 100%;
  min-height: 34px;
  padding: 4px 6px;
  border-bottom: 1px solid #1d1a19;
  text-align: left;
  background: transparent;
  cursor: pointer;
}
.bp-ch04-tower-row:hover {
  background: #170d0b;
}
.bp-ch04-tower-row[data-user="true"] {
  background: #E4573D;
  color: #050505;
  border-bottom-color: #E4573D;
}
.bp-ch04-tower-pos {
  font-family: var(--font-mono);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: #E4573D;
}
.bp-ch04-tower-row[data-user="true"] .bp-ch04-tower-pos {
  color: #050505;
  font-weight: 600;
}
.bp-ch04-tower-name {
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.08em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #E8E4E2;
}
.bp-ch04-tower-row[data-user="true"] .bp-ch04-tower-name {
  color: #050505;
  font-weight: 600;
}
.bp-ch04-tower-row[data-open="true"] .bp-ch04-tower-name {
  color: #A8A29C;
}
.bp-ch04-tower-time {
  font-family: var(--font-mono);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: #C4BEB8;
}
.bp-ch04-tower-row[data-user="true"] .bp-ch04-tower-time {
  color: #050505;
}
.bp-ch04-mobile-strip {
  display: none;
}
@media (max-width: 1023px) {
  .bp-ch04-layout {
    grid-template-columns: 1fr;
  }
  .bp-ch04-tower {
    display: none;
  }
  .bp-ch04-mobile-strip {
    position: sticky;
    top: 104px;
    z-index: 25;
    display: flex;
    align-items: center;
    gap: 8px;
    overflow-x: auto;
    padding: 8px;
    margin-bottom: 12px;
    border: 1px solid #3A3533;
    border-top: 2px solid #E4573D;
    background: rgba(5, 5, 5, 0.96);
  }
  .bp-ch04-strip-chip {
    flex-shrink: 0;
    min-height: 44px;
    padding: 0 12px;
    border: 1px solid #2A2625;
    background: #0b0b0b;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-family: var(--font-mono);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: #E8E4E2;
    cursor: pointer;
  }
  .bp-ch04-strip-chip[data-user="true"] {
    background: #E4573D;
    border-color: #E4573D;
    color: #050505;
    font-weight: 600;
  }
  .bp-ch04-matrix {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
    transform: none;
  }
}
.bp-ch04-controls-col {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
}
@media (max-width: 767px) {
  .bp-ch04-controls-col {
    width: 100%;
    align-items: stretch;
  }
}
@media (max-width: 560px) {
  .bp-ch04-tunnel-wrap {
    padding: 12px;
  }
  .bp-ch04-matrix {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .bp-ch04-matrix {
    transform: none;
  }
}
`;

export const Ch04Grid: React.FC<Ch04GridProps> = ({
  gender,
  onGenderChange,
  claims,
  selectedPosition,
  focusingPosition = null,
  onSelectPosition,
  userClaim,
}) => {
  const activeClaims = claims[gender];
  const [lightsOut, setLightsOut] = useState(false);
  const matrixRef = useRef<HTMLDivElement>(null);

  const stats = useMemo(() => {
    const claimed = Object.keys(activeClaims).length;
    return { claimed, open: 100 - claimed };
  }, [activeClaims]);

  const activeUserSlot =
    userClaim && userClaim.gender === gender
      ? userClaim
      : Object.values(activeClaims).find((c) => c.isUser) ?? null;

  const handleLightsOutChange = useCallback((isOut: boolean) => {
    setLightsOut(isOut);
  }, []);

  // Animate grid slots in right after the five red lights go out (reversible on scroll back up)
  useEffect(() => {
    const matrix = matrixRef.current;
    if (!matrix) return;
    const slots = Array.from(matrix.querySelectorAll<HTMLElement>('.bp-ch04-plate-slot'));
    if (slots.length === 0) return;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      gsap.set(slots, { opacity: 1, y: 0, scale: 1 });
      return;
    }

    if (lightsOut) {
      gsap.fromTo(
        slots,
        { opacity: 0, y: 20, scale: 0.94 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.42,
          stagger: { amount: 0.52, from: 'end' },
          ease: 'power3.out',
          overwrite: 'auto',
          clearProps: 'transform',
        }
      );
    } else {
      gsap.to(slots, {
        opacity: 0.14,
        y: 16,
        scale: 0.96,
        duration: 0.28,
        ease: 'power2.in',
        overwrite: 'auto',
      });
    }
  }, [lightsOut, gender]);

  return (
    <section id="grid" className="chapter bp-ch04" aria-label="The Starting Grid — P100 to P1">
      <style>{CH04_STYLES}</style>
      <div className="chapter-inner">
        <div className="bp-ch04-topbar">
          <div>
            <div className="mono" style={{ fontSize: 12, color: '#C4BEB8' }}>
              04 / THE GRID
            </div>
            <h2 className="display" style={{ fontSize: 'clamp(1.8rem, 4.4vw, 3.8rem)', color: '#E8E4E2', marginTop: 8 }}>
              CLAIM <span style={{ color: '#E4573D' }}>P100</span> → <span style={{ color: '#E4573D' }}>P1</span>
            </h2>
          </div>

          <div className="bp-ch04-controls-col">
            <SegmentedToggle<GenderGrid>
              options={[
                { value: 'men', label: "MEN'S GRID" },
                { value: 'women', label: "WOMEN'S GRID" },
              ]}
              value={gender}
              onChange={onGenderChange}
            />
            <div className="bp-ch04-tallies">
              <span>CLAIMED: <strong style={{ color: '#E8E4E2' }}>{stats.claimed}</strong></span>
              <span style={{ color: '#3A3533' }}>|</span>
              <span>OPEN: <strong style={{ color: '#E4573D' }}>{stats.open}</strong></span>
              {activeUserSlot && (
                <>
                  <span style={{ color: '#3A3533' }}>|</span>
                  <span style={{ color: '#E4573D' }}>
                    YOUR SLOT: P{String(activeUserSlot.position).padStart(2, '0')}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mobile sticky top strip for P1–P10 + user's locked slot */}
        <div className="bp-ch04-mobile-strip" aria-label="Top 10 position tower">
          {activeUserSlot && activeUserSlot.position > 10 && (
            <button
              type="button"
              className="bp-ch04-strip-chip"
              data-user="true"
              onClick={() => onSelectPosition(activeUserSlot.position)}
            >
              <span>YOU P{String(activeUserSlot.position).padStart(2, '0')}</span>
            </button>
          )}
          {TOWER_POSITIONS.map((pos) => {
            const c = activeClaims[pos];
            const isUser = Boolean(c?.isUser || (activeUserSlot?.position === pos));
            return (
              <button
                key={pos}
                type="button"
                className="bp-ch04-strip-chip"
                data-user={isUser ? 'true' : 'false'}
                onClick={() => onSelectPosition(pos)}
              >
                <span style={{ color: isUser ? '#050505' : '#E4573D' }}>
                  P{String(pos).padStart(2, '0')}
                </span>
                <span>{c ? c.fiveKTime : 'OPEN'}</span>
              </button>
            );
          })}
        </div>

        {/* Five red lights gantry right before the grid: on 1→5 with scroll, all off, then slots animate in */}
        <StartingLights onLightsOutChange={handleLightsOutChange} />

        <div className="bp-ch04-layout">
          {/* Perspective Starting Grid P100 -> P1 */}
          <div className="bp-ch04-tunnel-wrap">
            <div className="bp-ch04-tunnel-label">
              <span>BACK ROW · P100</span>
              <span style={{ color: '#E8E4E2' }}>TAP ANY SLOT TO CLAIM OR CHALLENGE</span>
              <span>POLE · P01</span>
            </div>

            <div ref={matrixRef} className="bp-ch04-matrix" data-lights-out={lightsOut ? 'true' : 'false'}>
              {GRID_POSITIONS_DESC.map((pos) => {
                const claim = activeClaims[pos];
                const isUser = Boolean(claim?.isUser || activeUserSlot?.position === pos);
                const isFocusing = focusingPosition === pos;
                const isDim = focusingPosition !== null && focusingPosition !== pos;
                const state = isUser
                  ? 'YOURS'
                  : isFocusing || selectedPosition === pos
                    ? 'SELECTED'
                    : claim
                      ? 'TAKEN'
                      : 'OPEN';
                return (
                  <div
                    key={`${gender}-${pos}`}
                    className="bp-ch04-plate-slot"
                    data-focusing={isFocusing ? 'true' : 'false'}
                    data-dim={isDim ? 'true' : 'false'}
                  >
                    <GridPlate
                      position={pos}
                      state={state}
                      runnerName={claim?.name}
                      runnerHandle={claim?.handle}
                      fiveKTime={claim?.fiveKTime}
                      onSelect={onSelectPosition}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Desktop F1 Broadcast Position Tower (P1–P10 + pinned user slot) */}
          <aside className="bp-ch04-tower" aria-label="Live Position Tower">
            <div className="bp-ch04-tower-head">
              <span className="mono" style={{ fontSize: 12, color: '#E8E4E2' }}>
                TIMING TOWER
              </span>
              <span className="mono" style={{ fontSize: 12, color: '#E4573D' }}>
                {gender === 'men' ? 'MEN' : 'WOMEN'}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {TOWER_POSITIONS.map((pos) => {
                const c = activeClaims[pos];
                const isUser = Boolean(c?.isUser || activeUserSlot?.position === pos);
                return (
                  <button
                    key={pos}
                    type="button"
                    className="bp-ch04-tower-row"
                    data-user={isUser ? 'true' : 'false'}
                    data-open={!c ? 'true' : 'false'}
                    onClick={() => onSelectPosition(pos)}
                  >
                    <span className="bp-ch04-tower-pos">P{String(pos).padStart(2, '0')}</span>
                    <span className="bp-ch04-tower-name">
                      {c ? (isUser ? `YOU · ${c.name.toUpperCase()}` : c.name.toUpperCase()) : 'OPEN SLOT'}
                    </span>
                    <span className="bp-ch04-tower-time">{c ? c.fiveKTime : '--:--'}</span>
                  </button>
                );
              })}
            </div>

            {activeUserSlot && activeUserSlot.position > 10 && (
              <div style={{ borderTop: '1px solid #E4573D', paddingTop: 8 }}>
                <div className="mono" style={{ fontSize: 12, color: '#C4BEB8', marginBottom: 4 }}>
                  YOUR LOCKED SLOT
                </div>
                <button
                  type="button"
                  className="bp-ch04-tower-row"
                  data-user="true"
                  onClick={() => onSelectPosition(activeUserSlot.position)}
                >
                  <span className="bp-ch04-tower-pos">
                    P{String(activeUserSlot.position).padStart(2, '0')}
                  </span>
                  <span className="bp-ch04-tower-name">
                    {activeUserSlot.name.toUpperCase()}
                  </span>
                  <span className="bp-ch04-tower-time">{activeUserSlot.fiveKTime}</span>
                </button>
              </div>
            )}

            <div className="mono" style={{ fontSize: 12, color: '#C4BEB8', paddingTop: 4 }}>
              PROVISIONAL GRID · VERIFIED ON RACE NIGHT
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};
