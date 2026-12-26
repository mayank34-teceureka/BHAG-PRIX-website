import React, { useCallback } from 'react';
import { soundEngine } from '../../lib/soundEngine';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export interface SegmentedToggleProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options?: Array<SegmentedOption<T>>;
  ariaLabel?: string;
  fullWidth?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const STYLE_ID = 'bhag-segmented-toggle-styles';

const COMPONENT_CSS = `
.bhag-seg-toggle {
  display: inline-grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  border: 1px solid #3A3533;
  background: #050505;
  border-radius: 0;
}

.bhag-seg-toggle--full {
  display: grid;
  width: 100%;
}

.bhag-seg-toggle__tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 108px;
  min-height: 44px;
  padding: 0 20px;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: #9A9590;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color 140ms cubic-bezier(0.22, 1, 0.36, 1),
    color 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

.bhag-seg-toggle__tab + .bhag-seg-toggle__tab {
  border-left: 1px solid #3A3533;
}

.bhag-seg-toggle__tab:hover:not([aria-selected='true']) {
  color: #E8E4E2;
  background: #0b0b0b;
}

.bhag-seg-toggle__tab[aria-selected='true'] {
  background: #E4573D;
  color: #050505;
  font-weight: 700;
}

.bhag-seg-toggle__tab:focus-visible {
  outline: 2px solid #E8E4E2;
  outline-offset: -2px;
  z-index: 1;
}

.bhag-seg-toggle__count {
  font-size: 11px;
  opacity: 0.85;
}
`;

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = COMPONENT_CSS;
  document.head.appendChild(el);
}

const DEFAULT_OPTIONS: Array<SegmentedOption<'men' | 'women'>> = [
  { value: 'men', label: 'MEN' },
  { value: 'women', label: 'WOMEN' },
];

export function SegmentedToggle<T extends string = 'men' | 'women'>({
  value,
  onChange,
  options,
  ariaLabel = 'Division selector',
  fullWidth = false,
  className = '',
  style,
}: SegmentedToggleProps<T>) {
  injectStyles();

  const items = (options ?? (DEFAULT_OPTIONS as unknown as Array<SegmentedOption<T>>));

  const handleSelect = useCallback(
    (next: T) => {
      if (next !== value) {
        soundEngine.playTick(580, 0.03);
        onChange(next);
      }
    },
    [value, onChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') {
        return;
      }
      e.preventDefault();
      const idx = items.findIndex((item) => item.value === value);
      if (idx === -1) return;

      let nextIdx = idx;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % items.length;
      if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + items.length) % items.length;
      if (e.key === 'Home') nextIdx = 0;
      if (e.key === 'End') nextIdx = items.length - 1;

      const target = items[nextIdx];
      if (target) {
        handleSelect(target.value);
        const tabs = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
        tabs[nextIdx]?.focus();
      }
    },
    [items, value, handleSelect]
  );

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`bhag-seg-toggle ${fullWidth ? 'bhag-seg-toggle--full' : ''} ${className}`.trim()}
      style={style}
      onKeyDown={handleKeyDown}
    >
      {items.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            className="bhag-seg-toggle__tab"
            data-active={isActive ? 'true' : 'false'}
            onClick={() => handleSelect(option.value)}
          >
            <span>{option.label}</span>
            {typeof option.count === 'number' && (
              <span className="bhag-seg-toggle__count">{option.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default SegmentedToggle;
