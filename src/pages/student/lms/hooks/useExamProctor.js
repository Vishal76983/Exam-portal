import { useCallback, useEffect, useRef, useState } from 'react';

export const PROCTOR_RULES = {
  student_leaves_camera: {
    key: 'student_leaves_camera',
    label: 'Student leaves camera view',
    policy: 'warning_then_terminate',
  },
  looks_away: {
    key: 'looks_away',
    label: 'Looks away continuously',
    policy: 'warning_then_terminate',
  },
  multiple_faces: {
    key: 'multiple_faces',
    label: 'Multiple faces detected',
    policy: 'warning_then_terminate',
  },
  another_person_speaks: {
    key: 'another_person_speaks',
    label: 'Another person speaks',
    policy: 'warning_then_terminate',
  },
  continuous_speech: {
    key: 'continuous_speech',
    label: 'Continuous speech',
    policy: 'warning_then_terminate',
  },
  camera_disconnected: {
    key: 'camera_disconnected',
    label: 'Camera disconnected',
    policy: 'immediate_terminate',
  },
  mic_disconnected: {
    key: 'mic_disconnected',
    label: 'Microphone disconnected',
    policy: 'immediate_terminate',
  },
  tab_change: {
    key: 'tab_change',
    label: 'Changes browser tab',
    policy: 'immediate_terminate',
  },
  minimize_browser: {
    key: 'minimize_browser',
    label: 'Minimizes browser',
    policy: 'immediate_terminate',
  },
  window_resize: {
    key: 'window_resize',
    label: 'Resizes or splits browser window',
    policy: 'immediate_terminate',
  },
};

const MAX_WARNINGS_PER_RULE = 2;
const RESIZE_TOLERANCE_PX = 30;
const CONTINUOUS_SPEECH_TICKS = 8; // 8 * 500ms = 4 seconds
const SPEECH_RMS_THRESHOLD = 0.06;
const SUSPICIOUS_AUDIO_RMS_THRESHOLD = 0.11;
const DARK_FRAME_LUMA_THRESHOLD = 10;

function stopStreamTracks(stream) {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // Ignore track stop errors on cleanup.
    }
  });
}

function getFriendlyMediaError(err) {
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Camera and microphone access was denied. Allow permissions in your browser and try again.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No camera or microphone was found on this device. Connect both devices to begin the exam.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Camera or microphone is already in use by another app. Close it and try again.';
  }
  return (
    err?.message ||
    'Unable to verify camera and microphone. Please check your browser permissions.'
  );
}

