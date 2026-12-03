package com.soundtrack.api.dto;

import com.soundtrack.api.domain.MonitoringSession;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record SessionDetailResponse(
        UUID id,
        String title,
        String notes,
        BigDecimal calibrationOffset,
        Instant startedAt,
        Instant endedAt,
        List<MeasurementResponse> measurements,
        List<AudioRecordingResponse> recordings
) {
    public static SessionDetailResponse from(
            MonitoringSession session,
            List<MeasurementResponse> measurements,
            List<AudioRecordingResponse> recordings
    ) {
        return new SessionDetailResponse(
                session.getId(),
                session.getTitle(),
                session.getNotes(),
                session.getCalibrationOffset(),
                session.getStartedAt(),
                session.getEndedAt(),
                measurements,
                recordings
        );
    }
}
