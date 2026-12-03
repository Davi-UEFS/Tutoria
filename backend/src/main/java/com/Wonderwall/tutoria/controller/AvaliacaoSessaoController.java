package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.avaliacao.AvaliarAlunoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacao.AtualizarPesosRubricasSessaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacao.DecisaoNotasRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.DecisaoNotasResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.AvaliacaoAlunoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.PesosRubricasSessaoResponseDTO;
import com.Wonderwall.tutoria.service.AvaliacaoSessaoService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/sessoes")
@AllArgsConstructor
public class AvaliacaoSessaoController {
    private final AvaliacaoSessaoService avaliacaoSessaoService;

    @PutMapping("/{sessaoId}/avaliacoes/{alunoId}/nota-direta")
    @PreAuthorize("hasRole('TUTOR')")
    public AvaliacaoAlunoResponseDTO avaliarDiretamente(@PathVariable UUID sessaoId, @PathVariable UUID alunoId,
            @RequestBody @Valid com.Wonderwall.tutoria.dto.request.avaliacao.NotaDiretaRequestDTO dto) {
        return avaliacaoSessaoService.avaliarDiretamente(sessaoId, alunoId, SecurityUtil.getIdUsuarioAutenticado(), dto.nota());
    }

    @GetMapping("/{sessaoId}/avaliacoes/{alunoId}/decisao-notas")
    @PreAuthorize("hasRole('TUTOR')")
    public DecisaoNotasResponseDTO obterDecisao(@PathVariable UUID sessaoId, @PathVariable UUID alunoId) {
        return avaliacaoSessaoService.obterDecisaoNotas(sessaoId, alunoId, SecurityUtil.getIdUsuarioAutenticado());
    }

    @PutMapping("/{sessaoId}/avaliacoes/{alunoId}/decisao-notas")
    @PreAuthorize("hasRole('TUTOR')")
    public DecisaoNotasResponseDTO atualizarDecisao(@PathVariable UUID sessaoId, @PathVariable UUID alunoId,
                                                     @RequestBody @Valid DecisaoNotasRequestDTO dto) {
        return avaliacaoSessaoService.atualizarDecisaoNotas(sessaoId, alunoId, SecurityUtil.getIdUsuarioAutenticado(), dto);
    }

    @PutMapping("/{sessaoId}/avaliacoes/{alunoId}")
    @PreAuthorize("hasRole('TUTOR')") // Apenas tutores
    public ResponseEntity<AvaliacaoAlunoResponseDTO> avaliarAluno(
            @PathVariable UUID sessaoId,
            @PathVariable UUID alunoId,
            @RequestBody @Valid AvaliarAlunoRequestDTO dto){

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();

        AvaliacaoAlunoResponseDTO resposta = avaliacaoSessaoService.avaliarAluno(sessaoId, alunoId, tutorId, dto);

        return ResponseEntity.ok(resposta);
    }

    @GetMapping("/{sessaoId}/avaliacoes/{alunoId}")
    @PreAuthorize("hasRole('TUTOR')")
    public ResponseEntity<AvaliacaoAlunoResponseDTO> obterAvaliacaoAluno(
            @PathVariable UUID sessaoId,
            @PathVariable UUID alunoId){

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();

        AvaliacaoAlunoResponseDTO resposta = avaliacaoSessaoService.obterAvaliacaoAluno(sessaoId, alunoId, tutorId);
        return ResponseEntity.ok(resposta);
    }

    @GetMapping("/{sessaoId}/pesos-rubricas")
    @PreAuthorize("hasRole('TUTOR')")
    public PesosRubricasSessaoResponseDTO obterPesosRubricas(@PathVariable UUID sessaoId) {
        return avaliacaoSessaoService.obterPesosRubricasSessao(
                sessaoId, SecurityUtil.getIdUsuarioAutenticado());
    }

    @PutMapping("/{sessaoId}/pesos-rubricas")
    @PreAuthorize("hasRole('TUTOR')")
    public PesosRubricasSessaoResponseDTO atualizarPesosRubricas(
            @PathVariable UUID sessaoId,
            @RequestBody @Valid AtualizarPesosRubricasSessaoRequestDTO dto) {
        return avaliacaoSessaoService.atualizarPesosRubricasSessao(
                sessaoId, SecurityUtil.getIdUsuarioAutenticado(), dto);
    }
}
