package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.feedback.FeedbackColetivoRequestDTO;
import com.Wonderwall.tutoria.dto.response.feedback.FeedbackColetivoResponseDTO;
import com.Wonderwall.tutoria.service.FeedbackColetivoService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class FeedbackColetivoController {

    private final FeedbackColetivoService feedbackColetivoService;

    @PreAuthorize("hasAnyRole('TUTOR', 'ALUNO')")
    @GetMapping("/api/problemas/{problemaId}/feedback-coletivo")
    public ResponseEntity<FeedbackColetivoResponseDTO> consultar(@PathVariable UUID problemaId) {
        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();
        return ResponseEntity.ok(feedbackColetivoService.consultar(problemaId, usuarioId));
    }

    @PreAuthorize("hasRole('TUTOR')")
    @PostMapping("/api/problemas/{problemaId}/feedback-coletivo")
    public ResponseEntity<FeedbackColetivoResponseDTO> registrar(
            @PathVariable UUID problemaId,
            @RequestBody @Valid FeedbackColetivoRequestDTO dto
    ) {
        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        FeedbackColetivoResponseDTO resposta = feedbackColetivoService.registrar(problemaId, dto, tutorId);
        return ResponseEntity.status(HttpStatus.CREATED).body(resposta);
    }
}
