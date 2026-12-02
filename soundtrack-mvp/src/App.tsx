// Painel principal, controles e calibração

import { useState } from 'react';
import { DecibelChart } from './components/DecibelChart';
import { useAudioMeter } from './hooks/useAudioMeter';
import './App.css';

export function App() {
  const [calibrationOffset, setCalibrationOffset] = useState(94);
  const [threshold, setThreshold] = useState(70);

  const { isMonitoring, error, stats, measurements, start, stop, reset } =
    useAudioMeter({
      calibrationOffset,
      threshold,
    });

  return (
    <main className="app-panel">
      <header className="app-header">
        <h1>SoundTrack</h1>
        <p>Monitoramento de nível sonoro (MVP)</p>
      </header>

      <section className="app-controls">
        <div className="app-actions">
          <button
            type="button"
            onClick={isMonitoring ? stop : start}
            className="app-button"
          >
            {isMonitoring ? 'Parar captura' : 'Iniciar captura'}
          </button>

          <button type="button" onClick={reset} className="app-button">
            Resetar
          </button>
        </div>

        <div className="app-metrics">
          <span>Atual: {stats.currentDb.toFixed(1)} dB</span>
          <span>Média: {stats.avgDb.toFixed(1)} dB</span>
          <span>Pico: {stats.peakDb.toFixed(1)} dB</span>
          {stats.isAlert && <span>ALERTA</span>}
        </div>

        <div className="app-calibration">
          <label>
            Calibração ({calibrationOffset} dB)
            <input
              type="range"
              min={60}
              max={120}
              step={1}
              value={calibrationOffset}
              onChange={(e) => setCalibrationOffset(Number(e.target.value))}
            />
          </label>

          <label>
            Alerta ({threshold} dB)
            <input
              type="range"
              min={40}
              max={100}
              step={1}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
            />
          </label>
        </div>

        {error && <p className="app-error">{error}</p>}
      </section>

      <DecibelChart measurements={measurements} threshold={threshold} />
    </main>
  );
}

export default App;
