package com.soundtrack.api.service;

import com.soundtrack.api.domain.DecibelMeasurement;
import com.soundtrack.api.domain.MonitoringSession;
import com.soundtrack.api.dto.CreateSessionRequest;
import com.soundtrack.api.dto.MeasurementItemRequest;
import com.soundtrack.api.dto.SessionSummaryResponse;
import com.soundtrack.api.dto.UpdateSessionRequest;
import com.soundtrack.api.exception.ResourceNotFoundException;
import com.soundtrack.api.repository.AudioRecordingRepository;
import com.soundtrack.api.repository.DecibelMeasurementRepository;
import com.soundtrack.api.repository.MonitoringSessionRepository;
import com.soundtrack.api.storage.StorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MonitoringSessionServiceTest {

    @Mock
    private MonitoringSessionRepository sessionRepository;

    @Mock
    private DecibelMeasurementRepository measurementRepository;

    @Mock
    private AudioRecordingRepository recordingRepository;

    @Mock
    private StorageService storageService;

    private MonitoringSessionService service;

    @BeforeEach
    void setUp() {
        service = new MonitoringSessionService(
                sessionRepository,
                measurementRepository,
                recordingRepository,
                storageService
        );
    }

    @Test
    void shouldCreateSessionAndCalculateSummaryCorrectly() {
        UUID generatedId = UUID.randomUUID();
        Instant start = Instant.parse("2026-12-03T10:00:00Z");
        Instant end = Instant.parse("2026-12-03T10:05:00Z");

        CreateSessionRequest request = new CreateSessionRequest(
                "Monitoramento sala",
                "Janela aberta",
                new BigDecimal("90.00"),
                start,
                end,
                List.of(
                        new MeasurementItemRequest(1000, new BigDecimal("42.50"), new BigDecimal("48.10"), false),
                        new MeasurementItemRequest(2000, new BigDecimal("55.20"), new BigDecimal("63.80"), false),
                        new MeasurementItemRequest(3000, new BigDecimal("78.40"), new BigDecimal("86.90"), true)
                )
        );

        when(sessionRepository.save(any(MonitoringSession.class))).thenAnswer(invocation -> {
            MonitoringSession saved = invocation.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", generatedId);
            return saved;
        });

        when(measurementRepository.saveAll(anyList())).thenAnswer(invocation -> invocation.getArgument(0));

        SessionSummaryResponse response = service.createSession(request);

        assertThat(response.id()).isEqualTo(generatedId);
        assertThat(response.totalMeasurements()).isEqualTo(3L);
        assertThat(response.peakDb()).isEqualByComparingTo("86.90");
        assertThat(response.avgDb()).isEqualByComparingTo("58.70");
        assertThat(response.alertCount()).isEqualTo(1L);
        verify(measurementRepository).saveAll(anyList());
    }

    @Test
    void shouldDeleteSessionAndCleanUpStorageDirectory() {
        UUID sessionId = UUID.randomUUID();
        when(sessionRepository.existsById(sessionId)).thenReturn(true);

        service.deleteSession(sessionId);

        verify(sessionRepository).deleteById(sessionId);
        verify(sessionRepository).flush();
        verify(storageService).deleteSessionDirectory(sessionId);
    }

    @Test
    void shouldThrowNotFoundWhenDeletingMissingSession() {
        UUID sessionId = UUID.randomUUID();
        when(sessionRepository.existsById(sessionId)).thenReturn(false);

        assertThatThrownBy(() -> service.deleteSession(sessionId))
                .isInstanceOf(ResourceNotFoundException.class);

        verify(storageService, never()).deleteSessionDirectory(any());
    }

    @Test
    void shouldRejectBlankTitleOnUpdate() {
        UUID sessionId = UUID.randomUUID();
        MonitoringSession existing = new MonitoringSession(
                "Original",
                null,
                new BigDecimal("90.00"),
                Instant.now(),
                null
        );
        ReflectionTestUtils.setField(existing, "id", sessionId);

        when(sessionRepository.findById(sessionId)).thenReturn(Optional.of(existing));

        UpdateSessionRequest request = new UpdateSessionRequest("   ", "Nova nota", null);

        assertThatThrownBy(() -> service.updateSession(sessionId, request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("branco");

        verify(sessionRepository, never()).save(any());
    }
}
