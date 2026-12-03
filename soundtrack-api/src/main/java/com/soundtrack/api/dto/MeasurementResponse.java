package com.soundtrack.api.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.soundtrack.api.domain.DecibelMeasurement;

import java.math.BigDecimal;

public record MeasurementResponse(
        Long id,
        Integer offsetMs,
        BigDecimal avgDb,
        BigDecimal peakDb,
        @JsonProperty("isAlert") boolean alert
) {
    public static MeasurementResponse from(DecibelMeasurement entity) {
        return new MeasurementResponse(
                entity.getId(),
                entity.getOffsetMs(),
                entity.getAvgDb(),
                entity.getPeakDb(),
                entity.isAlert()
        );
    }
}
