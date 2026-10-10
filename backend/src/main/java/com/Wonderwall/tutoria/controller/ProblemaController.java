package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.response.ProblemaResponseDTO;
import com.Wonderwall.tutoria.service.ProblemaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class ProblemaController {

    private final ProblemaService problemaService;

    // 1. CREATE
    @PostMapping("/api/turmas/{turmaId}/problemas")
    public ResponseEntity<ProblemaResponseDTO> cadastrar(
            @PathVariable UUID turmaId,
            @RequestBody @Valid ProblemaRequestDTO dto) {

        ProblemaResponseDTO response = problemaService.cadastrarProblema(turmaId, dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // 2. READ (Listar todos da Turma)
    @GetMapping("/api/turmas/{turmaId}/problemas")
    public ResponseEntity<List<ProblemaResponseDTO>> listarPorTurma(
            @PathVariable UUID turmaId) {

        List<ProblemaResponseDTO> response = problemaService.listarPorTurma(turmaId);
        return ResponseEntity.ok(response);
    }

    // 3. READ (Buscar um problema específico)
    @GetMapping("/api/problemas/{problemaId}")
    public ResponseEntity<ProblemaResponseDTO> buscarPorId(
            @PathVariable UUID problemaId) {

        ProblemaResponseDTO response = problemaService.buscarPorId(problemaId);
        return ResponseEntity.ok(response);
    }

    // 4. UPDATE
    @PutMapping("/api/problemas/{problemaId}")
    public ResponseEntity<ProblemaResponseDTO> atualizar(
            @PathVariable UUID problemaId,
            @RequestBody @Valid ProblemaRequestDTO dto) {

        ProblemaResponseDTO response = problemaService.atualizarProblema(problemaId, dto);
        return ResponseEntity.ok(response);
    }

    // 5. DELETE
    @DeleteMapping("/api/problemas/{problemaId}")
    public ResponseEntity<Void> deletar(
            @PathVariable UUID problemaId) {

        problemaService.deletarProblema(problemaId);
        return ResponseEntity.noContent().build();
    }
}