export function useExamProctor({
  enabled = false,
  onWarning,
  onAudioFlag,
  onTerminate,
}) {
  const [permissionState, setPermissionState] = useState('idle');
  const [permissionError, setPermissionError] = useState('');
  const [micLevel, setMicLevel] = useState(0);
  const [logs, setLogs] = useState([]);
  const [warningCounts, setWarningCounts] = useState({});
  const [audioFlagsCount, setAudioFlagsCount] = useState(0);
  const [latestAlert, setLatestAlert] = useState(null);

  const streamRef = useRef(null);
  const videoElRef = useRef(null);
  const logsRef = useRef([]);
  const warningCountsRef = useRef({});
  const terminatedRef = useRef(false);

  const onWarningRef = useRef(onWarning);
  const onAudioFlagRef = useRef(onAudioFlag);
  const onTerminateRef = useRef(onTerminate);
  onWarningRef.current = onWarning;
  onAudioFlagRef.current = onAudioFlag;
  onTerminateRef.current = onTerminate;

  const stopMedia = useCallback(() => {
    stopStreamTracks(streamRef.current);
    streamRef.current = null;
    if (videoElRef.current) {
      videoElRef.current.srcObject = null;
    }
    setMicLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      stopMedia();
    };
  }, [stopMedia]);

  const clearLatestAlert = useCallback(() => {
    setLatestAlert(null);
  }, []);

  const appendLog = useCallback((rule, action, message) => {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      key: rule.key,
      label: rule.label,
      action,
      message,
      timestamp: new Date().toISOString(),
    };
    const nextLogs = [entry, ...logsRef.current];
    logsRef.current = nextLogs;
    setLogs(nextLogs);
    return nextLogs;
  }, []);

  const triggerViolation = useCallback(
    (ruleKey, customMessage = null) => {
      if (terminatedRef.current) return;
      const rule = PROCTOR_RULES[ruleKey];
      if (!rule) return;

      if (rule.policy === 'immediate_terminate') {
        terminatedRef.current = true;
        const msg = customMessage || `${rule.label} detected — examination terminated.`;
        const nextLogs = appendLog(rule, 'TERMINATED', msg);
        stopMedia();
        onTerminateRef.current?.(msg, nextLogs);
        return;
      }

      if (rule.policy === 'flag_audio') {
        const msg = customMessage || `${rule.label} detected and flagged for review.`;
        appendLog(rule, 'FLAGGED', msg);
        setAudioFlagsCount((c) => c + 1);
        setLatestAlert({ type: 'flag', message: msg });
        onAudioFlagRef.current?.(msg);
        return;
      }

      if (rule.policy === 'immediate_warning') {
        const nextCounts = {
          ...warningCountsRef.current,
          [rule.key]: (warningCountsRef.current[rule.key] || 0) + 1,
        };
        warningCountsRef.current = nextCounts;
        setWarningCounts(nextCounts);
        const msg = customMessage || `Warning: ${rule.label}.`;
        appendLog(rule, 'WARNING', msg);
        setLatestAlert({ type: 'warning', message: msg });
        onWarningRef.current?.(msg);
        return;
      }

      // warning_then_terminate (1st occurrence warns, 2nd occurrence terminates)
      if (rule.key === 'another_person_speaks') {
        setAudioFlagsCount((c) => c + 1);
      }

      const currentCount = (warningCountsRef.current[rule.key] || 0) + 1;
      const nextCounts = {
        ...warningCountsRef.current,
        [rule.key]: currentCount,
      };
      warningCountsRef.current = nextCounts;
      setWarningCounts(nextCounts);

      if (currentCount >= MAX_WARNINGS_PER_RULE) {
        terminatedRef.current = true;
        const msg =
          customMessage ||
          `${rule.label} occurred again — examination terminated.`;
        const nextLogs = appendLog(rule, 'TERMINATED', msg);
        stopMedia();
        onTerminateRef.current?.(msg, nextLogs);
      } else {
        const msg =
          customMessage ||
          `Final Warning: ${rule.label}. If this happens again, your exam will be terminated.`;
        appendLog(rule, 'WARNING', msg);
        setLatestAlert({ type: 'warning', message: msg });
        onWarningRef.current?.(msg);
      }
    },
    [appendLog, stopMedia]
  );

  const requestDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setPermissionState('denied');
      setPermissionError(
        'This browser does not support camera and microphone access. Please use a modern browser.'
      );
      return false;
    }

    setPermissionState('requesting');
    setPermissionError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: true,
      });
      streamRef.current = stream;
      if (videoElRef.current) {
        videoElRef.current.srcObject = stream;
        videoElRef.current.play().catch(() => {});
      }
      setPermissionState('granted');
      return true;
    } catch (err) {
      setPermissionState('denied');
      setPermissionError(getFriendlyMediaError(err));
      return false;
    }
  }, []);

  const attachVideoStream = useCallback((el) => {
    videoElRef.current = el;
    if (el && streamRef.current && el.srcObject !== streamRef.current) {
      el.srcObject = streamRef.current;
      el.play().catch(() => {});
    }
  }, []);

  // Browser tab switch, minimize/blur, and resize/split-screen detection
  useEffect(() => {
    if (!enabled) return undefined;

    const initialSize = {
      width: window.innerWidth,
      height: window.innerHeight,
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        triggerViolation(
          'tab_change',
          'Browser tab switched or hidden — examination terminated.'
        );
      }
    };

    const handleWindowBlur = () => {
      triggerViolation(
        'minimize_browser',
        'Browser window minimized or focus lost — examination terminated.'
      );
    };

    const handleWindowResize = () => {
      const widthDelta = Math.abs(window.innerWidth - initialSize.width);
      const heightDelta = Math.abs(window.innerHeight - initialSize.height);
      if (widthDelta > RESIZE_TOLERANCE_PX || heightDelta > RESIZE_TOLERANCE_PX) {
        triggerViolation(
          'window_resize',
          'Browser window resized or split — examination terminated.'
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('resize', handleWindowResize);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('resize', handleWindowResize);
    };
  }, [enabled, triggerViolation]);

  // Camera & microphone disconnection detection
  useEffect(() => {
    const stream = streamRef.current;
    if (!enabled || !stream) return undefined;

    const videoTrack = stream.getVideoTracks()[0];
    const audioTrack = stream.getAudioTracks()[0];

    if (!videoTrack || videoTrack.readyState !== 'live') {
      triggerViolation('camera_disconnected');
      return undefined;
    }
    if (!audioTrack || audioTrack.readyState !== 'live') {
      triggerViolation('mic_disconnected');
      return undefined;
    }

    const onVideoEnded = () => triggerViolation('camera_disconnected');
    const onAudioEnded = () => triggerViolation('mic_disconnected');

    videoTrack.addEventListener('ended', onVideoEnded);
    audioTrack.addEventListener('ended', onAudioEnded);

    const healthCheck = setInterval(() => {
      if (videoTrack.readyState !== 'live' || !videoTrack.enabled) {
        triggerViolation('camera_disconnected');
      } else if (audioTrack.readyState !== 'live' || !audioTrack.enabled) {
        triggerViolation('mic_disconnected');
      }
    }, 1000);

    return () => {
      videoTrack.removeEventListener('ended', onVideoEnded);
      audioTrack.removeEventListener('ended', onAudioEnded);
      clearInterval(healthCheck);
    };
  }, [enabled, triggerViolation]);

  // Live microphone audio monitoring
  useEffect(() => {
    const stream = streamRef.current;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!enabled || !stream || !AudioCtx || stream.getAudioTracks().length === 0) {
      return undefined;
    }

    let audioCtx;
    let intervalId;
    try {
      audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.fftSize);
      let speechStreak = 0;
      let lastFlaggedAt = 0;

      intervalId = setInterval(() => {
        if (terminatedRef.current) return;
        analyser.getByteTimeDomainData(dataArray);
        let sumSquares = 0;
        for (let i = 0; i < dataArray.length; i += 1) {
          const sample = (dataArray[i] - 128) / 128;
          sumSquares += sample * sample;
        }
        const rms = Math.sqrt(sumSquares / dataArray.length);
        setMicLevel(Math.min(100, Math.round(rms * 350)));

        const now = Date.now();
        if (rms >= SPEECH_RMS_THRESHOLD) {
          speechStreak += 1;
          if (
            rms >= SUSPICIOUS_AUDIO_RMS_THRESHOLD &&
            speechStreak <= 2 &&
            now - lastFlaggedAt > 8000
          ) {
            lastFlaggedAt = now;
            triggerViolation('another_person_speaks');
          }
          if (speechStreak >= CONTINUOUS_SPEECH_TICKS) {
            speechStreak = 0;
            triggerViolation('continuous_speech');
          }
        } else {
          speechStreak = 0;
        }
      }, 500);
    } catch {
      // Ignore Web Audio errors on restricted browsers.
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
      if (audioCtx && audioCtx.state !== 'closed') {
        audioCtx.close().catch(() => {});
      }
    };
  }, [enabled, triggerViolation]);

  // Camera view & optional FaceDetector monitoring
  useEffect(() => {
    const stream = streamRef.current;
    if (!enabled || !stream) return undefined;

    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 24;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const faceDetector =
      typeof window !== 'undefined' && 'FaceDetector' in window
        ? new window.FaceDetector({ fastMode: true, maxDetectedFaces: 3 })
        : null;

    let darkFrameStreak = 0;
    let missingFaceStreak = 0;
    let looksAwayStreak = 0;
    let lastMultiFaceAt = 0;

    const checkInterval = setInterval(async () => {
      const videoEl = videoElRef.current;
      if (
        terminatedRef.current ||
        !videoEl ||
        videoEl.readyState < 2 ||
        !ctx
      ) {
        return;
      }

      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let totalLuma = 0;
      const pixels = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        totalLuma += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }
      const avgLuma = totalLuma / pixels;

      if (avgLuma < DARK_FRAME_LUMA_THRESHOLD) {
        darkFrameStreak += 1;
        if (darkFrameStreak >= 2) {
          darkFrameStreak = 0;
          triggerViolation(
            'student_leaves_camera',
            'Camera view blocked or student left camera view.'
          );
        }
        return;
      }
      darkFrameStreak = 0;

      if (faceDetector) {
        try {
          const faces = await faceDetector.detect(videoEl);
          if (terminatedRef.current) return;
          if (faces.length === 0) {
            looksAwayStreak = 0;
            missingFaceStreak += 1;
            if (missingFaceStreak >= 2) {
              missingFaceStreak = 0;
              triggerViolation('student_leaves_camera');
            }
          } else {
            missingFaceStreak = 0;
            if (faces.length > 1 && Date.now() - lastMultiFaceAt > 8000) {
              lastMultiFaceAt = Date.now();
              triggerViolation('multiple_faces');
            } else if (faces.length === 1 && videoEl.videoWidth > 0 && faces[0].boundingBox) {
              const box = faces[0].boundingBox;
              const centerXRatio = (box.x + box.width / 2) / videoEl.videoWidth;
              if (centerXRatio < 0.18 || centerXRatio > 0.82) {
                looksAwayStreak += 1;
                if (looksAwayStreak >= 2) {
                  looksAwayStreak = 0;
                  triggerViolation('looks_away');
                }
              } else {
                looksAwayStreak = 0;
              }
            }
          }
        } catch {
          // Ignore FaceDetector failures on unsupported frames.
        }
      }
    }, 2500);

    return () => clearInterval(checkInterval);
  }, [enabled, triggerViolation]);

  return {
    permissionState,
    permissionError,
    requestDevices,
    stopMedia,
    attachVideoStream,
    micLevel,
    logs,
    warningCounts,
    audioFlagsCount,
    latestAlert,
    clearLatestAlert,
    simulateViolation: triggerViolation,
  };
}
