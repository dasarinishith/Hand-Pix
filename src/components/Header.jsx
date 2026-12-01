import React from 'react';

const STATUS_LABELS = {
  idle: { text: 'Camera Idle', tone: 'neutral' },
  requesting: { text: 'Requesting Camera...', tone: 'warn' },
  connected: { text: 'Camera Live', tone: 'ok' },
  denied: { text: 'Permission Denied', tone: 'error' },
  error: { text: 'Camera Error', tone: 'error' },
};

export default function Header({ cameraStatus, modelStatus, hands }) {
  const camInfo = STATUS_LABELS[cameraStatus] || STATUS_LABELS.idle;
  const leftActive = Boolean(hands?.left?.visible);
  const rightActive = Boolean(hands?.right?.visible);

  return (
    <header className="studio-header">
      <div className="brand-group">
        <div className="brand-logo">
          <span className="brand-dot" />
          HAND<span>PIX</span>
        </div>
        <span className="brand-tag">GESTURE STUDIO</span>
      </div>

      <div className="status-group">
        <div className={`status-pill status-${camInfo.tone}`}>
          <span className="status-indicator" />
          <span>{camInfo.text}</span>
        </div>

        <div className={`status-pill ${modelStatus === 'ready' ? 'status-ok' : 'status-warn'}`}>
          <span className="status-indicator" />
          <span>
            {modelStatus === 'ready'
              ? 'AI Tracking Ready'
              : modelStatus === 'loading'
                ? 'Loading Hand AI...'
                : modelStatus === 'error'
                  ? 'Tracking Error'
                  : 'AI Idle'}
          </span>
        </div>

        <div className="hand-badges">
          <div className={`hand-badge hand-left ${leftActive ? 'active' : ''}`}>
            <span className="hand-dot" />
            L: {leftActive ? (hands.left.mode === 'open' ? 'RESIZE' : hands.left.mode === 'pinch' ? 'PINCH' : 'ON') : 'OFF'}
          </div>
          <div className={`hand-badge hand-right ${rightActive ? 'active' : ''}`}>
            <span className="hand-dot" />
            R: {rightActive ? (hands.right.mode === 'open' ? 'RESIZE' : hands.right.mode === 'pinch' ? 'PINCH' : 'ON') : 'OFF'}
          </div>
        </div>
      </div>
    </header>
  );
}
