import { useState } from 'react';
import { DecibelChart } from './components/DecibelChart';
import { SaveDecibelSessionBar } from './components/SaveDecibelSessionBar';
import { SessionHistoryView } from './components/SessionHistoryView';
import { VoiceRecorderView } from './components/VoiceRecorderView';
import { useAudioMeter } from './hooks/useAudioMeter';
import './App.css';

export function App() {
  const [activeTab, setActiveTab] = useState<'monitor' | 'recorder' | 'history'>('monitor');
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  const [calibrationOffset, setCalibrationOffset] = useState(90);
  const [threshold, setThreshold] = useState(70);
  const [sessionStartedAt, setSessionStartedAt] = useState<string | null>(null);
  const [sessionEndedAt, setSessionEndedAt] = useState<string | null>(null);

  const { isMonitoring, error, stats, measurements, start, stop, reset } =
    useAudioMeter({ calibrationOffset, threshold });

  const alertCount = measurements.filter((m) => m.isAlert).length;

  const notifySaved = () => setHistoryRefreshKey((k) => k + 1);

  const handleStartMonitoring = () => {
    setSessionStartedAt((prev) => prev ?? new Date().toISOString());
    setSessionEndedAt(null);
    void start();
  };

  const handleStopMonitoring = () => {
    stop();
    setSessionEndedAt(new Date().toISOString());
  };

  const handleResetMonitoring = () => {
    reset();
    setSessionStartedAt(null);
    setSessionEndedAt(null);
  };

  const measurementPayload = measurements.map(({ offsetMs, avgDb, peakDb, isAlert }) => ({
    offsetMs,
    avgDb,
    peakDb,
    isAlert,
  }));

  return (
    <main className="container">
      <header className="header">
        <div>
          <h1>SoundTrack</h1>
          <p className="subtitle">
            Monitoramento acústico em tempo real (valores em dB estimado)
          </p>
        </div>
        <span className={`badge ${isMonitoring ? 'badge-live' : 'badge-idle'}`}>
          {isMonitoring ? 'Monitorando' : 'Parado'}
        </span>
      </header>

      {/* Navegação entre os modos */}
      <nav style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setActiveTab('monitor')}
          style={{
            padding: '10px 18px',
            borderRadius: '10px',
            border: activeTab === 'monitor' ? '1px solid #38bdf8' : '1px solid #24324a',
            background: activeTab === 'monitor' ? '#0ea5e9' : '#131c2e',
            color: '#f8fafc',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          📊 Monitor de dB
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('recorder')}
          style={{
            padding: '10px 18px',
            borderRadius: '10px',
            border: activeTab === 'recorder' ? '1px solid #38bdf8' : '1px solid #24324a',
            background: activeTab === 'recorder' ? '#0ea5e9' : '#131c2e',
            color: '#f8fafc',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          🎙️ Gravador de Voz
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          style={{
            padding: '10px 18px',
            borderRadius: '10px',
            border: activeTab === 'history' ? '1px solid #38bdf8' : '1px solid #24324a',
            background: activeTab === 'history' ? '#0ea5e9' : '#131c2e',
            color: '#f8fafc',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          🗂️ Histórico
        </button>
      </nav>

      {activeTab === 'monitor' && (
        <>
          {error && <div className="error-banner">{error}</div>}

          <section className="controls">
            <div className="actions">
              {!isMonitoring ? (
                <button className="btn btn-primary" onClick={handleStartMonitoring}>
                  Iniciar monitoramento
                </button>
              ) : (
                <button className="btn btn-danger" onClick={handleStopMonitoring}>
                  Pausar
                </button>
              )}
              <button
                className="btn btn-secondary"
                onClick={handleResetMonitoring}
                disabled={measurements.length === 0 && !isMonitoring}
              >
                Resetar sessão
              </button>
            </div>

            <div className="sliders">
              <label className="slider-group">
                <span>Limite de alerta: <strong>{threshold} dB</strong></span>
                <input
                  type="range"
                  min={40}
                  max={100}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                />
              </label>

              <label className="slider-group">
                <span>Offset de calibração: <strong>+{calibrationOffset} dB</strong></span>
                <input
                  type="range"
                  min={60}
                  max={120}
                  value={calibrationOffset}
                  onChange={(e) => setCalibrationOffset(Number(e.target.value))}
                />
              </label>
            </div>
          </section>

          <section className="cards">
            <article className={`card ${stats.isAlert ? 'card-alert' : ''}`}>
              <span className="card-label">Nível atual</span>
              <strong className="card-value">{stats.currentDb.toFixed(1)} dB</strong>
            </article>

            <article className="card">
              <span className="card-label">Pico da sessão</span>
              <strong className="card-value">{stats.peakDb.toFixed(1)} dB</strong>
            </article>

            <article className="card">
              <span className="card-label">Média da sessão</span>
              <strong className="card-value">{stats.avgDb.toFixed(1)} dB</strong>
            </article>

            <article className="card">
              <span className="card-label">Segundos acima do limite</span>
              <strong className="card-value">{alertCount}s</strong>
            </article>
          </section>

          <section className="chart-section">
            <DecibelChart measurements={measurements} threshold={threshold} />
          </section>

          <SaveDecibelSessionBar
            measurements={measurementPayload}
            calibrationOffset={calibrationOffset}
            startedAt={sessionStartedAt}
            endedAt={sessionEndedAt}
            isMonitoring={isMonitoring}
            onSaved={notifySaved}
          />
        </>
      )}

      {activeTab === 'recorder' && <VoiceRecorderView onSaved={notifySaved} />}

      {activeTab === 'history' && <SessionHistoryView refreshTrigger={historyRefreshKey} />}
    </main>
  );
}

export default App;
