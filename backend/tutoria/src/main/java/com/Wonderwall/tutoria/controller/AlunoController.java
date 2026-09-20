package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.AlunoRequestDTO;
import com.Wonderwall.tutoria.dto.response.AlunoResponseDTO;
import com.Wonderwall.tutoria.service.AlunoService;
import com.Wonderwall.tutoria.service.AuthService;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/alunos")
@AllArgsConstructor
public class AlunoController {

    private final AuthService authService;
    private final AlunoService alunoService; // novo serviço para aluno


    // Endopoint de cadastro de aluno
    @PostMapping
    public ResponseEntity<String> createUser(@RequestBody AlunoRequestDTO dadosAluno) {
        // manda pro service cadastrar (NAO COLOQUEM LOGICA NO CONTROLLER)
        authService.cadastroAluno(dadosAluno);
        // se der erro o controller captura automaticamente
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body("Aluno criado com sucesso");
    }

    // GET /api/alunos/me
    @GetMapping("/me")
    public ResponseEntity<AlunoResponseDTO> getMe(){
        // Pega o e-mail do usuário que está autenticado no momento via Spring Security
        String emailAutenticado = SecurityContextHolder.getContext().getAuthentication().getName();

        AlunoResponseDTO perfil = alunoService.buscarMeuPerfil(emailAutenticado);
        return ResponseEntity.ok(perfil);
    }

    // GET /api/alunos (Com paginação)
    @GetMapping
    public ResponseEntity<Page<AlunoResponseDTO>> listarAlunos(
            @RequestParam(required = false) String nome, Pageable pageable) {

        Page<AlunoResponseDTO> alunos = alunoService.listarAlunos(nome, pageable);
        return ResponseEntity.ok(alunos);
    }

    // GET /api/alunos/{id}
    @GetMapping("/{id}")
    public ResponseEntity<AlunoResponseDTO> getAlunoById(@PathVariable Long id) {
        AlunoResponseDTO aluno = alunoService.buscarPorId(id);
        return ResponseEntity.ok(aluno);
    }

}

