import React, { useEffect, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { FORMAT_STATS } from '../../data/raceData';
import { TacticalButton } from '../ui/TacticalButton';
import { HairlineCard } from '../ui/HairlineCard';

export interface Ch03FormatProps {
  hasWebGL?: boolean;
  onViewGrid?: () => void;
}

const CH03_STYLES = `
.bp-ch03 {
  position: relative;
  min-height: 150svh;
  background: transparent;
  border-top: 1px solid #2A2625;
  gap: 48px;
}
.bp-ch03-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
}
.bp-ch03-stage {
  position: relative;
  border: 1px solid #2A2625;
  background: rgba(5, 5, 5, 0.88);
  padding: 24px;
  display: grid;
  grid-template-columns: 1fr 1.6fr 1fr;
  gap: 20px;
  align-items: center;
}
.bp-ch03-corners-col {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.bp-ch03-loop-box {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border: 1px solid #3A3533;
  background: #050505;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.bp-ch03-loop-box img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.bp-ch03-stat-code {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.14em;
  color: #E4573D;
}
.bp-ch03-stat-val {
  font-family: var(--font-display);
  font-size: clamp(1.6rem, 2.8vw, 2.4rem);
  color: #E8E4E2;
  margin: 8px 0 4px;
  font-variant-numeric: tabular-nums;
}
.bp-ch03-stat-label {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.14em;
  color: #E8E4E2;
}
.bp-ch03-stat-detail {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.12em;
  color: #9A9590;
  margin-top: 6px;
}
.bp-ch03-car-band {
  position: relative;
  border: 1px solid #3A3533;
  border-top: 2px solid #E4573D;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: transparent;
}
.bp-ch03-car-frame {
  position: relative;
  width: 100%;
  min-height: 58svh;
  background: transparent;
  overflow: hidden;
}
.bp-ch03-car-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.9;
}
.bp-ch03-car-frame--3d {
  background: transparent;
  border-bottom: 1px solid #2A2625;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 20px 24px;
}
.bp-ch03-car-info {
  background: rgba(5, 5, 5, 0.94);
  padding: 28px 32px;
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  align-items: center;
  gap: 32px;
}
@media (max-width: 1023px) {
  .bp-ch03-stage {
    grid-template-columns: 1fr;
    padding: 16px;
  }
  .bp-ch03-loop-box {
    order: -1;
  }
  .bp-ch03-corners-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .bp-ch03-car-info {
    grid-template-columns: 1fr;
    padding: 20px;
    gap: 20px;
  }
  .bp-ch03-car-frame--3d {
    min-height: 42svh;
  }
}
@media (max-width: 560px) {
  .bp-ch03-corners-col {
    grid-template-columns: 1fr;
  }
}
`;

export const Ch03Format: React.FC<Ch03FormatProps> = ({
  hasWebGL = true,
  onViewGrid,
}) => {
  const leftStats = FORMAT_STATS.slice(0, 2);
  const rightStats = FORMAT_STATS.slice(2, 4);
  const [carStatus, setCarStatus] = useState<string>('loading');

  useEffect(() => {
    const id = window.setInterval(() => {
      const s = (window as Window & { __BHAG_CAR_STATUS__?: string }).__BHAG_CAR_STATUS__ ?? 'loading';
      setCarStatus(s);
    }, 350);
    return () => window.clearInterval(id);
  }, []);

  const showFallbackImg = !hasWebGL || carStatus === 'fallback';

  const handleViewGrid = () => {
    if (onViewGrid) {
      onViewGrid();
      return;
    }
    document.getElementById('grid')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="format" className="chapter bp-ch03" aria-label="On Track — Race Format">
      <style>{CH03_STYLES}</style>
      <div className="chapter-inner" style={{ display: 'flex', flexDirection: 'column', gap: 36 }}>
        <div className="bp-ch03-head">
          <div>
            <div className="mono" style={{ fontSize: 11, color: '#E4573D' }}>
              03 / ON TRACK — FORMAT
            </div>
            <h2 className="display" style={{ fontSize: 'clamp(1.8rem, 4.4vw, 3.8rem)', color: '#E8E4E2', marginTop: 8 }}>
              5K TO THE <span style={{ color: '#E4573D' }}>FINAL MILE</span>
            </h2>
          </div>
          <span className="mono" style={{ fontSize: 11, color: '#9A9590' }}>
            200 QUALIFY · 100 MEN · 100 WOMEN
          </span>
        </div>

        {/* Floating track loop surrounded by 4 F1 broadcast corner stat blocks */}
        <div className="bp-ch03-stage">
          <div className="bp-ch03-corners-col">
            {leftStats.map((stat) => (
              <HairlineCard key={stat.code}>
                <div className="bp-ch03-stat-code">{stat.code}</div>
                <div className="bp-ch03-stat-val">{stat.value}</div>
                <div className="bp-ch03-stat-label">{stat.label}</div>
                <div className="bp-ch03-stat-detail">{stat.detail}</div>
              </HairlineCard>
            ))}
          </div>

          <div className="bp-ch03-loop-box">
            <img
              src="/assets/images/track-loop.svg"
              alt="1 kilometer 5-lane stadium track loop diagram showing P100 cutoff"
              loading="lazy"
            />
          </div>

          <div className="bp-ch03-corners-col">
            {rightStats.map((stat) => (
              <HairlineCard key={stat.code}>
                <div className="bp-ch03-stat-code">{stat.code}</div>
                <div className="bp-ch03-stat-val">{stat.value}</div>
                <div className="bp-ch03-stat-label">{stat.label}</div>
                <div className="bp-ch03-stat-detail">{stat.detail}</div>
              </HairlineCard>
            ))}
          </div>
        </div>

        {/* Safety Car 3D Showcase Band (transparent window onto live Three.js RB19 F1 GLB) */}
        <div id="safety-car-stage" className="bp-ch03-car-band">
          <div className={`bp-ch03-car-frame${hasWebGL && !showFallbackImg ? ' bp-ch03-car-frame--3d' : ''}`}>
            {showFallbackImg ? (
              <img
                src="/assets/images/safety-car-fallback.jpg"
                alt="BHAG PRIX crosshatch F1 safety car"
                loading="lazy"
              />
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div className="coral-chip" style={{ color: '#E4573D' }}>
                    3D F1 SAFETY CAR · {carStatus.toUpperCase()}
                  </div>
                  <span className="mono" style={{ fontSize: 10, color: '#9A9590' }}>
                    SCROLL TO ORBIT
                  </span>
                </div>
                {carStatus !== 'ready' && (
                  <img
                    src="/assets/images/safety-car-fallback.jpg"
                    alt="BHAG PRIX crosshatch F1 safety car loading"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      zIndex: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      opacity: 0.45,
                      pointerEvents: 'none',
                    }}
                  />
                )}
                <div className="mono" style={{ fontSize: 10, color: '#9A9590', position: 'relative', zIndex: 2 }}>
                  CHASSIS TELEMETRY · 1-MILE ROLLING START PACE CAR
                </div>
              </>
            )}
          </div>

          <div className="bp-ch03-car-info">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="mono" style={{ fontSize: 10, color: '#E4573D' }}>
                SAFETY-CAR ROLLING START
              </div>
              <h3 className="display" style={{ fontSize: 'clamp(1.3rem, 2.4vw, 2rem)', color: '#E8E4E2' }}>
                LIGHTS OUT.
                <br />
                NO MERCY.
              </h3>
              <p style={{ fontSize: 15, color: '#9A9590', lineHeight: 1.55 }}>
                When the 5K qualifier closes, the top 100 men and top 100 women line up behind the rolling pace car for a single floodlit mile.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  borderTop: '1px solid #2A2625',
                  paddingTop: 12,
                  gap: 12,
                }}
              >
                <div>
                  <div className="mono" style={{ fontSize: 9, color: '#9A9590' }}>FINAL DIST</div>
                  <div className="mono" style={{ fontSize: 15, color: '#E8E4E2', marginTop: 2 }}>1,609 M</div>
                </div>
                <div>
                  <div className="mono" style={{ fontSize: 9, color: '#9A9590' }}>GRID SPOTS</div>
                  <div className="mono" style={{ fontSize: 15, color: '#E4573D', marginTop: 2 }}>P1 – P100</div>
                </div>
              </div>

              <TacticalButton variant="filled" size="lg" fullWidth onClick={handleViewGrid}>
                <span>VIEW THE GRID</span>
                <ArrowDown size={15} strokeWidth={1.5} />
              </TacticalButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
