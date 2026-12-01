import React from 'react';

export default function WelcomeScreen({ onStart }) {
  return (
    <div className="welcome-screen">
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
            <div className="gesture-icon" aria-hidden="true">
              🤏🤏
            </div>
            <h3>Two-Hand Pinch: Resize &amp; Tilt</h3>
            <p>Pinch with both hands—pull apart or together to resize, and angle your hands to tilt.</p>
          </div>

          <div className="gesture-guide-item">
            <div className="gesture-icon" aria-hidden="true">
              🖐️
            </div>
            <h3>Open Hand (2s): Next Filter</h3>
            <p>Hold an open hand for 2 seconds to keep the current filter and shift to the next one.</p>
          </div>

          <div className="gesture-guide-item">
            <div className="gesture-icon" aria-hidden="true">
              📸
            </div>
            <h3>Auto Photo &amp; Share</h3>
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
