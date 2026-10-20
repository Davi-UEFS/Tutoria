package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.avaliacao.AvaliarAlunoRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.AvaliacaoAlunoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.NotasProblemaResponseDTO;
import com.Wonderwall.tutoria.service.AvaliacaoSessaoService;
import com.Wonderwall.tutoria.service.CalculoNotaService;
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
    private final CalculoNotaService calculoNotaService;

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

    @GetMapping("/problemas/{problemaId}/alunos/{alunoId}/notas")
    @PreAuthorize("hasAnyRole('TUTOR', 'ALUNO')")
    public ResponseEntity<NotasProblemaResponseDTO> obterNotasDoProblema(
            @PathVariable UUID problemaId,
            @PathVariable UUID alunoId) {

        NotasProblemaResponseDTO resposta = calculoNotaService.obterNotasDoProblema(problemaId, alunoId);
        return ResponseEntity.ok(resposta);
    }
}
