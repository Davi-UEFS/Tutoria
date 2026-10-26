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
    @Mapping(target = "notaTutor", source = "notaTutorSessao")
    @Mapping(target = "notaPares", source = "notaAvaliacaoPares")
    @Mapping(target = "notaAuto", source = "notaAutoavaliacao")
    @Mapping(target = "pesoNotaTutor", source = "sessao.pesoNotaTutor")
    @Mapping(target = "pesoNotaAutoavaliacao", source = "sessao.pesoAutoavaliacao")
    @Mapping(target = "pesoNotaAvaliacaoPares", source = "sessao.pesoAvaliacaoPares")
    ItemNotaResponseDTO toResponse(ParticipacaoSessao participacaoSessao);
}
