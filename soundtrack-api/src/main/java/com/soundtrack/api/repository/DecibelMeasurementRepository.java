package com.soundtrack.api.repository;

import com.soundtrack.api.domain.DecibelMeasurement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface DecibelMeasurementRepository extends JpaRepository<DecibelMeasurement, Long> {

    List<DecibelMeasurement> findBySessionIdOrderByOffsetMsAsc(UUID sessionId);
}
