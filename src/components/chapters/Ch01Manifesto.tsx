import React, { useEffect, useRef, useState } from 'react';
import { CITY_NAME, VENUE_NAME } from '../../data/raceData';

const STATEMENT_WORDS: Array<{ text: string; accent?: boolean }> = [
  { text: '100' },
  { text: 'MEN.' },
  { text: '100' },
  { text: 'WOMEN.' },
  { text: 'ONE', accent: true },
  { text: 'MILE.', accent: true },
  { text: 'LIGHTS' },
  { text: 'OUT' },
  { text: 'IN' },
  { text: 'DELHI.', accent: true },
];

const CH01_STYLES = `
.bp-ch01 {
  position: relative;
  min-height: 110svh;
  justify-content: center;
  align-items: center;
  text-align: center;
  background: rgba(5, 5, 5, 0.72);
  border-top: 1px solid #2A2625;
}
.bp-ch01-wrap {
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 36px;
}
.bp-ch01-kicker {
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.16em;
  color: #C4BEB8;
  text-transform: uppercase;
}
.bp-ch01-statement {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.28em 0.36em;
  font-family: var(--font-display);
  font-size: clamp(1.8rem, 5.4vw, 4.9rem);
  line-height: 1.18;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  font-weight: 400;
  margin: 0;
}
.bp-ch01-word {
  transition: color 360ms cubic-bezier(0.22, 1, 0.36, 1);
  color: #9A948E;
}
.bp-ch01-word[data-lit="true"] {
  color: #E8E4E2;
}
.bp-ch01-word[data-lit="true"][data-accent="true"] {
  color: #E4573D;
}
.bp-ch01-divider {
  width: 96px;
  height: 1px;
  background: #E4573D;
}
.bp-ch01-signoff {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  max-width: 58ch;
}
.bp-ch01-date-block {
  width: 100%;
  max-width: 820px;
  border: 1px solid #3A3533;
  border-top: 2px solid #E4573D;
  background: #050505;
  padding: 28px 24px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  align-items: center;
}
.bp-ch01-date-num {
  font-family: var(--font-display);
  font-size: clamp(2.1rem, 5vw, 4.4rem);
  line-height: 0.95;
  color: #E8E4E2;
  font-variant-numeric: tabular-nums;
}
.bp-ch01-date-num--coral {
  color: #E4573D;
}
.bp-ch01-date-meta {
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.14em;
  color: #C4BEB8;
  text-transform: uppercase;
  margin-top: 8px;
}
@media (max-width: 767px) {
  .bp-ch01-date-block {
    grid-template-columns: 1fr;
    gap: 20px;
    padding: 22px 16px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .bp-ch01-word {
    color: #E8E4E2;
    transition: none;
  }
  .bp-ch01-word[data-accent="true"] {
    color: #E4573D;
  }
}
`;

export const Ch01Manifesto: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const [litCount, setLitCount] = useState<number>(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setLitCount(STATEMENT_WORDS.length);
      return;
    }

    const updateFromScroll = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.85;
      const end = vh * 0.2;
      const raw = (start - rect.top) / (start - end);
      const clamped = Math.max(0, Math.min(1, raw));
      setLitCount(Math.round(clamped * STATEMENT_WORDS.length));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          updateFromScroll();
        }
      },
      { threshold: [0, 0.2, 0.5, 0.8, 1] }
    );
    observer.observe(el);
    window.addEventListener('scroll', updateFromScroll, { passive: true });
    updateFromScroll();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', updateFromScroll);
    };
  }, []);

  return (
    <section
      id="manifesto"
      ref={sectionRef}
      className="chapter bp-ch01"
      aria-label="Manifesto — 21 February 2027"
    >
      <style>{CH01_STYLES}</style>
      <div className="chapter-inner bp-ch01-wrap">
        <div className="bp-ch01-kicker">01 / NIGHT RACE MANIFESTO</div>

        <h2 className="bp-ch01-statement">
          {STATEMENT_WORDS.map((word, idx) => (
            <span
              key={`${word.text}-${idx}`}
              className="bp-ch01-word"
              data-lit={idx < litCount ? 'true' : 'false'}
              data-accent={word.accent ? 'true' : 'false'}
            >
              {word.text}
            </span>
          ))}
        </h2>

        <div className="bp-ch01-divider" aria-hidden="true" />

        <div className="bp-ch01-signoff">
          <p style={{ fontSize: 16, color: '#C4BEB8', lineHeight: 1.6 }}>
            We built this for the Sunday crews who shut down roads at sunrise. Now we hand them a floodlit stadium, a starting grid, and five red lights.
          </p>
          <span className="mono" style={{ fontSize: 12, color: '#E8E4E2', marginTop: 6 }}>
            — JOY THAKUR · FOUNDER, THE KINETIC CLUB
          </span>
        </div>

        <div className="bp-ch01-date-block" aria-label="Race date 21 February 2027">
          <div>
            <div className="bp-ch01-date-num">21</div>
            <div className="bp-ch01-date-meta">SUNDAY</div>
          </div>
          <div style={{ borderLeft: '1px solid #2A2625', borderRight: '1px solid #2A2625' }}>
            <div className="bp-ch01-date-num bp-ch01-date-num--coral">FEB</div>
            <div className="bp-ch01-date-meta">{VENUE_NAME}</div>
          </div>
          <div>
            <div className="bp-ch01-date-num">2027</div>
            <div className="bp-ch01-date-meta">{CITY_NAME}</div>
          </div>
        </div>
      </div>
    </section>
  );
};
