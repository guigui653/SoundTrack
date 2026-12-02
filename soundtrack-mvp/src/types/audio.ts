// Contratos de medição (alinhados ao futuro schema SQL)

export interface AudioSample {
  timestamp: string
  decibels: number
  rms: number
  isAlert: boolean
}

export interface AudioMeterConfig {
  calibrationOffsetDb: number
  alertThresholdDb: number
  windowSeconds: number
}

export interface AudioMeterState {
  isListening: boolean
  currentDb: number
  peakDb: number
  history: AudioSample[]
  error: string | null
}
