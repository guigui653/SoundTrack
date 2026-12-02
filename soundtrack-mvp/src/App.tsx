// Painel principal, controles e calibração

import { useState } from 'react'
import { DecibelChart } from './components/DecibelChart'
import { useAudioMeter } from './hooks/useAudioMeter'
import './App.css'

export function App() {
  const [calibrationOffsetDb, setCalibrationOffsetDb] = useState(0)
  const [alertThresholdDb, setAlertThresholdDb] = useState(70)

  const { isListening, currentDb, peakDb, history, error, start, stop } =
    useAudioMeter({
      calibrationOffsetDb,
      alertThresholdDb,
      windowSeconds: 60,
    })

  return (
    <main className="app-panel">
      <header className="app-header">
        <h1>SoundTrack</h1>
        <p>Monitoramento de nível sonoro (MVP)</p>
      </header>

      <section className="app-controls">
        <button
          type="button"
          onClick={isListening ? stop : start}
          className="app-button"
        >
          {isListening ? 'Parar captura' : 'Iniciar captura'}
        </button>

        <div className="app-metrics">
          <span>Atual: {currentDb.toFixed(1)} dB</span>
          <span>Pico: {peakDb.toFixed(1)} dB</span>
        </div>

        <div className="app-calibration">
          <label>
            Calibração ({calibrationOffsetDb} dB)
            <input
              type="range"
              min={-30}
              max={30}
              step={1}
              value={calibrationOffsetDb}
              onChange={(e) => setCalibrationOffsetDb(Number(e.target.value))}
            />
          </label>

          <label>
            Alerta ({alertThresholdDb} dB)
            <input
              type="range"
              min={40}
              max={100}
              step={1}
              value={alertThresholdDb}
              onChange={(e) => setAlertThresholdDb(Number(e.target.value))}
            />
          </label>
        </div>

        {error && <p className="app-error">{error}</p>}
      </section>

      <DecibelChart data={history} alertThresholdDb={alertThresholdDb} />
    </main>
  )
}

export default App
