package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.sessao.FeedbackIndividualDTO;
import com.Wonderwall.tutoria.dto.response.sessao.FeedbackIndividualResponseDTO;
import com.Wonderwall.tutoria.service.FeedbackIndividualService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;


@RestController
@RequiredArgsConstructor
public class FeedbackIndividualController {

    private final FeedbackIndividualService feedbackIndividualService;

    @PreAuthorize("hasAnyRole('TUTOR')")
    @PutMapping("/api/sessoes/{sessaoId}/feedback/{alunoId}")
    public ResponseEntity<Void> feedbackSessao(
            @PathVariable UUID sessaoId,
            @PathVariable UUID alunoId,
            @Valid @RequestBody FeedbackIndividualDTO feedbackIndividual
    ){
        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        // Chama método que irá atribuir feedback ao aluno nasessão pelo professor
        feedbackIndividualService.registrarFeedbackIndividual(feedbackIndividual,sessaoId,alunoId,tutorId);
        return ResponseEntity.noContent().build();
    }

    @PreAuthorize("hasAnyRole('ALUNO')")
    @GetMapping("/api/sessoes/{sessaoId}/meu-feedback")
    public ResponseEntity<FeedbackIndividualResponseDTO> meuFeedback(
            @PathVariable UUID sessaoId
    ){
        UUID alunoId = SecurityUtil.getIdUsuarioAutenticado();
        FeedbackIndividualResponseDTO feedbackIndividualResponseDTO =
                feedbackIndividualService.alunoVisualizarFeedbackIndividual(sessaoId,alunoId);

        return ResponseEntity.ok(feedbackIndividualResponseDTO);

    }
}
