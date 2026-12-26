import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Lando Norris-inspired scroll choreography powered by GSAP ScrollTrigger:
 * 1. Scrubbed hero wordmark split & depth scale-down (BHAG -> left, PRIX -> right)
 * 2. Scrubbed 21 FEB 2027 monumental zoom-in impact block
 * 3. Masked horizontal editorial curtain wipes & side-sliding text reveals
 * 4. Desktop pinned horizontal Off-Track film strip driven by vertical scroll
 * 5. Scroll-velocity reactive skew on marquee ribbons & headlines
 * Transform/opacity/clip-path ONLY, exact reverse scroll, reduced-motion safe.
 */
export function initScrollReveals(): () => void {
  if (typeof window === 'undefined') return () => undefined;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return () => undefined;
  }

  let velocitySkewRaf = 0;
  let lastY = window.scrollY;
  let skew = 0;
  const isPhone = window.innerWidth < 768;
  const slideDist = isPhone ? 32 : 68;

  const ctx = gsap.context(() => {
    // 1. HERO SCRUBBED SPLIT (landonorris.com signature exit)
    const heroEl = document.getElementById('hero');
    const heroBhag = document.querySelector('[data-hero-line="bhag"]');
    const heroPrix = document.querySelector('[data-hero-line="prix"]');
    const heroMeta = document.querySelector('.bp-ch00-bottom-row');
    if (heroEl && heroBhag && heroPrix) {
      const heroTl = gsap.timeline({
        scrollTrigger: {
          trigger: heroEl,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.65,
        },
      });
      heroTl
        .to(heroBhag, { xPercent: -14, scale: 0.88, opacity: 0.25, ease: 'none' }, 0)
        .to(heroPrix, { xPercent: 14, scale: 0.88, opacity: 0.2, ease: 'none' }, 0);
      if (heroMeta) {
        heroTl.to(heroMeta, { y: -42, opacity: 0.15, ease: 'none' }, 0);
      }
    }

    // 2. MANIFESTO 21 FEB 2027 ZOOM-PUSH IMPACT
    const dateBlock = document.querySelector('.bp-ch01-date-block');
    if (dateBlock) {
      gsap.fromTo(
        dateBlock,
        { scale: 0.82, y: 50, opacity: 0.2 },
        {
          scale: 1,
          y: 0,
          opacity: 1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: dateBlock,
            start: 'top 95%',
            end: 'center 52%',
            scrub: 0.7,
          },
        }
      );
      const cols = dateBlock.querySelectorAll(':scope > div');
      if (cols.length === 3) {
        gsap.fromTo(
          cols[0],
          { x: -70 },
          {
            x: 0,
            ease: 'power2.out',
            scrollTrigger: { trigger: dateBlock, start: 'top 95%', end: 'center 52%', scrub: 0.7 },
          }
        );
        gsap.fromTo(
          cols[2],
          { x: 70 },
          {
            x: 0,
            ease: 'power2.out',
            scrollTrigger: { trigger: dateBlock, start: 'top 95%', end: 'center 52%', scrub: 0.7 },
          }
        );
      }
    }

    // 3. SAFETY CAR STAGE DRAMATIC SIDE-CURTAIN REVEAL
    const carStage = document.getElementById('safety-car-stage');
    if (carStage) {
      gsap.fromTo(
        carStage,
        { clipPath: 'inset(0 8% 0 8%)', scale: 0.96 },
        {
          clipPath: 'inset(0 0% 0 0%)',
          scale: 1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: carStage,
            start: 'top 90%',
            end: 'top 35%',
            scrub: 0.65,
          },
        }
      );
    }

    // 3b. STARTING GRID (04 / THE GRID) — SIDEWAYS SLIDE-IN ON SCROLL
    const gridWrap = document.querySelector<HTMLElement>('.bp-ch04-tunnel-wrap');
    const gridTower = document.querySelector<HTMLElement>('.bp-ch04-tower');
    if (gridWrap) {
      gsap.fromTo(
        gridWrap,
        { x: -72, opacity: 0.15 },
        {
          x: 0,
          opacity: 1,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: gridWrap,
            start: 'top 92%',
            end: 'top 42%',
            scrub: 0.65,
          },
        }
      );
    }
    if (gridTower) {
      gsap.fromTo(
        gridTower,
        { x: 72, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.72,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: gridTower,
            start: 'top 90%',
            end: 'bottom 10%',
            toggleActions: 'play reverse play reverse',
          },
        }
      );
    }

    // Alternate rows of grid plates slide in sharply from LEFT & RIGHT as you scroll!
    const gridPlates = Array.from(document.querySelectorAll<HTMLElement>('.bp-ch04-matrix > *'));
    if (gridPlates.length > 0) {
      const cols = window.innerWidth <= 560 ? 2 : window.innerWidth <= 1023 ? 4 : 5;
      for (let i = 0; i < gridPlates.length; i += cols) {
        const row = gridPlates.slice(i, i + cols);
        const rowIndex = Math.floor(i / cols);
        const fromLeft = rowIndex % 2 === 0;
        gsap.fromTo(
          row,
          { x: fromLeft ? -slideDist : slideDist, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: isPhone ? 0.45 : 0.58,
            stagger: isPhone ? 0.02 : 0.035,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: row[0],
              start: 'top 95%',
              end: 'bottom 4%',
              toggleActions: 'play reverse play reverse',
            },
          }
        );
      }
    }

    // 3c. GRID ARCHIVE (05 / HELMET WALL) — SIDEWAYS CARD REVEAL
    const archiveCards = Array.from(document.querySelectorAll<HTMLElement>('.bp-ch05-grid > *'));
    if (archiveCards.length > 0) {
      const cols = window.innerWidth < 768 ? 2 : 5;
      for (let i = 0; i < archiveCards.length; i += cols) {
        const row = archiveCards.slice(i, i + cols);
        const fromLeft = Math.floor(i / cols) % 2 === 0;
        gsap.fromTo(
          row,
          { x: fromLeft ? -slideDist : slideDist, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: isPhone ? 0.45 : 0.56,
            stagger: isPhone ? 0.02 : 0.03,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: row[0],
              start: 'top 94%',
              end: 'bottom 4%',
              toggleActions: 'play reverse play reverse',
            },
          }
        );
      }
    }

    // 4. DESKTOP PINNED HORIZONTAL OFF-TRACK FILM STRIP (Lando signature!)
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      const stripWrap = document.getElementById('offtrack-pin-wrap');
      const strip = document.querySelector<HTMLElement>('.bp-ch06-strip');
      if (!stripWrap || !strip) return;
      const getScrollAmt = () => Math.max(0, strip.scrollWidth - stripWrap.clientWidth + 32);
      if (getScrollAmt() < 60) return;

      gsap.to(strip, {
        x: () => -getScrollAmt(),
        ease: 'none',
        scrollTrigger: {
          trigger: stripWrap,
          start: 'top 14%',
          end: () => `+=${Math.max(420, getScrollAmt() * 0.95)}`,
          pin: true,
          scrub: 0.85,
          invalidateOnRefresh: true,
        },
      });
    });

    // 5. ALTERNATING SIDE-REVEAL & MASKED WIPE ON TEXT / CARDS / PHOTOS
    const tweens: Array<{ el: Element; fromX: number; fromY: number; wipe?: boolean }> = [];

    document.querySelectorAll('[data-reveal]').forEach((el) => {
      const dir = el.getAttribute('data-reveal');
      if (dir === 'left') tweens.push({ el, fromX: -slideDist, fromY: 0, wipe: !isPhone });
      else if (dir === 'right') tweens.push({ el, fromX: slideDist, fromY: 0, wipe: !isPhone });
      else tweens.push({ el, fromX: 0, fromY: isPhone ? 24 : 42 });
    });

    const autoTargets = document.querySelectorAll(
      'main section:not(#hero) h2, main section:not(#hero) h3, main section:not(#hero) .bp-ch03-stat-val, main section:not(#hero) .bp-ch06-photo-tile, main section:not(#hero) .bp-ch07-tier, main section:not(#hero) .bp-ch08-logo-cell'
    );
    autoTargets.forEach((el, idx) => {
      if (el.hasAttribute('data-reveal') || el.closest('#manifesto')) return;
      const fromX = idx % 2 === 0 ? -slideDist : slideDist;
      tweens.push({ el, fromX, fromY: isPhone ? 8 : 16 });
    });

    tweens.forEach(({ el, fromX, fromY, wipe }) => {
      const fromVars: gsap.TweenVars = { x: fromX, y: fromY, opacity: 0 };
      const toVars: gsap.TweenVars = {
        x: 0,
        y: 0,
        opacity: 1,
        duration: 0.78,
        ease: 'power3.out',
        clearProps: 'transform,clipPath',
        scrollTrigger: {
          trigger: el,
          start: 'top 90%',
          end: 'bottom 8%',
          toggleActions: 'play reverse play reverse',
        },
      };
      if (wipe && fromX < 0) {
        fromVars.clipPath = 'inset(0 30% 0 0)';
        toVars.clipPath = 'inset(0 0% 0 0)';
      } else if (wipe && fromX > 0) {
        fromVars.clipPath = 'inset(0 0 0 30%)';
        toVars.clipPath = 'inset(0 0 0 0%)';
      }
      gsap.fromTo(el, fromVars, toVars);
    });

    // 6. SUBTLE SCROLL-VELOCITY SKEW ON MARQUEE STRIPS & SECTION TITLES (Lando physics!)
    const marquees = Array.from(document.querySelectorAll<HTMLElement>('[data-scroll-marquee]'));
    const velocityTick = () => {
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;
      const targetSkew = Math.max(-5.5, Math.min(5.5, delta * 0.14));
      skew += (targetSkew - skew) * 0.16;
      const clampedSkew = Math.abs(skew) < 0.04 ? 0 : skew;
      marquees.forEach((m, i) => {
        const dir = i % 2 === 0 ? 1 : -1;
        m.style.transform = `skewX(${(clampedSkew * dir).toFixed(2)}deg)`;
      });
      velocitySkewRaf = requestAnimationFrame(velocityTick);
    };
    velocitySkewRaf = requestAnimationFrame(velocityTick);
  });

  return () => {
    cancelAnimationFrame(velocitySkewRaf);
    ctx.revert();
  };
}
