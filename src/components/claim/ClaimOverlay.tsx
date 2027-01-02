import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, ArrowLeft, Upload, X, Swords, Flag } from 'lucide-react';
import type { GenderGrid, GridClaim } from '../../data/mockGridData';
import { PARTNER_CLUBS } from '../../data/raceData';
import { soundEngine } from '../../lib/soundEngine';
import { TacticalButton } from '../ui/TacticalButton';
import { ClaimInput } from '../ui/ClaimInput';
import { DriverCard3D } from './DriverCard3D';
import { downloadDriverCardPng } from './exportDriverCard';

export interface ClaimOverlayProps {
  isOpen: boolean;
  position: number | null;
  gender: GenderGrid;
  claims: Record<number, GridClaim>;
  onClose: () => void;
  onConfirmClaim: (claim: GridClaim) => void;
  onSelectPosition?: (pos: number) => void;
}

type OverlayStep = 'taken' | 'form' | 'locked';

const OVERLAY_STYLES = `
.bp-overlay-backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-overlay);
  background: rgba(5, 5, 5, 0.86);
  display: flex;
  justify-content: flex-end;
  align-items: stretch;
  overflow: hidden;
  overscroll-behavior: contain;
}
.bp-overlay-sheet {
  position: relative;
  width: 100%;
  max-width: 880px;
  height: 100%;
  max-height: 100dvh;
  min-height: 0;
  background: #050505;
  border-left: 1px solid #E4573D;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: bp-drawer-in 260ms cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes bp-drawer-in {
  from { transform: translateX(110px); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
}
.bp-overlay-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #2A2625;
  flex-shrink: 0;
  background: #050505;
}
.bp-overlay-close {
  width: 44px;
  height: 44px;
  border: 1px solid #3A3533;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #E8E4E2;
  background: #0b0b0b;
  cursor: pointer;
}
.bp-overlay-close:hover {
  border-color: #E4573D;
  color: #E4573D;
}
.bp-overlay-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
  touch-action: pan-y;
  padding: 20px;
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 28px;
  align-items: start;
}
.bp-overlay-card-col {
  position: sticky;
  top: 0;
}
.bp-overlay-form-col {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}
.bp-overlay-club-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 6px;
}
.bp-club-chip {
  min-height: 36px;
  padding: 0 12px;
  border: 1px solid #3A3533;
  background: #0b0b0b;
  color: #C4BEB8;
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
}
.bp-club-chip:hover,
.bp-club-chip[data-active="true"] {
  border-color: #E4573D;
  color: #E8E4E2;
  background: #1a0c09;
}
.bp-overlay-upload {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border: 1px dashed #3A3533;
  padding: 12px 14px;
  background: #0b0b0b;
}
.bp-overlay-upload:hover {
  border-color: #E4573D;
}
.bp-overlay-footer {
  border-top: 1px solid #2A2625;
  padding: 14px 20px calc(14px + env(safe-area-inset-bottom));
  background: #050505;
  flex-shrink: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: flex-end;
  position: relative;
}
.bp-lock-shock {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 140px;
  height: 140px;
  border: 2px solid #E4573D;
  pointer-events: none;
  animation: bhag-shockwave 520ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
.bp-taken-box {
  border: 1px solid #3A3533;
  border-top: 2px solid #E4573D;
  background: #0b0b0b;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
@media (max-width: 767px) {
  .bp-overlay-backdrop {
    align-items: flex-end;
    justify-content: center;
  }
  .bp-overlay-sheet {
    max-width: 100%;
    height: 94dvh;
    border-left: none;
    border-top: 1px solid #E4573D;
    animation: bp-sheet-up 260ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  @keyframes bp-sheet-up {
    from { transform: translateY(48px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }
  .bp-overlay-body {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 18px;
    padding: 14px 16px 28px;
    min-height: 0;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
    touch-action: pan-y;
  }
  .bp-overlay-card-col {
    position: relative;
    flex-shrink: 0;
    width: 100%;
  }
  .bp-overlay-form-col {
    flex-shrink: 0;
    width: 100%;
  }
  .bp-overlay-footer {
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
  }
}
@media (prefers-reduced-motion: reduce) {
  .bp-overlay-sheet,
  .bp-lock-shock {
    animation: none;
  }
}
`;

