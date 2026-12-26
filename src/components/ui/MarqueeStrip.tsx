import React from 'react';

export interface MarqueeStripProps {
  text: string;
  accent?: boolean;
  reverse?: boolean;
}

const STYLE_ID = 'bp-marquee-styles';
const CSS = `
.bp-marquee {
  position: relative;
  width: 100%;
  overflow: hidden;
  border-top: 1px solid #2A2625;
  border-bottom: 1px solid #2A2625;
  background: #050505;
  padding: 14px 0;
  z-index: 12;
  user-select: none;
}
.bp-marquee--accent {
  border-top-color: #E4573D;
  border-bottom-color: #E4573D;
}
.bp-marquee__track {
  display: flex;
  width: max-content;
  will-change: transform;
  animation: bp-marquee-scroll 26s linear infinite;
}
.bp-marquee--reverse .bp-marquee__track {
  animation-direction: reverse;
}
.bp-marquee__item {
  font-family: var(--font-display);
  font-size: clamp(0.95rem, 1.8vw, 1.45rem);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  white-space: nowrap;
  padding-right: 40px;
  color: #E8E4E2;
}
.bp-marquee--accent .bp-marquee__item {
  color: #E4573D;
}
.bp-marquee__sep {
  color: #7A2216;
  margin-left: 40px;
}
@keyframes bp-marquee-scroll {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}
@media (prefers-reduced-motion: reduce) {
  .bp-marquee__track {
    animation: none;
  }
}
`;

export const MarqueeStrip: React.FC<MarqueeStripProps> = ({
  text,
  accent = false,
  reverse = false,
}) => {
  if (typeof document !== 'undefined' && !document.getElementById(STYLE_ID)) {
    const el = document.createElement('style');
    el.id = STYLE_ID;
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  const chunks = Array.from({ length: 8 }, (_, i) => i);

  return (
    <div
      className={`bp-marquee${accent ? ' bp-marquee--accent' : ''}${reverse ? ' bp-marquee--reverse' : ''}`}
      data-scroll-marquee="true"
      aria-hidden="true"
    >
      <div className="bp-marquee__track">
        {chunks.map((i) => (
          <span key={i} className="bp-marquee__item">
            {text}
            <span className="bp-marquee__sep">//</span>
          </span>
        ))}
      </div>
    </div>
  );
};
