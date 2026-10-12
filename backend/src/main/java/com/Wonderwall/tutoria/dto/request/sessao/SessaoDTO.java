package com.Wonderwall.tutoria.dto.request.sessao;

import java.time.LocalDate;

public record SessaoDTO(

    LocalDate data,
    String status,
    String observacaoGeral

) {
}
