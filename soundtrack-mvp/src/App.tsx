import { useState } from 'react';
import { DecibelChart } from './components/DecibelChart';
import { useAudioMeter } from './hooks/useAudioMeter';
import './App.css';

export function App() {
  const [calibrationOffset, setCalibrationOffset] = useState(90);
  const [threshold, setThreshold] = useState(70);

  const { isMonitoring, error, stats, measurements, start, stop, reset } =
    useAudioMeter({ calibrationOffset, threshold });

  const alertCount = measurements.filter((m) => m.isAlert).length;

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

      {error && <div className="error-banner">{error}</div>}

      <section className="controls">
        <div className="actions">
          {!isMonitoring ? (
            <button className="btn btn-primary" onClick={() => void start()}>
              Iniciar monitoramento
            </button>
          ) : (
            <button className="btn btn-danger" onClick={stop}>
              Pausar
            </button>
          )}
          <button
            className="btn btn-secondary"
            onClick={reset}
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
    </main>
  );
}

export default App;
