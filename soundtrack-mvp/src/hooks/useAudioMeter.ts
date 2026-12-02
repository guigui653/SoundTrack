// Web Audio API, RMS -> dB estimado e agregação de 1s

import { useState } from 'react'
import type { AudioMeterConfig, AudioMeterState } from '../types/audio'

export interface UseAudioMeterReturn extends AudioMeterState {
  config: AudioMeterConfig
  start: () => Promise<void>
  stop: () => void
  resetPeak: () => void
}

export function useAudioMeter(config: AudioMeterConfig): UseAudioMeterReturn {
  const [state, setState] = useState<AudioMeterState>({
    isListening: false,
    currentDb: 0,
    peakDb: 0,
    history: [],
    error: null,
  })

  const start = async () => {
    setState((prev) => ({ ...prev, isListening: true, error: null }))
  }

  const stop = () => {
    setState((prev) => ({ ...prev, isListening: false }))
  }

  const resetPeak = () => {
    setState((prev) => ({ ...prev, peakDb: 0 }))
  }

  return {
    ...state,
    config,
    start,
    stop,
    resetPeak,
  }
}
