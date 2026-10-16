package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.response.ProblemaResponseDTO;
import com.Wonderwall.tutoria.service.ProblemaService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class ProblemaController {

    private final ProblemaService problemaService;

    // 1. CREATE
    @PreAuthorize("hasAnyRole('TUTOR')")
    @PostMapping("/api/turmas/{turmaId}/problemas")
    public ResponseEntity<ProblemaResponseDTO> cadastrar(
            @PathVariable UUID turmaId,
            @RequestBody @Valid ProblemaRequestDTO dto) {

        UUID usuarioAutenticadoId = SecurityUtil.getIdUsuarioAutenticado();
        ProblemaResponseDTO response = problemaService.cadastrarProblema(turmaId, dto, usuarioAutenticadoId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // 2. READ (Listar todos da Turma)
    @PreAuthorize("hasAnyRole('TUTOR', 'ALUNO')")
    @GetMapping("/api/turmas/{turmaId}/problemas")
    public ResponseEntity<List<ProblemaResponseDTO>> listarPorTurma(
            @PathVariable UUID turmaId) {

        UUID usuarioAutenticadoId = SecurityUtil.getIdUsuarioAutenticado();
        List<ProblemaResponseDTO> response = problemaService.listarPorTurma(turmaId, usuarioAutenticadoId);
        return ResponseEntity.ok(response);
    }

    // 3. READ (Buscar um problema específico)
    @PreAuthorize("hasAnyRole('TUTOR', 'ALUNO')")
    @GetMapping("/api/problemas/{problemaId}")
    public ResponseEntity<ProblemaResponseDTO> buscarPorId(
            @PathVariable UUID problemaId) {
        UUID usuarioAutenticadoId = SecurityUtil.getIdUsuarioAutenticado();
        ProblemaResponseDTO response = problemaService.buscarPorId(problemaId, usuarioAutenticadoId);
        return ResponseEntity.ok(response);
    }

    // 4. UPDATE
    @PreAuthorize("hasAnyRole('TUTOR')")
    @PutMapping("/api/problemas/{problemaId}")
    public ResponseEntity<ProblemaResponseDTO> atualizar(
            @PathVariable UUID problemaId,
            @RequestBody @Valid ProblemaRequestDTO dto) {
        UUID usuarioAutenticadoId = SecurityUtil.getIdUsuarioAutenticado();
        ProblemaResponseDTO response = problemaService.atualizarProblema(problemaId, dto, usuarioAutenticadoId);
        return ResponseEntity.ok(response);
    }

    //SOFT-DELETE
    @PreAuthorize("hasAnyRole('TUTOR', 'ADMIN')")
    @DeleteMapping("/api/problemas/{problemaId}")
    public ResponseEntity<Void> inativar(
            @PathVariable UUID problemaId){
        problemaService.inativar(problemaId);
        return ResponseEntity.noContent().build();
    }

    // 5. HARD-DELETE
    @PreAuthorize("hasAnyRole('TUTOR')")
    @DeleteMapping("/api/problemas/hard-delete/{problemaId}")
    public ResponseEntity<Void> deletar(
            @PathVariable UUID problemaId) {

        UUID usuarioAutenticadoId = SecurityUtil.getIdUsuarioAutenticado();
        problemaService.deletarProblema(problemaId, usuarioAutenticadoId);
        return ResponseEntity.noContent().build();
    }
}