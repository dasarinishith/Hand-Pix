import React, { useEffect, useRef } from 'react';
import { FILTERS, FILTER_MAP } from '../constants/filters';
import { renderFilteredFrame } from '../utils/filterProcessor';

export default function CameraStage({
  videoRef,
  canvasRef,
  cameraStatus,
  cameraError,
  onRetryCamera,
  layers,
  selectedLayerId,
  currentFilterIndex,
  isResizing,
  compareOriginal,
  flashActive,
  captureCountdown,
}) {
  const layersRef = useRef(layers);
  layersRef.current = layers;
  const compareRef = useRef(compareOriginal);
  compareRef.current = compareOriginal;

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
        renderFilteredFrame(
          ctx,
          video,
          canvas.width,
          canvas.height,
          layersRef.current,
          compareRef.current
        );
      }

      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(rafId);
  }, [cameraStatus, videoRef, canvasRef]);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId);
  const selectedFilterMeta = selectedLayer ? FILTER_MAP[selectedLayer.filterId] : null;

  return (
    <section className="camera-stage" aria-label="Live camera preview">
      {/* Hidden source video element */}
      <video ref={videoRef} className="hidden-video" playsInline muted autoPlay />

      <div className="canvas-wrapper">
        <canvas ref={canvasRef} className="live-canvas" />

        {/* Selected Filter Window Overlay Frame */}
        {cameraStatus === 'connected' && !compareOriginal && selectedLayer && selectedLayer.enabled && (
          <div
            className={`filter-window-frame shape-${selectedLayer.shape || 'rectangle'} ${
              isResizing ? 'resizing' : ''
            } ${selectedLayer.fullFrame ? 'full-frame' : ''}`}
            style={{
              '--window-accent': selectedFilterMeta?.accent || '#c084fc',
              ...(selectedLayer.fullFrame
                ? { left: '0%', top: '0%', width: '100%', height: '100%' }
                : {
                    left: `${selectedLayer.region.x * 100}%`,
                    top: `${selectedLayer.region.y * 100}%`,
                    width: `${selectedLayer.region.width * 100}%`,
                    height: `${selectedLayer.region.height * 100}%`,
                    transform: `rotate(${(selectedLayer.region.tiltDeg || 0).toFixed(1)}deg)`,
                  }),
            }}
          >
            {selectedLayer.shape === 'triangle' && !selectedLayer.fullFrame && (
              <svg
                className="triangle-frame-svg"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <polygon points="50,1.5 98.5,98.5 1.5,98.5" />
              </svg>
            )}
            <div className="window-tag">
              <span>{selectedFilterMeta?.name || selectedLayer.filterId}</span>
              <span className="window-dims">
                {selectedLayer.fullFrame
                  ? 'FULL'
                  : `${selectedLayer.shape?.toUpperCase()} · ${Math.round(
                      selectedLayer.region.width * 100
                    )}% · ${Math.round(selectedLayer.region.tiltDeg || 0)}°`}
              </span>
              {isResizing && <span className="resize-pill">RESIZE &amp; TILT</span>}
            </div>
            {(selectedLayer.shape === 'square' ||
              selectedLayer.shape === 'rectangle' ||
              selectedLayer.fullFrame) && (
              <>
                <span className="corner corner-tl" />
                <span className="corner corner-tr" />
                <span className="corner corner-bl" />
                <span className="corner corner-br" />
              </>
            )}
          </div>
        )}

        {/* Compact 4-Step Visual HUD Stepper */}
        {cameraStatus === 'connected' && (
          <div className="stage-hud-stepper">
            <div className="stepper-pills">
              {FILTERS.map((f, idx) => {
                const isDone = idx < currentFilterIndex || captureCountdown !== null;
                const isCurrent = idx === currentFilterIndex && captureCountdown === null;
                return (
                  <div
                    key={f.id}
                    className={`step-pill ${isCurrent ? 'current' : ''} ${isDone ? 'done' : ''}`}
                    style={{ '--step-accent': f.accent }}
                  >
                    <span className="step-num">{isDone ? '✓' : idx + 1}</span>
                    <span>{f.name}</span>
                  </div>
                );
              })}
            </div>
            <div className="stepper-hint">
              {captureCountdown !== null
                ? `Capturing in ${captureCountdown}...`
                : 'Pinch both: Resize & Tilt · Open hand 2s: Next'}
            </div>
          </div>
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
