package com.Wonderwall.tutoria.mapper;

import com.Wonderwall.tutoria.dto.request.sessao.SessaoAtualizarDTO;
import com.Wonderwall.tutoria.dto.request.sessao.SessaoRequestDTO;
import com.Wonderwall.tutoria.dto.response.sessao.SessaoResponseDTO;
import com.Wonderwall.tutoria.entity.Sessao;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring")
public interface SessaoMapper {

    @Mapping(target = "problema", ignore = true)
    @Mapping(target = "status", ignore = true)
    @Mapping(target = "bonusPapelMaximo", ignore = true)
    @Mapping(target = "autoavaliacaoAberta", ignore = true)
    @Mapping(target = "avaliacaoParesAberta", ignore = true)
    @Mapping(source = "autoavaliacao",target = "habilitaAutoavaliacao")
    @Mapping(source = "avaliacaoPares",target = "habilitaAvaliacaoPares")
    Sessao toEntity(SessaoRequestDTO dto);

    @Mapping(source = "problema.id", target = "problemaId")
    @Mapping(source = "problema.turma.nome", target = "nomeTurma")
    @Mapping(target = "autoavaliacao",source = "habilitaAutoavaliacao")
    @Mapping(target = "avaliacaoPares",source = "habilitaAvaliacaoPares")
    SessaoResponseDTO toResponse(Sessao sessao);

    @Mapping(target = "problema", ignore = true)
    @Mapping(target = "status", ignore = true)
    @Mapping(target = "bonusPapelMaximo", ignore = true)
    @Mapping(target = "autoavaliacaoAberta", ignore = true)
    @Mapping(target = "avaliacaoParesAberta", ignore = true)
    @Mapping(source = "autoavaliacao",target = "habilitaAutoavaliacao")
    @Mapping(source = "avaliacaoPares",target = "habilitaAvaliacaoPares")
    Sessao toEntity(SessaoAtualizarDTO dto);
}
