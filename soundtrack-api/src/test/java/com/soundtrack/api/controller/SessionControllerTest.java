package com.soundtrack.api.controller;

import com.soundtrack.api.dto.SessionSummaryResponse;
import com.soundtrack.api.exception.GlobalExceptionHandler;
import com.soundtrack.api.exception.ResourceNotFoundException;
import com.soundtrack.api.service.MonitoringSessionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class SessionControllerTest {

    @Mock
    private MonitoringSessionService sessionService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders
                .standaloneSetup(new SessionController(sessionService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void shouldReturn201WhenCreatingValidSession() throws Exception {
        UUID id = UUID.randomUUID();
        SessionSummaryResponse summary = new SessionSummaryResponse(
                id,
                "Teste acústico",
                null,
                new BigDecimal("90.00"),
                Instant.parse("2026-12-03T12:00:00Z"),
                null,
                1L,
                new BigDecimal("65.00"),
                new BigDecimal("60.00"),
                0L
        );

        when(sessionService.createSession(any())).thenReturn(summary);

        String payload = """
                {
                  "title": "Teste acústico",
                  "calibrationOffset": 90.00,
                  "startedAt": "2026-12-03T12:00:00Z",
                  "measurements": [
                    { "offsetMs": 1000, "avgDb": 60.00, "peakDb": 65.00, "isAlert": false }
                  ]
                }
                """;

        mockMvc.perform(post("/api/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.title").value("Teste acústico"))
                .andExpect(jsonPath("$.peakDb").value(65.00));
    }

    @Test
    void shouldReturn400WhenValidationFails() throws Exception {
        String invalidPayload = """
                {
                  "title": "",
                  "startedAt": null
                }
                """;

        mockMvc.perform(post("/api/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Erro de validação"))
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void shouldReturn404WhenSessionDoesNotExist() throws Exception {
        UUID missingId = UUID.randomUUID();
        when(sessionService.getSessionById(missingId))
                .thenThrow(new ResourceNotFoundException("Sessão de monitoramento não encontrada: " + missingId));

        mockMvc.perform(get("/api/sessions/{id}", missingId))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Recurso não encontrado"))
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void shouldReturn400WhenUuidIsMalformed() throws Exception {
        mockMvc.perform(get("/api/sessions/nao-e-um-uuid"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Parâmetro inválido"))
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void shouldReturn204WhenDeletingSession() throws Exception {
        UUID id = UUID.randomUUID();

        mockMvc.perform(delete("/api/sessions/{id}", id))
                .andExpect(status().isNoContent());
    }
}
