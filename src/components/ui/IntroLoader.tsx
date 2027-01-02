import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { soundEngine } from '../../lib/soundEngine';

export interface IntroLoaderProps {
  onComplete: () => void;
}

const INTRO_STYLES = `
.bp-intro {
  position: fixed;
  inset: 0;
  z-index: 120;
  pointer-events: auto;
  overflow: hidden;
  user-select: none;
}
.bp-intro__shutter {
  position: absolute;
  left: 0;
  right: 0;
  height: 50.5%;
  background: #050505;
  will-change: transform;
}
.bp-intro__shutter--top {
  top: 0;
  border-bottom: 1px solid #2A2625;
}
.bp-intro__shutter--bottom {
  bottom: 0;
  border-top: 1px solid #2A2625;
}
.bp-intro__stage {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  padding: 24px;
  z-index: 3;
}
.bp-intro__reticle {
  position: relative;
  width: 148px;
  height: 148px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #3A3533;
  background: rgba(5, 5, 5, 0.9);
}
.bp-intro__reticle::before,
.bp-intro__reticle::after {
  content: '';
  position: absolute;
  inset: -6px;
  border: 1px solid #E4573D;
  opacity: 0;
  pointer-events: none;
}
.bp-intro__corner {
  position: absolute;
  width: 12px;
  height: 12px;
  border-color: #E4573D;
  border-style: solid;
}
.bp-intro__corner--tl { top: -1px; left: -1px; border-width: 2px 0 0 2px; }
.bp-intro__corner--tr { top: -1px; right: -1px; border-width: 2px 2px 0 0; }
.bp-intro__corner--bl { bottom: -1px; left: -1px; border-width: 0 0 2px 2px; }
.bp-intro__corner--br { bottom: -1px; right: -1px; border-width: 0 2px 2px 0; }
.bp-intro__logo {
  width: 96px;
  height: 96px;
  object-fit: contain;
  display: block;
  will-change: transform, opacity;
}
.bp-intro__shock {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 148px;
  height: 148px;
  border: 1.5px solid #E4573D;
  transform: translate(-50%, -50%) scale(0.8);
  opacity: 0;
  pointer-events: none;
}
.bp-intro__title-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: baseline;
  gap: 0.28em;
  font-family: var(--font-display);
  font-size: clamp(1.7rem, 6.4vw, 5rem);
  line-height: 0.95;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  overflow: hidden;
  padding: 6px 12px;
}
.bp-intro__word {
  display: inline-block;
  will-change: transform, opacity;
}
.bp-intro__word--white {
  color: #E8E4E2;
}
.bp-intro__word--coral {
  color: #E4573D;
}
.bp-intro__sub {
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.2em;
  color: #C4BEB8;
  text-transform: uppercase;
  text-align: center;
}
.bp-intro__lights {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 4px;
}
.bp-intro__light {
  width: 16px;
  height: 16px;
  border: 1px solid #3A3533;
  background: #0f0706;
  transition: background-color 90ms linear, border-color 90ms linear;
}
.bp-intro__light[data-on="true"] {
  background: #E4573D;
  border-color: #F07159;
}
.bp-intro__bar-wrap {
  width: min(320px, 78vw);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.bp-intro__bar-track {
  width: 100%;
  height: 2px;
  background: #2A2625;
  overflow: hidden;
}
.bp-intro__bar-fill {
  width: 100%;
  height: 100%;
  background: #E4573D;
  transform: scaleX(0);
  transform-origin: left center;
}
.bp-intro__bar-meta {
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.16em;
  color: #C4BEB8;
  font-variant-numeric: tabular-nums;
}
.bp-intro__skip {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 125;
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid #3A3533;
  background: rgba(5, 5, 5, 0.85);
  color: #C4BEB8;
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  cursor: pointer;
}
.bp-intro__skip:hover {
  border-color: #E4573D;
  color: #E8E4E2;
}
`;

