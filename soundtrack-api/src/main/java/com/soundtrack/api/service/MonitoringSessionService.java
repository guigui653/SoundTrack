package com.soundtrack.api.service;

import com.soundtrack.api.domain.DecibelMeasurement;
import com.soundtrack.api.domain.MonitoringSession;
import com.soundtrack.api.dto.AudioRecordingResponse;
import com.soundtrack.api.dto.CreateSessionRequest;
import com.soundtrack.api.dto.MeasurementResponse;
import com.soundtrack.api.dto.SessionDetailResponse;
import com.soundtrack.api.dto.SessionSummaryResponse;
import com.soundtrack.api.dto.UpdateSessionRequest;
import com.soundtrack.api.exception.ResourceNotFoundException;
import com.soundtrack.api.repository.AudioRecordingRepository;
import com.soundtrack.api.repository.DecibelMeasurementRepository;
import com.soundtrack.api.repository.MonitoringSessionRepository;
import com.soundtrack.api.storage.StorageService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Service
public class MonitoringSessionService {

    private final MonitoringSessionRepository sessionRepository;
    private final DecibelMeasurementRepository measurementRepository;
    private final AudioRecordingRepository recordingRepository;
    private final StorageService storageService;

    public MonitoringSessionService(
            MonitoringSessionRepository sessionRepository,
            DecibelMeasurementRepository measurementRepository,
            AudioRecordingRepository recordingRepository,
            StorageService storageService
    ) {
        this.sessionRepository = sessionRepository;
        this.measurementRepository = measurementRepository;
        this.recordingRepository = recordingRepository;
        this.storageService = storageService;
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
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Sessão de monitoramento não encontrada: " + id
                ));

        return buildDetail(session);
    }

    @Transactional
    public SessionDetailResponse updateSession(UUID id, UpdateSessionRequest request) {
        MonitoringSession session = sessionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Sessão de monitoramento não encontrada: " + id
                ));

        if (request.title() != null) {
            if (request.title().isBlank()) {
                throw new IllegalArgumentException("O título da sessão não pode ficar em branco.");
            }
            session.setTitle(request.title().trim());
        }
        if (request.notes() != null) {
            session.setNotes(request.notes());
        }
        if (request.endedAt() != null) {
            session.setEndedAt(request.endedAt());
        }

        MonitoringSession updated = sessionRepository.save(session);
        return buildDetail(updated);
    }

    @Transactional
    public void deleteSession(UUID id) {
        if (!sessionRepository.existsById(id)) {
            throw new ResourceNotFoundException(
                    "Sessão de monitoramento não encontrada: " + id
            );
        }
        sessionRepository.deleteById(id);
        sessionRepository.flush();
        storageService.deleteSessionDirectory(id);
    }

    private SessionDetailResponse buildDetail(MonitoringSession session) {
        UUID id = session.getId();

        List<MeasurementResponse> measurements = measurementRepository
                .findBySessionIdOrderByOffsetMsAsc(id)
                .stream()
                .map(MeasurementResponse::from)
                .toList();

        List<AudioRecordingResponse> recordings = recordingRepository
                .findBySessionIdOrderByStartOffsetMsAsc(id)
                .stream()
                .map(AudioRecordingResponse::from)
                .toList();

        return SessionDetailResponse.from(session, measurements, recordings);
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
