package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.auth.LoginDTO;
import com.Wonderwall.tutoria.dto.response.AuthResponseDTO;
import com.Wonderwall.tutoria.service.AuthService;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;

@RestController
@RequestMapping("/api/auth")
@AllArgsConstructor
class AuthController {

    private final AuthService authService;

    //método de login
    @PostMapping("/login")
    public ResponseEntity<AuthResponseDTO> login(@RequestBody @Valid LoginDTO dadosLogin) {

        AuthResponseDTO resposta = authService.autenticar(dadosLogin);
        return ResponseEntity
                .status(HttpStatus.OK)
                .body(resposta);
    }

}
