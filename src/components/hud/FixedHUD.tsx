import React, { useMemo } from 'react';
import {
  CHAPTERS,
  CITY_NAME,
  COORDINATES,
  VENUE_NAME,
} from '../../data/raceData';
import { soundEngine } from '../../lib/soundEngine';
import { Countdown } from './Countdown';
import { SoundToggle } from './SoundToggle';
import { ProgressBar } from './ProgressBar';

export interface FixedHUDProps {
  /** Normalized scroll progress from 0 to 1 */
  progress: number;
  /** Optional explicit chapter label (e.g. "00 / HERO") */
  chapterLabel?: string;
  /** Optional handler when clicking the KINETIC PRIX wordmark */
  onHomeClick?: () => void;
}

const STYLE_ID = 'bhag-fixed-hud-styles';

const COMPONENT_CSS = `
.bhag-hud {
  position: fixed;
  inset: 0;
  z-index: var(--z-hud, 50);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.bhag-hud__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  background: rgba(5, 5, 5, 0.94);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border-bottom: 1px solid #221e1d;
  padding:
    calc(12px + env(safe-area-inset-top))
    calc(var(--hud-inset) + env(safe-area-inset-right))
    12px
    calc(var(--hud-inset) + env(safe-area-inset-left));
}

.bhag-hud__row--bottom {
  align-items: center;
  gap: 8px;
  border-bottom: none;
  border-top: 1px solid #221e1d;
  padding:
    6px
    calc(var(--hud-inset) + env(safe-area-inset-right))
    calc(8px + env(safe-area-inset-bottom))
    calc(var(--hud-inset) + env(safe-area-inset-left));
}

.bhag-hud__tl {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.bhag-hud__brand {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  padding: 0;
  background: transparent;
  border: 0;
  font-family: var(--font-display);
  font-size: 13px;
  line-height: 1;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #E4573D;
  white-space: nowrap;
  cursor: pointer;
  transition: color 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

.bhag-hud__brand:hover {
  color: #E8E4E2;
}

.bhag-hud__brand:focus-visible {
  outline: 2px solid #E8E4E2;
  outline-offset: 4px;
}

.bhag-hud__chapter {
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.2;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
  color: #C4BEB8;
  white-space: nowrap;
}

.bhag-hud__sep {
  color: #9A948E;
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1;
}

.bhag-hud__tr {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  min-width: 0;
}

.bhag-hud__meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 5px 10px;
  border: 1px solid #3A3533;
  background: rgba(5, 5, 5, 0.78);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  white-space: nowrap;
}

.bhag-hud__venue-desktop {
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.2;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #C4BEB8;
}

.bhag-hud__venue-mobile {
  display: none;
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.2;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #C4BEB8;
}

.bhag-hud__brand,
.bhag-hud__chapter {
  background: rgba(5, 5, 5, 0.82);
  padding: 4px 8px;
}
.bhag-hud__bl,
.bhag-hud__br {
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.2;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
  color: #C4BEB8;
  white-space: nowrap;
  background: rgba(5, 5, 5, 0.82);
  padding: 4px 8px;
}

@media (max-width: 767px) {
  .bhag-hud__row {
    align-items: flex-start;
    padding:
      calc(10px + env(safe-area-inset-top))
      calc(12px + env(safe-area-inset-right))
      10px
      calc(12px + env(safe-area-inset-left));
    gap: 8px;
  }

  .bhag-hud__row--bottom {
    align-items: center;
    gap: 6px;
    padding:
      6px
      calc(10px + env(safe-area-inset-right))
      calc(8px + env(safe-area-inset-bottom))
      calc(10px + env(safe-area-inset-left));
  }

  .bhag-hud__tl {
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
  }

  .bhag-hud__brand {
    font-size: 12px;
    padding: 2px 0;
  }

  .bhag-hud__sep {
    display: none;
  }

  .bhag-hud__chapter {
    font-size: 12px;
    letter-spacing: 0.08em;
    padding: 0;
  }

  .bhag-hud__tr {
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
  }

  .bhag-hud__meta-chip {
    padding: 4px 8px;
    gap: 6px;
  }

  .bhag-hud__venue-desktop {
    display: none;
  }

  .bhag-hud__venue-mobile {
    display: none;
  }

  .bhag-hud__meta-chip time {
    font-size: 12px !important;
    letter-spacing: 0.08em !important;
  }

  .bhag-hud__bl,
  .bhag-hud__br {
    font-size: 12px;
    letter-spacing: 0.06em;
    padding: 0;
  }
}
`;

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = COMPONENT_CSS;
  document.head.appendChild(el);
}

export const FixedHUD: React.FC<FixedHUDProps> = ({
  progress,
  chapterLabel,
  onHomeClick,
}) => {
  injectStyles();

  const clamped = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;

  const activeLabel = useMemo(() => {
    if (chapterLabel) return chapterLabel;
    const match =
      CHAPTERS.find((c) => clamped >= c.scrollStart && clamped < c.scrollEnd) ??
      CHAPTERS[CHAPTERS.length - 1];
    return match.hudLabel;
  }, [chapterLabel, clamped]);

  const handleHome = () => {
    soundEngine.playTick(640, 0.035);
    if (onHomeClick) {
      onHomeClick();
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <header className="bhag-hud" aria-label="Race HUD">
        <div className="bhag-hud__row">
          <div className="bhag-hud__tl">
            <button
              type="button"
              className="bhag-hud__brand"
              aria-label="KINETIC PRIX — scroll to top"
              onClick={handleHome}
            >
              KINETIC PRIX
            </button>
            <span className="bhag-hud__sep" aria-hidden="true">
              /
            </span>
            <span className="bhag-hud__chapter">{activeLabel}</span>
          </div>

          <div className="bhag-hud__tr">
            <div className="coral-chip bhag-hud__meta-chip">
              <span className="bhag-hud__venue-desktop">
                NIGHT RACE / {VENUE_NAME}
              </span>
              <span className="bhag-hud__venue-mobile">{VENUE_NAME}</span>
              <span
                aria-hidden="true"
                style={{
                  width: '1px',
                  height: '10px',
                  background: '#3A3533',
                  display: 'inline-block',
                }}
              />
              <Countdown />
            </div>
            <SoundToggle />
          </div>
        </div>

        <div className="bhag-hud__row bhag-hud__row--bottom">
          <span className="bhag-hud__bl">{CITY_NAME}</span>
          <ProgressBar progress={clamped} />
          <span className="bhag-hud__br">{COORDINATES}</span>
        </div>
      </header>

      {/* Subtle hairline bottom-edge scroll accent */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          height: '2px',
          background: '#221e1d',
          pointerEvents: 'none',
          zIndex: 51,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            background: '#E4573D',
            transformOrigin: 'left center',
            transform: `scaleX(${clamped})`,
            willChange: 'transform',
          }}
        />
      </div>
    </>
  );
};

export default FixedHUD;
