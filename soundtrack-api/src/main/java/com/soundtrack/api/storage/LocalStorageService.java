package com.soundtrack.api.storage;

import com.soundtrack.api.exception.ResourceNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

@Service
public class LocalStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(LocalStorageService.class);

    private static final Map<String, String> MIME_TO_EXTENSION = Map.of(
            "audio/webm", ".webm",
            "audio/ogg", ".ogg",
            "audio/wav", ".wav",
            "audio/x-wav", ".wav",
            "audio/mpeg", ".mp3",
            "audio/mp4", ".m4a",
            "audio/aac", ".aac"
    );

    private final Path rootLocation;

    public LocalStorageService(@Value("${soundtrack.storage.local-dir:./uploads/audio}") String localDir) {
        this.rootLocation = Paths.get(localDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootLocation);
        } catch (IOException ex) {
            throw new IllegalStateException("Não foi possível inicializar o diretório de armazenamento de áudio.", ex);
        }
    }

    @Override
    public String store(MultipartFile file, UUID sessionId, String mimeType) {
        String extension = MIME_TO_EXTENSION.getOrDefault(mimeType, ".audio");
        String fileName = UUID.randomUUID() + extension;
        String storageKey = sessionId + "/" + fileName;

        Path targetPath = resolveSafePath(storageKey);

        try {
            Files.createDirectories(targetPath.getParent());
            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, targetPath, StandardCopyOption.REPLACE_EXISTING);
            }
            return storageKey;
        } catch (IOException ex) {
            throw new IllegalStateException("Falha ao gravar o arquivo de áudio no disco.", ex);
        }
    }

    @Override
    public Resource loadAsResource(String storageKey) {
        Path filePath = resolveSafePath(storageKey);
        try {
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("Arquivo de áudio não encontrado no armazenamento.");
            }
            return resource;
        } catch (MalformedURLException ex) {
            throw new ResourceNotFoundException("Caminho do arquivo de áudio inválido.");
        }
    }

    @Override
    public void delete(String storageKey) {
        Path filePath = resolveSafePath(storageKey);
        try {
            Files.deleteIfExists(filePath);
        } catch (IOException ex) {
            log.warn("Não foi possível remover o arquivo físico '{}': {}", storageKey, ex.getMessage());
        }
    }

    @Override
    public void deleteSessionDirectory(UUID sessionId) {
        Path sessionDir = resolveSafePath(sessionId.toString());
        if (!Files.exists(sessionDir)) {
            return;
        }

        try {
            List<Path> pathsToDelete;
            try (Stream<Path> walk = Files.walk(sessionDir)) {
                pathsToDelete = walk.sorted(Comparator.reverseOrder()).toList();
            }
            for (Path path : pathsToDelete) {
                Files.deleteIfExists(path);
            }
        } catch (IOException ex) {
            log.warn("Não foi possível remover o diretório da sessão '{}': {}", sessionId, ex.getMessage());
        }
    }

    private Path resolveSafePath(String storageKey) {
        Path resolved = rootLocation.resolve(storageKey).normalize();
        if (!resolved.startsWith(rootLocation)) {
            throw new IllegalArgumentException("Caminho de arquivo fora do diretório permitido.");
        }
        return resolved;
    }
}
