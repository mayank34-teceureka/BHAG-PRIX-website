import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

import { MasterCanvas } from './components/canvas/MasterCanvas';
import { FixedHUD } from './components/hud/FixedHUD';
import { StickyClaimCTA } from './components/hud/StickyClaimCTA';
import { CrosshatchOverlay } from './components/ui/CrosshatchOverlay';
import { MarqueeStrip } from './components/ui/MarqueeStrip';
import { IntroLoader } from './components/ui/IntroLoader';
import { ClaimOverlay } from './components/claim/ClaimOverlay';

import { Ch00HeroNotify } from './components/chapters/Ch00HeroNotify';
import { Ch01Manifesto } from './components/chapters/Ch01Manifesto';
import { Ch02Arena } from './components/chapters/Ch02Arena';
import { Ch03Format } from './components/chapters/Ch03Format';
import { Ch04Grid } from './components/chapters/Ch04Grid';
import { Ch05Archive } from './components/chapters/Ch05Archive';
import { Ch06OffTrack } from './components/chapters/Ch06OffTrack';
import { Ch07KitTickets } from './components/chapters/Ch07KitTickets';
import { Ch08Partners } from './components/chapters/Ch08Partners';
import { Ch09LightsOutFooter } from './components/chapters/Ch09LightsOutFooter';

import { CHAPTERS } from './data/raceData';
import {
  INITIAL_CLAIMS,
  STORAGE_KEY,
  type GenderGrid,
  type GridClaim,
} from './data/mockGridData';
import { detectDeviceProfile } from './lib/deviceCapability';
import { soundEngine } from './lib/soundEngine';
import { initScrollReveals } from './lib/scrollReveals';

gsap.registerPlugin(ScrollTrigger);

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };
  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function normalizeClubName(club: string): string {
  const up = club.toUpperCase();
  if (up === 'THE BHAG CLUB') return 'THE KINETIC CLUB';
  if (up === 'BHAGLORE') return 'KINETIC BLR';
  return club;
}

function loadSavedClaims(): Record<GenderGrid, Record<number, GridClaim>> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_CLAIMS;
    const parsed = JSON.parse(raw) as Record<GenderGrid, Record<number, GridClaim>>;
    if (parsed && parsed.men && parsed.women) {
      (['men', 'women'] as GenderGrid[]).forEach((g) => {
        Object.values(parsed[g]).forEach((c) => {
          if (c && typeof c.club === 'string') c.club = normalizeClubName(c.club);
        });
      });
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_CLAIMS;
}

