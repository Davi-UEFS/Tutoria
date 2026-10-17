package com.Wonderwall.tutoria.dto.response.turma;

import com.Wonderwall.tutoria.entity.TurmaCriterioConfig;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

public record CriterioTurmaConfiguradoResponseDTO(
        UUID criterioModeloId,
        String nome,
        String descricao,
        BigDecimal peso,
        List<RubricaTurmaConfiguradaResponseDTO> rubricas
) {
    public static CriterioTurmaConfiguradoResponseDTO daEntidade(TurmaCriterioConfig criterio) {
        return new CriterioTurmaConfiguradoResponseDTO(
                criterio.getCriterioModelo().getId(),
                criterio.getCriterioModelo().getNomeCriterio(),
                criterio.getCriterioModelo().getDescricaoBase(),
                criterio.getPeso(),
                criterio.getRubricas().stream()
                        .sorted(Comparator.comparing(rubrica -> rubrica.getNivelOrdem()))
                        .map(RubricaTurmaConfiguradaResponseDTO::daEntidade)
                        .toList()
        );
    }
}
