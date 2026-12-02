package com.soundtrack.api.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "audio_recordings")
public class AudioRecording {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private MonitoringSession session;

    @Column(name = "storage_key", nullable = false, length = 255)
    private String storageKey;

    @Column(name = "mime_type", nullable = false, length = 50)
    private String mimeType;

    @Column(name = "duration_ms", nullable = false)
    private Integer durationMs;

    @Column(name = "start_offset_ms", nullable = false)
    private Integer startOffsetMs;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected AudioRecording() {
    }

    public AudioRecording(MonitoringSession session, String storageKey, String mimeType, Integer durationMs, Integer startOffsetMs) {
        this.session = session;
        this.storageKey = storageKey;
        this.mimeType = mimeType;
        this.durationMs = durationMs;
        this.startOffsetMs = startOffsetMs;
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public MonitoringSession getSession() { return session; }
    public String getStorageKey() { return storageKey; }
    public String getMimeType() { return mimeType; }
    public Integer getDurationMs() { return durationMs; }
    public Integer getStartOffsetMs() { return startOffsetMs; }
    public Instant getCreatedAt() { return createdAt; }
}