import React from 'react';
import { ArrowRight } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine';

export interface StickyClaimCTAProps {
  visible: boolean;
  onClick: () => void;
}

const STYLE_ID = 'bp-sticky-claim-styles';
const CSS = `
.bp-sticky-claim {
  position: fixed;
  right: calc(var(--hud-inset) + env(safe-area-inset-right));
  bottom: calc(64px + env(safe-area-inset-bottom));
  z-index: 48;
  min-height: 48px;
  padding: 0 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: #E4573D;
  color: #050505;
  border: 1px solid #E4573D;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  cursor: pointer;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease, background-color 140ms ease;
}
.bp-sticky-claim:hover {
  background: #E8E4E2;
  border-color: #E8E4E2;
}
.bp-sticky-claim:active {
  transform: scale(0.97);
}
.bp-sticky-claim[data-visible="false"] {
  opacity: 0;
  transform: translateY(16px);
  pointer-events: none;
}
@media (max-width: 767px) {
  .bp-sticky-claim {
    left: 12px;
    right: 12px;
    bottom: calc(52px + env(safe-area-inset-bottom));
    min-height: 48px;
    width: auto;
  }
}
`;

export const StickyClaimCTA: React.FC<StickyClaimCTAProps> = ({ visible, onClick }) => {
  if (typeof document !== 'undefined' && !document.getElementById(STYLE_ID)) {
    const el = document.createElement('style');
    el.id = STYLE_ID;
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  return (
    <button
      type="button"
      className="bp-sticky-claim"
      data-visible={visible ? 'true' : 'false'}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      onClick={() => {
        soundEngine.playTick(760, 0.04);
        onClick();
      }}
    >
      <span>CLAIM YOUR SLOT</span>
      <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
    </button>
  );
};
