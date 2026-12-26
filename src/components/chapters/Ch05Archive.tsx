import React, { useMemo, useState } from 'react';
import { computeClubStandings, type GenderGrid, type GridClaim } from '../../data/mockGridData';
import { SegmentedToggle } from '../ui/SegmentedToggle';
import { Helmet3DViewer } from './Helmet3DViewer';

export interface Ch05ArchiveProps {
  gender: GenderGrid;
  onGenderChange: (g: GenderGrid) => void;
  claims: Record<GenderGrid, Record<number, GridClaim>>;
  onSelectPosition?: (pos: number) => void;
}

type ArchiveFilter = 'all' | 'claimed' | 'open';

const ALL_SLOTS = Array.from({ length: 100 }, (_, i) => i + 1);

const CH05_STYLES = `
.bp-ch05 {
  position: relative;
  min-height: 110svh;
  background: #050505;
  border-top: 1px solid #2A2625;
  overflow-x: clip;
}
.bp-ch05-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 20px;
  margin-bottom: 28px;
}
.bp-ch05-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}
.bp-ch05-body {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 28px;
  align-items: start;
}
.bp-ch05-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
}
.bp-ch05-card {
  position: relative;
  aspect-ratio: 3 / 4;
  border: 1px solid #2A2625;
  background: #0b0b0b;
  overflow: hidden;
  padding: 0;
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.bp-ch05-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: #E4573D;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
  z-index: 4;
}
.bp-ch05-card:hover::before,
.bp-ch05-card[data-expanded="true"]::before,
.bp-ch05-card[data-user="true"]::before {
  transform: scaleX(1);
}
.bp-ch05-card[data-claimed="true"] {
  border-color: #3A3533;
}
.bp-ch05-card[data-user="true"] {
  border-color: #E4573D;
}
.bp-ch05-card-face {
  position: absolute;
  inset: 0;
  padding: 12px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: opacity 220ms cubic-bezier(0.22, 1, 0.36, 1);
}
.bp-ch05-card-hover {
  position: absolute;
  inset: 0;
  background: #050505;
  opacity: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  transition: opacity 220ms cubic-bezier(0.22, 1, 0.36, 1);
  z-index: 3;
}
.bp-ch05-card-hover img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.72;
}
.bp-ch05-card-hover-meta {
  position: relative;
  z-index: 2;
  background: rgba(5, 5, 5, 0.88);
  border-top: 1px solid #E4573D;
  padding: 8px 10px;
}
.bp-ch05-card[data-claimed="true"]:hover .bp-ch05-card-hover,
.bp-ch05-card[data-claimed="true"][data-expanded="true"] .bp-ch05-card-hover {
  opacity: 1;
}
.bp-ch05-sidebar {
  display: flex;
  flex-direction: column;
  gap: 20px;
  position: sticky;
  top: 92px;
}
.bp-ch05-panel {
  border: 1px solid #3A3533;
  border-top: 2px solid #E4573D;
  background: #0b0b0b;
  padding: 18px;
}
.bp-ch05-club-row {
  padding: 12px 0;
  border-bottom: 1px solid #2A2625;
}
.bp-ch05-club-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}
.bp-ch05-bar-track {
  width: 100%;
  height: 6px;
  background: #171413;
  margin-top: 8px;
  overflow: hidden;
}
.bp-ch05-bar-fill {
  height: 100%;
  background: #E4573D;
  transform-origin: left;
  transition: transform 480ms cubic-bezier(0.22, 1, 0.36, 1);
}
.bp-ch05-helmet {
  position: relative;
  aspect-ratio: 1 / 1;
  border-bottom: 1px solid #3A3533;
  overflow: hidden;
  background: #050505;
}
.bp-ch05-helmet img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
@media (max-width: 1200px) {
  .bp-ch05-body {
    grid-template-columns: 1fr;
  }
  .bp-ch05-sidebar {
    position: relative;
    top: 0;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
}
@media (max-width: 767px) {
  .bp-ch05-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .bp-ch05-sidebar {
    grid-template-columns: 1fr;
  }
}
`;

