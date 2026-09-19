package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.AlunoRequestDTO;
import com.Wonderwall.tutoria.service.AuthService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/alunos")
@AllArgsConstructor
public class AlunoController {

    private final AuthService authService;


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

    // Endpoint de

}

