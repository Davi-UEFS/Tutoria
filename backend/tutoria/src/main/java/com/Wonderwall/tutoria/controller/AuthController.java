package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.AlunoDTO;
import com.Wonderwall.tutoria.dto.request.CodigoDTO;
import com.Wonderwall.tutoria.dto.request.EmailDTO;
import com.Wonderwall.tutoria.service.AuthService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
@AllArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register/aluno")
    public ResponseEntity<String> createUser(
            @RequestBody AlunoDTO dadosAluno
    ) {
        authService.cadastroAluno(dadosAluno);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body("Aluno criado com sucesso");
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Void> forgotPassword(
            @RequestBody EmailDTO dados
    ) {
        authService.verificarEmail(dados);

        return ResponseEntity.ok().build();
    }

    @PostMapping("/verify-code")
    public ResponseEntity<Void> verifyCode(@RequestBody CodigoDTO codigoDTO) {
        authService.verificarCodigo(codigoDTO);
        return ResponseEntity.ok().build();
    }

}