import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { TwoHandGestureEngine } from '../utils/gestureEngine';

export function useHandTracking({ videoRef, enabled, cameraStatus, onGestureEvents }) {
  const [modelStatus, setModelStatus] = useState('idle'); // 'idle' | 'loading' | 'ready' | 'error'
  const [hands, setHands] = useState({ left: null, right: null });

  const landmarkerRef = useRef(null);
  const engineRef = useRef(new TwoHandGestureEngine());
  const onGestureEventsRef = useRef(onGestureEvents);
  onGestureEventsRef.current = onGestureEvents;

  // Initialize MediaPipe HandLandmarker once when enabled
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    async function initModel() {
      if (landmarkerRef.current) {
        setModelStatus('ready');
        return;
      }
      setModelStatus('loading');
      try {
        const vision = await FilesetResolver.forVisionTasks('/wasm');
        let landmarker;
        try {
          landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: '/models/hand_landmarker.task',
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numHands: 2,
            minHandDetectionConfidence: 0.4,
            minHandPresenceConfidence: 0.4,
            minTrackingConfidence: 0.4,
          });
        } catch {
          // Fallback to CPU delegate if GPU WebGL delegate is unavailable
          landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: '/models/hand_landmarker.task',
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numHands: 2,
            minHandDetectionConfidence: 0.4,
            minHandPresenceConfidence: 0.4,
            minTrackingConfidence: 0.4,
          });
        }

        if (cancelled) {
          landmarker.close();
          return;
        }
        landmarkerRef.current = landmarker;
        setModelStatus('ready');
      } catch (err) {
        console.error('Failed to initialize MediaPipe HandLandmarker:', err);
        if (!cancelled) setModelStatus('error');
      }
    }

    initModel();

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, []);

  // Real-time tracking loop
  useEffect(() => {
    if (!enabled || cameraStatus !== 'connected' || modelStatus !== 'ready') {
      return;
    }

    let rafId = 0;
    let lastVideoTime = -1;
    let lastTimestampMs = 0;
    let lastUiSyncMs = 0;
    let prevLeftKey = '';
    let prevRightKey = '';
    engineRef.current.reset();

    const tick = () => {
      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (video && landmarker && video.readyState >= 2) {
        if (video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          const now = Math.max(lastTimestampMs + 1, Math.round(performance.now()));
          lastTimestampMs = now;
          try {
            const results = landmarker.detectForVideo(video, now);
            const { hands: nextHands, events } = engineRef.current.update(results, now);

            const leftKey = `${nextHands.left.visible}-${nextHands.left.mode}-${nextHands.left.isPinching}`;
            const rightKey = `${nextHands.right.visible}-${nextHands.right.mode}-${nextHands.right.isPinching}`;
            const stateChanged = leftKey !== prevLeftKey || rightKey !== prevRightKey;

            if (stateChanged || now - lastUiSyncMs >= 50) {
              prevLeftKey = leftKey;
              prevRightKey = rightKey;
              lastUiSyncMs = now;
              setHands(nextHands);
            }

            if (events.length > 0 && onGestureEventsRef.current) {
              onGestureEventsRef.current(events, nextHands);
            }
          } catch (err) {
            console.warn('Hand tracking frame skipped:', err);
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [enabled, cameraStatus, modelStatus, videoRef]);

  return {
    modelStatus,
    hands,
  };
}
