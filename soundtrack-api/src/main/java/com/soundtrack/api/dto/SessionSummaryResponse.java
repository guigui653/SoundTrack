package com.soundtrack.api.dto;

import com.soundtrack.api.repository.SessionSummaryProjection;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.UUID;

public record SessionSummaryResponse(
        UUID id,
        String title,
        String notes,
        BigDecimal calibrationOffset,
        Instant startedAt,
        Instant endedAt,
        long totalMeasurements,
        BigDecimal peakDb,
        BigDecimal avgDb,
        long alertCount
) {
    public static SessionSummaryResponse from(SessionSummaryProjection projection) {
        BigDecimal avg = projection.getAvgDb() != null
                ? BigDecimal.valueOf(projection.getAvgDb()).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        BigDecimal peak = projection.getPeakDb() != null
                ? projection.getPeakDb()
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        return new SessionSummaryResponse(
                projection.getId(),
                projection.getTitle(),
                projection.getNotes(),
                projection.getCalibrationOffset(),
                projection.getStartedAt(),
                projection.getEndedAt(),
                projection.getTotalMeasurements() != null ? projection.getTotalMeasurements() : 0L,
                peak,
                avg,
                projection.getAlertCount() != null ? projection.getAlertCount() : 0L
        );
    }
}
