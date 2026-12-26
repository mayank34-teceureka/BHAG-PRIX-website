import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { INSTAGRAM_URL, RACE_DATE_SHORT, TICKETS_URL, VENUE_NAME } from '../../data/raceData';
import { soundEngine } from '../../lib/soundEngine';
import { TacticalButton } from '../ui/TacticalButton';

export interface Ch09LightsOutFooterProps {
  onClaimPosition?: () => void;
}

const BURST_PIXELS = Array.from({ length: 16 }, (_, idx) => {
  const angle = (idx / 16) * Math.PI * 2;
  const dist = idx % 2 === 0 ? 110 : 78;
  return {
    id: idx,
    dx: `${Math.round(Math.cos(angle) * dist)}px`,
    dy: `${Math.round(Math.sin(angle) * dist)}px`,
  };
});

const CH09_STYLES = `
.bp-ch09 {
  position: relative;
  min-height: 110svh;
  justify-content: space-between;
  background: #050505;
  border-top: 1px solid #2A2625;
  padding-bottom: calc(96px + env(safe-area-inset-bottom));
}
.bp-ch09-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 32px;
  padding: 48px 0 64px;
  position: relative;
}
.bp-ch09-gantry {
  display: inline-grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 14px;
  padding: 20px 24px;
  border: 1px solid #3A3533;
  background: #0b0b0b;
  position: relative;
}
.bp-ch09-pod {
  width: 48px;
  height: 92px;
  border: 1px solid #2A2625;
  background: #050505;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  padding: 10px 6px;
}
.bp-ch09-lamp {
  width: 28px;
  height: 28px;
  background: #1a1211;
  border: 1px solid #3A3533;
  transition: background-color 140ms cubic-bezier(0.22, 1, 0.36, 1), border-color 140ms cubic-bezier(0.22, 1, 0.36, 1);
}
.bp-ch09-pod[data-on="true"] .bp-ch09-lamp {
  background: #E4573D;
  border-color: #E8E4E2;
}
.bp-ch09-burst-wrap {
  position: relative;
  min-height: 112px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}
.bp-ch09-pixel {
  position: absolute;
  width: 6px;
  height: 6px;
  background: #E4573D;
  left: 50%;
  top: 50%;
  pointer-events: none;
  animation: bp-pixel-pop 680ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes bp-pixel-pop {
  0% { transform: translate(-50%, -50%) scale(1); opacity: 0.95; }
  100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0.4); opacity: 0; }
}
.bp-ch09-logo {
  width: min(320px, 72vw);
  height: auto;
  image-rendering: pixelated;
  transition: opacity 420ms cubic-bezier(0.22, 1, 0.36, 1), transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
}
.bp-ch09-ctas {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}
.bp-ch09-footer {
  border-top: 1px solid #2A2625;
  padding-top: 40px;
  display: flex;
  flex-direction: column;
  gap: 36px;
}
.bp-ch09-cols {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 28px;
}
.bp-ch09-col-title {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.14em;
  color: #E4573D;
  margin-bottom: 14px;
}
.bp-ch09-col-links {
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.12em;
  color: #9A9590;
}
.bp-ch09-col-links a:hover {
  color: #E8E4E2;
}
.bp-ch09-legal-bar {
  border-top: 1px solid #2A2625;
  padding-top: 20px;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.14em;
  color: #9A9590;
}
@media (max-width: 767px) {
  .bp-ch09-gantry {
    gap: 8px;
    padding: 14px;
  }
  .bp-ch09-pod {
    width: 40px;
    height: 76px;
  }
  .bp-ch09-lamp {
    width: 22px;
    height: 22px;
  }
  .bp-ch09-cols {
    grid-template-columns: repeat(2, 1fr);
    gap: 24px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .bp-ch09-pixel {
    display: none;
  }
  .bp-ch09-lamp,
  .bp-ch09-logo {
    transition: none;
  }
}
`;

