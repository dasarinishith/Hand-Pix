import React from 'react';

export default function WelcomeScreen({ onStart }) {
  return (
    <div className="welcome-screen">
      <div className="welcome-grid-bg" aria-hidden="true" />
      <div className="welcome-glow-orb welcome-glow-1" />
      <div className="welcome-glow-orb welcome-glow-2" />

      <div className="welcome-card">
        <div className="welcome-badge">PU COLLEGE TECH EXHIBITION</div>
        <h1 className="welcome-title">
          HAND<span>PIX</span>
        </h1>
        <p className="welcome-subtitle">
          Two-Hand Gesture Controlled Photo Filter Studio.
          <br />
          No mouse. No keyboard. Just your hands.
        </p>

        <div className="gesture-guide-grid">
          <div className="gesture-guide-item">
            <div className="gesture-svg-badge badge-purple" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <path d="M8 12h8M8 12l3-3M8 12l3 3M16 12l-3-3M16 12l-3 3" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="5" cy="12" r="2.2" />
                <circle cx="19" cy="12" r="2.2" />
              </svg>
            </div>
            <h3>Two-Hand Pinch: Resize &amp; Tilt</h3>
            <p>Pinch with both hands—pull apart or together to resize, and angle your hands to tilt.</p>
          </div>

          <div className="gesture-guide-item">
            <div className="gesture-svg-badge badge-cyan" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <path d="M12 3v4M7.5 4.5l1.5 3.5M16.5 4.5L15 8M4.5 9.5l3 2M19.5 9.5l-3 2" strokeLinecap="round" />
                <path d="M7 14a5 5 0 0 0 10 0v-2a1.5 1.5 0 0 0-3 0v1h-4v-1a1.5 1.5 0 0 0-3 0v2z" strokeLinejoin="round" />
              </svg>
            </div>
            <h3>Open Hand (2s): Next Filter</h3>
            <p>Hold an open hand for 2 seconds to lock the current filter and advance to the next.</p>
          </div>

          <div className="gesture-guide-item">
            <div className="gesture-svg-badge badge-pink" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <rect x="3" y="6" width="18" height="13" rx="3" />
                <circle cx="12" cy="12.5" r="3.2" />
                <path d="M8.5 6l1.2-2h4.6l1.2 2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h3>Auto Capture &amp; Share</h3>
            <p>Starts on Neon automatically. After all 4 filters, your photo is captured to Save &amp; Share.</p>
          </div>
        </div>

        <button className="start-experience-btn" onClick={onStart} type="button">
          <span>START EXPERIENCE</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
            <path d="M5 12h14M13 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
