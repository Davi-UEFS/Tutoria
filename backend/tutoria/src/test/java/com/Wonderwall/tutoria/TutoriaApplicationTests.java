package com.Wonderwall.tutoria;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

// Sobe o contexto inteiro do Spring, com um Postgres real via Testcontainers. Falha se houver:
//  - método inválido no UserRepository (ex.: typo em findByEmailAndTipo)
//  - bean faltando / injeção quebrada
//  - UsuarioMapperImpl não gerado
//  - propriedade obrigatória ausente (ex.: as do R2)
// Exige Docker rodando na máquina por conta do Testcontainers.
@SpringBootTest
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class TutoriaApplicationTests {

    @Test
    void contextLoads() {
    }
}