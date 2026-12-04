import { useCallback, useEffect, useState } from 'react';
import { ApiError, getAudioStreamUrl, soundtrackApi } from '../services/api';
import type { SessionDetailResponse, SessionSummaryResponse } from '../types/api';
import './SessionHistoryView.css';

interface SessionHistoryViewProps {
  refreshTrigger?: number;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDurationMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function SessionHistoryView({ refreshTrigger = 0 }: SessionHistoryViewProps) {
  const [sessions, setSessions] = useState<SessionSummaryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedDetail, setSelectedDetail] = useState<SessionDetailResponse | null>(null);
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await soundtrackApi.listSessions();
      setSessions(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível carregar o histórico. Verifique se a API está rodando na porta 8080.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    soundtrackApi
      .listSessions()
      .then((data) => {
        if (!cancelled) {
          setSessions(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Não foi possível carregar o histórico. Verifique se a API está rodando na porta 8080.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [refreshTrigger]);

  const handleSelectSession = async (id: string) => {
    if (selectedDetail?.id === id) {
      setSelectedDetail(null);
      setIsEditing(false);
      return;
    }

    setLoadingDetailId(id);
    setIsEditing(false);
    try {
      const detail = await soundtrackApi.getSession(id);
      setSelectedDetail(detail);
      setEditTitle(detail.title);
      setEditNotes(detail.notes ?? '');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao abrir detalhes da sessão.');
    } finally {
      setLoadingDetailId(null);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedDetail || !editTitle.trim()) return;

    setIsUpdating(true);
    try {
      const updated = await soundtrackApi.updateSession(selectedDetail.id, {
        title: editTitle.trim(),
        notes: editNotes,
      });
      setSelectedDetail(updated);
      setSessions((prev) =>
        prev.map((item) =>
          item.id === updated.id
            ? { ...item, title: updated.title, notes: updated.notes }
            : item
        )
      );
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao atualizar sessão.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Deseja excluir permanentemente este registro e seus áudios?')) {
      return;
    }

    setDeletingId(id);
    try {
      await soundtrackApi.deleteSession(id);
      setSessions((prev) => prev.filter((item) => item.id !== id));
      if (selectedDetail?.id === id) {
        setSelectedDetail(null);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao excluir registro.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="sh-container">
      <div className="sh-header">
        <div>
          <h2 className="sh-title">Histórico Salvo</h2>
          <p className="sh-subtitle">
            Monitoramentos acústicos e gravações de voz armazenados no PostgreSQL
          </p>
        </div>
        <button type="button" className="sh-btn-refresh" onClick={loadSessions} disabled={loading}>
          {loading ? 'Atualizando...' : '↻ Atualizar'}
        </button>
      </div>

      {error && <p className="sh-error">{error}</p>}

      {!loading && sessions.length === 0 && !error && (
        <div className="sh-empty">
          Nenhuma sessão ou gravação salva ainda. Inicie um monitoramento ou grave um áudio para começar.
        </div>
      )}

      <div className="sh-list">
        {sessions.map((session) => {
          const isVoiceOnly = session.totalMeasurements === 0;
          const isSelected = selectedDetail?.id === session.id;

          return (
            <article
              key={session.id}
              className={`sh-item ${isSelected ? 'sh-item--selected' : ''}`}
            >
              <div className="sh-item-top" onClick={() => handleSelectSession(session.id)}>
                <div className="sh-item-main">
                  <div className="sh-item-title-row">
                    <span className={`sh-type-tag ${isVoiceOnly ? 'sh-type-tag--voice' : 'sh-type-tag--db'}`}>
                      {isVoiceOnly ? '🎙️ Voz' : '📊 Decibéis'}
                    </span>
                    <h3 className="sh-item-title">{session.title}</h3>
                  </div>
                  <span className="sh-item-date">{formatDateTime(session.startedAt)}</span>
                </div>

                <div className="sh-item-metrics">
                  {!isVoiceOnly && (
                    <>
                      <span className="sh-metric-pill">
                        Pico: <strong>{Number(session.peakDb).toFixed(1)} dB</strong>
                      </span>
                      <span className="sh-metric-pill">
                        Média: <strong>{Number(session.avgDb).toFixed(1)} dB</strong>
                      </span>
                      <span className="sh-metric-pill">
                        Alertas: <strong>{session.alertCount}</strong>
                      </span>
                    </>
                  )}
                  <span className="sh-expand-hint">
                    {loadingDetailId === session.id ? 'Carregando...' : isSelected ? '▲ Fechar' : '▼ Abrir'}
                  </span>
                </div>
              </div>

              {isSelected && selectedDetail && (
                <div className="sh-detail">
                  {!isEditing ? (
                    <div className="sh-detail-info">
                      {selectedDetail.notes ? (
                        <pre className="sh-notes">{selectedDetail.notes}</pre>
                      ) : (
                        <p className="sh-no-notes">Sem observações cadastradas.</p>
                      )}

                      <div className="sh-detail-actions">
                        <button
                          type="button"
                          className="sh-btn-secondary"
                          onClick={() => setIsEditing(true)}
                        >
                          Editar título/notas
                        </button>
                        <button
                          type="button"
                          className="sh-btn-danger"
                          onClick={() => handleDelete(selectedDetail.id)}
                          disabled={deletingId === selectedDetail.id}
                        >
                          {deletingId === selectedDetail.id ? 'Excluindo...' : 'Excluir'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="sh-edit-box">
                      <input
                        type="text"
                        maxLength={120}
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                      />
                      <textarea
                        rows={3}
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                      />
                      <div className="sh-detail-actions">
                        <button
                          type="button"
                          className="sh-btn-secondary"
                          onClick={() => setIsEditing(false)}
                          disabled={isUpdating}
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          className="sh-btn-primary"
                          onClick={handleSaveEdit}
                          disabled={isUpdating}
                        >
                          {isUpdating ? 'Salvando...' : 'Salvar alterações'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Áudios vinculados via streaming do Spring Boot */}
                  {selectedDetail.recordings.length > 0 && (
                    <div className="sh-recordings">
                      <h4 className="sh-section-label">
                        Gravações de áudio ({selectedDetail.recordings.length})
                      </h4>
                      {selectedDetail.recordings.map((rec, idx) => (
                        <div key={rec.id} className="sh-audio-row">
                          <div className="sh-audio-meta">
                            <span>Faixa #{idx + 1}</span>
                            <span>Duração: {formatDurationMs(rec.durationMs)}</span>
                            <span>{rec.mimeType}</span>
                          </div>
                          <audio
                            controls
                            preload="metadata"
                            src={getAudioStreamUrl(rec.streamUrl)}
                            className="sh-audio-player"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Resumo das medições de dB quando houver */}
                  {selectedDetail.measurements.length > 0 && (
                    <div className="sh-measurements">
                      <h4 className="sh-section-label">
                        Amostras registradas ({selectedDetail.measurements.length} pontos · Calibração +{Number(selectedDetail.calibrationOffset).toFixed(0)} dB)
                      </h4>
                      <div className="sh-table-wrap">
                        <table className="sh-table">
                          <thead>
                            <tr>
                              <th>Tempo</th>
                              <th>Média (dB)</th>
                              <th>Pico (dB)</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedDetail.measurements.slice(0, 60).map((m) => (
                              <tr key={m.id}>
                                <td>{formatDurationMs(m.offsetMs)}</td>
                                <td>{Number(m.avgDb).toFixed(1)} dB</td>
                                <td>{Number(m.peakDb).toFixed(1)} dB</td>
                                <td>
                                  {m.isAlert ? (
                                    <span className="sh-alert-yes">Acima do limite</span>
                                  ) : (
                                    <span className="sh-alert-no">Normal</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
