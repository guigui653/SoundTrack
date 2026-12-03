package com.soundtrack.api.storage;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

public interface StorageService {

    String store(MultipartFile file, UUID sessionId, String mimeType);

    Resource loadAsResource(String storageKey);

    void delete(String storageKey);

    void deleteSessionDirectory(UUID sessionId);
}
