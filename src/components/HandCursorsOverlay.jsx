import React from 'react';

const RING_RADIUS = 20;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function HandCursor({ hand, label, twoHandPinching }) {
  if (!hand || !hand.visible) return null;

  const modeClass =
    hand.mode === 'pinch' ? 'mode-pinch' : hand.mode === 'open' ? 'mode-open' : 'mode-idle';

  const progress = hand.mode === 'open' ? hand.openHoldProgress || 0 : 0;
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);

  return (
    <div
      className={`hand-cursor hand-${hand.id} ${modeClass} ${!hand.detected ? 'fading' : ''}`}
      style={{
        left: `${hand.x * 100}%`,
        top: `${hand.y * 100}%`,
      }}
      aria-hidden="true"
    >
      <div className="cursor-outer-ring" />

      {/* 2.0s Open-Hand Hold Progress Ring */}
      {hand.mode === 'open' && (
        <svg className="cursor-hold-svg" width="48" height="48" viewBox="0 0 48 48">
          <circle
            className="cursor-hold-track"
            cx="24"
            cy="24"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="3.5"
          />
          <circle
            className="cursor-hold-arc"
            cx="24"
            cy="24"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="3.5"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 24 24)"
          />
        </svg>
      )}

      <div className="cursor-core" />
      <div className="cursor-label">
        <span>{label}</span>
        {hand.mode === 'pinch' && <em>{twoHandPinching ? 'RESIZE & TILT' : 'PINCH'}</em>}
        {hand.mode === 'open' && (
          <em>{hand.openTriggeredInCycle ? 'NEXT!' : `HOLD ${Math.round(progress * 100)}%`}</em>
        )}
      </div>
    </div>
  );
}

export default function HandCursorsOverlay({ hands }) {
  const twoHandPinching = Boolean(
    hands?.left?.visible &&
      hands?.right?.visible &&
      hands?.left?.isPinching &&
      hands?.right?.isPinching
  );

  return (
    <div className="hand-cursors-layer" aria-hidden="true">
      {twoHandPinching && (
        <svg className="two-hand-beam-svg" width="100%" height="100%">
          <defs>
            <linearGradient id="handBeamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#c084fc" />
            </linearGradient>
          </defs>
          <line
            x1={`${hands.left.x * 100}%`}
            y1={`${hands.left.y * 100}%`}
            x2={`${hands.right.x * 100}%`}
            y2={`${hands.right.y * 100}%`}
            stroke="url(#handBeamGrad)"
            strokeWidth="2.5"
            strokeDasharray="6 5"
            strokeLinecap="round"
          />
        </svg>
      )}
      <HandCursor hand={hands?.left} label="L" twoHandPinching={twoHandPinching} />
      <HandCursor hand={hands?.right} label="R" twoHandPinching={twoHandPinching} />
    </div>
  );
}
