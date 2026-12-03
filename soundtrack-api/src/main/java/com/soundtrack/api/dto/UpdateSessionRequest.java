package com.soundtrack.api.dto;

import jakarta.validation.constraints.Size;

import java.time.Instant;

public record UpdateSessionRequest(
        @Size(max = 120, message = "O título deve ter no máximo 120 caracteres.")
        String title,

        String notes,

        Instant endedAt
) {
}
