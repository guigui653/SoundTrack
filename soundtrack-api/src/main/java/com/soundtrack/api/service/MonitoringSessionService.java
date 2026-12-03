package com.soundtrack.api.service;

import com.soundtrack.api.domain.DecibelMeasurement;
import com.soundtrack.api.domain.MonitoringSession;
import com.soundtrack.api.dto.CreateSessionRequest;
import com.soundtrack.api.dto.MeasurementResponse;
import com.soundtrack.api.dto.SessionDetailResponse;
import com.soundtrack.api.dto.SessionSummaryResponse;
import com.soundtrack.api.repository.DecibelMeasurementRepository;
import com.soundtrack.api.repository.MonitoringSessionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Service
public class MonitoringSessionService {

    private final MonitoringSessionRepository sessionRepository;
    private final DecibelMeasurementRepository measurementRepository;

    public MonitoringSessionService(
            MonitoringSessionRepository sessionRepository,
            DecibelMeasurementRepository measurementRepository
    ) {
        this.sessionRepository = sessionRepository;
        this.measurementRepository = measurementRepository;
    }

    @Transactional
    public SessionSummaryResponse createSession(CreateSessionRequest request) {
        MonitoringSession session = new MonitoringSession(
                request.title(),
                request.notes(),
                request.calibrationOffset(),
                request.startedAt(),
                request.endedAt()
        );

        MonitoringSession savedSession = sessionRepository.save(session);

        List<DecibelMeasurement> savedMeasurements = Collections.emptyList();
        if (request.measurements() != null && !request.measurements().isEmpty()) {
            List<DecibelMeasurement> entities = request.measurements().stream()
                    .map(item -> new DecibelMeasurement(
                            savedSession,
                            item.offsetMs(),
                            item.avgDb(),
                            item.peakDb(),
                            item.alert()
                    ))
                    .toList();

            savedMeasurements = measurementRepository.saveAll(entities);
        }

        return buildSummary(savedSession, savedMeasurements);
    }

    @Transactional(readOnly = true)
    public List<SessionSummaryResponse> listSessions() {
        return sessionRepository.findAllSummaries().stream()
                .map(SessionSummaryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public SessionDetailResponse getSessionById(UUID id) {
        MonitoringSession session = sessionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Sessão de monitoramento não encontrada."
                ));

        List<MeasurementResponse> measurements = measurementRepository
                .findBySessionIdOrderByOffsetMsAsc(id)
                .stream()
                .map(MeasurementResponse::from)
                .toList();

        return SessionDetailResponse.from(session, measurements);
    }

    @Transactional
    public void deleteSession(UUID id) {
        if (!sessionRepository.existsById(id)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Sessão de monitoramento não encontrada."
            );
        }
        sessionRepository.deleteById(id);
    }

    private SessionSummaryResponse buildSummary(MonitoringSession session, List<DecibelMeasurement> measurements) {
        if (measurements.isEmpty()) {
            BigDecimal zero = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            return new SessionSummaryResponse(
                    session.getId(),
                    session.getTitle(),
                    session.getNotes(),
                    session.getCalibrationOffset(),
                    session.getStartedAt(),
                    session.getEndedAt(),
                    0L,
                    zero,
                    zero,
                    0L
            );
        }

        BigDecimal peakDb = measurements.stream()
                .map(DecibelMeasurement::getPeakDb)
                .max(BigDecimal::compareTo)
                .orElse(BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal sumAvg = measurements.stream()
                .map(DecibelMeasurement::getAvgDb)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal avgDb = sumAvg.divide(
                BigDecimal.valueOf(measurements.size()),
                2,
                RoundingMode.HALF_UP
        );

        long alertCount = measurements.stream()
                .filter(DecibelMeasurement::isAlert)
                .count();

        return new SessionSummaryResponse(
                session.getId(),
                session.getTitle(),
                session.getNotes(),
                session.getCalibrationOffset(),
                session.getStartedAt(),
                session.getEndedAt(),
                measurements.size(),
                peakDb,
                avgDb,
                alertCount
        );
    }
}
