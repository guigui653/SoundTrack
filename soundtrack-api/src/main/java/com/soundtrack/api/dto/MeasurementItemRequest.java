package com.soundtrack.api.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;

public record MeasurementItemRequest(
        @NotNull @PositiveOrZero Integer offsetMs,
        @NotNull @DecimalMin("0.0") @DecimalMax("150.0") BigDecimal avgDb,
        @NotNull @DecimalMin("0.0") @DecimalMax("150.0") BigDecimal peakDb,
        @JsonProperty("isAlert") boolean alert
) {
}
