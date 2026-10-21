package com.Wonderwall.tutoria.dto.response.avaliacao;

import java.math.BigDecimal;
import java.util.UUID;

public record ItemAvaliacaoResponseDTO(
        UUID criterioModeloId,
        Integer nivelOrdem,   // ou 'nivel'
        BigDecimal percentual,
        BigDecimal pesoCriterioMomento,
        BigDecimal valorCalculado

) {}
