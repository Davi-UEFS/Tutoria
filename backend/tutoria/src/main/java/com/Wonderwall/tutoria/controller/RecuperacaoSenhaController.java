package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.CodigoDTO;
import com.Wonderwall.tutoria.dto.request.EmailDTO;
import com.Wonderwall.tutoria.dto.request.NovaSenhaDTO;
import com.Wonderwall.tutoria.service.RecuperacaoSenhaService;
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

    // POST /api/recuperacao-senha/verificar-codigo
    // Verifica se o código informado é válido
    @PostMapping("/verificar-codigo")
    public ResponseEntity<Void> verificarCodigo(
            @RequestBody CodigoDTO dados) {

        recuperacaoSenhaService.verificarCodigo(dados);

        return ResponseEntity.ok().build();
    }


    // POST /api/recuperacao-senha/redefinir
    // Envia nova senha 
    @PostMapping("/redefinir")
    public ResponseEntity<Void> novaSenha(
            @RequestBody NovaSenhaDTO dados) {

        recuperacaoSenhaService.novaSenha(dados);

        return ResponseEntity.ok().build();
    }
}