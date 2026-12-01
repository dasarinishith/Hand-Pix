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

let layerCounter = 1;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function createLayerForFilter(filterId, index) {
  // Position each filter window in a distinct, balanced quadrant/region so all 4 look great together
  const presets = [
    { x: 0.06, y: 0.08, width: 0.44, height: 0.46, tiltDeg: 0 },
    { x: 0.50, y: 0.08, width: 0.44, height: 0.46, tiltDeg: 0 },
    { x: 0.06, y: 0.48, width: 0.44, height: 0.46, tiltDeg: 0 },
    { x: 0.50, y: 0.48, width: 0.44, height: 0.46, tiltDeg: 0 },
  ];
  const preset = presets[index % presets.length];
  return {
    id: `layer-${layerCounter++}`,
    filterId,
    enabled: true,
    fullFrame: false,
    region: { ...preset },
  };
}

export default function App() {
  const [started, setStarted] = useState(false);
  const [currentFilterIndex, setCurrentFilterIndex] = useState(0);
  const [layers, setLayers] = useState([]);
  const [selectedLayerId, setSelectedLayerId] = useState(null);
  const [flashActive, setFlashActive] = useState(false);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState(null);
  const [captureCountdown, setCaptureCountdown] = useState(null);

  const canvasRef = useRef(null);
  const currentFilterIndexRef = useRef(0);
  currentFilterIndexRef.current = currentFilterIndex;
  const { videoRef, status: cameraStatus, errorMessage, retryCamera } = useWebcam(started);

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
    const firstLayer = createLayerForFilter(FILTERS[0].id, 0);
    setLayers([firstLayer]);
    setSelectedLayerId(firstLayer.id);
    setCurrentFilterIndex(0);
    setCapturedPhotoUrl(null);
    setCaptureCountdown(null);
  }, []);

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
    const timer = setTimeout(() => {
      setCaptureCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [captureCountdown, handleCapturePhoto]);

  const onGestureEvents = useCallback(
    (events) => {
      if (capturedPhotoUrl) return;

      for (const evt of events) {
        if (evt.type === 'two_hand_transform') {
          transformSelectedLayer(evt.dSpan, evt.tiltDeg, evt.centerX, evt.centerY);
        } else if (evt.type === 'single_hand_move') {
          moveSelectedLayer(evt.centerX, evt.centerY);
        } else if (evt.type === 'open_hold_confirm') {
          advanceToNextFilter();
        }
      }
    },
    [capturedPhotoUrl, transformSelectedLayer, moveSelectedLayer, advanceToNextFilter]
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

  const currentFilter = FILTERS[currentFilterIndex] || FILTERS[0];
  let guideMessage = '';
  if (captureCountdown !== null) {
    guideMessage = `All 4 filters locked! Taking photo in ${captureCountdown}...`;
  } else {
    const nextFilter = FILTERS[currentFilterIndex + 1];
    guideMessage = nextFilter
      ? `Filter ${currentFilterIndex + 1}/4 (${currentFilter.name}) · Pinch both hands to resize & tilt · Open hand 2s → ${nextFilter.name}`
      : `Filter 4/4 (${currentFilter.name}) · Pinch both hands to resize & tilt · Open hand 2s → Take Photo`;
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
          isResizing={twoHandPinching}
          flashActive={flashActive}
          guideMessage={guideMessage}
          captureCountdown={captureCountdown}
        />

        <FilterDock
          layers={layers}
          selectedLayerId={selectedLayerId}
          openHoldProgress={openHoldProgress}
        />
      </main>

      <ShareModal
        imageUrl={capturedPhotoUrl}
        hoveredTargetIds={[]}
        lastClickedTargetId={null}
        onSave={handleSaveCapturedPhoto}
        onRetake={handleResetAll}
      />

      <HandCursorsOverlay hands={hands} />
    </div>
  );
}
