import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { soundEngine } from '../../lib/soundEngine';

gsap.registerPlugin(ScrollTrigger);

export interface StartingLightsProps {
  /** Called once when all 5 lights extinguish (true) or reset when scrolling back up (false) */
  onLightsOutChange: (isOut: boolean) => void;
}

const STYLES = `
.bp-start-gantry {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 20px 16px;
  margin-bottom: 24px;
  border: 1px solid #2A2625;
  background: #080808;
  overflow: hidden;
}
.bp-start-gantry::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: #E4573D;
  transform: scaleX(0);
  transform-origin: center;
  transition: transform 360ms cubic-bezier(0.16, 1, 0.3, 1);
}
.bp-start-gantry[data-lights-out="true"]::before {
  transform: scaleX(1);
}
.bp-start-gantry__meta {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.14em;
  color: #C4BEB8;
}
.bp-start-gantry__status {
  font-weight: 600;
  color: #E8E4E2;
  transition: color 180ms ease;
}
.bp-start-gantry[data-lights-out="true"] .bp-start-gantry__status {
  color: #E4573D;
}
.bp-start-gantry__bar {
  position: relative;
  display: inline-grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
  padding: 16px 20px;
  border: 1px solid #3A3533;
  background: #050505;
}
.bp-start-gantry__beam {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 2px;
  background: #1a1817;
  transform: translateY(-50%);
  pointer-events: none;
}
.bp-start-gantry__pod {
  position: relative;
  z-index: 1;
  width: 48px;
  height: 88px;
  border: 1px solid #2A2625;
  background: #0a0909;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  padding: 10px 6px;
  transition: border-color 120ms ease, background-color 120ms ease;
}
.bp-start-gantry__pod[data-on="true"] {
  border-color: #E4573D;
  background: #140806;
}
.bp-start-gantry__lamp {
  width: 26px;
  height: 26px;
  border: 1px solid #3A3533;
  background: #18100f;
  transition: background-color 100ms ease, border-color 100ms ease, box-shadow 120ms ease;
}
.bp-start-gantry__pod[data-on="true"] .bp-start-gantry__lamp {
  background: #E4573D;
  border-color: #E8E4E2;
  box-shadow: 0 0 18px rgba(228, 87, 61, 0.72), 0 0 6px rgba(232, 228, 226, 0.35);
}
.bp-start-gantry__flash {
  position: absolute;
  inset: 0;
  background: #E4573D;
  opacity: 0;
  pointer-events: none;
}
.bp-start-gantry__progress {
  width: min(320px, 100%);
  height: 2px;
  background: #1f1c1b;
  overflow: hidden;
}
.bp-start-gantry__progress-fill {
  height: 100%;
  background: #E4573D;
  transform-origin: left;
  transform: scaleX(0);
}
@media (max-width: 560px) {
  .bp-start-gantry {
    padding: 14px 10px;
    gap: 10px;
  }
  .bp-start-gantry__bar {
    gap: 8px;
    padding: 12px 10px;
  }
  .bp-start-gantry__pod {
    width: 44px;
    height: 76px;
    padding: 8px 4px;
  }
  .bp-start-gantry__lamp {
    width: 22px;
    height: 22px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .bp-start-gantry::before,
  .bp-start-gantry__pod,
  .bp-start-gantry__lamp,
  .bp-start-gantry__status {
    transition: none;
  }
}
`;

export const StartingLights: React.FC<StartingLightsProps> = ({ onLightsOutChange }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const [litCount, setLitCount] = useState(0);
  const [isLightsOut, setIsLightsOut] = useState(false);

  const lastLitRef = useRef(0);
  const lastOutRef = useRef(false);
  const onChangeRef = useRef(onLightsOutChange);
  onChangeRef.current = onLightsOutChange;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setLitCount(0);
      setIsLightsOut(true);
      lastOutRef.current = true;
      onChangeRef.current(true);
      if (fillRef.current) fillRef.current.style.transform = 'scaleX(1)';
      return;
    }

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 92%',
      end: 'top 38%',
      scrub: 0.2,
      onUpdate: (self) => {
        const p = self.progress;
        if (fillRef.current) {
          fillRef.current.style.transform = `scaleX(${Math.min(1, p).toFixed(3)})`;
        }

        let nextLit = 0;
        let nextOut = false;

        if (p < 0.08) {
          nextLit = 0;
          nextOut = false;
        } else if (p < 0.84) {
          // 5 lights step on one by one between 0.08 -> 0.72, hold 0.72 -> 0.84
          nextLit = Math.min(5, Math.floor((p - 0.08) / 0.128) + 1);
          nextOut = false;
        } else {
          // All lights snap OFF, grid goes LIVE
          nextLit = 0;
          nextOut = true;
        }

        if (nextLit !== lastLitRef.current) {
          if (nextLit > lastLitRef.current && nextLit > 0) {
            soundEngine.playLightBeep(nextLit);
          }
          lastLitRef.current = nextLit;
          setLitCount(nextLit);
        }

        if (nextOut !== lastOutRef.current) {
          lastOutRef.current = nextOut;
          setIsLightsOut(nextOut);
          onChangeRef.current(nextOut);

          if (nextOut) {
            soundEngine.playLockImpact();
            if (flashRef.current) {
              gsap.fromTo(
                flashRef.current,
                { opacity: 0.22 },
                { opacity: 0, duration: 0.42, ease: 'power2.out', overwrite: true }
              );
            }
          }
        }
      },
    });

    // If user lands already past trigger (e.g. deep link / jump), sync immediately
    if (st.progress >= 0.84) {
      lastLitRef.current = 0;
      lastOutRef.current = true;
      setLitCount(0);
      setIsLightsOut(true);
      onChangeRef.current(true);
      if (fillRef.current) fillRef.current.style.transform = 'scaleX(1)';
    }

    return () => {
      st.kill();
    };
  }, []);

  const statusText = isLightsOut
    ? 'LIGHTS OUT — GRID LIVE'
    : litCount === 0
      ? 'SCROLL TO ARM SEQUENCE'
      : litCount < 5
        ? `ARMING ${litCount} / 5`
        : 'HOLD — 5 / 5';

  return (
    <div
      ref={wrapRef}
      id="grid-lights-gantry"
      className="bp-start-gantry"
      data-lights-out={isLightsOut ? 'true' : 'false'}
      aria-label={`Starting gantry: ${statusText}`}
    >
      <style>{STYLES}</style>
      <div ref={flashRef} className="bp-start-gantry__flash" aria-hidden="true" />

      <div className="bp-start-gantry__meta">
        <span>START GANTRY</span>
        <span className="bp-start-gantry__status">{statusText}</span>
      </div>

      <div className="bp-start-gantry__bar" role="img" aria-label={isLightsOut ? 'All five lights out' : `${litCount} of 5 lights on`}>
        <div className="bp-start-gantry__beam" aria-hidden="true" />
        {[1, 2, 3, 4, 5].map((idx) => (
          <div
            key={idx}
            className="bp-start-gantry__pod"
            data-on={!isLightsOut && idx <= litCount ? 'true' : 'false'}
          >
            <span className="bp-start-gantry__lamp" />
            <span className="bp-start-gantry__lamp" />
          </div>
        ))}
      </div>

      <div className="bp-start-gantry__progress" aria-hidden="true">
        <div ref={fillRef} className="bp-start-gantry__progress-fill" />
      </div>
    </div>
  );
};
