package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.avaliacaopar.AvaliacaoParesLoteRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AvaliacaoParResponseDTO;
import com.Wonderwall.tutoria.service.AvaliacaoParService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * Endpoints de avaliação por pares de uma sessão.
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
public class AvaliacaoParesController {

    private final AvaliacaoParService avaliacaoParService;

    /**
     * Submete (cria ou atualiza) as notas que o aluno autenticado dá aos colegas da
     * sessão.
     *
     * @param sessaoId ID da sessão
     * @param dto      lote de avaliações, uma por colega
     * @return {@code 201 Created} com as avaliações salvas
     */
    @PreAuthorize("hasRole('ALUNO')")
    @PostMapping("/pares")
    public ResponseEntity<List<AvaliacaoParResponseDTO>> submeterAvaliacoesPares(
            @PathVariable UUID sessaoId,
            @RequestBody @Valid AvaliacaoParesLoteRequestDTO dto) {

        UUID alunoId = SecurityUtil.getIdUsuarioAutenticado();

        List<AvaliacaoParResponseDTO> response = avaliacaoParService.submeterAvaliacoesPares(sessaoId, alunoId, dto);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
