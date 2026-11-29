package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.service.E2eTestSupportService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@Profile("e2e")
@RequestMapping("/api/test-support")
@RequiredArgsConstructor
public class E2eTestSupportController {

    private final E2eTestSupportService e2eTestSupportService;

    @PostMapping("/recuperacao/{usuarioId}/expirar")
    public ResponseEntity<Void> expirarRecuperacao(@PathVariable UUID usuarioId) {
        e2eTestSupportService.expirarRecuperacao(usuarioId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/fotos")
    public ResponseEntity<Void> limparFotosDaExecucao() {
        e2eTestSupportService.limparFotosDaExecucao();
        return ResponseEntity.noContent().build();
    }
}
