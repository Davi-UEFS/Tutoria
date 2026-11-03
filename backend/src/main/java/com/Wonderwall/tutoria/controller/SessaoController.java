package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.sessao.*;
import com.Wonderwall.tutoria.dto.response.sessao.SessaoResponseDTO;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.service.SessaoService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.UUID;
import static org.springframework.data.domain.Sort.Direction.ASC;

@RestController
@RequiredArgsConstructor
public class SessaoController {

    private final SessaoService sessaoService;

    // Apenas tutores (ou admins) podem criar sessões
    @PreAuthorize("hasAnyRole('TUTOR')")
    @PostMapping("/api/sessoes")
    public ResponseEntity<SessaoResponseDTO> criarSessao(
            @RequestBody @Valid SessaoRequestDTO dto) {

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        SessaoResponseDTO response = sessaoService.criarSessao(dto, tutorId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Listar sessões de uma turma (Tutor ou Aluno)
    @PreAuthorize("hasAnyRole('TUTOR', 'ALUNO')")
    @GetMapping("/api/turmas/{turmaId}/sessoes")
    public ResponseEntity<Page<SessaoResponseDTO>> listarSessoesPorTurma(
            @PathVariable UUID turmaId,
            @RequestParam(required = false) StatusSessao status,
            @PageableDefault(sort = "dataPlanejada", direction = ASC) Pageable pageable) {

        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();
        Page<SessaoResponseDTO> response = sessaoService.listarSessaoPorTurma(turmaId, usuarioId, status, pageable);
        return ResponseEntity.ok(response);
    }

    @PreAuthorize("hasAnyRole('TUTOR', 'ALUNO')")
    @GetMapping("/api/turmas/{turmaId}/sessoes/historico")
    public ResponseEntity<Page<SessaoResponseDTO>> listarHistoricoSessoesPorTurma(
            @PathVariable UUID turmaId,
            @RequestParam LocalDate dataAntesDe,
            @PageableDefault(
                    sort = "dataPlanejada",
                    direction = org.springframework.data.domain.Sort.Direction.DESC
            ) Pageable pageable) {

        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();

        Page<SessaoResponseDTO> response =
                sessaoService.listarHistoricoSessoesPorTurma(
                        turmaId,
                        usuarioId,
                        dataAntesDe,
                        pageable
                );

        return ResponseEntity.ok(response);
    }

    // Listar sessões de um problema (Tutor ou Aluno)
    @PreAuthorize("hasAnyRole('TUTOR', 'ALUNO')")
    @GetMapping("/api/problemas/{problemaId}/sessoes")
    public ResponseEntity<Page<SessaoResponseDTO>> listarSessoesPorProblema(
            @PathVariable UUID problemaId,
            @RequestParam(required = false) StatusSessao status,
            @PageableDefault(sort = "dataPlanejada", direction = ASC) Pageable pageable) {

        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();
        Page<SessaoResponseDTO> response = sessaoService.listarSessaoPorProblema(problemaId, usuarioId, status, pageable);
        return ResponseEntity.ok(response);
    }

    // Buscar uma sessão específica (Tutor ou Aluno)
    @PreAuthorize("hasAnyRole('TUTOR', 'ALUNO')")
    @GetMapping("/api/sessoes/{sessaoId}")
    public ResponseEntity<SessaoResponseDTO> buscarSessao(
            @PathVariable UUID sessaoId) {

        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();
        SessaoResponseDTO response = sessaoService.buscarSessao(sessaoId, usuarioId);
        return ResponseEntity.ok(response);
    }

    // Atualizar uma sessão (Apenas Tutor)
    @PreAuthorize("hasAnyRole('TUTOR')")
    @PutMapping("/api/sessoes") // O ID da sessão deve vir dentro do SessaoAtualizarDTO
    public ResponseEntity<SessaoResponseDTO> atualizarSessao(
            @RequestBody @Valid SessaoAtualizarDTO dto) {

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        SessaoResponseDTO response = sessaoService.atualizarSessao(dto, tutorId);
        return ResponseEntity.ok(response);
    }

    // Arquivar uma sessão (Apenas Tutor)
    @PreAuthorize("hasAnyRole('TUTOR')")
    @PatchMapping("/api/sessoes/{sessaoId}/arquivar")
    public ResponseEntity<Void> arquivarSessao(
            @PathVariable UUID sessaoId) {

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        sessaoService.arquivarSessao(sessaoId, tutorId);
        return ResponseEntity.noContent().build();
    }

//    // Excluir uma sessão (Apenas Tutor) - Método que falta
//    @PreAuthorize("hasAnyRole('TUTOR')")
//    @DeleteMapping("/api/sessoes/{sessaoId}")
//    public ResponseEntity<Void> deletarSessao(
//            @PathVariable UUID sessaoId) {
//
//        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
//        sessaoService.deletarSessao(sessaoId, tutorId);
//        return ResponseEntity.noContent().build();
//    }
}