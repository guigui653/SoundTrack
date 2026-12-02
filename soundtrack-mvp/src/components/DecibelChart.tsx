import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import type { MeasurementPoint } from '../types/audio';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
);

interface DecibelChartProps {
  measurements: MeasurementPoint[];
  threshold: number;
  windowSeconds?: number;
}

export function DecibelChart({
  measurements,
  threshold,
  windowSeconds = 60,
}: DecibelChartProps) {
  const visibleData = measurements.slice(-windowSeconds);

  const data: ChartData<'line'> = {
    labels: visibleData.map((point) => point.label),
    datasets: [
      {
        label: 'Média (dB est.)',
        data: visibleData.map((point) => point.avgDb),
        borderColor: '#38bdf8',
        backgroundColor: 'rgba(56, 189, 248, 0.14)',
        fill: true,
        tension: 0.25,
        pointRadius: 2,
      },
      {
        label: 'Pico por segundo (dB est.)',
        data: visibleData.map((point) => point.peakDb),
        borderColor: '#f59e0b',
        borderWidth: 1.5,
        tension: 0.2,
        pointRadius: visibleData.map((point) => (point.isAlert ? 4 : 0)),
        pointBackgroundColor: '#ef4444',
      },
      {
        label: `Limite de alerta (${threshold} dB)`,
        data: visibleData.map(() => threshold),
        borderColor: '#ef4444',
        borderDash: [6, 6],
        borderWidth: 1.5,
        pointRadius: 0,
      },
    ],
  };

  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    scales: {
      y: {
        min: 0,
        max: 110,
        title: {
          display: true,
          text: 'dB estimado',
          color: '#94a3b8',
        },
        grid: {
          color: 'rgba(148, 163, 184, 0.15)',
        },
        ticks: {
          color: '#94a3b8',
        },
      },
      x: {
        title: {
          display: true,
          text: 'Tempo decorrido (mm:ss)',
          color: '#94a3b8',
        },
        grid: {
          display: false,
        },
        ticks: {
          color: '#94a3b8',
          maxTicksLimit: 10,
        },
      },
    },
    plugins: {
      legend: {
        labels: {
          color: '#e2e8f0',
        },
      },
    },
  };

  return (
    <div className="chart-container">
      {visibleData.length === 0 ? (
        <div className="chart-empty">
          Inicie o monitoramento para visualizar a variação sonora em tempo real.
        </div>
      ) : (
        <Line data={data} options={options} />
      )}
    </div>
  );
}
