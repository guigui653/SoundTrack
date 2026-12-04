import { useState } from 'react';
import { ApiError, soundtrackApi } from '../services/api';
import type { MeasurementItemRequest } from '../types/api';

interface SaveDecibelSessionBarProps {
  measurements: MeasurementItemRequest[];
  calibrationOffset: number;
  startedAt: string | null;
  endedAt: string | null;
  isMonitoring: boolean;
  onSaved?: () => void;
}

export function SaveDecibelSessionBar({
  measurements,
  calibrationOffset,
  startedAt,
  endedAt,
  isMonitoring,
  onSaved,
}: SaveDecibelSessionBarProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (isMonitoring || measurements.length === 0 || !startedAt) {
    return null;
  }

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);

    try {
      const fallbackTitle = `Monitoramento dB - ${new Date(startedAt).toLocaleString('pt-BR')}`;
      await soundtrackApi.createSession({
        title: title.trim() || fallbackTitle,
        notes: notes.trim() || null,
        calibrationOffset,
        startedAt,
        endedAt: endedAt ?? new Date().toISOString(),
        measurements,
      });

      setTitle('');
      setNotes('');
      setFeedback({ type: 'ok', text: 'Sessão de decibéis salva no PostgreSQL!' });
      onSaved?.();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Erro ao salvar sessão na API.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        marginTop: '16px',
        padding: '16px 20px',
        background: '#131c2e',
        border: '1px solid #24324a',
        borderRadius: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="text"
          maxLength={120}
          placeholder="Título da sessão (ex: Medição sala à noite)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{
            flex: '1 1 240px',
            background: '#0b111e',
            border: '1px solid #334155',
            borderRadius: '8px',
            padding: '10px 12px',
            color: '#f8fafc',
          }}
        />
        <input
          type="text"
          placeholder="Observações opcionais..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          style={{
            flex: '1 1 240px',
            background: '#0b111e',
            border: '1px solid #334155',
            borderRadius: '8px',
            padding: '10px 12px',
            color: '#f8fafc',
          }}
        />
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          style={{
            padding: '10px 18px',
            borderRadius: '8px',
            border: 'none',
            background: '#0ea5e9',
            color: '#ffffff',
            fontWeight: 600,
            cursor: saving ? 'not-allowed' : 'pointer',
          }}
        >
          {saving ? 'Salvando...' : `Salvar sessão (${measurements.length}s)`}
        </button>
      </div>

      {feedback && (
        <span
          style={{
            fontSize: '0.85rem',
            color: feedback.type === 'ok' ? '#4ade80' : '#f87171',
          }}
        >
          {feedback.text}
        </span>
      )}
    </div>
  );
}
