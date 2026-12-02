package com.soundtrack.api.repository;

import com.soundtrack.api.domain.MonitoringSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface MonitoringSessionRepository extends JpaRepository<MonitoringSession, UUID> {

    @Query("""
        SELECT
            s.id AS id,
            s.title AS title,
            s.notes AS notes,
            s.calibrationOffset AS calibrationOffset,
            s.startedAt AS startedAt,
            s.endedAt AS endedAt,
            COUNT(m.id) AS totalMeasurements,
            MAX(m.peakDb) AS peakDb,
            AVG(m.avgDb) AS avgDb,
            SUM(CASE WHEN m.alert = true THEN 1 ELSE 0 END) AS alertCount
        FROM MonitoringSession s
        LEFT JOIN DecibelMeasurement m ON m.session = s
        GROUP BY s.id, s.title, s.notes, s.calibrationOffset, s.startedAt, s.endedAt
        ORDER BY s.startedAt DESC
    """)
    List<SessionSummaryProjection> findAllSummaries();
}
