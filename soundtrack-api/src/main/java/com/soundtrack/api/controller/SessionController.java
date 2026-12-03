package com.soundtrack.api.controller;

import com.soundtrack.api.dto.CreateSessionRequest;
import com.soundtrack.api.dto.SessionDetailResponse;
import com.soundtrack.api.dto.SessionSummaryResponse;
import com.soundtrack.api.dto.UpdateSessionRequest;
import com.soundtrack.api.service.MonitoringSessionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/sessions")
public class SessionController {

    private final MonitoringSessionService sessionService;

    public SessionController(MonitoringSessionService sessionService) {
        this.sessionService = sessionService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SessionSummaryResponse create(@Valid @RequestBody CreateSessionRequest request) {
        return sessionService.createSession(request);
    }

    @GetMapping
    public List<SessionSummaryResponse> listAll() {
        return sessionService.listSessions();
    }

    @GetMapping("/{id}")
    public SessionDetailResponse getById(@PathVariable UUID id) {
        return sessionService.getSessionById(id);
    }

    @PatchMapping("/{id}")
    public SessionDetailResponse update(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateSessionRequest request
    ) {
        return sessionService.updateSession(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        sessionService.deleteSession(id);
    }
}
