package com.soundtrack.api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record CreateSessionRequest(
        @NotBlank(message = "O título da sessão é obrigatório.")
        @Size(max = 120, message = "O título deve ter no máximo 120 caracteres.")
        String title,

        String notes,

        @DecimalMin("0.0") @DecimalMax("150.0")
        BigDecimal calibrationOffset,

        @NotNull(message = "A data/hora de início é obrigatória.")
        Instant startedAt,

        Instant endedAt,

        @Valid
        List<MeasurementItemRequest> measurements
) {
}
