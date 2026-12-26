import React, { useMemo } from 'react';

export interface ProgressBarProps {
  /** Normalized scroll progress between 0 and 1 */
  progress: number;
  className?: string;
  style?: React.CSSProperties;
}

const STYLE_ID = 'bp-pixel-track-styles';
const COMPONENT_CSS = `
.bp-track-progress {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  pointer-events: none;
}
.bp-track-progress__svg {
  width: 118px;
  height: 36px;
  display: block;
  overflow: visible;
}
.bp-track-progress__pct {
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1;
  letter-spacing: 0.08em;
  font-variant-numeric: tabular-nums;
  color: #C4BEB8;
  min-width: 34px;
  text-align: right;
}
@keyframes bp-exhaust-flicker {
  0%, 100% { opacity: 0.95; }
  50% { opacity: 0.35; }
}
.bp-track-progress__exhaust {
  animation: bp-exhaust-flicker 180ms steps(2, end) infinite;
}
@media (max-width: 767px) {
  .bp-track-progress__svg {
    width: 82px;
    height: 26px;
  }
  .bp-track-progress__pct {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .bp-track-progress__exhaust {
    animation: none;
    opacity: 0;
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

// Stadium capsule track geometry (counter-clockwise from bottom straight center)
const CX = 64;
const CY = 21;
const HALF_STRAIGHT = 34;
const R = 13;
const TOP_Y = CY - R; // 8
const BOT_Y = CY + R; // 34
const LEFT_X = CX - HALF_STRAIGHT; // 30
const RIGHT_X = CX + HALF_STRAIGHT; // 98
const ARC_LEN = Math.PI * R;
const PERIMETER = 4 * HALF_STRAIGHT + 2 * ARC_LEN;

const TRACK_PATH = `M ${CX} ${BOT_Y} L ${RIGHT_X} ${BOT_Y} A ${R} ${R} 0 0 0 ${RIGHT_X} ${TOP_Y} L ${LEFT_X} ${TOP_Y} A ${R} ${R} 0 0 0 ${LEFT_X} ${BOT_Y} Z`;

function getPointOnCapsule(progress: number): { x: number; y: number; angleDeg: number } {
  const s = Math.max(0, Math.min(1, progress)) * PERIMETER;

  // 1. Bottom straight (center -> right)
  if (s < HALF_STRAIGHT) {
    return { x: CX + s, y: BOT_Y, angleDeg: 0 };
  }
  // 2. Right semicircle (bottom -> top, CCW)
  if (s < HALF_STRAIGHT + ARC_LEN) {
    const t = (s - HALF_STRAIGHT) / R;
    const theta = Math.PI / 2 - t;
    const dx = Math.sin(theta);
    const dy = -Math.cos(theta);
    return {
      x: RIGHT_X + R * Math.cos(theta),
      y: CY + R * Math.sin(theta),
      angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI,
    };
  }
  // 3. Top straight (right -> left)
  if (s < 3 * HALF_STRAIGHT + ARC_LEN) {
    const u = s - (HALF_STRAIGHT + ARC_LEN);
    return { x: RIGHT_X - u, y: TOP_Y, angleDeg: 180 };
  }
  // 4. Left semicircle (top -> bottom, CCW)
  if (s < 3 * HALF_STRAIGHT + 2 * ARC_LEN) {
    const t = (s - (3 * HALF_STRAIGHT + ARC_LEN)) / R;
    const theta = -Math.PI / 2 - t;
    const dx = Math.sin(theta);
    const dy = -Math.cos(theta);
    return {
      x: LEFT_X + R * Math.cos(theta),
      y: CY + R * Math.sin(theta),
      angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI,
    };
  }
  // 5. Bottom straight (left -> center)
  const u = s - (3 * HALF_STRAIGHT + 2 * ARC_LEN);
  return { x: LEFT_X + u, y: BOT_Y, angleDeg: 0 };
}

/**
 * Mini oval track progress indicator with a crisp pixel-art race car
 * (generic retro silhouette, zero F1 or team branding) + subtle bottom hairline bar.
 */
export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  className = '',
  style,
}) => {
  injectStyles();

  const clamped = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  const pct = Math.round(clamped * 100);

  const car = useMemo(() => getPointOnCapsule(clamped), [clamped]);

  return (
    <div
      role="progressbar"
      aria-label="Scroll progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={`bp-track-progress ${className}`.trim()}
      style={style}
    >
      <svg
        viewBox="0 0 128 42"
        className="bp-track-progress__svg"
        aria-hidden="true"
      >
        {/* Outer stadium track curb */}
        <path
          d={TRACK_PATH}
          fill="rgba(16, 14, 14, 0.72)"
          stroke="#2A2625"
          strokeWidth="6.5"
        />
        {/* Asphalt running lane */}
        <path
          d={TRACK_PATH}
          fill="none"
          stroke="#161413"
          strokeWidth="4.5"
        />
        {/* Subtle dashed lane guide */}
        <path
          d={TRACK_PATH}
          fill="none"
          stroke="#3A3533"
          strokeWidth="0.7"
          strokeDasharray="3 3"
        />
        {/* Coral progress trace trailing directly behind the pixel car */}
        <path
          d={TRACK_PATH}
          fill="none"
          stroke="#E4573D"
          strokeWidth="2.4"
          pathLength={100}
          strokeDasharray="100"
          strokeDashoffset={Math.max(0, 100 - clamped * 100)}
          strokeLinecap="butt"
        />

        {/* Start / finish checkered line at bottom straight center */}
        <g shapeRendering="crispEdges">
          <rect x="62.5" y="30.5" width="1.6" height="1.8" fill="#E8E4E2" />
          <rect x="64.1" y="30.5" width="1.6" height="1.8" fill="#050505" />
          <rect x="62.5" y="32.3" width="1.6" height="1.8" fill="#050505" />
          <rect x="64.1" y="32.3" width="1.6" height="1.8" fill="#E8E4E2" />
          <rect x="62.5" y="34.1" width="1.6" height="1.8" fill="#E8E4E2" />
          <rect x="64.1" y="34.1" width="1.6" height="1.8" fill="#050505" />
          <rect x="62.5" y="35.9" width="1.6" height="1.8" fill="#050505" />
          <rect x="64.1" y="35.9" width="1.6" height="1.8" fill="#E8E4E2" />
        </g>

        {/* Pixel-art car oriented along track tangent (pointing +X in local coords) */}
        <g
          transform={`translate(${car.x.toFixed(2)}, ${car.y.toFixed(2)}) rotate(${car.angleDeg.toFixed(1)})`}
          shapeRendering="crispEdges"
        >
          {/* Exhaust spark pixel (only while scrolling past start) */}
          {clamped > 0.005 && clamped < 0.995 && (
            <rect
              x="-10.5"
              y="-1.5"
              width="2.5"
              height="3"
              fill="#F08A6C"
              className="bp-track-progress__exhaust"
            />
          )}

          {/* Rear & front pixel tyres */}
          <rect x="-6.5" y="-5" width="3.5" height="2" fill="#8C8681" />
          <rect x="-6.5" y="3" width="3.5" height="2" fill="#8C8681" />
          <rect x="2.5" y="-4.5" width="3.5" height="2" fill="#8C8681" />
          <rect x="2.5" y="2.5" width="3.5" height="2" fill="#8C8681" />

          {/* Rear wing */}
          <rect x="-8" y="-4" width="2" height="8" fill="#E8E4E2" />

          {/* Chassis body */}
          <rect x="-6" y="-3" width="10" height="6" fill="#E4573D" />
          <rect x="4" y="-2" width="3" height="4" fill="#E4573D" />
          <rect x="7" y="-1" width="2" height="2" fill="#E8E4E2" />

          {/* Cockpit visor */}
          <rect x="-2" y="-1.5" width="4" height="3" fill="#050505" />
          {/* Tiny center stripe / highlight */}
          <rect x="2" y="-0.5" width="3" height="1" fill="#E8E4E2" />
          {/* Front wing */}
          <rect x="6.5" y="-3.5" width="1.5" height="7" fill="#E8E4E2" />
        </g>
      </svg>

      <span className="bp-track-progress__pct" aria-hidden="true">
        {String(pct).padStart(2, '0')}%
      </span>
    </div>
  );
};

export default ProgressBar;
