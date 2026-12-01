import React, { useEffect, useState } from 'react';

const STATUS_LABELS = {
  idle: { text: 'Camera Idle', tone: 'neutral' },
  requesting: { text: 'Requesting Camera...', tone: 'warn' },
  connected: { text: 'Camera Live', tone: 'ok' },
  denied: { text: 'Permission Denied', tone: 'error' },
  error: { text: 'Camera Error', tone: 'error' },
};

export default function Header({ cameraStatus, modelStatus, hands }) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const camInfo = STATUS_LABELS[cameraStatus] || STATUS_LABELS.idle;
  const leftActive = Boolean(hands?.left?.visible);
  const rightActive = Boolean(hands?.right?.visible);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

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
              ? 'AI Ready'
              : modelStatus === 'loading'
                ? 'Loading AI...'
                : modelStatus === 'error'
                  ? 'Tracking Error'
                  : 'AI Idle'}
          </span>
        </div>

        <div className="hand-badges">
          <div className={`hand-badge hand-left ${leftActive ? 'active' : ''}`}>
            <span className="hand-dot" />
            L: {leftActive ? (hands.left.mode === 'open' ? 'OPEN' : hands.left.mode === 'pinch' ? 'PINCH' : 'ON') : 'OFF'}
          </div>
          <div className={`hand-badge hand-right ${rightActive ? 'active' : ''}`}>
            <span className="hand-dot" />
            R: {rightActive ? (hands.right.mode === 'open' ? 'OPEN' : hands.right.mode === 'pinch' ? 'PINCH' : 'ON') : 'OFF'}
          </div>
        </div>

        <button
          type="button"
          className="kiosk-btn"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen Kiosk Mode'}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            {isFullscreen ? (
              <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" strokeLinecap="round" strokeLinejoin="round" />
            )}
          </svg>
          <span>{isFullscreen ? 'Exit' : 'Kiosk'}</span>
        </button>
      </div>
    </header>
  );
}