export const IntroLoader: React.FC<IntroLoaderProps> = ({ onComplete }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const botRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const reticleRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLImageElement>(null);
  const shockRef = useRef<HTMLDivElement>(null);
  const bhagRef = useRef<HTMLSpanElement>(null);
  const prixRef = useRef<HTMLSpanElement>(null);
  const subRef = useRef<HTMLDivElement>(null);
  const barFillRef = useRef<HTMLDivElement>(null);

  const [pct, setPct] = useState(0);
  const [litCount, setLitCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const doneRef = useRef(false);

  const finishImmediately = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setFinished(true);
    onComplete();
  };

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      finishImmediately();
      return;
    }

    const counter = { v: 0 };
    const tl = gsap.timeline({
      onComplete: () => finishImmediately(),
    });

    // Stage 1: Reticle & Pixel BHAG emblem snap in + square shockwave
    tl.fromTo(
      reticleRef.current,
      { scale: 0.72, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.42, ease: 'power3.out' },
      0
    )
      .fromTo(
        logoRef.current,
        { scale: 1.45, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.48, ease: 'power4.out' },
        0.08
      )
      .fromTo(
        shockRef.current,
        { scale: 0.8, opacity: 0.9 },
        { scale: 2.3, opacity: 0, duration: 0.65, ease: 'power2.out' },
        0.16
      );

    // Stage 2: BHAG & PRIX slam together horizontally from opposite sides
    tl.fromTo(
      bhagRef.current,
      { x: -120, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.52, ease: 'power4.out' },
      0.38
    )
      .fromTo(
        prixRef.current,
        { x: 120, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.52, ease: 'power4.out' },
        0.38
      )
      .fromTo(
        subRef.current,
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, ease: 'power2.out' },
        0.65
      );

    // Stage 3: Telemetry bar 0 -> 100% + 5-light sequence
    tl.to(
      barFillRef.current,
      { scaleX: 1, duration: 1.15, ease: 'power2.inOut' },
      0.55
    ).to(
      counter,
      {
        v: 100,
        duration: 1.15,
        ease: 'power2.inOut',
        onUpdate: () => {
          const val = Math.round(counter.v);
          setPct(val);
        },
      },
      0.55
    );

    [0.65, 0.82, 0.99, 1.16, 1.33].forEach((t, idx) => {
      tl.call(
        () => {
          setLitCount(idx + 1);
          soundEngine.playLightBeep(idx);
        },
        undefined,
        t
      );
    });

    // All 5 lights go OUT simultaneously ("LIGHTS OUT!")
    tl.call(
      () => {
        setLitCount(0);
        soundEngine.playLockImpact();
      },
      undefined,
      1.68
    );

    // Stage 4: Stage fades sharp & top/bottom shutters split open cleanly revealing live 3D Hero
    tl.to(
      stageRef.current,
      { scale: 1.06, opacity: 0, duration: 0.34, ease: 'power3.in' },
      1.78
    )
      .to(
        topRef.current,
        { yPercent: -102, duration: 0.68, ease: 'power4.inOut' },
        1.92
      )
      .to(
        botRef.current,
        { yPercent: 102, duration: 0.68, ease: 'power4.inOut' },
        1.92
      );

    return () => {
      tl.kill();
    };
  }, []);

  if (finished) return null;

  return (
    <div ref={rootRef} className="bp-intro" role="dialog" aria-label="KINETIC PRIX intro loading sequence">
      <style>{INTRO_STYLES}</style>

      {/* Split obsidian shutters */}
      <div ref={topRef} className="bp-intro__shutter bp-intro__shutter--top" />
      <div ref={botRef} className="bp-intro__shutter bp-intro__shutter--bottom" />

      {/* Center logo + title + lights + telemetry bar */}
      <div ref={stageRef} className="bp-intro__stage">
        <div ref={reticleRef} className="bp-intro__reticle">
          <span className="bp-intro__corner bp-intro__corner--tl" />
          <span className="bp-intro__corner bp-intro__corner--tr" />
          <span className="bp-intro__corner bp-intro__corner--bl" />
          <span className="bp-intro__corner bp-intro__corner--br" />
          <div ref={shockRef} className="bp-intro__shock" />
          <img
            ref={logoRef}
            src="/assets/brand/logo-pixel.png"
            alt="KINETIC PRIX pixel logo"
            className="bp-intro__logo"
          />
        </div>

        <div className="bp-intro__title-row">
          <span ref={bhagRef} className="bp-intro__word bp-intro__word--white">
            KINETIC
          </span>
          <span ref={prixRef} className="bp-intro__word bp-intro__word--coral">
            PRIX
          </span>
        </div>

        <div ref={subRef} className="bp-intro__sub">
          NIGHT RACE · 21.02.2027 · JLN STADIUM
        </div>

        <div className="bp-intro__lights" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((idx) => (
            <span
              key={idx}
              className="bp-intro__light"
              data-on={idx < litCount ? 'true' : 'false'}
            />
          ))}
        </div>

        <div className="bp-intro__bar-wrap">
          <div className="bp-intro__bar-track">
            <div ref={barFillRef} className="bp-intro__bar-fill" />
          </div>
          <div className="bp-intro__bar-meta">
            <span>{pct < 100 ? 'GRID INITIALIZING' : 'LIGHTS OUT'}</span>
            <span style={{ color: '#E4573D' }}>{String(pct).padStart(3, '0')}%</span>
          </div>
        </div>
      </div>

      <button type="button" className="bp-intro__skip" onClick={finishImmediately}>
        SKIP INTRO →
      </button>
    </div>
  );
};
