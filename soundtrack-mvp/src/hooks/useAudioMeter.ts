import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioMeterStats, MeasurementPoint } from '../types/audio';

interface UseAudioMeterOptions {
  calibrationOffset: number;
  threshold: number;
}

const INITIAL_STATS: AudioMeterStats = {
  currentDb: 0,
  peakDb: 0,
  avgDb: 0,
  isAlert: false,
};

function formatOffset(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function useAudioMeter({ calibrationOffset, threshold }: UseAudioMeterOptions) {
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<AudioMeterStats>(INITIAL_STATS);
  const [measurements, setMeasurements] = useState<MeasurementPoint[]>([]);

  // Refs mantêm valores reativos acessíveis dentro do loop sem reiniciar o microfone
  const calibrationRef = useRef(calibrationOffset);
  const thresholdRef = useRef(threshold);
  useEffect(() => {
    calibrationRef.current = calibrationOffset;
    thresholdRef.current = threshold;
  }, [calibrationOffset, threshold]);

  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafIdRef = useRef<number | null>(null);

  // Acumuladores da sessão e da janela de 1 segundo
  const sessionStartRef = useRef<number>(0);
  const accumulatedElapsedRef = useRef<number>(0);
  const lastUiUpdateRef = useRef<number>(0);
  const lastBucketCommitRef = useRef<number>(0);

  const bucketSumRef = useRef<number>(0);
  const bucketCountRef = useRef<number>(0);
  const bucketPeakRef = useRef<number>(0);

  const sessionSumRef = useRef<number>(0);
  const sessionCountRef = useRef<number>(0);
  const sessionPeakRef = useRef<number>(0);

  const cleanupAudio = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      void audioContextRef.current.close();
    }
    audioContextRef.current = null;
    analyserRef.current = null;
  }, []);

  const stop = useCallback(() => {
    if (sessionStartRef.current > 0) {
      accumulatedElapsedRef.current += performance.now() - sessionStartRef.current;
      sessionStartRef.current = 0;
    }
    cleanupAudio();
    setIsMonitoring(false);
  }, [cleanupAudio]);

  const reset = useCallback(() => {
    stop();
    accumulatedElapsedRef.current = 0;
    bucketSumRef.current = 0;
    bucketCountRef.current = 0;
    bucketPeakRef.current = 0;
    sessionSumRef.current = 0;
    sessionCountRef.current = 0;
    sessionPeakRef.current = 0;
    setStats(INITIAL_STATS);
    setMeasurements([]);
    setError(null);
  }, [stop]);

  const start = useCallback(async () => {
    if (isMonitoring) return;
    setError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Seu navegador não suporta captura de áudio via Web Audio API.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });

      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.2;

      source.connect(analyser);

      streamRef.current = stream;
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      const buffer = new Float32Array(analyser.fftSize);
      const now = performance.now();
      sessionStartRef.current = now;
      lastUiUpdateRef.current = now;
      lastBucketCommitRef.current = now;

      setIsMonitoring(true);

      const processFrame = (timestamp: number) => {
        if (!analyserRef.current) return;

        analyserRef.current.getFloatTimeDomainData(buffer);

        // Cálculo de RMS (Root Mean Square) da janela atual
        let sumSquares = 0;
        for (let i = 0; i < buffer.length; i++) {
          sumSquares += buffer[i] * buffer[i];
        }
        const rms = Math.sqrt(sumSquares / buffer.length);

        // Conversão para dBFS e aplicação do offset de calibração
        const dbfs = 20 * Math.log10(Math.max(rms, 1e-8));
        const estimatedDb = clamp(dbfs + calibrationRef.current, 0, 120);

        // Atualiza acumuladores da janela de 1s e da sessão
        bucketSumRef.current += estimatedDb;
        bucketCountRef.current += 1;
        if (estimatedDb > bucketPeakRef.current) {
          bucketPeakRef.current = estimatedDb;
        }

        sessionSumRef.current += estimatedDb;
        sessionCountRef.current += 1;
        if (estimatedDb > sessionPeakRef.current) {
          sessionPeakRef.current = estimatedDb;
        }

        // Atualiza os indicadores visuais a cada 100 ms
        if (timestamp - lastUiUpdateRef.current >= 100) {
          const currentAvg = sessionSumRef.current / sessionCountRef.current;
          setStats({
            currentDb: Number(estimatedDb.toFixed(1)),
            peakDb: Number(sessionPeakRef.current.toFixed(1)),
            avgDb: Number(currentAvg.toFixed(1)),
            isAlert: estimatedDb >= thresholdRef.current,
          });
          lastUiUpdateRef.current = timestamp;
        }

        // Consolida 1 ponto no gráfico a cada 1 segundo
        if (timestamp - lastBucketCommitRef.current >= 1000 && bucketCountRef.current > 0) {
          const offsetMs = Math.round(
            accumulatedElapsedRef.current + (timestamp - sessionStartRef.current)
          );
          const avgDb = Number((bucketSumRef.current / bucketCountRef.current).toFixed(1));
          const peakDb = Number(bucketPeakRef.current.toFixed(1));

          const point: MeasurementPoint = {
            offsetMs,
            label: formatOffset(offsetMs),
            avgDb,
            peakDb,
            isAlert: peakDb >= thresholdRef.current,
          };

          setMeasurements((prev) => [...prev, point]);

          bucketSumRef.current = 0;
          bucketCountRef.current = 0;
          bucketPeakRef.current = 0;
          lastBucketCommitRef.current = timestamp;
        }

        rafIdRef.current = requestAnimationFrame(processFrame);
      };

      rafIdRef.current = requestAnimationFrame(processFrame);
    } catch (err) {
      cleanupAudio();
      const message =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Permissão de microfone negada. Libere o acesso nas configurações do navegador.'
          : 'Não foi possível acessar o microfone.';
      setError(message);
    }
  }, [cleanupAudio, isMonitoring]);

  useEffect(() => {
    return () => cleanupAudio();
  }, [cleanupAudio]);

  return {
    isMonitoring,
    error,
    stats,
    measurements,
    start,
    stop,
    reset,
  };
}
