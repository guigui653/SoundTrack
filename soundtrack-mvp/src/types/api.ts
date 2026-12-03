export interface MeasurementItemRequest {
  offsetMs: number;
  avgDb: number;
  peakDb: number;
  isAlert: boolean;
}

export interface CreateSessionRequest {
  title: string;
  notes?: string | null;
  calibrationOffset?: number;
  startedAt: string; // ISO-8601 (ex: new Date().toISOString())
  endedAt?: string | null;
  measurements: MeasurementItemRequest[];
}

export interface UpdateSessionRequest {
  title?: string;
  notes?: string;
  endedAt?: string;
}

export interface MeasurementResponse {
  id: number;
  offsetMs: number;
  avgDb: number;
  peakDb: number;
  isAlert: boolean;
}

export interface AudioRecordingResponse {
  id: string;
  sessionId: string;
  mimeType: string;
  durationMs: number;
  startOffsetMs: number;
  createdAt: string;
  streamUrl: string;
}

export interface SessionSummaryResponse {
  id: string;
  title: string;
  notes: string | null;
  calibrationOffset: number;
  startedAt: string;
  endedAt: string | null;
  totalMeasurements: number;
  peakDb: number;
  avgDb: number;
  alertCount: number;
}

export interface SessionDetailResponse {
  id: string;
  title: string;
  notes: string | null;
  calibrationOffset: number;
  startedAt: string;
  endedAt: string | null;
  measurements: MeasurementResponse[];
  recordings: AudioRecordingResponse[];
}

export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  timestamp?: string;
  errors?: Record<string, string>;
}
