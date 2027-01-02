import React, { useState } from 'react';
import { ArrowDown, ExternalLink, Film } from 'lucide-react';
import { CITY_NAME, RACE_DATE_SHORT, TICKETS_URL, VENUE_NAME } from '../../data/raceData';
import { TacticalButton } from '../ui/TacticalButton';
import { HeroLiquidReveal } from '../ui/HeroLiquidReveal';

export interface Ch00HeroNotifyProps {
  hasWebGL?: boolean;
  onEnterGrid?: () => void;
}

const CH00_STYLES = `
.bp-ch00 {
  position: relative;
  min-height: 100svh;
  justify-content: flex-end;
  overflow: hidden;
}
.bp-ch00-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background: transparent;
}
.bp-ch00-bg--solid {
  background: #050505;
}
.bp-ch00-media {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.42;
}
.bp-ch00-scrim {
  position: absolute;
  inset: 0;
  background: rgba(5, 5, 5, 0.56);
}
.bp-ch00-content {
  position: relative;
  z-index: 2;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding-bottom: 24px;
}
.bp-ch00-eyebrow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.14em;
  color: #C4BEB8;
  text-transform: uppercase;
}
.bp-ch00-title {
  font-family: var(--font-display);
  font-size: clamp(2.6rem, 9.6vw, 10.2rem);
  line-height: 0.9;
  letter-spacing: 0.02em;
  color: #E8E4E2;
  text-transform: uppercase;
  font-weight: 400;
  margin: 0;
  white-space: nowrap;
}
.bp-ch00-bottom-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  border-top: 1px solid #2A2625;
  padding-top: 20px;
}
.bp-ch00-meta {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 48ch;
}
.bp-ch00-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}
.bp-ch00-video-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid #3A3533;
  background: rgba(5, 5, 5, 0.78);
  color: #C4BEB8;
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  cursor: pointer;
}
.bp-ch00-video-toggle:hover,
.bp-ch00-video-toggle[data-active="true"] {
  border-color: #E4573D;
  color: #E8E4E2;
}
.bp-ch00-thumb-bar {
  display: none;
}
@media (max-width: 767px) {
  .bp-ch00-content {
    padding-bottom: 24px;
    gap: 16px;
  }
  .bp-ch00-eyebrow {
    font-size: 12px;
    gap: 8px;
  }
  .bp-ch00-title {
    font-size: clamp(2.1rem, 11.4vw, 3.4rem);
    line-height: 0.98;
    white-space: nowrap;
  }
  .bp-ch00-actions {
    display: none;
  }
  .bp-ch00-thumb-bar {
    position: relative;
    z-index: 2;
    width: 100%;
    display: grid;
    grid-template-columns: 1.25fr 1fr;
    gap: 8px;
    background: rgba(5, 5, 5, 0.94);
    border: 1px solid #2A2625;
    border-top: 1px solid #E4573D;
    padding: 8px;
    margin-top: 8px;
  }
}
`;

export const Ch00HeroNotify: React.FC<Ch00HeroNotifyProps> = ({
  hasWebGL = true,
  onEnterGrid,
}) => {
  const [ambientVideoOn, setAmbientVideoOn] = useState(!hasWebGL);

  const handleEnterGrid = () => {
    if (onEnterGrid) {
      onEnterGrid();
      return;
    }
    document.getElementById('grid')?.scrollIntoView({ behavior: 'smooth' });
  };

  const showVideo = ambientVideoOn;

  return (
    <section id="hero" className="chapter bp-ch00" aria-label="Hero — KINETIC PRIX Night Race">
      <style>{CH00_STYLES}</style>

      {/* Ambient video or flat poster fallback when WebGL is disabled */}
      <div className={`bp-ch00-bg${showVideo || !hasWebGL ? ' bp-ch00-bg--solid' : ''}`}>
        {showVideo ? (
          <video
            className="bp-ch00-media"
            src="/assets/videos/bhag-loop-02.mp4"
            poster="/assets/images/jln-poster.jpg"
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
          />
        ) : !hasWebGL ? (
          <img
            className="bp-ch00-media"
            src="/assets/images/jln-poster.jpg"
            alt="JLN Stadium night race view"
          />
        ) : null}
        {(showVideo || !hasWebGL) && <div className="bp-ch00-scrim" />}
      </div>

      {/* Liquid cursor reveal: wireframe stadium -> floodlit night stadium */}
      <HeroLiquidReveal
        imageSrc="/assets/images/jln-floodlit-hero.jpg"
        fallbackSrc="/assets/images/jln-poster.jpg"
        enabled={hasWebGL && !showVideo}
      />

      <div className="chapter-inner bp-ch00-content">
        <div className="bp-ch00-eyebrow">
          <span style={{ color: '#E4573D' }}>●</span>
          <span>NIGHT RACE / {CITY_NAME} / SINCE 2027</span>
          <span style={{ color: '#3A3533' }}>|</span>
          <span>{RACE_DATE_SHORT} · {VENUE_NAME}</span>
          <button
            type="button"
            className="bp-ch00-video-toggle"
            data-active={ambientVideoOn}
            onClick={() => setAmbientVideoOn((v) => !v)}
            aria-pressed={ambientVideoOn}
          >
            <Film size={12} strokeWidth={1.5} />
            <span>{ambientVideoOn ? 'AMBIENT FILM: ON' : 'AMBIENT FILM: OFF'}</span>
          </button>
          {hasWebGL && !showVideo && (
            <span className="mono" style={{ fontSize: 12, color: '#C4BEB8' }}>
              MOVE / DRAG TO FLOODLIGHT
            </span>
          )}
        </div>

        <h1 className="bp-ch00-title">
          <span data-hero-line="bhag" style={{ display: 'inline-block', willChange: 'transform, opacity' }}>
            KINETIC
          </span>
          <br />
          <span data-hero-line="prix" style={{ display: 'inline-block', color: '#E8E4E2', willChange: 'transform, opacity' }}>
            PRIX
          </span>
        </h1>

        <div className="bp-ch00-bottom-row">
          <div className="bp-ch00-meta">
            <p style={{ fontSize: 16, color: '#E8E4E2', lineHeight: 1.45 }}>
              India&apos;s first night stadium race. 100 men. 100 women. 5K qualifier into a 1-mile rolling final under the floodlights.
            </p>
            <span className="mono" style={{ fontSize: 12, color: '#C4BEB8' }}>
              CLAIM YOUR PROVISIONAL P1–P100 SLOT. NO PAYMENT REQUIRED.
            </span>
          </div>

          <div className="bp-ch00-actions">
            <TacticalButton variant="filled" size="lg" onClick={handleEnterGrid}>
              <span>ENTER THE GRID</span>
              <ArrowDown size={16} strokeWidth={1.5} />
            </TacticalButton>
            <TacticalButton
              variant="ghost"
              size="lg"
              href={TICKETS_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>NOTIFY ME</span>
              <ExternalLink size={15} strokeWidth={1.5} />
            </TacticalButton>
          </div>
        </div>
      </div>

      {/* Mobile sticky thumb bar */}
      <div className="bp-ch00-thumb-bar" role="group" aria-label="Quick actions">
        <TacticalButton variant="filled" size="md" fullWidth onClick={handleEnterGrid}>
          <span>ENTER THE GRID</span>
        </TacticalButton>
        <TacticalButton
          variant="primary"
          size="md"
          fullWidth
          href={TICKETS_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>NOTIFY ME</span>
        </TacticalButton>
      </div>
    </section>
  );
};
