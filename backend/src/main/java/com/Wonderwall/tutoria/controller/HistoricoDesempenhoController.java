package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.response.notas.HistoricoDesempenhoTurmaResponseDTO;
import com.Wonderwall.tutoria.service.HistoricoDesempenhoService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/turmas")
@RequiredArgsConstructor
public class HistoricoDesempenhoController {

    private final HistoricoDesempenhoService historicoDesempenhoService;

    @GetMapping("/{turmaId}/historico-desempenho")
    @PreAuthorize("hasRole('TUTOR')")
    public ResponseEntity<HistoricoDesempenhoTurmaResponseDTO> buscarHistoricoDaTurma(
            @PathVariable UUID turmaId
    ) {
        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        return ResponseEntity.ok(historicoDesempenhoService.buscarHistoricoDaTurma(turmaId, tutorId));
    }
}
