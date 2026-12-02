package com.soundtrack.api.repository;

import com.soundtrack.api.domain.AudioRecording;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface AudioRecordingRepository extends JpaRepository<AudioRecording, UUID> {

    List<AudioRecording> findBySessionIdOrderByStartOffsetMsAsc(UUID sessionId);
}
