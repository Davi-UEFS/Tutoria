package com.Wonderwall.tutoria;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

// @ServiceConnection faz o Spring Boot configurar o datasource sozinho, apontando
// para este container. Não é preciso declarar spring.datasource.url no properties de teste.
@TestConfiguration(proxyBeanMethods = false)
class TestcontainersConfiguration {

    @Bean
    @ServiceConnection
    PostgreSQLContainer postgresContainer() {
        // Mesma versao do neon
        return new PostgreSQLContainer(DockerImageName.parse("postgres:18"));
    }
}