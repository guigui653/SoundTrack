package com.soundtrack.api.controller;

import com.soundtrack.api.dto.AudioRecordingResponse;
import com.soundtrack.api.service.AudioRecordingService;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
public class AudioRecordingController {

    private final AudioRecordingService recordingService;

    public AudioRecordingController(AudioRecordingService recordingService) {
        this.recordingService = recordingService;
    }

    @PostMapping(value = "/api/sessions/{sessionId}/recordings", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public AudioRecordingResponse upload(
            @PathVariable UUID sessionId,
            @RequestParam("file") MultipartFile file,
            @RequestParam("durationMs") Integer durationMs,
            @RequestParam(value = "startOffsetMs", defaultValue = "0") Integer startOffsetMs
    ) {
        return recordingService.uploadRecording(sessionId, file, durationMs, startOffsetMs);
    }

    @GetMapping("/api/sessions/{sessionId}/recordings")
    public List<AudioRecordingResponse> listBySession(@PathVariable UUID sessionId) {
        return recordingService.listBySession(sessionId);
    }

    @GetMapping("/api/recordings/{recordingId}/stream")
    public ResponseEntity<Resource> stream(@PathVariable UUID recordingId) {
        AudioRecordingService.RecordingStream stream = recordingService.loadStream(recordingId);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(stream.mimeType()));
        headers.setContentDisposition(
                ContentDisposition.inline()
                        .filename(stream.id().toString())
                        .build()
        );

        return ResponseEntity.ok()
                .headers(headers)
                .body(stream.resource());
    }

    @DeleteMapping("/api/recordings/{recordingId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID recordingId) {
        recordingService.deleteRecording(recordingId);
    }
}
