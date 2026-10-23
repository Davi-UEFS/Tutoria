package com.Wonderwall.tutoria.mapper;

import com.Wonderwall.tutoria.dto.response.frequencia.ItemFrequenciaResponseDTO;
import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring")
public interface FrequenciaMapper {

    @Mapping(target = "sessaoId", source = "sessao.id")
    @Mapping(target = "problemaId", source = "sessao.problema.id")
    @Mapping(target = "problemaNome", source = "sessao.problema.titulo")
    @Mapping(target = "sessaoData", source = "sessao.dataPlanejada")
    @Mapping(target = "horarioChamada", source = "sessao.horarioChamadaRealizada")
    ItemFrequenciaResponseDTO toResponse(ParticipacaoSessao participacaoSessao);
}
