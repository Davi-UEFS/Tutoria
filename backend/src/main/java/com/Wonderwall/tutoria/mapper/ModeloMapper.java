package com.Wonderwall.tutoria.mapper;

import com.Wonderwall.tutoria.dto.response.CriterioModeloResponseDTO;
import com.Wonderwall.tutoria.dto.response.ModeloCadastroResponseDTO;
import com.Wonderwall.tutoria.dto.response.RubricaModeloResponseDTO;
import com.Wonderwall.tutoria.entity.ModeloEstrutural;
import com.Wonderwall.tutoria.entity.TurmaCriterioConfig;
import com.Wonderwall.tutoria.entity.TurmaRubricaConfig;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring")
public interface ModeloMapper {

    @Mapping(target = "criterios", ignore = true)
    @Mapping(target = "quantidadeCriterios", ignore = true)
    ModeloCadastroResponseDTO toResponse(ModeloEstrutural modelo);

    @Mapping(target = "id", source = "criterioModelo.id")
    @Mapping(target = "nome", source = "criterioModelo.nomeCriterio")
    @Mapping(target = "pesoPadrao", source = "peso")
    @Mapping(target = "descricao", source = "criterioModelo.descricaoBase")
    @Mapping(target = "rubrica", expression = "java(toRubricaResponse(config.getRubricas()))")
    CriterioModeloResponseDTO toResponse(TurmaCriterioConfig config);

    default RubricaModeloResponseDTO toRubricaResponse(
            List<TurmaRubricaConfig> rubricas
    ) {
        String p0 = null;
        String p25 = null;
        String p50 = null;
        String p75 = null;
        String p100 = null;

        for (TurmaRubricaConfig rubrica : rubricas) {
            switch (rubrica.getNivelOrdem()) {
                case 1 -> p0 = rubrica.getDescricaoCustomizada();
                case 2 -> p25 = rubrica.getDescricaoCustomizada();
                case 3 -> p50 = rubrica.getDescricaoCustomizada();
                case 4 -> p75 = rubrica.getDescricaoCustomizada();
                case 5 -> p100 = rubrica.getDescricaoCustomizada();
            }
        }

        return new RubricaModeloResponseDTO(
                p0,
                p25,
                p50,
                p75,
                p100
        );
    }
}