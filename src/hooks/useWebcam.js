import { useCallback, useEffect, useRef, useState } from 'react';

export function useWebcam(enabled) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [status, setStatus] = useState('idle'); // 'idle' | 'requesting' | 'connected' | 'denied' | 'error'
  const [errorMessage, setErrorMessage] = useState('');

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus('error');
      setErrorMessage('WebRTC camera API is not supported in this browser.');
      return;
    }

    stopCamera();
    setStatus('requesting');
    setErrorMessage('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setStatus('connected');
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setStatus('denied');
        setErrorMessage(
          'Camera access was denied. Please allow webcam permission in your browser settings and retry.'
        );
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setStatus('error');
        setErrorMessage('No webcam detected. Please connect a camera and retry.');
      } else {
        setStatus('error');
        setErrorMessage(err.message || 'Unable to start webcam.');
      }
    }
  }, [stopCamera]);

  useEffect(() => {
    if (enabled) {
      startCamera();
    } else {
      stopCamera();
      setStatus('idle');
    }
    return () => {
      stopCamera();
    };
  }, [enabled, startCamera, stopCamera]);

  return {
    videoRef,
    status,
    errorMessage,
    retryCamera: startCamera,
  };
}
