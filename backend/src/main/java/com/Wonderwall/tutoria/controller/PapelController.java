package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.response.papel.PapelResponseDTO;
import com.Wonderwall.tutoria.service.PapelService;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/papeis")
@AllArgsConstructor
public class PapelController {

    private final PapelService papelService;

    @GetMapping
    @PreAuthorize("hasAnyRole('TUTOR', 'ADMIN')")
    public ResponseEntity<List<PapelResponseDTO>> listarPapeis() {
        List<PapelResponseDTO> papeis = papelService.listarTodos();
        return ResponseEntity.ok(papeis);
    }
}
