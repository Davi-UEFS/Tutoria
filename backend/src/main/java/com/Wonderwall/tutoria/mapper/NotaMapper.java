package com.Wonderwall.tutoria.mapper;

import com.Wonderwall.tutoria.dto.response.notas.ItemNotaResponseDTO;
import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
@Mapper(componentModel = "spring")
public interface NotaMapper {

    @Mapping(target = "sessaoId", source = "participacao.sessao.id")
    @Mapping(target = "problemaId", source = "participacao.sessao.problema.id")
    @Mapping(target = "problemaNome", source = "participacao.sessao.problema.titulo")
    @Mapping(target = "sessaoData", source = "participacao.sessao.dataPlanejada")
    @Mapping(target = "notaFinal", source = "participacao.notaSessaoFinal")
    @Mapping(target = "notaTutor", source = "participacao.notaTutorSessao")
    @Mapping(target = "notaPares", source = "participacao.notaAvaliacaoPares")
    @Mapping(target = "notaAuto", source = "participacao.notaAutoavaliacao")
    @Mapping(target = "pesoNotaTutor", source = "participacao.sessao.pesoNotaTutor")
    @Mapping(target = "pesoNotaAutoavaliacao", source = "participacao.sessao.pesoAutoavaliacao")
    @Mapping(target = "pesoNotaAvaliacaoPares", source = "participacao.sessao.pesoAvaliacaoPares")
    @Mapping(target = "notaTutorComPapel", source = "notaTutorComPapel")
    @Mapping(target = "excluirAutoavaliacao", source = "participacao.excluirAutoavaliacao")
    @Mapping(target = "excluirAvaliacaoPares", source = "participacao.excluirAvaliacaoPares")
    ItemNotaResponseDTO toResponse(ParticipacaoSessao participacao, BigDecimal notaTutorComPapel);
}