export default function App() {
  const profile = useMemo(() => detectDeviceProfile(), []);
  const [webglActive, setWebglActive] = useState(profile.hasWebGL);
  const [progress, setProgress] = useState(0);
  const [activeChapterLabel, setActiveChapterLabel] = useState(CHAPTERS[0].hudLabel);
  const [gender, setGender] = useState<GenderGrid>('men');
  const [claims, setClaims] = useState<Record<GenderGrid, Record<number, GridClaim>>>(loadSavedClaims);
  const [selectedPosition, setSelectedPosition] = useState<number | null>(null);
  const [focusingPosition, setFocusingPosition] = useState<number | null>(null);
  const [claimOpen, setClaimOpen] = useState(false);
  const [introDone, setIntroDone] = useState(profile.reducedMotion);
  const claimDelayRef = useRef<number | null>(null);

  const scrollProgressRef = useRef(0);
  const lenisRef = useRef<Lenis | null>(null);
  const lastChapterRef = useRef(CHAPTERS[0].index);

  // Sync claims to localStorage (TODO: Connect backend API)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(claims));
    } catch {
      // ignore quota errors
    }
  }, [claims]);

  // Master Lenis + GSAP ScrollTrigger scroll progress driver
  useEffect(() => {
    const updateFromScroll = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, window.scrollY / max));
      scrollProgressRef.current = p;
      setProgress(p);

      // Single source of truth: actual DOM section midpoint determines active HUD chapter
      const probeY = window.innerHeight * 0.42;
      let active = CHAPTERS[0];
      for (const c of CHAPTERS) {
        const el = document.getElementById(c.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY) {
          active = c;
          break;
        }
        if (rect.top <= probeY) active = c;
      }
      if (active.index !== lastChapterRef.current) {
        lastChapterRef.current = active.index;
        setActiveChapterLabel(active.hudLabel);
        soundEngine.playTick(440, 0.025);
      }
    };

    if (profile.reducedMotion) {
      window.addEventListener('scroll', updateFromScroll, { passive: true });
      updateFromScroll();
      return () => window.removeEventListener('scroll', updateFromScroll);
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.2,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', () => {
      ScrollTrigger.update();
      updateFromScroll();
    });

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Trigger initial sync
    updateFromScroll();
    window.addEventListener('resize', updateFromScroll, { passive: true });

    // Subtle ScrollTrigger refresh sync (chapter label handled deterministically in updateFromScroll)
    const triggers = CHAPTERS.map((c) => {
      const el = document.getElementById(c.id);
      if (!el) return null;
      return ScrollTrigger.create({
        trigger: el,
        start: 'top bottom',
        end: 'bottom top',
      });
    });

    const cleanupReveals = initScrollReveals();
    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 500);

    return () => {
      window.clearTimeout(refreshTimer);
      cleanupReveals();
      triggers.forEach((t) => t?.kill());
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
      window.removeEventListener('resize', updateFromScroll);
    };
  }, [profile.reducedMotion]);

  // Play background anthem automatically on load whenever the browser allows autoplay;
  // otherwise keep listeners armed until the first real user gesture unlocks audio.
  useEffect(() => {
    soundEngine.tryAutoStart();

    const unlock = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('.bhag-sound-toggle')) return;
      if (soundEngine.enabled || soundEngine.isUserMuted()) {
        cleanup();
        return;
      }
      soundEngine.tryAutoStart();
    };

    const unsub = soundEngine.subscribe((enabled) => {
      if (enabled) cleanup();
    });

    const cleanup = () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('touchend', unlock, true);
      window.removeEventListener('click', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };

    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('touchend', unlock, { capture: true, passive: true });
    window.addEventListener('click', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true, passive: true });

    return () => {
      cleanup();
      unsub();
    };
  }, []);

  // Pause Lenis scroll while claim drawer or intro curtain is open
  useEffect(() => {
    if (claimOpen || !introDone) {
      lenisRef.current?.stop();
    } else {
      lenisRef.current?.start();
    }
  }, [claimOpen, introDone]);

  const scrollToId = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: 0, duration: 1.1 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  // Tap-to-lock choreography: click pulse -> card moves & rest of grid dims -> claim form slides in
  const handleOpenClaim = useCallback(
    (position: number) => {
      if (claimDelayRef.current !== null) {
        window.clearTimeout(claimDelayRef.current);
        claimDelayRef.current = null;
      }
      setSelectedPosition(position);
      soundEngine.playTick(820, 0.05);

      if (profile.reducedMotion || claimOpen) {
        setFocusingPosition(null);
        setClaimOpen(true);
        return;
      }

      setFocusingPosition(position);
      claimDelayRef.current = window.setTimeout(() => {
        setClaimOpen(true);
        setFocusingPosition(null);
        claimDelayRef.current = null;
      }, 380);
    },
    [claimOpen, profile.reducedMotion]
  );

  useEffect(() => {
    return () => {
      if (claimDelayRef.current !== null) window.clearTimeout(claimDelayRef.current);
    };
  }, []);

  const handleConfirmClaim = useCallback((claim: GridClaim) => {
    setClaims((prev) => {
      const genderMap = { ...prev[claim.gender] };
      // One claim per user per gender grid
      Object.keys(genderMap).forEach((k) => {
        if (genderMap[Number(k)]?.isUser) {
          delete genderMap[Number(k)];
        }
      });
      genderMap[claim.position] = { ...claim, isUser: true };
      return { ...prev, [claim.gender]: genderMap };
    });
  }, []);

  const userClaim = useMemo(() => {
    return Object.values(claims[gender]).find((c) => c.isUser);
  }, [claims, gender]);

  const showStickyClaim =
    introDone &&
    !claimOpen &&
    !activeChapterLabel.startsWith('00') &&
    !activeChapterLabel.startsWith('04');

  return (
    <div style={{ position: 'relative', minHeight: '100vh', background: 'var(--bg)' }}>
      {/* F1 Lights-Out Logo & Title Intro Animation */}
      {!introDone && (
        <IntroLoader onComplete={() => setIntroDone(true)} />
      )}

      {/* ONE CANVAS RULE — Single fixed WebGL context for Stadium + F1 Car + Dust */}
      {webglActive ? (
        <CanvasErrorBoundary fallback={null}>
          <MasterCanvas
            scrollProgressRef={scrollProgressRef}
            onWebGLFail={() => setWebglActive(false)}
          />
        </CanvasErrorBoundary>
      ) : null}

      {/* Non-interactive subtle dot/crosshatch texture */}
      <CrosshatchOverlay variant="dots" opacity={0.4} fixed />

      {/* Fixed Corner HUD (present on every chapter) */}
      <FixedHUD
        progress={progress}
        chapterLabel={activeChapterLabel}
        onHomeClick={() => scrollToId('hero')}
      />

      {/* Exact 10-Chapter Single-URL Scroll Journey */}
      <main style={{ position: 'relative', zIndex: 10 }}>
        <Ch00HeroNotify
          hasWebGL={webglActive}
          onEnterGrid={() => scrollToId('grid')}
        />
        <MarqueeStrip text="KINETIC PRIX · 21.02.2027 · JLN STADIUM · NEW DELHI" accent />
        <Ch01Manifesto />
        <Ch02Arena hasWebGL={webglActive} />
        <MarqueeStrip text="5K QUALIFIER · TOP 100 MEN · TOP 100 WOMEN · 1 MILE FINAL · SAFETY CAR START" reverse />
        <Ch03Format
          hasWebGL={webglActive}
          onViewGrid={() => scrollToId('grid')}
        />
        <Ch04Grid
          gender={gender}
          onGenderChange={setGender}
          claims={claims}
          selectedPosition={selectedPosition}
          focusingPosition={focusingPosition}
          onSelectPosition={handleOpenClaim}
          userClaim={userClaim}
        />
        <MarqueeStrip text="LOCK YOUR POSITION · P1 TO P100 · DEFEND IT ON RACE NIGHT" accent />
        <Ch05Archive
          gender={gender}
          onGenderChange={setGender}
          claims={claims}
          onSelectPosition={handleOpenClaim}
        />
        <Ch06OffTrack />
        <Ch07KitTickets
          onClaimEntry={() => {
            scrollToId('grid');
          }}
        />
        <Ch08Partners />
        <Ch09LightsOutFooter
          onClaimPosition={() => scrollToId('grid')}
        />
      </main>

      {/* Sticky primary action outside Hero and Grid */}
      <StickyClaimCTA
        visible={showStickyClaim}
        onClick={() => scrollToId('grid')}
      />

      {/* Tap-to-Lock Claim Overlay + 3D Tilt/Flip Driver Card */}
      <ClaimOverlay
        isOpen={claimOpen}
        position={selectedPosition}
        gender={gender}
        claims={claims[gender]}
        onClose={() => {
          setClaimOpen(false);
          setSelectedPosition(null);
        }}
        onConfirmClaim={handleConfirmClaim}
        onSelectPosition={(pos) => setSelectedPosition(pos)}
      />
    </div>
  );
}
