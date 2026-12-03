package com.soundtrack.api.storage;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.Resource;
import org.springframework.mock.web.MockMultipartFile;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LocalStorageServiceTest {

    @TempDir
    Path tempDir;

    @Test
    void shouldStoreLoadAndDeleteSessionDirectory() throws Exception {
        LocalStorageService storage = new LocalStorageService(tempDir.toString());
        UUID sessionId = UUID.randomUUID();
        byte[] content = "bytes-de-audio".getBytes();

        MockMultipartFile file = new MockMultipartFile("file", "teste.webm", "audio/webm", content);

        String storageKey = storage.store(file, sessionId, "audio/webm");

        assertThat(storageKey).startsWith(sessionId + "/").endsWith(".webm");

        Resource loaded = storage.loadAsResource(storageKey);
        assertThat(loaded.exists()).isTrue();
        try (InputStream in = loaded.getInputStream()) {
            assertThat(in.readAllBytes()).isEqualTo(content);
        }

        storage.deleteSessionDirectory(sessionId);

        assertThat(Files.exists(tempDir.resolve(sessionId.toString()))).isFalse();
    }

    @Test
    void shouldBlockPathTraversalAttempts() {
        LocalStorageService storage = new LocalStorageService(tempDir.toString());

        assertThatThrownBy(() -> storage.loadAsResource("../../segredo.txt"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("fora do diretório permitido");
    }
}
