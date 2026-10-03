package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.entity.Usuario;
import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTCreationException;
import com.auth0.jwt.exceptions.JWTVerificationException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Service
@RequiredArgsConstructor
public class TokenService {

    // Lê a palavra-passe secreta do ficheiro application.properties
    // Se não existir, usa "senha-super-secreta-default" para não quebrar a aplicação localmente
    @Value("${api.security.token.secret:senha-super-secreta-default}")
    private String secret;

    public String gerarToken(Usuario usuario) {
        try {
            // Define o algoritmo de encriptação usando a chave secreta
            Algorithm algorithm = Algorithm.HMAC256(secret);

            return JWT.create()
                    .withIssuer("tutoria-api") // Identifica quem emitiu o token
                    .withSubject(usuario.getEmail()) // O dado principal que identifica o utilizador (email)
                    .withExpiresAt(gerarDataExpiracao()) // Tempo de validade do token
                    .sign(algorithm); // Assina e gera a String final

        } catch (JWTCreationException exception) {
            throw new RuntimeException("Erro ao gerar o token JWT", exception);
        }
    }

    private Instant gerarDataExpiracao() {
        // Define que o utilizador precisa de fazer login novamente ao fim de 2 horas
        return LocalDateTime.now().plusHours(2).toInstant(ZoneOffset.of("-03:00"));
    }

    public String validarToken(String token) {
        try {
            // Usa a mesma variável "secret" (que vem do application.properties) usada na geração
            Algorithm algorithm = Algorithm.HMAC256(secret);

            return JWT.require(algorithm)
                    .withIssuer("tutoria-api")
                    .build()
                    .verify(token)
                    .getSubject(); // Retorna o e-mail do usuário

        } catch (JWTVerificationException exception) {
            // Se o token estiver expirado, com a assinatura errada ou adulterado, a biblioteca lança esse erro.
            // Retornar uma string vazia avisa ao SecurityFilter que o usuário não tem acesso.
            return "";
        }
    }
}