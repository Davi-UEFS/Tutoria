package com.Wonderwall.tutoria.mapper;

import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.response.ProblemaResponseDTO;
import com.Wonderwall.tutoria.entity.Problema;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@Mapper(componentModel = "spring")
public interface ProblemaMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "turma", ignore = true)
    Problema toEntity(ProblemaRequestDTO dto);

    ProblemaResponseDTO toResponseDTO(Problema entity);

    List<ProblemaResponseDTO> toResponseDTOList(List<ProblemaResponseDTO> entities);

}
