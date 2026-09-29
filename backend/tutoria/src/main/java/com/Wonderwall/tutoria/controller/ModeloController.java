package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.ModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.response.ModeloCadastroResponseDTO;
import com.Wonderwall.tutoria.service.ModeloService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/modelos")
@RequiredArgsConstructor
public class ModeloController {

    private final ModeloService modeloService;

    @PostMapping
    public ResponseEntity<ModeloCadastroResponseDTO> cadastrarModelo(
            @Valid @RequestBody ModeloCadastroDTO dados
    ) {
        ModeloCadastroResponseDTO modelo = modeloService.cadastrarModelo(dados);
        return ResponseEntity.status(HttpStatus.CREATED).body(modelo);
    }
}
