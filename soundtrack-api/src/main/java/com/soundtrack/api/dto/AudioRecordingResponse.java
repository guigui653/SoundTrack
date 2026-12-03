package com.soundtrack.api.dto;

import com.soundtrack.api.domain.AudioRecording;

import java.time.Instant;
import java.util.UUID;

public record AudioRecordingResponse(
        UUID id,
        UUID sessionId,
        String mimeType,
        Integer durationMs,
        Integer startOffsetMs,
        Instant createdAt,
        String streamUrl
) {
    public static AudioRecordingResponse from(AudioRecording entity) {
        return new AudioRecordingResponse(
                entity.getId(),
                entity.getSession().getId(),
                entity.getMimeType(),
                entity.getDurationMs(),
                entity.getStartOffsetMs(),
                entity.getCreatedAt(),
                "/api/recordings/" + entity.getId() + "/stream"
        );
    }
}
