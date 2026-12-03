import { useEffect, useRef, useState } from 'react';
import { ApiError, soundtrackApi } from '../services/api';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import './VoiceRecorderView.css';

interface VoiceRecorderViewProps {
  onSaved?: () => void;
}

function formatTimer(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const centiseconds = Math.floor((ms % 1000) / 10);

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
}

function formatBookmarkTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function VoiceRecorderView({ onSaved }: VoiceRecorderViewProps) {
  const {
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
  } = useVoiceRecorder();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Desenha as barrinhas da voz em tempo real no canvas (estilo Gravador Samsung)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    // Linha horizontal central sutil
    const centerY = height / 2;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(width, centerY);
    ctx.stroke();

    // Barras verticais pulsando da direita para a esquerda
    const barWidth = 3;
    const gap = 3;
    const step = barWidth + gap;
    const maxVisibleBars = Math.floor((width - 24) / step);
    const visible = waveformBars.slice(-maxVisibleBars);

    visible.forEach((amp, index) => {
      const x = width - 12 - (visible.length - index) * step;
      const barHeight = Math.max(4, amp * (height * 0.82));
      const y = centerY - barHeight / 2;

      ctx.fillStyle = status === 'paused' ? '#64748b' : '#38bdf8';
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barHeight, 2);
      ctx.fill();
    });

    // Cursor vermelho na ponta direita enquanto grava
    if (status === 'recording') {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(width - 10, 12);
      ctx.lineTo(width - 10, height - 12);
      ctx.stroke();
    }
  }, [waveformBars, status]);

  const handleSave = async () => {
    if (!recordedAudio) return;

    setIsSaving(true);
    setSaveError(null);
    setSaveMessage(null);

    try {
      const defaultTitle = `Gravação de voz - ${new Date(recordedAudio.startedAt).toLocaleString('pt-BR')}`;
      const bookmarkLines = recordedAudio.bookmarks.map(
        (b) => `[${formatBookmarkTime(b.offsetMs)}] ${b.label}`
      );
      const mergedNotes = [notes.trim(), ...bookmarkLines].filter(Boolean).join('\n');

      // 1. Cria a sessão no PostgreSQL
      const session = await soundtrackApi.createSession({
        title: title.trim() || defaultTitle,
        notes: mergedNotes || null,
        calibrationOffset: 90,
        startedAt: recordedAudio.startedAt,
        endedAt: recordedAudio.endedAt,
        measurements: [],
      });

      // 2. Envia o arquivo de áudio vinculado à sessão
      await soundtrackApi.uploadRecording(
        session.id,
        recordedAudio.blob,
        recordedAudio.durationMs,
        0
      );

      setTitle('');
      setNotes('');
      discardRecording();
      setSaveMessage('Gravação salva com sucesso no SoundTrack!');
      onSaved?.();
    } catch (err) {
      if (err instanceof ApiError) {
        setSaveError(err.message);
      } else {
        setSaveError('Falha ao conectar com a API em localhost:8080.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="vr-card">
      <div className="vr-header">
        <div>
          <h2 className="vr-title">Gravador de Voz</h2>
          <p className="vr-subtitle">
            Captura de voz com pausa, marcadores de tempo e salvamento na API
          </p>
        </div>
        <span className={`vr-badge vr-badge--${status}`}>
          {status === 'idle' && 'Pronto'}
          {status === 'recording' && 'Gravando'}
          {status === 'paused' && 'Pausado'}
          {status === 'review' && 'Revisão'}
        </span>
      </div>

      {/* Cronômetro principal */}
      <div className="vr-timer">{formatTimer(elapsedMs)}</div>

      {/* Área da Waveform em tempo real */}
      <div className="vr-waveform-box">
        <canvas ref={canvasRef} className="vr-canvas" />
        {status === 'idle' && waveformBars.length === 0 && (
          <span className="vr-waveform-placeholder">
            Clique no botão vermelho abaixo para iniciar a gravação de voz
          </span>
        )}
      </div>

      {/* Lista de marcadores (bandeirinhas) */}
      {bookmarks.length > 0 && (
        <div className="vr-bookmarks">
          {bookmarks.map((bm) => (
            <span key={bm.id} className="vr-bookmark-chip">
              ⚑ {formatBookmarkTime(bm.offsetMs)} · {bm.label}
            </span>
          ))}
        </div>
      )}

      {/* Controles principais estilo Samsung Voice Recorder */}
      {status !== 'review' && (
        <div className="vr-controls">
          {(status === 'recording' || status === 'paused') && (
            <button
              type="button"
              className="vr-btn-secondary"
              onClick={addBookmark}
              title="Marcar este momento"
            >
              ⚑ Marcar
            </button>
          )}

          {status === 'idle' && (
            <button
              type="button"
              className="vr-btn-record"
              onClick={startRecording}
              aria-label="Iniciar gravação"
            >
              <span className="vr-record-dot" />
            </button>
          )}

          {status === 'recording' && (
            <button
              type="button"
              className="vr-btn-pause"
              onClick={pauseRecording}
              aria-label="Pausar gravação"
            >
              ❚❚
            </button>
          )}

          {status === 'paused' && (
            <button
              type="button"
              className="vr-btn-record"
              onClick={resumeRecording}
              aria-label="Retomar gravação"
            >
              <span className="vr-record-dot" />
            </button>
          )}

          {(status === 'recording' || status === 'paused') && (
            <button
              type="button"
              className="vr-btn-stop"
              onClick={stopRecording}
              aria-label="Parar gravação"
            >
              ■ Parar
            </button>
          )}
        </div>
      )}

      {/* Painel de revisão + preview + salvar na API */}
      {status === 'review' && recordedAudio && (
        <div className="vr-review">
          <audio controls src={recordedAudio.previewUrl} className="vr-audio-player" />

          <div className="vr-form-grid">
            <label className="vr-field">
              <span>Nome da gravação</span>
              <input
                type="text"
                maxLength={120}
                placeholder="Ex: Reunião de arquitetura, Ensaio vocal..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <label className="vr-field">
              <span>Notas (opcional)</span>
              <textarea
                rows={2}
                placeholder="Observações extras sobre o áudio..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
          </div>

          <div className="vr-review-actions">
            <button
              type="button"
              className="vr-btn-secondary"
              onClick={discardRecording}
              disabled={isSaving}
            >
              Descartar
            </button>
            <button
              type="button"
              className="vr-btn-primary"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving ? 'Salvando...' : 'Salvar no SoundTrack'}
            </button>
          </div>
        </div>
      )}

      {error && <p className="vr-feedback vr-feedback--error">{error}</p>}
      {saveError && <p className="vr-feedback vr-feedback--error">{saveError}</p>}
      {saveMessage && <p className="vr-feedback vr-feedback--success">{saveMessage}</p>}
    </section>
  );
}
