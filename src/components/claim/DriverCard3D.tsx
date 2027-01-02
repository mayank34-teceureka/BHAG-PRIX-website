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
  touch-action: pan-y;
}
.bp-card3d-stage--compact {
  max-width: 212px;
}
.bp-card3d-tilt {
  position: relative;
  width: 100%;
  aspect-ratio: 9 / 14;
  transform-style: preserve-3d;
  transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
  cursor: pointer;
  touch-action: pan-y;
}
.bp-card3d-tilt[data-tilting="true"] {
  transition: transform 70ms linear;
}
.bp-card3d-tilt[data-recoil="true"] {
  animation: bp-card-recoil 320ms cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes bp-card-recoil {
  0% { transform: scale(1) translateZ(0); }
  28% { transform: scale(0.955) translateY(5px); }
  64% { transform: scale(1.02) translateY(-2px); }
  100% { transform: scale(1) translateY(0); }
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
  box-shadow: 0 22px 48px rgba(0, 0, 0, 0.65);
}
.bp-card3d-shine {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 6;
  opacity: var(--glare-opacity, 0);
  background:
    radial-gradient(
      260px circle at var(--glare-x, 50%) var(--glare-y, 50%),
      rgba(255, 232, 224, 0.30) 0%,
      rgba(228, 87, 61, 0.22) 26%,
      rgba(228, 87, 61, 0.05) 48%,
      transparent 72%
    ),
    linear-gradient(
      118deg,
      transparent 20%,
      rgba(255, 244, 236, 0.14) 46%,
      rgba(228, 87, 61, 0.18) 52%,
      transparent 74%
    );
  background-position: 0 0, var(--sheen-pos, 0%) 0;
  mix-blend-mode: screen;
  transition: opacity 260ms ease;
}
.bp-card3d-rim {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 7;
  opacity: var(--glare-opacity, 0);
  border: 1px solid rgba(255, 224, 212, 0.55);
  mask-image: radial-gradient(200px circle at var(--glare-x, 50%) var(--glare-y, 50%), #000 0%, transparent 75%);
  -webkit-mask-image: radial-gradient(200px circle at var(--glare-x, 50%) var(--glare-y, 50%), #000 0%, transparent 75%);
  transition: opacity 260ms ease;
}
.bp-card3d-stamp {
  position: absolute;
  top: 46%;
  left: 50%;
  z-index: 8;
  padding: 8px 16px;
  border: 3px solid #E4573D;
  background: rgba(5, 5, 5, 0.88);
  color: #E4573D;
  font-family: var(--font-display);
  font-size: 20px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  white-space: nowrap;
  pointer-events: none;
  transform: translate(-50%, -50%) rotate(-12deg) scale(1);
  box-shadow: 0 0 0 2px #050505, 0 0 0 3.5px rgba(228, 87, 61, 0.7), 0 8px 28px rgba(0, 0, 0, 0.7);
}
.bp-card3d-stamp[data-animate="true"] {
  animation: bp-stamp-slam 540ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
@keyframes bp-stamp-slam {
  0% {
    transform: translate(-50%, -50%) rotate(-24deg) scale(2.8);
    opacity: 0;
  }
  38% {
    transform: translate(-50%, -50%) rotate(-10deg) scale(0.9);
    opacity: 1;
  }
  62% {
    transform: translate(-50%, -50%) rotate(-13deg) scale(1.06);
    opacity: 1;
  }
  100% {
    transform: translate(-50%, -50%) rotate(-12deg) scale(1);
    opacity: 0.96;
  }
}
.bp-card3d-stage--compact .bp-card3d-stamp {
  font-size: 15px;
  padding: 6px 12px;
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
  font-size: 12px;
  letter-spacing: 0.08em;
  color: #E8E4E2;
  text-transform: uppercase;
}
.bp-card3d-tag {
  font-family: var(--font-mono);
  font-size: 12px;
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
  font-size: 12px;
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
  font-size: 12px;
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
  font-size: 12px;
  letter-spacing: 0.14em;
  color: #C4BEB8;
  text-transform: uppercase;
}
.bp-card3d-stat-val {
  font-family: var(--font-mono);
  font-size: 12px;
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
  font-size: 12px;
  letter-spacing: 0.12em;
  color: #C4BEB8;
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
  font-size: 12px;
  letter-spacing: 0.14em;
  color: #C4BEB8;
  text-transform: uppercase;
}
@media (prefers-reduced-motion: reduce) {
  .bp-card3d-tilt,
  .bp-card3d-flipper,
  .bp-card3d-shine,
  .bp-card3d-rim {
    transition: none;
  }
  .bp-card3d-tilt[data-recoil="true"],
  .bp-card3d-stamp[data-animate="true"] {
    animation: none;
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
  const [tilt, setTilt] = useState<{ rx: number; ry: number; gx: number; gy: number; active: boolean }>({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    active: false,
  });
  const [localFlipped, setLocalFlipped] = useState(false);
  const [qrSrc, setQrSrc] = useState<string>('');
  const [stampAnimKey, setStampAnimKey] = useState(0);
  const prevLockedRef = useRef(locked);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (locked && !prevLockedRef.current) {
      setStampAnimKey((k) => k + 1);
    }
    prevLockedRef.current = locked;
  }, [locked]);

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
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const px = nx - 0.5;
    const py = ny - 0.5;
    setTilt({
      rx: -py * 18,
      ry: px * 20,
      gx: nx * 100,
      gy: ny * 100,
      active: true,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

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
        data-tilting={tilt.active ? 'true' : 'false'}
        data-recoil={stampAnimKey > 0 ? 'true' : 'false'}
        key={stampAnimKey > 0 ? `card-recoil-${stampAnimKey}` : 'card-static'}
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
        style={
          {
            transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
            '--glare-x': `${tilt.gx.toFixed(1)}%`,
            '--glare-y': `${tilt.gy.toFixed(1)}%`,
            '--sheen-pos': `${(tilt.gx * 1.4 - 20).toFixed(1)}%`,
            '--glare-opacity': tilt.active ? 1 : 0,
          } as React.CSSProperties
        }
      >
        <div className="bp-card3d-flipper" data-flipped={isFlipped ? 'true' : 'false'}>
          {/* FRONT FACE */}
          <div className="bp-card3d-face">
            <div className="bp-card3d-shine" aria-hidden="true" />
            <div className="bp-card3d-rim" aria-hidden="true" />
            {locked && (
              <div
                key={`stamp-${stampAnimKey}`}
                className="bp-card3d-stamp"
                data-animate={stampAnimKey > 0 ? 'true' : 'false'}
                aria-hidden="true"
              >
                LOCKED · {posLabel}
              </div>
            )}
            <div>
              <div className="bp-card3d-top">
                <span className="bp-card3d-brand">KINETIC PRIX</span>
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
                    style={{ fontSize: 12, color: '#C4BEB8', marginTop: 10 }}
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
            <div className="bp-card3d-shine" aria-hidden="true" />
            <div className="bp-card3d-rim" aria-hidden="true" />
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
                style={{ fontSize: 12, color: '#E4573D', letterSpacing: '0.16em' }}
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
                  style={{ fontSize: 12, color: '#C4BEB8', marginTop: 8 }}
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
