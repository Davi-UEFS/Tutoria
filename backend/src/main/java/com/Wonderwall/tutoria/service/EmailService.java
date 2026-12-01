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
            @Value("${brevo.sender-name:Tutoria}") String nomeRemetente,
            @Value("${brevo.base-url:https://api.brevo.com/v3}") String baseUrl
    ) {
        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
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
                "htmlContent", texto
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

        String mensagem = """
        <div style="
            font-family:Arial,sans-serif;
            max-width:520px;
            margin:auto;
            padding:32px;
            background:#ffffff;
            color:#334155;
        ">

            <div style="text-align:center; margin-bottom:28px;">
                 <img
                     src="https://wonderwalltutoriav2.vercel.app/assets/vertical_logo.png"
                     alt="Tutoria"
                     width="200"
                     style="
                         display:block;
                         margin:0 auto;
                        max-width:100%%;
                         height:auto;
                     "
                 >
             </div>

            <h2 style="color:#0868B5;">
                Redefinição de senha
            </h2>

            <p>Olá!</p>

            <p style="line-height:1.6;">
                Recebemos uma solicitação para redefinir
                sua senha na plataforma <b>Tutoria</b>.
            </p>

            <p>Utilize o código abaixo:</p>

            <div style="
                background:#F0F7FF;
                border:1px solid #D7E9FF;
                border-radius:12px;
                text-align:center;
                padding:24px;
                margin:24px 0;
            ">

                <span style="
                    font-size:34px;
                    font-weight:bold;
                    letter-spacing:6px;
                    color:#FF5025;
                ">
                    %s
                </span>

                <p style="
                    font-size:13px;
                    color:#64748b;
                    margin-bottom:0;
                ">
                    Válido por 5 minutos
                </p>

            </div>

            <p style="
                font-size:14px;
                line-height:1.6;
            ">
                Por segurança, não compartilhe
                este código com ninguém.
            </p>

            <p style="
                font-size:13px;
                color:#64748b;
                margin-top:28px;
            ">
                Não solicitou a redefinição?
                Ignore este e-mail.
            </p>

            <hr style="
                border:0;
                border-top:1px solid #e2e8f0;
                margin:28px 0;
            ">

            <p style="
                font-size:12px;
                color:#94a3b8;
                text-align:center;
            ">
                Equipe Tutoria<br>
                Este é um e-mail automático.
            </p>

        </div>
        """.formatted(codigo);

        enviarEmail(
                email,
                "Tutoria | Recuperação de senha",
                mensagem
        );
    }

    public void enviarCodigoConfirmacao(String email, String codigo) {
        String mensagem = """
        <div style="
            font-family:Arial,sans-serif;
            max-width:520px;
            margin:auto;
            padding:32px;
            background:#ffffff;
            color:#334155;
        ">

            <div style="text-align:center; margin-bottom:28px;">
                <img
                    src="https://wonderwalltutoriav2.vercel.app/assets/vertical_logo.png"
                    alt="Tutoria"
                    width="200"
                    style="
                        display:block;
                        margin:0 auto;
                        max-width:100%%;
                        height:auto;
                    "
                >
            </div>

            <h2 style="color:#0868B5;">
                Confirme seu e-mail
            </h2>

            <p>Olá!</p>

            <p style="line-height:1.6;">
                Use o código abaixo para confirmar seu endereço de e-mail
                e ativar sua conta na plataforma <b>Tutoria</b>.
            </p>

            <div style="
                background:#F0F7FF;
                border:1px solid #D7E9FF;
                border-radius:12px;
                text-align:center;
                padding:24px;
                margin:24px 0;
            ">
                <span style="
                    font-size:34px;
                    font-weight:bold;
                    letter-spacing:6px;
                    color:#FF5025;
                ">
                    %s
                </span>

                <p style="
                    font-size:13px;
                    color:#64748b;
                    margin-bottom:0;
                ">
                    Válido por 5 minutos
                </p>
            </div>

            <p style="font-size:14px;line-height:1.6;">
                Por segurança, não compartilhe este código com ninguém.
            </p>

            <p style="font-size:13px;color:#64748b;">
                Se você não solicitou a criação da conta, ignore este e-mail.
            </p>

            <hr style="
                border:0;
                border-top:1px solid #e2e8f0;
                margin:28px 0;
            ">

            <p style="
                font-size:12px;
                color:#94a3b8;
                text-align:center;
            ">
                Equipe Tutoria<br>
                Este é um e-mail automático.
            </p>

        </div>
        """.formatted(codigo);

        enviarEmail(email, "Tutoria | Confirmação de e-mail", mensagem);
    }



    public void enviarCredenciaisTutor(
            String email,
            String senhaTemporaria
    ) {

        String mensagem = """
        <div style="
            font-family:Arial,sans-serif;
            max-width:520px;
            margin:auto;
            padding:32px;
            background:#ffffff;
            color:#334155;
        ">

           <div style="text-align:center; margin-bottom:28px;">
               <img
                   src="https://wonderwalltutoriav2.vercel.app/assets/vertical_logo.png"
                   alt="Tutoria"
                   width="200"
                   style="
                       display:block;
                       margin:0 auto;
                       max-width:100%%;
                       height:auto;
                   "
               >
           </div>

            <h2 style="color:#0868B5;">
                Bem-vindo(a) à Tutoria!
            </h2>

            <p>Olá, tutor(a)!</p>

            <p style="line-height:1.6;">
                Sua conta foi cadastrada com sucesso
                na plataforma <b>Tutoria</b>.
            </p>

            <p>
                Utilize as credenciais abaixo
                para realizar seu primeiro acesso:
            </p>

            <div style="
                background:#F0F7FF;
                border:1px solid #D7E9FF;
                border-radius:12px;
                padding:24px;
                margin:24px 0;
            ">

                <p style="
                    font-size:12px;
                    color:#64748b;
                ">
                    E-MAIL DE ACESSO
                </p>

                <p style="
                    font-size:16px;
                    font-weight:bold;
                    color:#0868B5;
                    overflow-wrap:anywhere;
                ">
                    %s
                </p>

                <p style="
                    font-size:12px;
                    color:#64748b;
                    margin-top:24px;
                ">
                    SENHA TEMPORÁRIA
                </p>

                <p style="
                    font-size:24px;
                    font-weight:bold;
                    color:#FF5025;
                    letter-spacing:2px;
                    overflow-wrap:anywhere;
                ">
                    %s
                </p>

            </div>

            <p style="
                background:#FFF4EF;
                border-left:4px solid #FF5025;
                padding:14px;
                border-radius:4px;
                font-size:14px;
                line-height:1.6;
            ">
                <b>Importante:</b>
                Por segurança, altere sua senha
                após o primeiro acesso.
            </p>

            <div style="
                text-align:center;
                margin:30px 0;
            ">
                <a href="https://wonderwalltutoriav2.vercel.app"
                   style="
                       background:#FF5025;
                       color:#ffffff;
                       padding:14px 28px;
                       text-decoration:none;
                       border-radius:8px;
                       font-weight:bold;
                       display:inline-block;
                   ">
                    Acessar Tutoria
                </a>
            </div>

            <hr style="
                border:0;
                border-top:1px solid #e2e8f0;
                margin:28px 0;
            ">

            <p style="
                font-size:12px;
                color:#94a3b8;
                text-align:center;
            ">
                Equipe Tutoria<br>
                Este é um e-mail automático.
            </p>

        </div>
        """.formatted(
                escaparHtml(email),
                escaparHtml(senhaTemporaria)
        );

        enviarEmail(
                email,
                "Tutoria | Suas credenciais de acesso",
                mensagem
        );
    }

    private String escaparHtml(String valor) {
        return valor
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
