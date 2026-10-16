package com.Wonderwall.tutoria.service;

import lombok.AllArgsConstructor;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@AllArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;


    /*
    Lógica responsável por enviar o código no email direcionado, usa JavaMail.
     */
    public void enviarCodigo(String email, String codigo) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(email);
        message.setSubject("Código para recuperação de senha: Tutoria");

        message.setText(
                "Seu código de recuperação de senha é: " + codigo
        );

        mailSender.send(message);
    }

    public void enviarCredenciaisTutor(
            String email,
            String senhaTemporaria
    ) {
        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(email);
        message.setSubject("Acesso ao sistema Tutoria");

        message.setText(
                "Olá!\n\n" +
                        "Sua conta de tutor foi cadastrada no sistema Tutoria.\n\n" +
                        "Utilize as credenciais abaixo para acessar o sistema:\n\n" +
                        "E-mail de login: " + email + "\n" +
                        "Senha temporária: " + senhaTemporaria + "\n\n" +
                        "Por segurança, altere sua senha após o primeiro acesso.\n\n" +
                        "Atenciosamente,\n" +
                        "Equipe Tutoria"
        );

        mailSender.send(message);
    }
}