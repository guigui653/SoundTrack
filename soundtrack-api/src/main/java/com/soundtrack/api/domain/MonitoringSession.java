package com.soundtrack.api.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "monitoring_sessions")
public class MonitoringSession {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "calibration_offset", nullable = false, precision = 5, scale = 2)
    private BigDecimal calibrationOffset = new BigDecimal("90.00");

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "ended_at")
    private Instant endedAt;

    protected MonitoringSession() {
    }

    public MonitoringSession(String title, String notes, BigDecimal calibrationOffset, Instant startedAt, Instant endedAt) {
        this.title = title;
        this.notes = notes;
        if (calibrationOffset != null) {
            this.calibrationOffset = calibrationOffset;
        }
        this.startedAt = startedAt;
        this.endedAt = endedAt;
    }

    public UUID getId() { return id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public BigDecimal getCalibrationOffset() { return calibrationOffset; }
    public void setCalibrationOffset(BigDecimal calibrationOffset) { this.calibrationOffset = calibrationOffset; }
    public Instant getStartedAt() { return startedAt; }
    public void setStartedAt(Instant startedAt) { this.startedAt = startedAt; }
    public Instant getEndedAt() { return endedAt; }
    public void setEndedAt(Instant endedAt) { this.endedAt = endedAt; }
}