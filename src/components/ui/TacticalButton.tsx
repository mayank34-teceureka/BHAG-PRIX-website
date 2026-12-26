import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../lib/soundEngine';

export type TacticalButtonVariant = 'primary' | 'ghost' | 'filled';
export type TacticalButtonSize = 'sm' | 'md' | 'lg';

interface Shockwave {
  id: number;
  x: number;
  y: number;
}

export interface TacticalButtonProps {
  children: React.ReactNode;
  variant?: TacticalButtonVariant;
  size?: TacticalButtonSize;
  fullWidth?: boolean;
  disabled?: boolean;
  href?: string;
  target?: string;
  rel?: string;
  type?: 'button' | 'submit' | 'reset';
  onClick?: React.MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
  title?: string;
  'aria-label'?: string;
  'aria-pressed'?: boolean;
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
  'aria-disabled'?: boolean;
  'data-testid'?: string;
}

const STYLE_ID = 'bhag-tactical-button-styles';

const COMPONENT_CSS = `
.bhag-tactical-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border-radius: 0;
  font-family: var(--font-mono);
  font-weight: 500;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  overflow: visible;
  text-decoration: none;
  transition:
    background-color 140ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 140ms cubic-bezier(0.22, 1, 0.36, 1),
    color 140ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 120ms cubic-bezier(0.22, 1, 0.36, 1);
}

.bhag-tactical-btn--sm {
  min-height: 40px;
  padding: 0 16px;
  font-size: 12px;
}

.bhag-tactical-btn--md {
  min-height: 48px;
  padding: 0 24px;
  font-size: 12px;
}

.bhag-tactical-btn--lg {
  min-height: 56px;
  padding: 0 30px;
  font-size: 12px;
}

.bhag-tactical-btn--full {
  width: 100%;
}

.bhag-tactical-btn--primary {
  background: #0c0c0c;
  border: 1px solid #E4573D;
  color: #E8E4E2;
}

.bhag-tactical-btn--primary:hover:not(:disabled):not([aria-disabled='true']) {
  background: #E4573D;
  border-color: #E4573D;
  color: #050505;
}

.bhag-tactical-btn--ghost {
  background: #0c0c0c;
  border: 1px solid #333333;
  color: #E8E4E2;
}

.bhag-tactical-btn--ghost:hover:not(:disabled):not([aria-disabled='true']) {
  background: #050505;
  border-color: #E4573D;
  color: #E4573D;
}

.bhag-tactical-btn--filled {
  background: #E4573D;
  border: 1px solid #E4573D;
  color: #050505;
  font-weight: 600;
}

.bhag-tactical-btn--filled:hover:not(:disabled):not([aria-disabled='true']) {
  background: #E8E4E2;
  border-color: #E8E4E2;
  color: #050505;
}

.bhag-tactical-btn:active:not(:disabled):not([aria-disabled='true']) {
  transform: scale(0.97);
}

.bhag-tactical-btn:focus-visible {
  outline: 2px solid #E8E4E2;
  outline-offset: 2px;
}

.bhag-tactical-btn:disabled,
.bhag-tactical-btn[aria-disabled='true'] {
  background: #050505;
  border-color: #2A2625;
  color: #C4BEB8;
  opacity: 0.55;
  cursor: not-allowed;
}

.bhag-tactical-btn__ring {
  position: absolute;
  width: 44px;
  height: 44px;
  border: 1px solid #E4573D;
  pointer-events: none;
  z-index: 2;
  animation: bhag-shockwave 380ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

.bhag-tactical-btn__label {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
`;

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = COMPONENT_CSS;
  document.head.appendChild(el);
}

export const TacticalButton: React.FC<TacticalButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  disabled = false,
  href,
  target,
  rel,
  type = 'button',
  onClick,
  className = '',
  style,
  id,
  title,
  'aria-label': ariaLabel,
  'aria-pressed': ariaPressed,
  'aria-expanded': ariaExpanded,
  'aria-controls': ariaControls,
  'aria-disabled': ariaDisabledProp,
  'data-testid': dataTestId,
}) => {
  injectStyles();

  const [rings, setRings] = useState<Shockwave[]>([]);
  const nextIdRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const triggerShockwave = useCallback(
    (e: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const isKeyboard = e.clientX === 0 && e.clientY === 0;
      const x = isKeyboard ? rect.width / 2 : e.clientX - rect.left;
      const y = isKeyboard ? rect.height / 2 : e.clientY - rect.top;
      const ringId = ++nextIdRef.current;

      setRings((prev) => [...prev.slice(-2), { id: ringId, x, y }]);
      soundEngine.playTick(variant === 'filled' ? 680 : 540, 0.035);

      const timer = window.setTimeout(() => {
        setRings((prev) => prev.filter((r) => r.id !== ringId));
      }, 420);
      timersRef.current.push(timer);
    },
    [variant]
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => {
      if (disabled || ariaDisabledProp) {
        e.preventDefault();
        return;
      }
      triggerShockwave(e);
      onClick?.(e);
    },
    [disabled, ariaDisabledProp, triggerShockwave, onClick]
  );

  const classes = [
    'bhag-tactical-btn',
    `bhag-tactical-btn--${variant}`,
    `bhag-tactical-btn--${size}`,
    fullWidth ? 'bhag-tactical-btn--full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <span className="bhag-tactical-btn__label">{children}</span>
      {rings.map((ring) => (
        <span
          key={ring.id}
          aria-hidden="true"
          className="bhag-tactical-btn__ring"
          style={{ left: `${ring.x}px`, top: `${ring.y}px` }}
        />
      ))}
    </>
  );

  if (href && !disabled) {
    const safeRel = target === '_blank' ? (rel ?? 'noopener noreferrer') : rel;
    return (
      <a
        id={id}
        href={href}
        target={target}
        rel={safeRel}
        title={title}
        aria-label={ariaLabel}
        aria-disabled={ariaDisabledProp}
        data-testid={dataTestId}
        className={classes}
        style={style}
        onClick={handleClick}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      id={id}
      type={type}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      aria-pressed={ariaPressed}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-disabled={disabled || ariaDisabledProp ? true : undefined}
      data-testid={dataTestId}
      className={classes}
      style={style}
      onClick={handleClick}
    >
      {content}
    </button>
  );
};

export default TacticalButton;
