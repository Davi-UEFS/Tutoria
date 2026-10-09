package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.turma.AtualizarTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.CriarTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.VincularModeloEstruturalDTO;
import com.Wonderwall.tutoria.dto.response.turma.TurmaResponseDTO;

import com.Wonderwall.tutoria.service.TurmaService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import software.amazon.awssdk.services.s3.endpoints.internal.Value;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/turmas")
public class TurmaController {

    private final TurmaService turmaService;

    public TurmaController(TurmaService turmaService) {
        this.turmaService = turmaService;
    }


    // Criacao de turmas
    @PostMapping
    public ResponseEntity<TurmaResponseDTO> criar(@Valid @RequestBody CriarTurmaDTO dto) {
        TurmaResponseDTO resposta = turmaService.criar(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(resposta);
    }



    // Listagem de turmas
    @GetMapping
    public ResponseEntity<Page<TurmaResponseDTO>> listarTodas(
            @RequestParam(name = "incluirInativas", defaultValue = "false") boolean incluirInativas,
            @PageableDefault(page = 0, size = 10, sort = "criacao", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Page<TurmaResponseDTO> pagina = turmaService.listarTodas(incluirInativas, pageable);
        return ResponseEntity.ok(pagina);
    }

    // Cadastro de modelos
    @PostMapping("/{id}/modelo-estrutural")
    public ResponseEntity<Void> aplicarModeloEstrutural(
            @PathVariable UUID id,
            @Valid @RequestBody VincularModeloEstruturalDTO dto
    ) {
        turmaService.aplicarModeloEstruturalEmTurma(id, dto.modeloEstruturalId());
        return ResponseEntity.ok().build();
    }

    // Lista as turmas do professor logado
    @GetMapping("/minhas-turmas")
    public ResponseEntity<Page<TurmaResponseDTO>> listarMinhasTurmas(
            @RequestParam(name = "incluirInativas", defaultValue = "false") boolean incluirInativas,
            @PageableDefault(page = 0, size = 10, sort = "criacao", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Page<TurmaResponseDTO> pagina = turmaService.listarMinhasTurmas(incluirInativas, pageable);
        return ResponseEntity.ok(pagina);
    }


    // Busca de turma por ID
    @GetMapping("/{id}")
    public ResponseEntity<TurmaResponseDTO> buscarPorId(@PathVariable UUID id) {
        return ResponseEntity.ok(turmaService.buscarPorId(id));
    }



    // Atualizacao de turmas
    @PutMapping("/{id}")
    public ResponseEntity<String> atualizar(
            @PathVariable UUID id,
            @Valid @RequestBody AtualizarTurmaDTO dto
    ) {
        return ResponseEntity.ok("TT");//(turmaService.atualizar(id, dto));
    }



    // Inativacao de turmas
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> inativar(@PathVariable UUID id) {
        //turmaService.inativar(id);
        return ResponseEntity.noContent().build();
    }



    // Exclusao definitiva de turmas
    @DeleteMapping("/hard-delete/{id}")
    public ResponseEntity<Void> deletar(@PathVariable UUID id) {
       // turmaService.deletar(id);
        return ResponseEntity.noContent().build();
    }
}