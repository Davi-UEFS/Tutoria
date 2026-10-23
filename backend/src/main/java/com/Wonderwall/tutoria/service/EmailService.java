package com.Wonderwall.tutoria.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Service
public class EmailService {

    private final RestClient restClient;
    private final String apiKey;
    private final String remetente;
    private final String nomeRemetente;

    public EmailService(
            @Value("${brevo.api-key}") String apiKey,
            @Value("${brevo.from}") String remetente,
            @Value("${brevo.sender-name:Tutoria}") String nomeRemetente
    ) {
        this.restClient = RestClient.builder()
                .baseUrl("https://api.brevo.com/v3")
                .build();

        this.apiKey = apiKey;
        this.remetente = remetente;
        this.nomeRemetente = nomeRemetente;
    }

    /*
     * Envia um e-mail utilizando a API do Brevo.
     */
    private void enviarEmail(
            String destinatario,
            String assunto,
            String texto
    ) {
        Map<String, Object> corpo = Map.of(
                "sender", Map.of(
                        "name", nomeRemetente,
                        "email", remetente
                ),
                "to", List.of(
                        Map.of("email", destinatario)
                ),
                "subject", assunto,
                "textContent", texto
        );

        restClient.post()
                .uri("/smtp/email")
                .header("api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(corpo)
                .retrieve()
                .toBodilessEntity();
    }

    /*
    Lógica responsável por enviar o código no email direcionado.
     */
    public void enviarCodigo(String email, String codigo) {
        enviarEmail(
                email,
                "Código para recuperação de senha: Tutoria",
                "Seu código de recuperação de senha é: " + codigo
        );
    }

    public void enviarCredenciaisTutor(
            String email,
            String senhaTemporaria
    ) {


        String message =
                "Olá!\n\n" +
                        "Sua conta de tutor foi cadastrada no sistema Tutoria.\n\n" +
                        "Utilize as credenciais abaixo para acessar o sistema:\n\n" +
                        "E-mail de login: " + email + "\n" +
                        "Senha temporária: " + senhaTemporaria + "\n\n" +
                        "Por segurança, altere sua senha após o primeiro acesso.\n\n" +
                        "Atenciosamente,\n" +
                        "Equipe Tutoria";

        enviarEmail(
                email,
                "Acesso ao sistema Tutoria",
                message
        );
    }
}