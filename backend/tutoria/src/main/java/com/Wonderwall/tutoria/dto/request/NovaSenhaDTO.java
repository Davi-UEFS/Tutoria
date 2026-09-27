package com.Wonderwall.tutoria.dto.request;
/*
DTO enviada no momento que o usuario define nova senha
 */
public record NovaSenhaDTO(
        String email,
        String novaSenha
) {}
