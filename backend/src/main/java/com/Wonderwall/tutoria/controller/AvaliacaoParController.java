package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.avaliacaopar.AutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.AvaliacaoParesLoteRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.LiberacaoAvaliacoesRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.RetificacaoAutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AutoavaliacoesSessaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AvaliacaoParResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.MinhasAvaliacoesResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.ProgressoAvaliacaoSessaoResponseDTO;
import com.Wonderwall.tutoria.service.AvaliacaoParService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Endpoints de avaliação (por pares e autoavaliação) de uma sessão.
 *
 * <p>
 * O ID do avaliador nunca vem do corpo da requisição: é sempre o usuário
 * autenticado.
 * Regras de negócio (sessão em andamento, presença, duplicidade etc.) ficam em
 * {@link AvaliacaoParService}.
 */
@RestController
@RequestMapping("/api/sessoes/{sessaoId}/avaliacoes")
@RequiredArgsConstructor
public class AvaliacaoParController {

    private final AvaliacaoParService avaliacaoParService;

    @PreAuthorize("hasRole('TUTOR')")
    @GetMapping("/progresso")
    public ResponseEntity<ProgressoAvaliacaoSessaoResponseDTO> consultarProgresso(
            @PathVariable UUID sessaoId) {
        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        return ResponseEntity.ok(avaliacaoParService.consultarProgressoAvaliacoes(sessaoId, tutorId));
    }

    @PreAuthorize("hasRole('TUTOR')")
    @PutMapping("/liberacao")
    public ResponseEntity<ProgressoAvaliacaoSessaoResponseDTO> atualizarLiberacao(
            @PathVariable UUID sessaoId,
            @RequestBody @Valid LiberacaoAvaliacoesRequestDTO dto) {
        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        return ResponseEntity.ok(avaliacaoParService.atualizarLiberacaoAvaliacoes(sessaoId, tutorId, dto));
    }

    // ===================== Avaliação por pares =====================

    /**
     * Submete (cria ou atualiza) as notas que o aluno autenticado dá aos colegas da
     * sessão.
     *
     * @param sessaoId ID da sessão
     * @param dto      lote de avaliações, uma por colega
     * @return {@code 201 Created} com as avaliações salvas
     */
    @PreAuthorize("hasRole('ALUNO')")
    @PutMapping("/pares")
    public ResponseEntity<List<AvaliacaoParResponseDTO>> submeterAvaliacoesPares(
            @PathVariable UUID sessaoId,
            @RequestBody @Valid AvaliacaoParesLoteRequestDTO dto) {

        UUID alunoId = SecurityUtil.getIdUsuarioAutenticado();
        List<AvaliacaoParResponseDTO> response = avaliacaoParService.submeterAvaliacoesPares(sessaoId, alunoId, dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // ===================== Autoavaliação =====================

    // Submeter ou atualizar autoavaliação (Apenas Aluno)
    @PreAuthorize("hasRole('ALUNO')")
    @PutMapping("/autoavaliacao")
    public ResponseEntity<AvaliacaoParResponseDTO> submeterAutoavaliacao(
            @PathVariable UUID sessaoId,
            @RequestBody @Valid AutoavaliacaoRequestDTO dto) {

        UUID alunoId = SecurityUtil.getIdUsuarioAutenticado();
        AvaliacaoParResponseDTO response = avaliacaoParService.submeterAutoavaliacao(sessaoId, alunoId, dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Consultar a própria autoavaliação da sessão (Apenas Aluno)
    @PreAuthorize("hasRole('ALUNO')")
    @GetMapping("/autoavaliacao")
    public ResponseEntity<AvaliacaoParResponseDTO> consultarMinhaAutoavaliacao(
            @PathVariable UUID sessaoId) {

        UUID alunoId = SecurityUtil.getIdUsuarioAutenticado();
        AvaliacaoParResponseDTO response = avaliacaoParService.consultarAutoavaliacao(sessaoId, alunoId);
        return ResponseEntity.ok(response);
    }

    // Consultar todas as autoavaliações da sessão (Apenas Tutor responsável pela
    // turma)
    @PreAuthorize("hasRole('TUTOR')")
    @GetMapping("/autoavaliacao/todas")
    public ResponseEntity<AutoavaliacoesSessaoResponseDTO> consultarAutoavaliacoesDaSessao(
            @PathVariable UUID sessaoId) {

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        AutoavaliacoesSessaoResponseDTO response = avaliacaoParService.consultarAutoavaliacoesDaSessao(sessaoId,
                tutorId);
        return ResponseEntity.ok(response);
    }

    // Retificar a nota de uma autoavaliação com justificativa (Apenas Tutor
    // responsável pela turma)
    @PreAuthorize("hasRole('TUTOR')")
    @PatchMapping("/autoavaliacao/{avaliacaoId}/retificacao")
    public ResponseEntity<AvaliacaoParResponseDTO> retificarAutoavaliacao(
            @PathVariable UUID avaliacaoId,
            @RequestBody @Valid RetificacaoAutoavaliacaoRequestDTO dto) {

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        AvaliacaoParResponseDTO response = avaliacaoParService.retificarAutoavaliacao(avaliacaoId, tutorId, dto);
        return ResponseEntity.ok(response);
    }

    // ===================== Visão consolidada =====================

    // Consultar visão consolidada das avaliações do aluno na sessão (Apenas Aluno)
    @PreAuthorize("hasRole('ALUNO')")
    @GetMapping("/minhas")
    public ResponseEntity<MinhasAvaliacoesResponseDTO> consultarMinhasAvaliacoes(
            @PathVariable UUID sessaoId) {

        UUID alunoId = SecurityUtil.getIdUsuarioAutenticado();
        MinhasAvaliacoesResponseDTO response = avaliacaoParService.consultarMinhasAvaliacoes(sessaoId, alunoId);
        return ResponseEntity.ok(response);
    }
}