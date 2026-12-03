package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.entity.Usuario;
import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTCreationException;
import com.auth0.jwt.exceptions.JWTVerificationException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TokenServiceTest {
    private static final String SEGREDO = "segredo-exclusivo-dos-testes-unitarios";
    private final TokenService service = new TokenService();

    @BeforeEach
    void configurar() {
        ReflectionTestUtils.setField(service, "secret", SEGREDO);
    }

    private Usuario usuario() {
        var usuario = new Usuario();
        usuario.setEmail("lucas@example.com");
        return usuario;
    }

    @Test
    void deveGerarTokenAssinadoComEmailEmissorEDuasHorasDeValidade() {
        Instant antes = Instant.now().plus(2, ChronoUnit.HOURS).truncatedTo(ChronoUnit.SECONDS);
        // Verifica a duracao mesmo em servidores configurados em UTC.
        var fusoOriginal = java.util.TimeZone.getDefault();
        String token;
        try {
            java.util.TimeZone.setDefault(java.util.TimeZone.getTimeZone("UTC"));
            token = service.gerarToken(usuario());
        } finally {
            java.util.TimeZone.setDefault(fusoOriginal);
        }
        Instant depois = Instant.now().plus(2, ChronoUnit.HOURS);
        var jwt = JWT.require(Algorithm.HMAC256(SEGREDO)).withIssuer("tutoria-api").build().verify(token);
        assertEquals("lucas@example.com", jwt.getSubject());
        assertEquals("tutoria-api", jwt.getIssuer());
        assertFalse(jwt.getExpiresAtAsInstant().isBefore(antes));
        assertFalse(jwt.getExpiresAtAsInstant().isAfter(depois));
    }

    @Test
    void deveValidarTokenIntegro() {
        assertEquals("lucas@example.com", service.validarToken(service.gerarToken(usuario())));
    }

    @Test
    void deveRecusarTokenExpirado() {
        String token = JWT.create().withIssuer("tutoria-api").withSubject("lucas@example.com")
                .withExpiresAt(Instant.now().minusSeconds(60)).sign(Algorithm.HMAC256(SEGREDO));
        assertEquals("", service.validarToken(token));
    }

    @Test
    void deveRecusarAssinaturaAdulteradaFormatoInvalidoEEmissorIncorreto() {
        String token = service.gerarToken(usuario());
        String[] partes = token.split("\\.");
        String assinatura = (partes[2].startsWith("A") ? "B" : "A") + partes[2].substring(1);
        assertEquals("", service.validarToken(partes[0] + "." + partes[1] + "." + assinatura));
        assertEquals("", service.validarToken("token-invalido"));
        String outroEmissor = JWT.create().withIssuer("outra-api").withSubject("lucas@example.com")
                .sign(Algorithm.HMAC256(SEGREDO));
        assertEquals("", service.validarToken(outroEmissor));
    }

    @Test
    void deveEncapsularFalhaDeGeracaoPreservandoCausa() {
        var causa = new JWTCreationException("falha simulada", new IllegalStateException());
        try (var jwt = mockStatic(JWT.class)) {
            jwt.when(JWT::create).thenThrow(causa);
            var erro = assertThrows(RuntimeException.class, () -> service.gerarToken(usuario()));
            assertEquals("Erro ao gerar o token JWT", erro.getMessage());
            assertSame(causa, erro.getCause());
        }
    }

    @Test
    void deveRetornarVazioQuandoVerificadorFalha() {
        try (var jwt = mockStatic(JWT.class)) {
            jwt.when(() -> JWT.require(any(Algorithm.class)))
                    .thenThrow(new JWTVerificationException("falha simulada"));
            assertEquals("", service.validarToken("token-teste"));
        }
    }
}
