package com.Wonderwall.tutoria.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClient;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

@ExtendWith(MockitoExtension.class)
class EmailServiceTest {
    private MockRestServiceServer servidor;
    private EmailService service;

    @BeforeEach
    void configurar() {
        var builder = RestClient.builder();
        servidor = MockRestServiceServer.bindTo(builder).build();
        try (var restClient = mockStatic(RestClient.class)) {
            restClient.when(RestClient::builder).thenReturn(builder);
            service = new EmailService("chave-ficticia", "tutoria@example.com", "Tutoria Teste", "https://email.example.com/v3");
        }
    }

    @Test
    void deveMontarEmailDeRecuperacaoComCodigoEValidade() {
        servidor.expect(requestTo("https://email.example.com/v3/smtp/email"))
                .andExpect(method(org.springframework.http.HttpMethod.POST))
                .andExpect(header("api-key", "chave-ficticia"))
                .andExpect(content().contentType(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.sender.email").value("tutoria@example.com"))
                .andExpect(jsonPath("$.sender.name").value("Tutoria Teste"))
                .andExpect(jsonPath("$.to[0].email").value("aluno@example.com"))
                .andExpect(jsonPath("$.subject").value("Tutoria | Recuperação de senha"))
                .andExpect(jsonPath("$.htmlContent").value(org.hamcrest.Matchers.allOf(
                        org.hamcrest.Matchers.containsString("654321"), org.hamcrest.Matchers.containsString("5 minutos"))))
                .andRespond(withSuccess());
        service.enviarCodigo("aluno@example.com", "654321");
        servidor.verify();
    }

    @Test
    void deveMontarCredenciaisDoTutorEscapandoHtml() {
        servidor.expect(requestTo("https://email.example.com/v3/smtp/email"))
                .andExpect(jsonPath("$.to[0].email").value("tutor@example.com"))
                .andExpect(jsonPath("$.subject").value("Tutoria | Suas credenciais de acesso"))
                .andExpect(jsonPath("$.htmlContent").value(org.hamcrest.Matchers.allOf(
                        org.hamcrest.Matchers.containsString("tutor@example.com"),
                        org.hamcrest.Matchers.containsString("&lt;&amp;&quot;&#39;&gt;"),
                        org.hamcrest.Matchers.containsString("após o primeiro acesso"))))
                .andRespond(withSuccess());
        service.enviarCredenciaisTutor("tutor@example.com", "<&\"'>");
        servidor.verify();
    }

    @Test
    void devePropagarFalhaDaApiDeEmail() {
        servidor.expect(requestTo("https://email.example.com/v3/smtp/email")).andRespond(withServerError());
        assertThrows(HttpServerErrorException.class, () -> service.enviarCodigo("aluno@example.com", "654321"));
        servidor.verify();
    }
}
