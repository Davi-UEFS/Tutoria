package com.Wonderwall.tutoria.dto.response.avaliacao;

import com.Wonderwall.tutoria.entity.SessaoCriterioConfig;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record PesosRubricasSessaoResponseDTO(List<ItemPesoRubricaDTO> criterios) {
    public record ItemPesoRubricaDTO(
            UUID criterioModeloId,
            String nome,
            BigDecimal peso
    ) {
        public static ItemPesoRubricaDTO daEntidade(SessaoCriterioConfig config) {
            return new ItemPesoRubricaDTO(
                    config.getTurmaCriterioConfig().getCriterioModelo().getId(),
                    config.getTurmaCriterioConfig().getCriterioModelo().getNomeCriterio(),
                    config.getPeso()
            );
        }
    }
}
