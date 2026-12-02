package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.entity.Usuario;
import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.TimeZone;

import static org.junit.jupiter.api.Assertions.*;

class TokenServiceTest {
    private static final String SEGREDO = "segredo-ficticio-exclusivo-deste-teste";
    private final TokenService tokens = new TokenService();

    @BeforeEach
    void configurar() {
        ReflectionTestUtils.setField(tokens, "secret", SEGREDO);
    }

    @ParameterizedTest
    @ValueSource(strings = {"UTC", "America/Bahia", "Asia/Tokyo"})
    void tokenDuraDuasHorasIndependentementeDoFuso(String fuso) {
        TimeZone original = TimeZone.getDefault();
        try {
            TimeZone.setDefault(TimeZone.getTimeZone(fuso));
            Usuario usuario = new Usuario();
            usuario.setEmail("tutor-token@example.com");
            Instant antes = Instant.now().truncatedTo(ChronoUnit.SECONDS);
            String token = tokens.gerarToken(usuario);
            Instant depois = Instant.now();
            Instant expiracao = JWT.decode(token).getExpiresAtAsInstant();
            assertFalse(expiracao.isBefore(antes.plus(2, ChronoUnit.HOURS)));
            assertFalse(expiracao.isAfter(depois.plus(2, ChronoUnit.HOURS)));
            assertEquals(usuario.getEmail(), tokens.validarToken(token));
        } finally {
            TimeZone.setDefault(original);
        }
    }

    @Test
    void rejeitaTokenExpiradoAdulteradoComOutroIssuerOuMalformado() {
        var algoritmo = Algorithm.HMAC256(SEGREDO);
        String expirado = JWT.create().withIssuer("tutoria-api").withSubject("tutor@example.com")
                .withExpiresAt(Instant.now().minusSeconds(60)).sign(algoritmo);
        String outroIssuer = JWT.create().withIssuer("outro-emissor").withSubject("tutor@example.com")
                .withExpiresAt(Instant.now().plusSeconds(60)).sign(algoritmo);
        String outraAssinatura = JWT.create().withIssuer("tutoria-api").withSubject("tutor@example.com")
                .withExpiresAt(Instant.now().plusSeconds(60)).sign(Algorithm.HMAC256("outra-chave-ficticia"));
        for (String token : new String[]{expirado, outroIssuer, outraAssinatura, "token-invalido"}) {
            assertEquals("", tokens.validarToken(token));
        }
    }
}
