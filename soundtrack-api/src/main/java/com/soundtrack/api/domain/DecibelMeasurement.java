package com.soundtrack.api.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "decibel_measurements")
public class DecibelMeasurement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private MonitoringSession session;

    @Column(name = "offset_ms", nullable = false)
    private Integer offsetMs;

    @Column(name = "avg_db", nullable = false, precision = 5, scale = 2)
    private BigDecimal avgDb;

    @Column(name = "peak_db", nullable = false, precision = 5, scale = 2)
    private BigDecimal peakDb;

    @Column(name = "is_alert", nullable = false)
    private boolean alert;

    protected DecibelMeasurement() {
    }

    public DecibelMeasurement(MonitoringSession session, Integer offsetMs, BigDecimal avgDb, BigDecimal peakDb, boolean alert) {
        this.session = session;
        this.offsetMs = offsetMs;
        this.avgDb = avgDb;
        this.peakDb = peakDb;
        this.alert = alert;
    }

    public Long getId() { return id; }
    public MonitoringSession getSession() { return session; }
    public Integer getOffsetMs() { return offsetMs; }
    public BigDecimal getAvgDb() { return avgDb; }
    public BigDecimal getPeakDb() { return peakDb; }
    public boolean isAlert() { return alert; }
}