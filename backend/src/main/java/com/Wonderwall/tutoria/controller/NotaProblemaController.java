package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.response.avaliacao.NotasProblemaResponseDTO;
import com.Wonderwall.tutoria.service.NotaService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.UUID;

@RestController
@RequestMapping("/api/problemas")
@AllArgsConstructor
public class NotaProblemaController {
    private final NotaService notaService;

    @GetMapping("/{problemaId}/alunos/{alunoId}/notas")
    @PreAuthorize("hasAnyRole('TUTOR', 'ALUNO')")
    public ResponseEntity<NotasProblemaResponseDTO> obterNotasDoProblema(
            @PathVariable UUID problemaId, @PathVariable UUID alunoId) {
        return ResponseEntity.ok(notaService.buscarNotasConsolidadasDoProblema(
                problemaId, alunoId, SecurityUtil.getIdUsuarioAutenticado()));
    }
}
