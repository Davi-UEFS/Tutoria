package com.Wonderwall.tutoria.dto.request;

import java.time.LocalDateTime;

public record CodigoRecuperacao(
        Integer codigo,
        LocalDateTime expiracao
) {}