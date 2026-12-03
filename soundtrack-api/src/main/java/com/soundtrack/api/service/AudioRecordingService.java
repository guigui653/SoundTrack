package com.soundtrack.api.service;

import com.soundtrack.api.domain.AudioRecording;
import com.soundtrack.api.domain.MonitoringSession;
import com.soundtrack.api.dto.AudioRecordingResponse;
import com.soundtrack.api.exception.ResourceNotFoundException;
import com.soundtrack.api.repository.AudioRecordingRepository;
import com.soundtrack.api.repository.MonitoringSessionRepository;
import com.soundtrack.api.storage.StorageService;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class AudioRecordingService {

    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "audio/webm",
            "audio/ogg",
            "audio/wav",
            "audio/x-wav",
            "audio/mpeg",
            "audio/mp4",
            "audio/aac"
    );

    private final AudioRecordingRepository recordingRepository;
    private final MonitoringSessionRepository sessionRepository;
    private final StorageService storageService;

    public AudioRecordingService(
            AudioRecordingRepository recordingRepository,
            MonitoringSessionRepository sessionRepository,
            StorageService storageService
    ) {
        this.recordingRepository = recordingRepository;
        this.sessionRepository = sessionRepository;
        this.storageService = storageService;
    }

    @Transactional
    public AudioRecordingResponse uploadRecording(
            UUID sessionId,
            MultipartFile file,
            Integer durationMs,
            Integer startOffsetMs
    ) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("O arquivo de áudio é obrigatório e não pode estar vazio.");
        }
        if (durationMs == null || durationMs < 0) {
            throw new IllegalArgumentException("A duração (durationMs) deve ser maior ou igual a zero.");
        }
        if (startOffsetMs == null || startOffsetMs < 0) {
            throw new IllegalArgumentException("O deslocamento inicial (startOffsetMs) deve ser maior ou igual a zero.");
        }

        String normalizedMimeType = normalizeAndValidateMimeType(file.getContentType());

        MonitoringSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Sessão de monitoramento não encontrada: " + sessionId
                ));

        String storageKey = storageService.store(file, sessionId, normalizedMimeType);

        try {
            AudioRecording recording = new AudioRecording(
                    session,
                    storageKey,
                    normalizedMimeType,
                    durationMs,
                    startOffsetMs
            );
            AudioRecording saved = recordingRepository.saveAndFlush(recording);
            return AudioRecordingResponse.from(saved);
        } catch (RuntimeException ex) {
            storageService.delete(storageKey);
            throw ex;
        }
    }

    @Transactional(readOnly = true)
    public List<AudioRecordingResponse> listBySession(UUID sessionId) {
        if (!sessionRepository.existsById(sessionId)) {
            throw new ResourceNotFoundException("Sessão de monitoramento não encontrada: " + sessionId);
        }

        return recordingRepository.findBySessionIdOrderByStartOffsetMsAsc(sessionId).stream()
                .map(AudioRecordingResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public RecordingStream loadStream(UUID recordingId) {
        AudioRecording recording = recordingRepository.findById(recordingId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Gravação de áudio não encontrada: " + recordingId
                ));

        Resource resource = storageService.loadAsResource(recording.getStorageKey());
        return new RecordingStream(resource, recording.getMimeType(), recording.getId());
    }

    @Transactional
    public void deleteRecording(UUID recordingId) {
        AudioRecording recording = recordingRepository.findById(recordingId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Gravação de áudio não encontrada: " + recordingId
                ));

        String storageKey = recording.getStorageKey();
        recordingRepository.delete(recording);
        recordingRepository.flush();
        storageService.delete(storageKey);
    }

    private String normalizeAndValidateMimeType(String rawContentType) {
        if (rawContentType == null || rawContentType.isBlank()) {
            throw new IllegalArgumentException("Tipo de conteúdo (Content-Type) do áudio não informado.");
        }

        String baseType = rawContentType.split(";")[0].trim().toLowerCase(Locale.ROOT);
        if (!ALLOWED_MIME_TYPES.contains(baseType)) {
            throw new IllegalArgumentException("Formato de áudio não suportado: " + baseType);
        }
        return baseType;
    }

    public record RecordingStream(Resource resource, String mimeType, UUID id) {
    }
}
