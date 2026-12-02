package com.soundtrack.api.repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public interface SessionSummaryProjection {
    UUID getId();
    String getTitle();
    String getNotes();
    BigDecimal getCalibrationOffset();
    Instant getStartedAt();
    Instant getEndedAt();
    Long getTotalMeasurements();
    BigDecimal getPeakDb();
    Double getAvgDb();
    Long getAlertCount();
}
