package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.service.EmailService;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@AllArgsConstructor
public class MailController {

    private final EmailService emailService;

    @GetMapping("/mail")
    public ResponseEntity<Void> send() {

        emailService.enviarCodigo(
                "lucasarguerraar@gmail.com",
                "123456"
        );

        return ResponseEntity.ok().build();
    }
}