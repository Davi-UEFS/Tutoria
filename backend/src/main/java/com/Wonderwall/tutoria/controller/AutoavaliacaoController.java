package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.avaliacaopar.AutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.RetificacaoAutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AutoavaliacoesSessaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AvaliacaoParResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.MinhasAvaliacoesResponseDTO;
import com.Wonderwall.tutoria.service.AvaliacaoParService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class AutoavaliacaoController {

    private final AvaliacaoParService avaliacaoParService;

    // Submeter ou atualizar autoavaliação (Apenas Aluno)
    @PreAuthorize("hasRole('ALUNO')")
    @PostMapping("/api/sessoes/{sessaoId}/avaliacoes/autoavaliacao")
    public ResponseEntity<AvaliacaoParResponseDTO> submeterAutoavaliacao(
            @PathVariable UUID sessaoId,
            @RequestBody @Valid AutoavaliacaoRequestDTO dto) {

        UUID alunoId = SecurityUtil.getIdUsuarioAutenticado();
        AvaliacaoParResponseDTO response = avaliacaoParService.submeterAutoavaliacao(sessaoId, alunoId, dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Consultar a própria autoavaliação da sessão (Apenas Aluno)
    @PreAuthorize("hasRole('ALUNO')")
    @GetMapping("/api/sessoes/{sessaoId}/avaliacoes/autoavaliacao")
    public ResponseEntity<AvaliacaoParResponseDTO> consultarMinhaAutoavaliacao(
            @PathVariable UUID sessaoId) {

        UUID alunoId = SecurityUtil.getIdUsuarioAutenticado();
        AvaliacaoParResponseDTO response = avaliacaoParService.consultarAutoavaliacao(sessaoId, alunoId);
        return ResponseEntity.ok(response);
    }

    // Consultar todas as autoavaliações da sessão (Apenas Tutor responsável pela turma)
    @PreAuthorize("hasRole('TUTOR')")
    @GetMapping({
            "/api/sessoes/{sessaoId}/autoavaliacoes",
            "/api/sessoes/{sessaoId}/avaliacoes/autoavaliacao/todas"
    })
    public ResponseEntity<AutoavaliacoesSessaoResponseDTO> consultarAutoavaliacoesDaSessao(
            @PathVariable UUID sessaoId) {

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        AutoavaliacoesSessaoResponseDTO response = avaliacaoParService.consultarAutoavaliacoesDaSessao(sessaoId, tutorId);
        return ResponseEntity.ok(response);
    }

    // Retificar a nota de uma autoavaliação com justificativa (Apenas Tutor responsável pela turma)
    @PreAuthorize("hasRole('TUTOR')")
    @PatchMapping({
            "/api/sessoes/{sessaoId}/avaliacoes/autoavaliacao/{avaliacaoId}/retificacao",
            "/api/avaliacoes/{avaliacaoId}/retificar"
    })
    public ResponseEntity<AvaliacaoParResponseDTO> retificarAutoavaliacao(
            @PathVariable(required = false) UUID sessaoId,
            @PathVariable UUID avaliacaoId,
            @RequestBody @Valid RetificacaoAutoavaliacaoRequestDTO dto) {

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        AvaliacaoParResponseDTO response = avaliacaoParService.retificarAutoavaliacao(avaliacaoId, tutorId, dto);
        return ResponseEntity.ok(response);
    }

    // Consultar visão consolidada das avaliações do aluno na sessão (Apenas Aluno)
    @PreAuthorize("hasRole('ALUNO')")
    @GetMapping("/api/sessoes/{sessaoId}/avaliacoes/minhas")
    public ResponseEntity<MinhasAvaliacoesResponseDTO> consultarMinhasAvaliacoes(
            @PathVariable UUID sessaoId) {

        UUID alunoId = SecurityUtil.getIdUsuarioAutenticado();
        MinhasAvaliacoesResponseDTO response = avaliacaoParService.consultarMinhasAvaliacoes(sessaoId, alunoId);
        return ResponseEntity.ok(response);
    }
}
