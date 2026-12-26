import React from 'react';

export type CrosshatchVariant = 'dots' | 'hatch' | 'svg' | 'combined';

export interface CrosshatchOverlayProps {
  /** Use fixed positioning to cover viewport; defaults to absolute for section framing */
  fixed?: boolean;
  /** Texture density pattern */
  variant?: CrosshatchVariant;
  /** Subtle overall opacity (keep low to respect "almost no glow") */
  opacity?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const CrosshatchOverlay: React.FC<CrosshatchOverlayProps> = ({
  fixed = false,
  variant = 'combined',
  opacity = 0.35,
  className = '',
  style,
}) => {
  const baseStyle: React.CSSProperties = {
    position: fixed ? 'fixed' : 'absolute',
    inset: 0,
    pointerEvents: 'none',
    zIndex: 2,
    opacity,
    ...style,
  };

  if (variant === 'dots') {
    return (
      <div
        aria-hidden="true"
        className={`crosshatch-layer ${className}`.trim()}
        style={baseStyle}
      />
    );
  }

  if (variant === 'hatch') {
    return (
      <div
        aria-hidden="true"
        className={`crosshatch-dense ${className}`.trim()}
        style={baseStyle}
      />
    );
  }

  if (variant === 'svg') {
    return (
      <div
        aria-hidden="true"
        className={className}
        style={{
          ...baseStyle,
          backgroundImage: 'url(/assets/brand/crosshatch-pattern.svg)',
          backgroundRepeat: 'repeat',
        }}
      />
    );
  }

  return (
    <div aria-hidden="true" className={className} style={baseStyle}>
      <div
        className="crosshatch-layer"
        style={{ position: 'absolute', inset: 0, opacity: 0.9 }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'url(/assets/brand/crosshatch-pattern.svg)',
          backgroundRepeat: 'repeat',
          opacity: 0.28,
        }}
      />
    </div>
  );
};

export default CrosshatchOverlay;
