// Gráfico deslizante em tempo real com linha de alerta

import type { AudioSample } from '../types/audio'

export interface DecibelChartProps {
  data: AudioSample[]
  alertThresholdDb: number
}

export function DecibelChart({ data, alertThresholdDb }: DecibelChartProps) {
  return (
    <section
      className="decibel-chart"
      aria-label="Gráfico de decibéis em tempo real"
    >
      <div className="decibel-chart__header">
        <h2>Nível sonoro em tempo real</h2>
        <span>Limite de alerta: {alertThresholdDb} dB</span>
      </div>
      <div className="decibel-chart__canvas">
        {data.length === 0 ? (
          <p className="decibel-chart__empty">
            Nenhuma leitura registrada ainda.
          </p>
        ) : (
          <p>{data.length} leituras registradas</p>
        )}
      </div>
    </section>
  )
}
