CREATE TABLE monitoring_sessions (
                                     id UUID PRIMARY KEY,
                                     title VARCHAR(120) NOT NULL,
                                     notes TEXT,
                                     calibration_offset NUMERIC(5,2) NOT NULL DEFAULT 90.00,
                                     started_at TIMESTAMPTZ NOT NULL,
                                     ended_at TIMESTAMPTZ
);

CREATE TABLE audio_recordings (
                                  id UUID PRIMARY KEY,
                                  session_id UUID NOT NULL REFERENCES monitoring_sessions(id) ON DELETE CASCADE,
                                  storage_key VARCHAR(255) NOT NULL,
                                  mime_type VARCHAR(50) NOT NULL,
                                  duration_ms INTEGER NOT NULL,
                                  start_offset_ms INTEGER NOT NULL,
                                  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE decibel_measurements (
                                      id BIGSERIAL PRIMARY KEY,
                                      session_id UUID NOT NULL REFERENCES monitoring_sessions(id) ON DELETE CASCADE,
                                      offset_ms INTEGER NOT NULL,
                                      avg_db NUMERIC(5,2) NOT NULL,
                                      peak_db NUMERIC(5,2) NOT NULL,
                                      is_alert BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_measurements_session_offset
    ON decibel_measurements (session_id, offset_ms);