package com.Wonderwall.tutoria.mapper;

import com.Wonderwall.tutoria.dto.response.notas.ItemNotaResponseDTO;
import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring")
public interface NotaMapper {

    @Mapping(target = "sessaoId", source = "sessao.id")
    @Mapping(target = "problemaId", source = "sessao.problema.id")
    @Mapping(target = "sessaoData", source = "sessao.dataPlanejada")
    @Mapping(target = "notaFinal", source = "notaSessaoFinal")
    @Mapping(target = "notaTutorSessao", source = "notaTutorSessao")
    @Mapping(target = "notaAvaliacaoPares", source = "notaAvaliacaoPares")
    @Mapping(target = "notaAutoavaliacao", source = "notaAutoavaliacao")
    ItemNotaResponseDTO toResponse(ParticipacaoSessao participacaoSessao);
}
