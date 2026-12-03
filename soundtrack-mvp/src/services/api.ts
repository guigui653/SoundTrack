import type {
  AudioRecordingResponse,
  CreateSessionRequest,
  ProblemDetail,
  SessionDetailResponse,
  SessionSummaryResponse,
  UpdateSessionRequest,
} from '../types/api';

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/$/, '');

export class ApiError extends Error {
  status: number;
  title?: string;
  fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, title?: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.title = title;
    this.fieldErrors = fieldErrors;
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let problem: ProblemDetail | null = null;
    try {
      problem = (await response.json()) as ProblemDetail;
    } catch {
      // Resposta sem corpo JSON
    }

    throw new ApiError(
      response.status,
      problem?.detail ?? `Erro na requisição (HTTP ${response.status}).`,
      problem?.title,
      problem?.errors
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function resolveExtension(mimeType: string): string {
  const base = mimeType.split(';')[0].trim().toLowerCase();
  const map: Record<string, string> = {
    'audio/webm': 'webm',
    'audio/ogg': 'ogg',
    'audio/wav': 'wav',
    'audio/mpeg': 'mp3',
    'audio/mp4': 'm4a',
    'audio/aac': 'aac',
  };
  return map[base] ?? 'webm';
}

export function getAudioStreamUrl(streamUrl: string): string {
  if (streamUrl.startsWith('http://') || streamUrl.startsWith('https://')) {
    return streamUrl;
  }
  return `${API_BASE_URL}${streamUrl}`;
}

export const soundtrackApi = {
  async listSessions(): Promise<SessionSummaryResponse[]> {
    const res = await fetch(`${API_BASE_URL}/api/sessions`);
    return handleResponse<SessionSummaryResponse[]>(res);
  },

  async getSession(id: string): Promise<SessionDetailResponse> {
    const res = await fetch(`${API_BASE_URL}/api/sessions/${id}`);
    return handleResponse<SessionDetailResponse>(res);
  },

  async createSession(payload: CreateSessionRequest): Promise<SessionSummaryResponse> {
    const res = await fetch(`${API_BASE_URL}/api/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<SessionSummaryResponse>(res);
  },

  async updateSession(id: string, payload: UpdateSessionRequest): Promise<SessionDetailResponse> {
    const res = await fetch(`${API_BASE_URL}/api/sessions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<SessionDetailResponse>(res);
  },

  async deleteSession(id: string): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/api/sessions/${id}`, {
      method: 'DELETE',
    });
    return handleResponse<void>(res);
  },

  async uploadRecording(
    sessionId: string,
    audioBlob: Blob,
    durationMs: number,
    startOffsetMs = 0
  ): Promise<AudioRecordingResponse> {
    const mimeType = audioBlob.type || 'audio/webm';
    const ext = resolveExtension(mimeType);
    const file = new File([audioBlob], `recording.${ext}`, { type: mimeType });

    const formData = new FormData();
    formData.append('file', file);
    formData.append('durationMs', String(Math.round(durationMs)));
    formData.append('startOffsetMs', String(Math.round(startOffsetMs)));

    // Não defina Content-Type manualmente: o navegador gera o boundary do multipart automaticamente
    const res = await fetch(`${API_BASE_URL}/api/sessions/${sessionId}/recordings`, {
      method: 'POST',
      body: formData,
    });
    return handleResponse<AudioRecordingResponse>(res);
  },

  async deleteRecording(recordingId: string): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/api/recordings/${recordingId}`, {
      method: 'DELETE',
    });
    return handleResponse<void>(res);
  },
};
