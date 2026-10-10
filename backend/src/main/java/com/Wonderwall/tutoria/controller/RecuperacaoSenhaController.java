package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.auth.EmailDTO;
import com.Wonderwall.tutoria.dto.request.auth.NovaSenhaDTO;
import com.Wonderwall.tutoria.service.RecuperacaoSenhaService;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/recuperacao-senha")
@AllArgsConstructor
public class RecuperacaoSenhaController {

    private final RecuperacaoSenhaService recuperacaoSenhaService;

    // POST /api/recuperacao-senha
    // Solicita o envio do código de recuperação para o e-mail
    @PostMapping
    public ResponseEntity<Void> solicitarRecuperacao(
            @RequestBody EmailDTO dados) {

        recuperacaoSenhaService.verificarEmail(dados);

        return ResponseEntity.ok().build();
    }


    // POST /api/recuperacao-senha/redefinir
    // Envia nova senha
    @PostMapping("/redefinir")
    public ResponseEntity<Void> novaSenha(
            @Valid @RequestBody NovaSenhaDTO dados) {

        recuperacaoSenhaService.novaSenha(dados);

        return ResponseEntity.ok().build();
    }
}