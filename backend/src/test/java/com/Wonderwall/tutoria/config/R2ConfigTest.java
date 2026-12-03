package com.Wonderwall.tutoria.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import java.net.URI;
import java.time.Duration;
import static org.junit.jupiter.api.Assertions.*;

@ExtendWith(MockitoExtension.class)
class R2ConfigTest {
    @Test
    void deveCriarClienteEAssinadorComEndpointRegiaoECredenciaisConfiguradas() {
        var config = new R2Config();
        ReflectionTestUtils.setField(config, "accountId", "conta-teste");
        ReflectionTestUtils.setField(config, "accessKey", "acesso-ficticio");
        ReflectionTestUtils.setField(config, "secretKey", "segredo-ficticio");
        try (var cliente = config.s3Client(); var assinador = config.s3Presigner()) {
            var configuracao = cliente.serviceClientConfiguration();
            assertEquals(URI.create("https://conta-teste.r2.cloudflarestorage.com"), configuracao.endpointOverride().orElseThrow());
            assertEquals(Region.US_EAST_1, configuracao.region());
            var provider = assertInstanceOf(software.amazon.awssdk.auth.credentials.StaticCredentialsProvider.class,
                    configuracao.credentialsProvider());
            var credenciais = provider.resolveCredentials();
            assertEquals("acesso-ficticio", credenciais.accessKeyId());
            assertEquals("segredo-ficticio", credenciais.secretAccessKey());
            // Assinar e local e nao envia requisicoes ao R2.
            var url = assinador.presignGetObject(GetObjectPresignRequest.builder()
                    .signatureDuration(Duration.ofMinutes(5))
                    .getObjectRequest(GetObjectRequest.builder().bucket("bucket-teste").key("foto.png").build())
                    .build()).url();
            assertTrue(url.getHost().endsWith("conta-teste.r2.cloudflarestorage.com"));
            assertTrue(url.getPath().endsWith("/foto.png"));
            assertTrue(url.getQuery().contains("acesso-ficticio"));
            assertTrue(url.getQuery().contains("us-east-1"));
            assertTrue(url.getQuery().contains("X-Amz-Signature="));
        }
    }
}
