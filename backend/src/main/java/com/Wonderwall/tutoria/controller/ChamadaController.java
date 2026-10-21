package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.chamada.RegistrarChamadaRequestDTO;
import com.Wonderwall.tutoria.service.ChamadaService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

import com.Wonderwall.tutoria.dto.response.chamada.ChamadaResponseDTO;

@RestController
@RequestMapping("/api/chamada")
@AllArgsConstructor
public class ChamadaController {
    private final ChamadaService chamadaService;

    @PostMapping
    @PreAuthorize("hasRole('TUTOR')") // Apenas tutores podem realizar chamadas
    public ResponseEntity<String> realizarChamada(
            @RequestBody @Valid RegistrarChamadaRequestDTO chamadaRequestDTO) {
        UUID sessaoId = chamadaRequestDTO.sessaoId();
        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        chamadaService.realizarChamada(sessaoId, tutorId, chamadaRequestDTO);

        return ResponseEntity.ok().body("Chamada realizada com sucesso.");
    }

    @GetMapping("/{sessaoId}")
    @PreAuthorize("hasRole('TUTOR')")
    public ResponseEntity<ChamadaResponseDTO> obterChamada(@PathVariable UUID sessaoId) {
        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        ChamadaResponseDTO response = chamadaService.obterChamada(sessaoId, tutorId);
        return ResponseEntity.ok(response);
    }
}
