import { useCallback, useEffect, useRef, useState } from 'react';

export type RecorderStatus = 'idle' | 'recording' | 'paused' | 'review';

export interface VoiceBookmark {
  id: string;
  offsetMs: number;
  label: string;
}

export interface RecordedAudio {
  blob: Blob;
  previewUrl: string;
  mimeType: string;
  durationMs: number;
  startedAt: string;
  endedAt: string;
  bookmarks: VoiceBookmark[];
}

function pickSupportedMimeType(): string {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];

  for (const type of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return '';
}

export function useVoiceRecorder() {
  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [waveformBars, setWaveformBars] = useState<number[]>([]);
  const [bookmarks, setBookmarks] = useState<VoiceBookmark[]>([]);
  const [recordedAudio, setRecordedAudio] = useState<RecordedAudio | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startedAtRef = useRef<string>('');
  const accumulatedMsRef = useRef<number>(0);
  const segmentStartRef = useRef<number>(0);
  const bookmarksRef = useRef<VoiceBookmark[]>([]);
  const timerIdRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const lastSampleTimeRef = useRef<number>(0);

  const cleanupHardware = useCallback(() => {
    if (timerIdRef.current !== null) {
      window.clearInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    mediaRecorderRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      cleanupHardware();
    };
  }, [cleanupHardware]);

  useEffect(() => {
    const previewUrl = recordedAudio?.previewUrl;
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [recordedAudio?.previewUrl]);

  const startWaveformLoop = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;

    const dataArray = new Uint8Array(analyser.fftSize);

    const tick = (now: number) => {
      if (!analyserRef.current) return;

      // Atualiza ~20 barras por segundo para rolagem suave estilo Samsung
      if (now - lastSampleTimeRef.current >= 50) {
        lastSampleTimeRef.current = now;
        analyser.getByteTimeDomainData(dataArray);

        let sumSquares = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const normalized = (dataArray[i] - 128) / 128;
          sumSquares += normalized * normalized;
        }
        const rms = Math.sqrt(sumSquares / dataArray.length);
        // Ganho leve para voz humana aparecer bem definida nas barras
        const amplitude = Math.min(1, Math.max(0.05, rms * 3.8));

        setWaveformBars((prev) => {
          const next = [...prev, amplitude];
          return next.length > 140 ? next.slice(next.length - 140) : next;
        });
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, []);

  const startTimer = useCallback(() => {
    segmentStartRef.current = performance.now();
    timerIdRef.current = window.setInterval(() => {
      const currentSegment = performance.now() - segmentStartRef.current;
      setElapsedMs(accumulatedMsRef.current + currentSegment);
    }, 50);
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);

    if (recordedAudio?.previewUrl) {
      URL.revokeObjectURL(recordedAudio.previewUrl);
      setRecordedAudio(null);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);

      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      bookmarksRef.current = [];
      accumulatedMsRef.current = 0;
      startedAtRef.current = new Date().toISOString();

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalMime });
        const previewUrl = URL.createObjectURL(blob);
        const totalDuration = Math.round(accumulatedMsRef.current);

        setRecordedAudio({
          blob,
          previewUrl,
          mimeType: finalMime,
          durationMs: totalDuration,
          startedAt: startedAtRef.current,
          endedAt: new Date().toISOString(),
          bookmarks: [...bookmarksRef.current],
        });
        setStatus('review');
        cleanupHardware();
      };

      streamRef.current = stream;
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      mediaRecorderRef.current = recorder;

      setElapsedMs(0);
      setWaveformBars([]);
      setBookmarks([]);

      recorder.start(250);
      setStatus('recording');
      startTimer();
      startWaveformLoop();
    } catch (err) {
      cleanupHardware();
      setStatus('idle');
      setError(
        err instanceof Error
          ? `Não foi possível acessar o microfone: ${err.message}`
          : 'Permissão de microfone negada ou dispositivo indisponível.'
      );
    }
  }, [cleanupHardware, recordedAudio, startTimer, startWaveformLoop]);

  const pauseRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state !== 'recording') return;

    recorder.pause();
    accumulatedMsRef.current += performance.now() - segmentStartRef.current;
    setElapsedMs(accumulatedMsRef.current);

    if (timerIdRef.current !== null) {
      window.clearInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    setStatus('paused');
  }, []);

  const resumeRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state !== 'paused') return;

    recorder.resume();
    setStatus('recording');
    startTimer();
    startWaveformLoop();
  }, [startTimer, startWaveformLoop]);

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;

    if (recorder.state === 'recording') {
      accumulatedMsRef.current += performance.now() - segmentStartRef.current;
      setElapsedMs(accumulatedMsRef.current);
    }
    recorder.stop();
  }, []);

  const addBookmark = useCallback(() => {
    if (status !== 'recording' && status !== 'paused') return;

    const currentMs =
      status === 'recording'
        ? accumulatedMsRef.current + (performance.now() - segmentStartRef.current)
        : accumulatedMsRef.current;

    const nextIndex = bookmarksRef.current.length + 1;
    const bookmark: VoiceBookmark = {
      id: crypto.randomUUID(),
      offsetMs: Math.round(currentMs),
      label: `Marcador ${nextIndex}`,
    };

    bookmarksRef.current = [...bookmarksRef.current, bookmark];
    setBookmarks(bookmarksRef.current);
  }, [status]);

  const discardRecording = useCallback(() => {
    cleanupHardware();
    if (recordedAudio?.previewUrl) {
      URL.revokeObjectURL(recordedAudio.previewUrl);
    }
    setRecordedAudio(null);
    setElapsedMs(0);
    setWaveformBars([]);
    setBookmarks([]);
    bookmarksRef.current = [];
    setError(null);
    setStatus('idle');
  }, [cleanupHardware, recordedAudio]);

  return {
    status,
    elapsedMs,
    waveformBars,
    bookmarks,
    recordedAudio,
    error,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    addBookmark,
    discardRecording,
  };
}