function findNearestOpenSlot(targetPos: number, claims: Record<number, GridClaim>): number | null {
  for (let offset = 1; offset <= 100; offset++) {
    const down = targetPos - offset;
    const up = targetPos + offset;
    if (down >= 1 && !claims[down]) return down;
    if (up <= 100 && !claims[up]) return up;
  }
  return null;
}

function isValidFiveKTime(value: string): boolean {
  return /^\d{1,2}:[0-5]\d$/.test(value.trim());
}

export const ClaimOverlay: React.FC<ClaimOverlayProps> = ({
  isOpen,
  position,
  gender,
  claims,
  onClose,
  onConfirmClaim,
  onSelectPosition,
}) => {
  const [activePos, setActivePos] = useState<number>(1);
  const [step, setStep] = useState<OverlayStep>('form');
  const [isChallengeMode, setIsChallengeMode] = useState(false);
  const [challengedHandle, setChallengedHandle] = useState<string>('');
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [club, setClub] = useState('THE KINETIC CLUB');
  const [fiveKTime, setFiveKTime] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [cardFlipped, setCardFlipped] = useState(false);
  const [shockwaveKey, setShockwaveKey] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const [lockedClaim, setLockedClaim] = useState<GridClaim | null>(null);

  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const existingHolder = useMemo(
    () => (activePos ? claims[activePos] : undefined),
    [activePos, claims]
  );

  const nextOpenSlot = useMemo(
    () => findNearestOpenSlot(activePos, claims),
    [activePos, claims]
  );

  // Reset state whenever opened with a new position (avoid overwriting step/flip when claims updates after submit)
  const lastOpenedKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isOpen || position === null) {
      lastOpenedKeyRef.current = null;
      return;
    }
    const openKey = `${gender}-${position}`;
    if (lastOpenedKeyRef.current === openKey) return;
    lastOpenedKeyRef.current = openKey;

    setActivePos(position);
    const holder = claims[position];
    setErrors({});
    setDownloadStatus('idle');
    setCardFlipped(false);
    setLockedClaim(null);
    setIsChallengeMode(false);
    if (holder && !holder.isUser) {
      setStep('taken');
      setChallengedHandle(holder.handle);
    } else if (holder && holder.isUser) {
      setName(holder.name);
      setHandle(holder.handle);
      setClub(holder.club);
      setFiveKTime(holder.fiveKTime);
      setPhotoUrl(holder.photoUrl);
      setLockedClaim(holder);
      setStep('locked');
      // Show stamped front face first; user can tap to flip for QR back
      setCardFlipped(false);
    } else {
      setStep('form');
      setChallengedHandle('');
    }
    requestAnimationFrame(() => closeBtnRef.current?.focus());
  }, [isOpen, position, gender, claims]);

  // ESC key + body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen || position === null) return null;

  const posLabel = `P${String(activePos).padStart(2, '0')}`;
  const isMobilePreview = typeof window !== 'undefined' && window.innerWidth < 768;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, photo: 'MAX 6MB IMAGE' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
        setErrors((prev) => {
          const next = { ...prev };
          delete next.photo;
          return next;
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleJumpToOpen = () => {
    if (!nextOpenSlot) return;
    soundEngine.playTick(600, 0.04);
    setActivePos(nextOpenSlot);
    setIsChallengeMode(false);
    setChallengedHandle('');
    setStep('form');
    onSelectPosition?.(nextOpenSlot);
  };

  const handleStartChallenge = () => {
    soundEngine.playTick(440, 0.05);
    setIsChallengeMode(true);
    setStep('form');
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'REQUIRED';
    const cleanHandle = handle.trim().replace(/^@+/, '');
    if (!cleanHandle) nextErrors.handle = 'REQUIRED';
    if (!club.trim()) nextErrors.club = 'REQUIRED';
    if (!isValidFiveKTime(fiveKTime)) nextErrors.fiveKTime = 'USE MM:SS FORMAT (E.G. 19:45)';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      soundEngine.playTick(220, 0.06);
      return;
    }

    const claim: GridClaim = {
      position: activePos,
      gender,
      name: name.trim(),
      handle: `@${cleanHandle}`,
      club: club.trim().toUpperCase(),
      fiveKTime: fiveKTime.trim(),
      photoUrl,
      claimedAt: new Date().toISOString(),
      isUser: true,
      moderated: false,
    };

    setErrors({});
    setDownloadStatus('idle');
    setLockedClaim(claim);
    setShockwaveKey((k) => k + 1);
    soundEngine.playLockImpact();
    onConfirmClaim(claim);
    setStep('locked');
    // Keep front face visible so the LOCKED stamp slam plays right in front of the user
    setCardFlipped(false);
  };

  const handleDownload = async () => {
    const target = lockedClaim ?? {
      position: activePos,
      gender,
      name: name.trim() || 'RUNNER',
      handle: handle.trim() || '@runner',
      club: club.trim() || 'INDEPENDENT',
      fiveKTime: fiveKTime.trim() || '--:--',
      photoUrl,
    };
    setIsDownloading(true);
    setDownloadStatus('idle');
    soundEngine.playTick(720, 0.05);
    try {
      await downloadDriverCardPng({
        position: target.position,
        gender: target.gender,
        name: target.name,
        handle: target.handle,
        club: target.club,
        fiveKTime: target.fiveKTime,
        photoUrl: target.photoUrl,
        shareUrl: `${window.location.origin}${window.location.pathname}#grid`,
      });
      setDownloadStatus('saved');
    } catch {
      setDownloadStatus('error');
    } finally {
      setIsDownloading(false);
    }
  };

  const cardHolder =
    step === 'taken' && existingHolder
      ? existingHolder
      : lockedClaim ?? {
          name,
          handle,
          club,
          fiveKTime,
          photoUrl,
        };

  return (
    <div
      className="bp-overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Grid Slot ${posLabel} Claim Panel`}
      data-lenis-prevent
      data-lenis-prevent-wheel
      data-lenis-prevent-touch
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <style>{OVERLAY_STYLES}</style>
      <div
        className="bp-overlay-sheet"
        data-lenis-prevent
        data-lenis-prevent-wheel
        data-lenis-prevent-touch
      >
        {/* Header */}
        <div className="bp-overlay-header">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="mono" style={{ fontSize: 12, color: '#C4BEB8' }}>
              {gender === 'men' ? "MEN'S GRID" : "WOMEN'S GRID"} / {step === 'locked' ? 'CONFIRMED' : isChallengeMode ? 'RIVALRY CHALLENGE' : step === 'taken' ? 'SLOT OCCUPIED' : 'CLAIM SLOT'}
            </span>
            <span className="display" style={{ fontSize: 22, color: '#E8E4E2' }}>
              SLOT <span style={{ color: '#E4573D' }}>{posLabel}</span>
            </span>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="bp-overlay-close"
            onClick={onClose}
            aria-label="Close claim panel"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          className="bp-overlay-body"
          data-lenis-prevent
          data-lenis-prevent-wheel
          data-lenis-prevent-touch
        >
          {/* Live 3D Card Preview */}
          <div className="bp-overlay-card-col">
            <DriverCard3D
              position={activePos}
              gender={gender}
              name={cardHolder.name}
              handle={cardHolder.handle}
              club={cardHolder.club}
              fiveKTime={cardHolder.fiveKTime}
              photoUrl={cardHolder.photoUrl}
              locked={step === 'locked'}
              flipped={cardFlipped}
              onToggleFlip={() => setCardFlipped((f) => !f)}
              compact={isMobilePreview}
            />
          </div>

          {/* Right Panel: Taken / Form / Locked */}
          <div className="bp-overlay-form-col">
            {step === 'taken' && existingHolder && (
              <div className="bp-taken-box">
                <div>
                  <div className="mono" style={{ fontSize: 12, color: '#E4573D' }}>
                    CURRENTLY HELD BY
                  </div>
                  <div className="display" style={{ fontSize: 24, color: '#E8E4E2', marginTop: 6 }}>
                    {existingHolder.name}
                  </div>
                  <div className="mono" style={{ fontSize: 12, color: '#E4573D', marginTop: 4 }}>
                    {existingHolder.handle}
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 12,
                    borderTop: '1px solid #2A2625',
                    borderBottom: '1px solid #2A2625',
                    padding: '12px 0',
                  }}
                >
                  <div>
                    <div className="mono" style={{ fontSize: 12, color: '#C4BEB8' }}>CLUB</div>
                    <div className="mono" style={{ fontSize: 12, color: '#E8E4E2', marginTop: 4 }}>
                      {existingHolder.club}
                    </div>
                  </div>
                  <div>
                    <div className="mono" style={{ fontSize: 12, color: '#C4BEB8' }}>AVG 5K</div>
                    <div className="mono" style={{ fontSize: 16, color: '#E4573D', marginTop: 2 }}>
                      {existingHolder.fiveKTime}
                    </div>
                  </div>
                </div>

                <p style={{ fontSize: 16, color: '#C4BEB8', lineHeight: 1.55 }}>
                  This slot is already locked. Challenge {existingHolder.handle} on the track or jump directly to the nearest open slot on the grid.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <TacticalButton
                    variant="filled"
                    size="lg"
                    fullWidth
                    onClick={handleStartChallenge}
                  >
                    <Swords size={16} strokeWidth={1.5} />
                    <span>CHALLENGE {existingHolder.handle.toUpperCase()}</span>
                  </TacticalButton>

                  {nextOpenSlot !== null && (
                    <TacticalButton
                      variant="primary"
                      size="lg"
                      fullWidth
                      onClick={handleJumpToOpen}
                    >
                      <Flag size={16} strokeWidth={1.5} />
                      <span>CLAIM P{String(nextOpenSlot).padStart(2, '0')}</span>
                    </TacticalButton>
                  )}
                </div>
              </div>
            )}

            {step === 'form' && (
              <form id="bp-claim-form" onSubmit={handleSubmit} className="bp-overlay-form-col" noValidate>
                {isChallengeMode && challengedHandle && (
                  <div
                    style={{
                      border: '1px solid #E4573D',
                      background: '#1a0c09',
                      padding: '10px 12px',
                    }}
                  >
                    <span className="mono" style={{ fontSize: 12, color: '#E4573D' }}>
                      RIVALRY CLAIM · CHALLENGING {challengedHandle.toUpperCase()} FOR {posLabel}
                    </span>
                  </div>
                )}

                <ClaimInput
                  label="FULL NAME"
                  value={name}
                  onChange={(v) => {
                    setName(v);
                    if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                  }}
                  placeholder="E.G. ARJUN VERMA"
                  required
                  error={errors.name}
                  maxLength={40}
                />

                <ClaimInput
                  label="INSTAGRAM HANDLE"
                  value={handle}
                  onChange={(v) => {
                    setHandle(v);
                    if (errors.handle) setErrors((p) => ({ ...p, handle: '' }));
                  }}
                  placeholder="@YOURHANDLE"
                  required
                  error={errors.handle}
                  maxLength={32}
                />

                <div>
                  <ClaimInput
                    label="RUN CLUB"
                    value={club}
                    onChange={(v) => {
                      setClub(v);
                      if (errors.club) setErrors((p) => ({ ...p, club: '' }));
                    }}
                    placeholder="SELECT OR TYPE CLUB"
                    required
                    error={errors.club}
                    maxLength={40}
                  />
                  <div className="bp-overlay-club-chips" role="group" aria-label="Quick run club presets">
                    {PARTNER_CLUBS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className="bp-club-chip"
                        data-active={club.trim().toUpperCase() === preset}
                        onClick={() => {
                          setClub(preset);
                          soundEngine.playTick(540, 0.03);
                        }}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <ClaimInput
                  label="AVG 5K TIME (MM:SS)"
                  value={fiveKTime}
                  onChange={(v) => {
                    setFiveKTime(v);
                    if (errors.fiveKTime) setErrors((p) => ({ ...p, fiveKTime: '' }));
                  }}
                  placeholder="19:45"
                  required
                  error={errors.fiveKTime}
                  maxLength={5}
                />

                <div>
                  <div className="mono" style={{ fontSize: 12, color: '#C4BEB8', marginBottom: 8 }}>
                    RUNNER PHOTO (OPTIONAL · CLIENT-SIDE ONLY)
                  </div>
                  <div className="bp-overlay-upload">
                    <span className="mono" style={{ fontSize: 12, color: photoUrl ? '#E4573D' : '#C4BEB8' }}>
                      {photoUrl ? 'PHOTO LOADED' : 'NO FILE — USES SILHOUETTE'}
                    </span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {photoUrl && (
                        <button
                          type="button"
                          className="bp-club-chip"
                          onClick={() => {
                            setPhotoUrl(undefined);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                        >
                          CLEAR
                        </button>
                      )}
                      <button
                        type="button"
                        className="bp-club-chip"
                        data-active="true"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <Upload size={12} strokeWidth={1.5} />
                          UPLOAD
                        </span>
                      </button>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      style={{ display: 'none' }}
                    />
                  </div>
                  {errors.photo && (
                    <div className="mono" style={{ fontSize: 12, color: '#E4573D', marginTop: 6 }}>
                      {errors.photo}
                    </div>
                  )}
                </div>

                {/* Inline submit button directly under form inputs so it's impossible to miss on PC & mobile */}
                <div style={{ paddingTop: 4 }}>
                  <TacticalButton
                    type="submit"
                    variant="filled"
                    size="lg"
                    fullWidth
                  >
                    {isChallengeMode ? `GENERATE ${posLabel} CHALLENGE CARD` : 'GENERATE & LOCK CARD'}
                  </TacticalButton>
                </div>
              </form>
            )}

            {step === 'locked' && (
              <div className="bp-taken-box">
                <div className="mono" style={{ fontSize: 12, color: '#E4573D' }}>
                  21.02.2027 · JLN STADIUM
                </div>
                <div className="display" style={{ fontSize: 28, color: '#E8E4E2' }}>
                  {posLabel} <span style={{ color: '#E4573D' }}>LOCKED</span>
                </div>
                <p style={{ fontSize: 16, color: '#C4BEB8', lineHeight: 1.55 }}>
                  Your provisional grid slot is saved on this device. Export your 9:16 Story card and challenge your run club before race night.
                </p>

                <div
                  style={{
                    borderTop: '1px solid #2A2625',
                    paddingTop: 12,
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 10,
                  }}
                >
                  <div>
                    <div className="mono" style={{ fontSize: 12, color: '#C4BEB8' }}>DRIVER</div>
                    <div className="mono" style={{ fontSize: 12, color: '#E8E4E2', marginTop: 2 }}>
                      {cardHolder.name.toUpperCase()}
                    </div>
                  </div>
                  <div>
                    <div className="mono" style={{ fontSize: 12, color: '#C4BEB8' }}>5K SEED</div>
                    <div className="mono" style={{ fontSize: 14, color: '#E4573D', marginTop: 2 }}>
                      {cardHolder.fiveKTime}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
                  <TacticalButton
                    variant="filled"
                    size="lg"
                    fullWidth
                    onClick={handleDownload}
                    disabled={isDownloading}
                  >
                    <Download size={16} strokeWidth={1.5} />
                    <span>
                      {isDownloading
                        ? 'RENDERING PNG...'
                        : downloadStatus === 'saved'
                          ? 'CARD PNG DOWNLOADED'
                          : downloadStatus === 'error'
                            ? 'DOWNLOAD FAILED — RETRY'
                            : 'DOWNLOAD 9:16 STORY CARD'}
                    </span>
                  </TacticalButton>

                  <TacticalButton
                    variant="ghost"
                    size="lg"
                    fullWidth
                    onClick={onClose}
                  >
                    <ArrowLeft size={16} strokeWidth={1.5} />
                    <span>BACK TO GRID</span>
                  </TacticalButton>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Footer Submit Bar (keeps submit visible above mobile keyboard) */}
        {step === 'form' && (
          <div className="bp-overlay-footer">
            {shockwaveKey > 0 && <span key={shockwaveKey} className="bp-lock-shock" aria-hidden="true" />}
            <TacticalButton
              type="button"
              variant="ghost"
              size="lg"
              onClick={onClose}
            >
              CANCEL
            </TacticalButton>
            <TacticalButton
              type="submit"
              variant="filled"
              size="lg"
              onClick={() => handleSubmit()}
            >
              {isChallengeMode ? `GENERATE ${posLabel} CHALLENGE CARD` : 'GENERATE & LOCK CARD'}
            </TacticalButton>
          </div>
        )}
      </div>
    </div>
  );
};
