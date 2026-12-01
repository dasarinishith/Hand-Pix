import React, { useCallback, useEffect, useRef, useState } from 'react';
import WelcomeScreen from './components/WelcomeScreen';
import Header from './components/Header';
import CameraStage from './components/CameraStage';
import FilterDock from './components/FilterDock';
import HandCursorsOverlay from './components/HandCursorsOverlay';
import ShareModal from './components/ShareModal';
import { FILTERS, FILTER_MAP } from './constants/filters';
import { useWebcam } from './hooks/useWebcam';
import { useHandTracking } from './hooks/useHandTracking';
import { stampPhotoWatermark } from './utils/filterProcessor';
import { findPinchTargetAt } from './utils/hitTest';
import { playCountdownTick, playFilterLockSound, playShutterSound } from './utils/soundFx';

let layerCounter = 1;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function createLayerForFilter(filterId) {
  const shape = FILTER_MAP[filterId]?.shape || 'rectangle';
  const shapePresets = {
    square: { x: 0.30, y: 0.14, width: 0.40, height: 0.71, tiltDeg: 0 },
    rectangle: { x: 0.20, y: 0.22, width: 0.60, height: 0.56, tiltDeg: 0 },
    triangle: { x: 0.26, y: 0.14, width: 0.48, height: 0.72, tiltDeg: 0 },
    circle: { x: 0.30, y: 0.14, width: 0.40, height: 0.71, tiltDeg: 0 },
  };
  return {
    id: `layer-${layerCounter++}`,
    filterId,
    shape,
    enabled: true,
    fullFrame: false,
    intensity: 1,
    region: { ...(shapePresets[shape] || shapePresets.rectangle) },
  };
}

