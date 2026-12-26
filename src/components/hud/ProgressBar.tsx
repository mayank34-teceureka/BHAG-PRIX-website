import React from 'react';

export interface ProgressBarProps {
  /** Normalized scroll progress between 0 and 1 */
  progress: number;
  className?: string;
  style?: React.CSSProperties;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  className = '',
  style,
}) => {
  const clamped = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;

  return (
    <div
      role="progressbar"
      aria-label="Scroll progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
      className={className}
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        height: '2px',
        background: '#262626',
        pointerEvents: 'none',
        zIndex: 51,
        ...style,
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#E4573D',
          transformOrigin: 'left center',
          transform: `scaleX(${clamped})`,
          willChange: 'transform',
        }}
      />
    </div>
  );
};

export default ProgressBar;
