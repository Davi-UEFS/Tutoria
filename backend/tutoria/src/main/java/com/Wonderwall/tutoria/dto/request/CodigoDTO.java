package com.Wonderwall.tutoria.dto.request;



/*
DTO enviada no momento que envia o código pra comparar com o real
 */
public record CodigoDTO(
        String email,
        Integer codigo
) {
}