export const Ch05Archive: React.FC<Ch05ArchiveProps> = ({
  gender,
  onGenderChange,
  claims,
  onSelectPosition,
}) => {
  const [filter, setFilter] = useState<ArchiveFilter>('all');
  const [expandedSlot, setExpandedSlot] = useState<number | null>(null);

  const activeClaims = claims[gender];

  const visibleSlots = useMemo(() => {
    return ALL_SLOTS.filter((pos) => {
      const isClaimed = Boolean(activeClaims[pos]);
      if (filter === 'claimed') return isClaimed;
      if (filter === 'open') return !isClaimed;
      return true;
    });
  }, [activeClaims, filter]);

  const standings = useMemo(() => computeClubStandings(claims), [claims]);
  const maxClaims = standings[0]?.claims ?? 1;

  return (
    <section id="archive" className="chapter bp-ch05" aria-label="Grid Archive and Run Club Leaderboard">
      <style>{CH05_STYLES}</style>
      <div className="chapter-inner">
        <div className="bp-ch05-header">
          <div>
            <div className="mono" style={{ fontSize: 11, color: '#E4573D' }}>
              05 / GRID ARCHIVE
            </div>
            <h2 className="display" style={{ fontSize: 'clamp(1.8rem, 4.2vw, 3.6rem)', color: '#E8E4E2', marginTop: 8 }}>
              HELMET <span style={{ color: '#E4573D' }}>WALL</span>
            </h2>
          </div>

          <div className="bp-ch05-controls">
            <SegmentedToggle<GenderGrid>
              options={[
                { value: 'men', label: 'MEN' },
                { value: 'women', label: 'WOMEN' },
              ]}
              value={gender}
              onChange={onGenderChange}
            />
            <SegmentedToggle<ArchiveFilter>
              options={[
                { value: 'all', label: 'ALL' },
                { value: 'claimed', label: 'CLAIMED' },
                { value: 'open', label: 'OPEN' },
              ]}
              value={filter}
              onChange={setFilter}
            />
          </div>
        </div>

        <div className="bp-ch05-body">
          {/* P1–P100 Helmet Archive Grid */}
          <div>
            <div className="mono" style={{ fontSize: 10, color: '#9A9590', marginBottom: 12 }}>
              SHOWING {visibleSlots.length} OF 100 · HOVER OR TAP CLAIMED CARDS FOR TELEMETRY
            </div>
            <div className="bp-ch05-grid">
              {visibleSlots.map((pos) => {
                const claim = activeClaims[pos];
                const isExpanded = expandedSlot === pos;
                const posLabel = `P${String(pos).padStart(2, '0')}`;
                return (
                  <button
                    key={`${gender}-${pos}`}
                    type="button"
                    className="bp-ch05-card"
                    data-claimed={claim ? 'true' : 'false'}
                    data-user={claim?.isUser ? 'true' : 'false'}
                    data-expanded={isExpanded ? 'true' : 'false'}
                    onClick={() => {
                      if (claim && !isExpanded && window.innerWidth < 768) {
                        setExpandedSlot(pos);
                        return;
                      }
                      onSelectPosition?.(pos);
                    }}
                    aria-label={`${posLabel} ${claim ? `${claim.name} ${claim.fiveKTime}` : 'Open slot'}`}
                  >
                    <div className="bp-ch05-card-face">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span
                          className="mono"
                          style={{
                            fontSize: 12,
                            color: claim ? '#E4573D' : '#9A9590',
                            fontWeight: claim ? 600 : 400,
                          }}
                        >
                          {posLabel}
                        </span>
                        <span
                          className="mono"
                          style={{ fontSize: 9, color: claim ? '#E8E4E2' : '#524d4a' }}
                        >
                          {claim ? (claim.isUser ? 'YOU' : 'LOCKED') : 'OPEN'}
                        </span>
                      </div>

                      {claim ? (
                        <>
                          <div
                            style={{
                              flex: 1,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              opacity: 0.26,
                              pointerEvents: 'none',
                              overflow: 'hidden',
                            }}
                          >
                            <img
                              src="/assets/brand/logo-pixel.png"
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              style={{ width: '56%', maxWidth: 68, height: 'auto', objectFit: 'contain' }}
                            />
                          </div>
                          <div>
                            <div
                              className="display"
                              style={{
                                fontSize: 12,
                                color: '#E8E4E2',
                                lineHeight: 1.2,
                                marginBottom: 4,
                                wordBreak: 'break-word',
                              }}
                            >
                              {claim.name}
                            </div>
                            <div className="mono" style={{ fontSize: 9, color: '#9A9590' }}>
                              {claim.fiveKTime}
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="mono" style={{ fontSize: 9, color: '#3A3533' }}>
                          UNCLAIMED
                        </div>
                      )}
                    </div>

                    {claim && (
                      <div className="bp-ch05-card-hover">
                        <img
                          src={claim.photoUrl || '/assets/images/helmet-coral.jpg'}
                          alt={claim.name}
                          loading="lazy"
                        />
                        <div className="bp-ch05-card-hover-meta">
                          <div className="mono" style={{ fontSize: 9, color: '#E4573D' }}>
                            {claim.club}
                          </div>
                          <div
                            className="mono"
                            style={{
                              fontSize: 11,
                              color: '#E8E4E2',
                              marginTop: 2,
                              display: 'flex',
                              justifyContent: 'space-between',
                            }}
                          >
                            <span>{posLabel}</span>
                            <span>{claim.fiveKTime}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Sidebar: Run Club Leaderboard + Coral Racing Helmet Showcase */}
          <aside className="bp-ch05-sidebar">
            <div className="bp-ch05-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span className="mono" style={{ fontSize: 11, color: '#E8E4E2' }}>
                  CLUB STANDINGS
                </span>
                <span className="mono" style={{ fontSize: 9, color: '#E4573D' }}>
                  LIVE CLAIMS
                </span>
              </div>

              <div>
                {standings.map((row, idx) => {
                  const ratio = Math.max(0.08, row.claims / maxClaims);
                  return (
                    <div key={row.club} className="bp-ch05-club-row">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                        <span className="mono" style={{ fontSize: 10, color: '#E8E4E2' }}>
                          <span style={{ color: '#E4573D', marginRight: 6 }}>
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          {row.club}
                        </span>
                        <span className="mono" style={{ fontSize: 11, color: '#E8E4E2', fontWeight: 600 }}>
                          {row.claims}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                        <span className="mono" style={{ fontSize: 9, color: '#9A9590' }}>
                          {row.city} · BEST P{String(row.topPosition).padStart(2, '0')}
                        </span>
                        <span className="mono" style={{ fontSize: 9, color: '#E4573D' }}>
                          +{row.weeklyDelta} WK
                        </span>
                      </div>
                      <div className="bp-ch05-bar-track">
                        <div
                          className="bp-ch05-bar-fill"
                          style={{ transform: `scaleX(${ratio})` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bp-ch05-panel" style={{ padding: 0 }}>
              <Helmet3DViewer className="bp-ch05-helmet" />
              <div style={{ padding: 16 }}>
                <div className="mono" style={{ fontSize: 10, color: '#E4573D' }}>
                  EDITION 01 / PADDOCK ARTIFACT
                </div>
                <div className="display" style={{ fontSize: 16, color: '#E8E4E2', marginTop: 6 }}>
                  CORAL HELMET
                </div>
                <p style={{ fontSize: 13, color: '#9A9590', marginTop: 6, lineHeight: 1.5 }}>
                  Interactive 3D wireframe shell commissioned for the top podium finishers under JLN&apos;s lights.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};
