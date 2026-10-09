package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.inscricao.InscricaoDTO;
import com.Wonderwall.tutoria.dto.response.Inscricao.InscricaoResponseDTO;
import com.Wonderwall.tutoria.service.InscricaoService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;

import java.util.UUID;

@RestController
@RequestMapping("/api/inscricao")
@AllArgsConstructor
class InscricaoController {

    private final InscricaoService inscricaoService;

    @PostMapping
    public ResponseEntity<?> ingressarEmTurma(
            @Valid @ModelAttribute InscricaoDTO inscricao
            ){

        UUID id = SecurityUtil.getIdUsuarioAutenticado();
        InscricaoResponseDTO inscricaoDTO = inscricaoService
                .ingressarEmTurma(inscricao.codigoConvite(), id);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(inscricaoDTO);

    }
}
