// Contratos de medição (alinhados ao futuro schema SQL)

export interface AudioMeterStats {
  currentDb: number;
  peakDb: number;
  avgDb: number;
  isAlert: boolean;
}

export interface MeasurementPoint {
  offsetMs: number;
  label: string;
  avgDb: number;
  peakDb: number;
  isAlert: boolean;
}
