package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.usuario.AlunoRequestDTO;
import com.Wonderwall.tutoria.dto.request.usuario.ConfirmacaoEmailDTO;
import com.Wonderwall.tutoria.dto.request.auth.EmailDTO;
import com.Wonderwall.tutoria.dto.response.usuario.AlunoResponseDTO;
import com.Wonderwall.tutoria.service.AlunoService;
import com.Wonderwall.tutoria.service.EmailConfirmacaoService;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/usuarios/alunos")
@AllArgsConstructor
public class AlunoController {

    private final AlunoService alunoService;
    private final EmailConfirmacaoService emailConfirmacaoService;

    // GET /api/alunos (Com paginação)
    @GetMapping
    public ResponseEntity<Page<AlunoResponseDTO>> listarAlunos(
            @RequestParam(required = false) String nome,
            @RequestParam(defaultValue = "false") boolean incluirInativos, // Nova flag
            @PageableDefault(sort = "nome", direction = Sort.Direction.ASC) Pageable pageable) {

        Page<AlunoResponseDTO> alunos = alunoService.listarAlunos(nome, incluirInativos, pageable);
        return ResponseEntity.ok(alunos);
    }

    // POST /api/alunos (consumindo multipart/form-data para upload de foto)
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AlunoResponseDTO> createUser(
            @Valid @ModelAttribute AlunoRequestDTO dadosAluno,
            @RequestPart("foto") MultipartFile foto) {

        // Manda pro service cadastrar (mantendo regras de negocio isoladas no Service)
        AlunoResponseDTO alunoCriado = alunoService.cadastroAluno(dadosAluno, foto);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(alunoCriado);
    }

    @PostMapping("/confirmar-email")
    public ResponseEntity<Void> confirmarEmail(@Valid @RequestBody ConfirmacaoEmailDTO dados) {
        emailConfirmacaoService.confirmar(dados);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/reenviar-codigo")
    public ResponseEntity<Void> reenviarCodigo(@RequestBody EmailDTO dados) {
        emailConfirmacaoService.reenviar(dados.email());
        return ResponseEntity.noContent().build();
    }

}