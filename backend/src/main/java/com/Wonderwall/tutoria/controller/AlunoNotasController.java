package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.response.notas.ItemNotaResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.NotasResponseDTO;
import com.Wonderwall.tutoria.service.NotaService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/alunos/me")
@RequiredArgsConstructor
public class AlunoNotasController {

    private final NotaService notaService;

    // Visualizar nota de uma sessão específica
    @PreAuthorize("hasRole('ALUNO')")
    @GetMapping("/sessoes/{sessaoId}/notas")
    public ResponseEntity<ItemNotaResponseDTO> buscarMinhaNotaDaSessao(
            @PathVariable UUID sessaoId) {

        UUID alunoAutenticadoId = SecurityUtil.getIdUsuarioAutenticado();
        ItemNotaResponseDTO response = notaService.buscarNotaDaSessaoAluno(sessaoId, alunoAutenticadoId, alunoAutenticadoId);

        return ResponseEntity.ok(response);
    }

    // Histórico/Resumo de notas de um problema
    @PreAuthorize("hasRole('ALUNO')")
    @GetMapping("/problemas/{problemaId}/notas")
    public ResponseEntity<NotasResponseDTO> buscarMinhasNotasDoProblema(
            @PathVariable UUID problemaId) {

        UUID alunoAutenticadoId = SecurityUtil.getIdUsuarioAutenticado();
        NotasResponseDTO response = notaService.buscarNotasDoProblemaPorAluno(problemaId, alunoAutenticadoId, alunoAutenticadoId);

        return ResponseEntity.ok(response);
    }

    // RF37 - Histórico/Resumo de notas de toda a turma
    @PreAuthorize("hasRole('ALUNO')")
    @GetMapping("/turmas/{turmaId}/notas")
    public ResponseEntity<NotasResponseDTO> buscarMinhasNotasDaTurma(
            @PathVariable UUID turmaId) {

        UUID alunoAutenticadoId = SecurityUtil.getIdUsuarioAutenticado();
        NotasResponseDTO response = notaService.buscarNotasDaTurmaPorAluno(turmaId, alunoAutenticadoId, alunoAutenticadoId);

        return ResponseEntity.ok(response);
    }
}