package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.response.notas.NotaSessaoResponseDTO;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.repository.SessaoRepository;
import com.Wonderwall.tutoria.service.NotaService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.UUID;

@RestController
@RequestMapping("/api/sessoes")
@AllArgsConstructor
public class NotaSessaoController {

    private final NotaService notaService;
    private final SessaoRepository sessaoRepository;

    @GetMapping("/{sessaoId}/nota")
    @PreAuthorize("hasAnyRole('TUTOR')")
    public ResponseEntity<NotaSessaoResponseDTO> obterNotaDaSessao(
            @PathVariable UUID sessaoId) {

        Usuario tutor = SecurityUtil.getUsuarioAutenticado();

        BigDecimal nota = notaService.buscarMediaDaSessao(sessaoId, tutor.getId());

        return ResponseEntity.ok(
                new NotaSessaoResponseDTO(nota)
        );
    }
}
