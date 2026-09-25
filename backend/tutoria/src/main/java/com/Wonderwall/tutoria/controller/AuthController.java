package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.AlunoDTO;
import com.Wonderwall.tutoria.dto.request.LoginDTO;
import com.Wonderwall.tutoria.dto.request.ProfessorDTO;
import com.Wonderwall.tutoria.dto.response.AuthResponseDTO;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.service.AuthService;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@AllArgsConstructor
public class AuthController {

    private final AuthService authService;


    @PostMapping("/register/aluno")
    public ResponseEntity<String> createUser(@RequestBody AlunoDTO dadosAluno) {

        // manda pro service cadastrar (NAO COLOQUEM LOGICA NO CONTROLLER)
        authService.cadastroAluno(dadosAluno);

        // se der erro o controller captura automaticamente
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body("Aluno criado com sucesso");
    }

    @PostMapping("/register/professor")
    public ResponseEntity<String> registerProfessor(@RequestBody @Valid ProfessorDTO dadosProfessor) {

        authService.cadastroProfessor(dadosProfessor);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body("Professor cadastrado com sucesso!");
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody @Valid LoginDTO dadosLogin) {
        try {
            // Se a senha estiver certa, ele gera o token e devolve 200 OK
            AuthResponseDTO resposta = authService.autenticar(dadosLogin);
            return ResponseEntity.status(HttpStatus.OK).body(resposta);

        } catch (AuthenticationException e) {
            // Se a senha ou e-mail estiverem errados, o Spring cai aqui.
            // Devolvemos 401 Unauthorized e uma mensagem clara para o React.
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body("E-mail ou senha incorretos");
        }
    }

}
