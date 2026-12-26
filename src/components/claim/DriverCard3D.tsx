import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { RotateCw } from 'lucide-react';
import type { GenderGrid } from '../../data/mockGridData';
import { CITY_NAME, RACE_DATE_SHORT, VENUE_NAME } from '../../data/raceData';

export interface DriverCard3DProps {
  position: number;
  gender: GenderGrid;
  name: string;
  handle: string;
  club: string;
  fiveKTime: string;
  photoUrl?: string;
  locked?: boolean;
  flipped?: boolean;
  onToggleFlip?: () => void;
  compact?: boolean;
  shareUrl?: string;
}

const CARD_STYLES = `
.bp-card3d-stage {
  perspective: 900px;
  width: 100%;
  max-width: 340px;
  margin: 0 auto;
  user-select: none;
  -webkit-user-select: none;
}
.bp-card3d-stage--compact {
  max-width: 248px;
}
.bp-card3d-tilt {
  width: 100%;
  aspect-ratio: 9 / 14;
  transform-style: preserve-3d;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
  cursor: pointer;
}
.bp-card3d-flipper {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 580ms cubic-bezier(0.22, 1, 0.36, 1);
}
.bp-card3d-flipper[data-flipped="true"] {
  transform: rotateY(180deg);
}
.bp-card3d-face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  background: #050505;
  border: 1px solid #E4573D;
  padding: 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
}
.bp-card3d-back {
  transform: rotateY(180deg);
  background: #0b0808;
}
.bp-card3d-face::before {
  content: '';
  position: absolute;
  inset: 6px;
  border: 1px solid #2A2625;
  pointer-events: none;
}
.bp-card3d-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #2A2625;
  padding-bottom: 8px;
  position: relative;
  z-index: 2;
}
.bp-card3d-brand {
  font-family: var(--font-display);
  font-size: 10px;
  letter-spacing: 0.08em;
  color: #E8E4E2;
  text-transform: uppercase;
}
.bp-card3d-tag {
  font-family: var(--font-mono);
  font-size: 9px;
  letter-spacing: 0.14em;
  color: #E4573D;
  text-transform: uppercase;
}
.bp-card3d-hero-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 8px 0 4px;
  position: relative;
  z-index: 2;
}
.bp-card3d-pos {
  font-family: var(--font-display);
  font-size: 46px;
  line-height: 0.9;
  color: #E4573D;
  font-variant-numeric: tabular-nums;
}
.bp-card3d-stage--compact .bp-card3d-pos {
  font-size: 34px;
}
.bp-card3d-badge {
  display: inline-block;
  padding: 3px 7px;
  background: #E4573D;
  color: #050505;
  font-family: var(--font-mono);
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.bp-card3d-photo {
  position: relative;
  width: 100%;
  flex: 1;
  min-height: 112px;
  margin: 8px 0;
  border: 1px solid #3A3533;
  background: #0e0a09;
  overflow: hidden;
  z-index: 2;
}
.bp-card3d-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.bp-card3d-silhouette {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: #0e0a09;
  background-image: url('/assets/brand/crosshatch-pattern.svg');
  background-repeat: repeat;
  background-size: 32px 32px;
}
.bp-card3d-meta {
  border-top: 1px solid #2A2625;
  padding-top: 8px;
  position: relative;
  z-index: 2;
}
.bp-card3d-name {
  font-family: var(--font-display);
  font-size: 13px;
  line-height: 1.15;
  color: #E8E4E2;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bp-card3d-handle {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.12em;
  color: #E4573D;
  margin-top: 3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bp-card3d-stats {
  display: grid;
  grid-template-columns: 1.45fr 1fr;
  border-top: 1px solid #2A2625;
  margin-top: 8px;
  padding-top: 7px;
  gap: 8px;
}
.bp-card3d-stat-label {
  font-family: var(--font-mono);
  font-size: 8px;
  letter-spacing: 0.14em;
  color: #9A9590;
  text-transform: uppercase;
}
.bp-card3d-stat-val {
  font-family: var(--font-mono);
  font-size: 11px;
  color: #E8E4E2;
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-variant-numeric: tabular-nums;
}
.bp-card3d-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid #2A2625;
  padding-top: 7px;
  margin-top: 6px;
  font-family: var(--font-mono);
  font-size: 8px;
  letter-spacing: 0.12em;
  color: #9A9590;
  position: relative;
  z-index: 2;
}
.bp-card3d-qr-wrap {
  width: 136px;
  height: 136px;
  background: #E8E4E2;
  border: 2px solid #E4573D;
  padding: 6px;
  margin: 0 auto;
}
.bp-card3d-stage--compact .bp-card3d-qr-wrap {
  width: 96px;
  height: 96px;
}
.bp-card3d-qr-wrap img {
  width: 100%;
  height: 100%;
  display: block;
}
.bp-card3d-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 8px;
  font-family: var(--font-mono);
  font-size: 9px;
  letter-spacing: 0.14em;
  color: #9A9590;
  text-transform: uppercase;
}
@media (prefers-reduced-motion: reduce) {
  .bp-card3d-tilt,
  .bp-card3d-flipper {
    transition: none;
  }
}
`;

