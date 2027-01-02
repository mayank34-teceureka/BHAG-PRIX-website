import React, { useCallback, useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine';

export interface SoundToggleProps {
  className?: string;
  style?: React.CSSProperties;
}

const STYLE_ID = 'bhag-sound-toggle-styles';

const COMPONENT_CSS = `
.bhag-sound-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 32px;
  padding: 5px 10px;
  border: 1px solid #3A3533;
  border-radius: 0;
  background: rgba(5, 5, 5, 0.82);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
  color: #C4BEB8;
  white-space: nowrap;
  cursor: pointer;
  pointer-events: auto;
  -webkit-tap-highlight-color: transparent;
  transition:
    border-color 140ms cubic-bezier(0.22, 1, 0.36, 1),
    color 140ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

.bhag-sound-toggle:hover {
  border-color: #E4573D;
  color: #E8E4E2;
}

.bhag-sound-toggle[aria-pressed='true'] {
  border-color: #E4573D;
  color: #E4573D;
}

.bhag-sound-toggle:focus-visible {
  outline: 2px solid #E8E4E2;
  outline-offset: 2px;
}

@media (max-width: 767px) {
  .bhag-sound-toggle {
    min-height: 44px;
    padding: 8px 12px;
    font-size: 12px;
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

export const SoundToggle: React.FC<SoundToggleProps> = ({ className = '', style }) => {
  injectStyles();

  const [enabled, setEnabled] = useState<boolean>(() => soundEngine.enabled);

  useEffect(() => {
    setEnabled(soundEngine.enabled);
    return soundEngine.subscribe(setEnabled);
  }, []);

  const handleToggle = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const next = !soundEngine.enabled;
    soundEngine.setEnabled(next, true);
  }, []);

  return (
    <button
      type="button"
      aria-pressed={enabled}
      aria-label={enabled ? 'Mute music and sound effects' : 'Play KINETIC PRIX music and sound effects'}
      className={`coral-chip bhag-sound-toggle ${className}`.trim()}
      style={style}
      onClick={handleToggle}
    >
      {enabled ? (
        <Volume2 size={14} strokeWidth={1.5} aria-hidden="true" />
      ) : (
        <VolumeX size={14} strokeWidth={1.5} aria-hidden="true" />
      )}
      <span>{enabled ? 'SOUND ON' : 'SOUND OFF'}</span>
    </button>
  );
};

export default SoundToggle;
