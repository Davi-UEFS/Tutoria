package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.response.notificacao.NotificacaoResponseDTO;
import com.Wonderwall.tutoria.service.NotificacaoService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/alunos/me/notificacoes")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ALUNO')")
public class NotificacaoController {

    private final NotificacaoService notificacaoService;

    @GetMapping
    public ResponseEntity<List<NotificacaoResponseDTO>> listarMinhasNotificacoes() {
        UUID alunoId = SecurityUtil.getIdUsuarioAutenticado();
        return ResponseEntity.ok(notificacaoService.listarDoAluno(alunoId));
    }

    @GetMapping("/nao-visualizadas/contagem")
    public ResponseEntity<Long> contarMinhasNotificacoesNaoVisualizadas() {
        UUID alunoId = SecurityUtil.getIdUsuarioAutenticado();
        return ResponseEntity.ok(notificacaoService.contarNaoVisualizadas(alunoId));
    }

    @PatchMapping("/{notificacaoId}/visualizada")
    public ResponseEntity<Void> marcarComoVisualizada(@PathVariable UUID notificacaoId) {
        UUID alunoId = SecurityUtil.getIdUsuarioAutenticado();
        notificacaoService.marcarComoVisualizada(notificacaoId, alunoId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/visualizadas")
    public ResponseEntity<Void> marcarTodasComoVisualizadas() {
        UUID alunoId = SecurityUtil.getIdUsuarioAutenticado();
        notificacaoService.marcarTodasComoVisualizadas(alunoId);
        return ResponseEntity.noContent().build();
    }
}