export const DriverCard3D: React.FC<DriverCard3DProps> = ({
  position,
  gender,
  name,
  handle,
  club,
  fiveKTime,
  photoUrl,
  locked = false,
  flipped,
  onToggleFlip,
  compact = false,
  shareUrl,
}) => {
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [localFlipped, setLocalFlipped] = useState(false);
  const [qrSrc, setQrSrc] = useState<string>('');
  const stageRef = useRef<HTMLDivElement>(null);

  const isFlipped = flipped !== undefined ? flipped : localFlipped;
  const posLabel = `P${String(Math.max(1, Math.min(100, position))).padStart(2, '0')}`;
  const cleanHandle = handle.trim()
    ? handle.trim().startsWith('@')
      ? handle.trim().toUpperCase()
      : `@${handle.trim().toUpperCase()}`
    : '@YOURHANDLE';
  const displayName = (name.trim() || 'YOUR NAME').toUpperCase();
  const displayClub = (club.trim() || 'INDEPENDENT').toUpperCase();
  const displayTime = fiveKTime.trim() || '--:--';
  const targetUrl =
    shareUrl ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}#grid`
      : 'https://www.district.in/events/bhag-prix-buy-tickets');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(targetUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#050505', light: '#E8E4E2' },
    })
      .then((url) => {
        if (active) setQrSrc(url);
      })
      .catch(() => {
        if (active) setQrSrc('');
      });
    return () => {
      active = false;
    };
  }, [targetUrl]);

  const handleMove = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const px = (clientX - rect.left) / rect.width - 0.5;
    const py = (clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -py * 14,
      ry: px * 16,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  const handleToggle = () => {
    if (onToggleFlip) {
      onToggleFlip();
    } else {
      setLocalFlipped((f) => !f);
    }
  };

  return (
    <div
      ref={stageRef}
      className={`bp-card3d-stage${compact ? ' bp-card3d-stage--compact' : ''}`}
      onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
      onMouseLeave={resetTilt}
      onTouchMove={(e) => {
        const t = e.touches[0];
        if (t) handleMove(t.clientX, t.clientY);
      }}
      onTouchEnd={resetTilt}
    >
      <style>{CARD_STYLES}</style>
      <div
        className="bp-card3d-tilt"
        role="button"
        tabIndex={0}
        aria-label={`Driver card preview for ${posLabel}. Tap to flip.`}
        onClick={handleToggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleToggle();
          }
        }}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        <div className="bp-card3d-flipper" data-flipped={isFlipped ? 'true' : 'false'}>
          {/* FRONT FACE */}
          <div className="bp-card3d-face">
            <div>
              <div className="bp-card3d-top">
                <span className="bp-card3d-brand">BHAG PRIX</span>
                <span className="bp-card3d-tag">{locked ? 'LOCKED' : 'PREVIEW'}</span>
              </div>
              <div className="bp-card3d-hero-row">
                <span className="bp-card3d-pos">{posLabel}</span>
                <span className="bp-card3d-badge">
                  {gender === 'men' ? "MEN'S" : "WOMEN'S"}
                </span>
              </div>
            </div>

            <div className="bp-card3d-photo">
              {photoUrl ? (
                <img src={photoUrl} alt={displayName} />
              ) : (
                <div className="bp-card3d-silhouette">
                  <div
                    style={{
                      width: 56,
                      height: 52,
                      border: '1px solid #E4573D',
                      background: '#050505',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <div style={{ width: 38, height: 8, background: '#E4573D' }} />
                  </div>
                  <div
                    style={{
                      width: 96,
                      height: 36,
                      marginTop: 6,
                      border: '1px solid #3A3533',
                      background: '#050505',
                    }}
                  />
                  <span
                    className="mono"
                    style={{ fontSize: 8, color: '#9A9590', marginTop: 10 }}
                  >
                    {posLabel} · PHOTO
                  </span>
                </div>
              )}
            </div>

            <div className="bp-card3d-meta">
              <div className="bp-card3d-name">{displayName}</div>
              <div className="bp-card3d-handle">{cleanHandle}</div>
              <div className="bp-card3d-stats">
                <div style={{ minWidth: 0 }}>
                  <div className="bp-card3d-stat-label">CLUB</div>
                  <div className="bp-card3d-stat-val">{displayClub}</div>
                </div>
                <div>
                  <div className="bp-card3d-stat-label">AVG 5K</div>
                  <div className="bp-card3d-stat-val" style={{ color: '#E4573D' }}>
                    {displayTime}
                  </div>
                </div>
              </div>
              <div className="bp-card3d-foot">
                <span>{RACE_DATE_SHORT}</span>
                <span>{VENUE_NAME}</span>
              </div>
            </div>
          </div>

          {/* BACK FACE */}
          <div className="bp-card3d-face bp-card3d-back">
            <div className="bp-card3d-top">
              <span className="bp-card3d-brand">VERIFIED</span>
              <span className="bp-card3d-tag">{posLabel} / 100</span>
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                gap: compact ? 10 : 16,
                position: 'relative',
                zIndex: 2,
                textAlign: 'center',
              }}
            >
              <div
                className="mono"
                style={{ fontSize: 10, color: '#E4573D', letterSpacing: '0.16em' }}
              >
                {locked ? 'POSITION LOCKED' : 'LIVE QR PREVIEW'}
              </div>
              <div className="bp-card3d-qr-wrap">
                {qrSrc ? (
                  <img src={qrSrc} alt={`QR link for ${posLabel}`} />
                ) : (
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      background: '#050505',
                      border: '1px solid #3A3533',
                    }}
                  />
                )}
              </div>
              <div>
                <div
                  className="display"
                  style={{ fontSize: compact ? 12 : 16, color: '#E8E4E2', lineHeight: 1.25 }}
                >
                  THINK YOU CAN
                  <br />
                  <span style={{ color: '#E4573D' }}>BEAT ME?</span>
                </div>
                <div
                  className="mono"
                  style={{ fontSize: 9, color: '#9A9590', marginTop: 8 }}
                >
                  {displayName} · {displayTime}
                </div>
              </div>
            </div>

            <div className="bp-card3d-foot">
              <span>{CITY_NAME}</span>
              <span>{RACE_DATE_SHORT}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bp-card3d-hint">
        <RotateCw size={11} strokeWidth={1.5} />
        <span>TAP CARD TO FLIP · TILT TO INSPECT</span>
      </div>
    </div>
  );
};
