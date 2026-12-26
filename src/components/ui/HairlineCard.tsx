import React from 'react';

export interface HairlineCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  /** Keep the coral top rule permanently active (e.g. featured/recommended card) */
  active?: boolean;
  /** Uniform padding token; defaults to 24px (4px grid) */
  padding?: string;
}

const STYLE_ID = 'bhag-hairline-card-styles';

const COMPONENT_CSS = `
.bhag-hairline-card {
  position: relative;
  background: #0b0b0b;
  border: 1px solid #2A2625;
  border-radius: 0;
  transition: border-color 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

.bhag-hairline-card::before {
  content: '';
  position: absolute;
  top: -1px;
  left: -1px;
  right: -1px;
  height: 2px;
  background: #E4573D;
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
  pointer-events: none;
}

.bhag-hairline-card:hover,
.bhag-hairline-card:focus-within {
  border-color: #3A3533;
}

.bhag-hairline-card:hover::before,
.bhag-hairline-card:focus-within::before,
.bhag-hairline-card[data-active='true']::before {
  transform: scaleX(1);
}

.bhag-hairline-card[data-active='true'] {
  border-color: #3A3533;
}
`;

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = COMPONENT_CSS;
  document.head.appendChild(el);
}

export const HairlineCard: React.FC<HairlineCardProps> = ({
  children,
  active = false,
  padding = '24px',
  className = '',
  style,
  ...rest
}) => {
  injectStyles();

  return (
    <div
      className={`bhag-hairline-card ${className}`.trim()}
      data-active={active ? 'true' : 'false'}
      style={{ padding, ...style }}
      {...rest}
    >
      {children}
    </div>
  );
};

export default HairlineCard;
