import React, { useEffect, useRef } from 'react';
import { FILTER_MAP } from '../constants/filters';
import { renderFilteredFrame } from '../utils/filterProcessor';

export default function CameraStage({
  videoRef,
  canvasRef,
  cameraStatus,
  cameraError,
  onRetryCamera,
  layers,
  selectedLayerId,
  isResizing,
  flashActive,
  guideMessage,
  captureCountdown,
}) {
  const layersRef = useRef(layers);
  layersRef.current = layers;

  useEffect(() => {
    if (cameraStatus !== 'connected') return;

    let rafId = 0;
    const renderLoop = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && canvas && video.readyState >= 2) {
        const vw = video.videoWidth || 1280;
        const vh = video.videoHeight || 720;
        if (canvas.width !== vw || canvas.height !== vh) {
          canvas.width = vw;
          canvas.height = vh;
        }
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        renderFilteredFrame(ctx, video, canvas.width, canvas.height, layersRef.current);
      }

      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(rafId);
  }, [cameraStatus, videoRef, canvasRef]);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId);

  return (
    <section className="camera-stage" aria-label="Live camera preview">
      {/* Hidden source video element */}
      <video ref={videoRef} className="hidden-video" playsInline muted autoPlay />

      <div className="canvas-wrapper">
        <canvas ref={canvasRef} className="live-canvas" />

        {/* Selected Filter Window Overlay Frame */}
        {cameraStatus === 'connected' && selectedLayer && selectedLayer.enabled && (
          <div
            className={`filter-window-frame ${isResizing ? 'resizing' : ''} ${
              selectedLayer.fullFrame ? 'full-frame' : ''
            }`}
            style={
              selectedLayer.fullFrame
                ? { left: '0%', top: '0%', width: '100%', height: '100%' }
                : {
                    left: `${selectedLayer.region.x * 100}%`,
                    top: `${selectedLayer.region.y * 100}%`,
                    width: `${selectedLayer.region.width * 100}%`,
                    height: `${selectedLayer.region.height * 100}%`,
                    transform: `rotate(${(selectedLayer.region.tiltDeg || 0).toFixed(1)}deg)`,
                  }
            }
          >
            <div className="window-tag">
              <span>{FILTER_MAP[selectedLayer.filterId]?.name || selectedLayer.filterId}</span>
              <span className="window-dims">
                {selectedLayer.fullFrame
                  ? 'FULL'
                  : `${Math.round(selectedLayer.region.width * 100)}% × ${Math.round(
                      selectedLayer.region.height * 100
                    )}% · ${Math.round(selectedLayer.region.tiltDeg || 0)}°`}
              </span>
              {isResizing && <span className="resize-pill">RESIZE &amp; TILT</span>}
            </div>
            <span className="corner corner-tl" />
            <span className="corner corner-tr" />
            <span className="corner corner-bl" />
            <span className="corner corner-br" />
          </div>
        )}

        {/* Guided Exhibition Step Banner */}
        {cameraStatus === 'connected' && guideMessage && (
          <div className="stage-guide-banner">{guideMessage}</div>
        )}

        {/* 3-2-1 Auto Capture Countdown */}
        {captureCountdown !== null && captureCountdown > 0 && (
          <div className="capture-countdown-overlay">
            <div className="countdown-number">{captureCountdown}</div>
            <span>Hold pose for final photo!</span>
          </div>
        )}

        {/* Shutter Flash */}
        {flashActive && <div className="shutter-flash" />}

        {/* Camera Permission / Loading States */}
        {cameraStatus !== 'connected' && (
          <div className="camera-overlay-state">
            {cameraStatus === 'requesting' && (
              <>
                <div className="spinner" />
                <h3>Connecting to Webcam...</h3>
                <p>Please allow camera access if prompted by your browser.</p>
              </>
            )}
            {(cameraStatus === 'denied' || cameraStatus === 'error') && (
              <>
                <div className="error-icon">!</div>
                <h3>{cameraStatus === 'denied' ? 'Camera Permission Denied' : 'Camera Unavailable'}</h3>
                <p>{cameraError}</p>
                <button
                  type="button"
                  className="retry-camera-btn"
                  data-pinch-target="retry-camera"
                  onClick={onRetryCamera}
                >
                  Retry Camera
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
