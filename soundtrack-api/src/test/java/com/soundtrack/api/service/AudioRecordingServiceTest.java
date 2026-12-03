package com.soundtrack.api.service;

import com.soundtrack.api.domain.AudioRecording;
import com.soundtrack.api.domain.MonitoringSession;
import com.soundtrack.api.dto.AudioRecordingResponse;
import com.soundtrack.api.repository.AudioRecordingRepository;
import com.soundtrack.api.repository.MonitoringSessionRepository;
import com.soundtrack.api.storage.StorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AudioRecordingServiceTest {

    @Mock
    private AudioRecordingRepository recordingRepository;

    @Mock
    private MonitoringSessionRepository sessionRepository;

    @Mock
    private StorageService storageService;

    private AudioRecordingService service;

    @BeforeEach
    void setUp() {
        service = new AudioRecordingService(recordingRepository, sessionRepository, storageService);
    }

    @Test
    void shouldUploadAudioAndNormalizeMimeTypeWithCodecs() {
        UUID sessionId = UUID.randomUUID();
        UUID recordingId = UUID.randomUUID();

        MonitoringSession session = new MonitoringSession(
                "Sessão teste", null, new BigDecimal("90.00"), Instant.now(), null
        );
        ReflectionTestUtils.setField(session, "id", sessionId);

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "clip.webm",
                "audio/webm;codecs=opus",
                "conteudo-audio-ficticio".getBytes()
        );

        when(sessionRepository.findById(sessionId)).thenReturn(Optional.of(session));
        when(storageService.store(file, sessionId, "audio/webm")).thenReturn(sessionId + "/clip.webm");
        when(recordingRepository.saveAndFlush(any(AudioRecording.class))).thenAnswer(invocation -> {
            AudioRecording saved = invocation.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", recordingId);
            return saved;
        });

        AudioRecordingResponse response = service.uploadRecording(sessionId, file, 12000, 1500);

        assertThat(response.id()).isEqualTo(recordingId);
        assertThat(response.mimeType()).isEqualTo("audio/webm");
        assertThat(response.streamUrl()).isEqualTo("/api/recordings/" + recordingId + "/stream");
    }

    @Test
    void shouldRejectUnsupportedMimeTypeBeforeTouchingStorage() {
        UUID sessionId = UUID.randomUUID();
        MockMultipartFile invalidFile = new MockMultipartFile(
                "file",
                "documento.txt",
                "text/plain",
                "nao e audio".getBytes()
        );

        assertThatThrownBy(() -> service.uploadRecording(sessionId, invalidFile, 5000, 0))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("não suportado");

        verifyNoInteractions(storageService, recordingRepository);
    }

    @Test
    void shouldDeleteStoredFileWhenDatabaseSaveFails() {
        UUID sessionId = UUID.randomUUID();
        MonitoringSession session = new MonitoringSession(
                "Sessão teste", null, new BigDecimal("90.00"), Instant.now(), null
        );
        ReflectionTestUtils.setField(session, "id", sessionId);

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "clip.wav",
                "audio/wav",
                "conteudo-wav".getBytes()
        );

        String storageKey = sessionId + "/orfao.wav";
        when(sessionRepository.findById(sessionId)).thenReturn(Optional.of(session));
        when(storageService.store(file, sessionId, "audio/wav")).thenReturn(storageKey);
        when(recordingRepository.saveAndFlush(any(AudioRecording.class)))
                .thenThrow(new RuntimeException("Falha simulada no PostgreSQL"));

        assertThatThrownBy(() -> service.uploadRecording(sessionId, file, 8000, 0))
                .isInstanceOf(RuntimeException.class);

        verify(storageService).delete(storageKey);
    }
}
