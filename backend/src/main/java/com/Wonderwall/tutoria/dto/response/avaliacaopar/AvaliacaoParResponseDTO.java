package com.Wonderwall.tutoria.dto.response.avaliacaopar;

import com.Wonderwall.tutoria.entity.AvaliacaoPar;
import com.Wonderwall.tutoria.entity.StatusAvaliacao;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record AvaliacaoParResponseDTO(
        UUID id,
        UUID sessaoId,
        UUID avaliadorId,
        UUID avaliadoId,
        BigDecimal nota,
        BigDecimal notaRetificada,
        BigDecimal notaEfetiva,
        String justificativaAluno,
        String justificativaTutor,
        LocalDateTime dataSubmissao,
        LocalDateTime dataAtualizacao,
        LocalDateTime dataRetificacao,
        boolean autoavaliacao,
        StatusAvaliacao status
) {
    public static AvaliacaoParResponseDTO toDTO(AvaliacaoPar a) {
        return new AvaliacaoParResponseDTO(
                a.getId(),
                a.getSessao().getId(),
                a.getAvaliador().getId(),
                a.getAvaliado().getId(),
                a.getNota(),
                a.getNotaRetificada(),
                a.getNotaEfetiva(),
                a.getJustificativaAluno(),
                a.getJustificativaTutor(),
                a.getDataSubmissao(),
                a.getDataAtualizacao(),
                a.getDataRetificacao(),
                a.isAutoavaliacao(),
                a.getStatus());
    }
}
