package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.ModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.response.ModeloCadastroResponseDTO;
import com.Wonderwall.tutoria.service.ModeloService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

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

    @GetMapping
    public ResponseEntity<Page<ModeloCadastroResponseDTO>> listarModelos(
            @RequestParam(required = false) String termo,
            Pageable pageable
    ) {
        return ResponseEntity.ok(modeloService.listarModelos(termo, pageable));
    }

    @GetMapping("/turma/{turmaId}")
    public ResponseEntity<ModeloCadastroResponseDTO> buscarModeloConfiguradoDaTurma(
            @PathVariable UUID turmaId
    ) {
        return ResponseEntity.ok(
                modeloService.buscarModeloConfiguradoDaTurma(turmaId)
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<ModeloCadastroResponseDTO> buscarModeloPorId(@PathVariable UUID id) {
        return ResponseEntity.ok(modeloService.buscarModeloPorId(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ModeloCadastroResponseDTO> atualizarModelo(
            @PathVariable UUID id,
            @Valid @RequestBody ModeloCadastroDTO dados
    ) {
        return ResponseEntity.ok(modeloService.atualizarModelo(id, dados));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluirModelo(@PathVariable UUID id) {
        modeloService.excluirModelo(id);
        return ResponseEntity.noContent().build();
    }
}