export const Ch09LightsOutFooter: React.FC<Ch09LightsOutFooterProps> = ({
  onClaimPosition,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [litLights, setLitLights] = useState(0);
  const [isLightsOut, setIsLightsOut] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const triggeredRef = useRef(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setIsLightsOut(true);
      setLitLights(0);
      return;
    }

    const timers: number[] = [];

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !triggeredRef.current) {
          triggeredRef.current = true;
          for (let i = 1; i <= 5; i++) {
            const t = window.setTimeout(() => {
              setLitLights(i);
              soundEngine.playLightBeep(i);
            }, i * 320);
            timers.push(t);
          }
          const outTimer = window.setTimeout(() => {
            setLitLights(0);
            setIsLightsOut(true);
            setBurstKey((k) => k + 1);
            soundEngine.playLockImpact();
          }, 5 * 320 + 620);
          timers.push(outTimer);
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const handleClaim = () => {
    if (onClaimPosition) {
      onClaimPosition();
      return;
    }
    document.getElementById('grid')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="lightsout"
      ref={sectionRef}
      className="chapter bp-ch09"
      aria-label="Lights Out and Footer"
    >
      <style>{CH09_STYLES}</style>

      <div className="chapter-inner bp-ch09-stage">
        <div className="mono" style={{ fontSize: 11, color: '#E4573D' }}>
          09 / {isLightsOut ? 'LIGHTS OUT' : 'HOLD FOR START'}
        </div>

        {/* 5 Red F1 Starting Lights Gantry */}
        <div className="bp-ch09-gantry" aria-label={`Starting lights: ${isLightsOut ? 'Lights out' : `${litLights} of 5 lit`}`}>
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="bp-ch09-pod" data-on={!isLightsOut && idx <= litLights ? 'true' : 'false'}>
              <span className="bp-ch09-lamp" />
              <span className="bp-ch09-lamp" />
            </div>
          ))}
        </div>

        {/* Coral pixel burst + Pixel Logo reveal */}
        <div className="bp-ch09-burst-wrap">
          {burstKey > 0 &&
            BURST_PIXELS.map((p) => (
              <span
                key={`${burstKey}-${p.id}`}
                className="bp-ch09-pixel"
                style={
                  {
                    '--dx': p.dx,
                    '--dy': p.dy,
                  } as React.CSSProperties
                }
                aria-hidden="true"
              />
            ))}
          <img
            src="/assets/brand/logo-pixel.png"
            alt="BHAG PRIX"
            className="bp-ch09-logo"
            style={{
              opacity: isLightsOut ? 1 : 0.2,
              transform: isLightsOut ? 'scale(1)' : 'scale(0.94)',
            }}
          />
        </div>

        <h2
          className="display"
          style={{
            fontSize: 'clamp(1.7rem, 4vw, 3.4rem)',
            color: '#E8E4E2',
            lineHeight: 1.05,
          }}
        >
          1 MILE. <span style={{ color: '#E4573D' }}>LIGHTS OUT.</span> GO.
        </h2>

        <div className="bp-ch09-ctas">
          <TacticalButton variant="filled" size="lg" onClick={handleClaim}>
            <span>CLAIM YOUR POSITION</span>
          </TacticalButton>
          <TacticalButton
            variant="primary"
            size="lg"
            href={TICKETS_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>REGISTER ON DISTRICT</span>
            <ExternalLink size={15} strokeWidth={1.5} />
          </TacticalButton>
        </div>
      </div>

      {/* Exact 4-Column Footer */}
      <footer className="chapter-inner bp-ch09-footer">
        <div className="bp-ch09-cols">
          <div>
            <div className="bp-ch09-col-title">RACE</div>
            <div className="bp-ch09-col-links">
              <a href="#format">FORMAT</a>
              <a href="#grid">STARTING GRID</a>
              <a href="#archive">GRID ARCHIVE</a>
              <a href="#kit">KIT + PASSES</a>
            </div>
          </div>

          <div>
            <div className="bp-ch09-col-title">FOLLOW</div>
            <div className="bp-ch09-col-links">
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
                INSTAGRAM
              </a>
              <a href={TICKETS_URL} target="_blank" rel="noopener noreferrer">
                DISTRICT
              </a>
              <a href="#offtrack">OFF TRACK</a>
            </div>
          </div>

          <div>
            <div className="bp-ch09-col-title">CONTACT</div>
            <div className="bp-ch09-col-links">
              <a href="mailto:hello@bhagprix.in">HELLO@BHAGPRIX.IN</a>
              <a href="mailto:partners@bhagprix.in">PARTNERS@BHAGPRIX.IN</a>
              <span style={{ color: '#524d4a' }}>{VENUE_NAME}</span>
            </div>
          </div>

          <div>
            <div className="bp-ch09-col-title">LEGAL</div>
            <div className="bp-ch09-col-links">
              <a href="#lightsout">PRIVACY</a>
              <a href="#lightsout">TERMS</a>
              <a href="#lightsout">RACE RULES</a>
            </div>
          </div>
        </div>

        <div className="bp-ch09-legal-bar">
          <span>BHAG PRIX / {RACE_DATE_SHORT} / JLN Stadium, New Delhi</span>
          <span>NIGHT RACE · 100 MEN · 100 WOMEN</span>
        </div>
      </footer>
    </section>
  );
};