export default function App() {
  const [started, setStarted] = useState(false);
  const [currentFilterIndex, setCurrentFilterIndex] = useState(0);
  const [layers, setLayers] = useState([]);
  const [selectedLayerId, setSelectedLayerId] = useState(null);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [flashActive, setFlashActive] = useState(false);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState(null);
  const [captureCountdown, setCaptureCountdown] = useState(null);
  const [lastClickedTargetId, setLastClickedTargetId] = useState(null);

  const canvasRef = useRef(null);
  const currentFilterIndexRef = useRef(0);
  currentFilterIndexRef.current = currentFilterIndex;
  const { videoRef, status: cameraStatus, errorMessage, retryCamera } = useWebcam(started);

  const viewportToCanvasCoords = useCallback((vx, vy) => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return { cx: vx, cy: vy };
    const rect = canvasEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { cx: vx, cy: vy };
    const px = vx * window.innerWidth;
    const py = vy * window.innerHeight;
    return {
      cx: clamp((px - rect.left) / rect.width, 0.05, 0.95),
      cy: clamp((py - rect.top) / rect.height, 0.05, 0.95),
    };
  }, []);

  const startSession = useCallback(() => {
    const firstLayer = createLayerForFilter(FILTERS[0].id, 0);
    setLayers([firstLayer]);
    setSelectedLayerId(firstLayer.id);
    setCurrentFilterIndex(0);
    setCapturedPhotoUrl(null);
    setCaptureCountdown(null);
    setStarted(true);
  }, []);

  const handleResetAll = useCallback(() => {
    setLayers([]);
    setSelectedLayerId(null);
    setCurrentFilterIndex(0);
    setCompareOriginal(false);
    setCapturedPhotoUrl(null);
    setCaptureCountdown(null);
  }, []);

  const handleSelectFilter = useCallback((filterId) => {
    setCompareOriginal(false);
    const idx = FILTERS.findIndex((f) => f.id === filterId);
    if (idx !== -1) {
      setCurrentFilterIndex(idx);
    }
    setLayers((prev) => {
      const existing = prev.find((l) => l.filterId === filterId);
      if (existing) {
        setSelectedLayerId(existing.id);
        return prev.map((l) => (l.id === existing.id ? { ...l, enabled: true } : l));
      }
      const newLayer = createLayerForFilter(filterId, prev.length);
      setSelectedLayerId(newLayer.id);
      return [...prev, newLayer];
    });
  }, []);

  const handleToggleFullFrame = useCallback(() => {
    if (!selectedLayerId) return;
    setLayers((prev) =>
      prev.map((l) => (l.id === selectedLayerId ? { ...l, fullFrame: !l.fullFrame } : l))
    );
  }, [selectedLayerId]);

  const handleToggleLayerEnabled = useCallback(() => {
    if (!selectedLayerId) return;
    setLayers((prev) =>
      prev.map((l) => (l.id === selectedLayerId ? { ...l, enabled: !l.enabled } : l))
    );
  }, [selectedLayerId]);

  const handleChangeIntensity = useCallback(
    (nextIntensity) => {
      if (!selectedLayerId) return;
      const clamped = clamp(nextIntensity, 0, 1);
      setLayers((prev) =>
        prev.map((l) => (l.id === selectedLayerId ? { ...l, intensity: clamped } : l))
      );
    },
    [selectedLayerId]
  );

  const handleRemoveSelected = useCallback(() => {
    if (!selectedLayerId) return;
    setLayers((prev) => {
      const next = prev.filter((l) => l.id !== selectedLayerId);
      setSelectedLayerId(next.length > 0 ? next[next.length - 1].id : null);
      return next;
    });
  }, [selectedLayerId]);

  const transformSelectedLayer = useCallback(
    (dSpan, tiltDeg, centerX, centerY) => {
      if (!selectedLayerId) return;
      setLayers((prev) =>
        prev.map((layer) => {
          if (layer.id !== selectedLayerId) return layer;

          const nextW = clamp(layer.region.width + dSpan * 1.4, 0.2, 0.96);
          const nextH = clamp(layer.region.height + dSpan * 1.4, 0.2, 0.96);

          // Smoothly follow midpoint between both pinched hands
          const curCx = layer.region.x + layer.region.width / 2;
          const curCy = layer.region.y + layer.region.height / 2;
          const nextCx = curCx + 0.18 * (centerX - curCx);
          const nextCy = curCy + 0.18 * (centerY - curCy);

          const nextX = clamp(nextCx - nextW / 2, 0.01, 0.99 - nextW);
          const nextY = clamp(nextCy - nextH / 2, 0.01, 0.99 - nextH);

          return {
            ...layer,
            region: {
              x: nextX,
              y: nextY,
              width: nextW,
              height: nextH,
              tiltDeg,
            },
          };
        })
      );
    },
    [selectedLayerId]
  );

  const moveSelectedLayer = useCallback(
    (centerX, centerY) => {
      if (!selectedLayerId) return;
      setLayers((prev) =>
        prev.map((layer) => {
          if (layer.id !== selectedLayerId) return layer;

          const curCx = layer.region.x + layer.region.width / 2;
          const curCy = layer.region.y + layer.region.height / 2;
          const nextCx = curCx + 0.22 * (centerX - curCx);
          const nextCy = curCy + 0.22 * (centerY - curCy);

          const nextX = clamp(nextCx - layer.region.width / 2, 0.01, 0.99 - layer.region.width);
          const nextY = clamp(nextCy - layer.region.height / 2, 0.01, 0.99 - layer.region.height);

          return {
            ...layer,
            region: {
              ...layer.region,
              x: nextX,
              y: nextY,
            },
          };
        })
      );
    },
    [selectedLayerId]
  );

  const handleCapturePhoto = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || cameraStatus !== 'connected') return;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      stampPhotoWatermark(ctx, canvas.width, canvas.height);
    }

    playShutterSound();
    const dataUrl = canvas.toDataURL('image/png');
    setFlashActive(true);
    setTimeout(() => setFlashActive(false), 240);
    setCapturedPhotoUrl(dataUrl);
  }, [cameraStatus]);

  const handleSaveCapturedPhoto = useCallback(() => {
    if (!capturedPhotoUrl) return;
    const link = document.createElement('a');
    link.download = `handpix-${Date.now()}.png`;
    link.href = capturedPhotoUrl;
    link.click();
  }, [capturedPhotoUrl]);

  const advanceToNextFilter = useCallback(() => {
    if (capturedPhotoUrl || captureCountdown !== null) return;

    playFilterLockSound();
    const nextIdx = currentFilterIndexRef.current + 1;
    if (nextIdx < FILTERS.length) {
      const nextLayer = createLayerForFilter(FILTERS[nextIdx].id, nextIdx);
      currentFilterIndexRef.current = nextIdx;
      setCurrentFilterIndex(nextIdx);
      setLayers((prevLayers) => [...prevLayers, nextLayer]);
      setSelectedLayerId(nextLayer.id);
    } else {
      // All 4 filters completed -> start 3-2-1 capture countdown!
      setCaptureCountdown(3);
    }
  }, [capturedPhotoUrl, captureCountdown]);

  useEffect(() => {
    if (captureCountdown === null) return;
    if (captureCountdown === 0) {
      setCaptureCountdown(null);
      handleCapturePhoto();
      return;
    }
    playCountdownTick();
    const timer = setTimeout(() => {
      setCaptureCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [captureCountdown, handleCapturePhoto]);

  const onGestureEvents = useCallback(
    (events) => {
      if (capturedPhotoUrl) {
        for (const evt of events) {
          if (evt.type === 'pinch_click') {
            const hit = findPinchTargetAt(evt.x, evt.y);
            if (hit?.id) {
              setLastClickedTargetId(hit.id);
              setTimeout(() => setLastClickedTargetId(null), 320);
              if (hit.id === 'share:save') {
                handleSaveCapturedPhoto();
              } else if (hit.id === 'share:native') {
                document.querySelector('[data-pinch-target="share:native"]')?.click();
              } else if (hit.id === 'share:retake') {
                handleResetAll();
              }
            }
          }
        }
        return;
      }

      if (captureCountdown !== null) {
        // Freeze all filter window positions/sizes during 3-2-1 pose countdown
        return;
      }

      for (const evt of events) {
        if (evt.type === 'two_hand_transform') {
          const { cx, cy } = viewportToCanvasCoords(evt.centerX, evt.centerY);
          transformSelectedLayer(evt.dSpan, evt.tiltDeg, cx, cy);
        } else if (evt.type === 'single_hand_move') {
          const { cx, cy } = viewportToCanvasCoords(evt.centerX, evt.centerY);
          moveSelectedLayer(cx, cy);
        } else if (evt.type === 'open_hold_confirm') {
          advanceToNextFilter();
        }
      }
    },
    [
      capturedPhotoUrl,
      captureCountdown,
      handleSaveCapturedPhoto,
      handleResetAll,
      viewportToCanvasCoords,
      transformSelectedLayer,
      moveSelectedLayer,
      advanceToNextFilter,
    ]
  );

  const { modelStatus, hands } = useHandTracking({
    videoRef,
    enabled: started,
    cameraStatus,
    onGestureEvents,
  });

  const twoHandPinching = Boolean(
    hands?.left?.visible &&
      hands?.right?.visible &&
      hands?.left?.isPinching &&
      hands?.right?.isPinching
  );

  const openHoldProgress = Math.max(
    hands?.left?.mode === 'open' ? hands.left.openHoldProgress || 0 : 0,
    hands?.right?.mode === 'open' ? hands.right.openHoldProgress || 0 : 0
  );

  const modalHoveredTargetIds = [];
  if (capturedPhotoUrl) {
    for (const slot of ['left', 'right']) {
      const h = hands?.[slot];
      if (h?.visible) {
        const hit = findPinchTargetAt(h.x, h.y);
        if (hit?.id && !modalHoveredTargetIds.includes(hit.id)) {
          modalHoveredTargetIds.push(hit.id);
        }
      }
    }
  }

  if (!started) {
    return <WelcomeScreen onStart={startSession} />;
  }

  return (
    <div className="studio-shell">
      <Header cameraStatus={cameraStatus} modelStatus={modelStatus} hands={hands} />

      <main className="studio-main-clean">
        <CameraStage
          videoRef={videoRef}
          canvasRef={canvasRef}
          cameraStatus={cameraStatus}
          cameraError={errorMessage}
          onRetryCamera={retryCamera}
          layers={layers}
          selectedLayerId={selectedLayerId}
          currentFilterIndex={currentFilterIndex}
          isResizing={twoHandPinching}
          compareOriginal={compareOriginal}
          flashActive={flashActive}
          captureCountdown={captureCountdown}
        />

        <FilterDock
          layers={layers}
          selectedLayerId={selectedLayerId}
          openHoldProgress={openHoldProgress}
          compareOriginal={compareOriginal}
          cameraConnected={cameraStatus === 'connected'}
          onSelectFilter={handleSelectFilter}
          onToggleCompare={() => setCompareOriginal((v) => !v)}
          onToggleFullFrame={handleToggleFullFrame}
          onToggleLayerEnabled={handleToggleLayerEnabled}
          onChangeIntensity={handleChangeIntensity}
          onRemoveSelected={handleRemoveSelected}
          onResetAll={handleResetAll}
          onCapturePhoto={handleCapturePhoto}
        />
      </main>

      <ShareModal
        imageUrl={capturedPhotoUrl}
        hoveredTargetIds={modalHoveredTargetIds}
        lastClickedTargetId={lastClickedTargetId}
        onSave={handleSaveCapturedPhoto}
        onRetake={handleResetAll}
      />

      <HandCursorsOverlay hands={hands} />
    </div>
  );
}
