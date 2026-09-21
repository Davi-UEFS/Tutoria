package com.Wonderwall.tutoria.mapper;

import com.Wonderwall.tutoria.dto.request.AlunoRequestDTO;
import com.Wonderwall.tutoria.dto.request.TutorRequestDTO;
import com.Wonderwall.tutoria.dto.response.TutorResponseDTO;
import com.Wonderwall.tutoria.entity.Usuario;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring")
public interface TutorMapper {

    @Mapping(target = "senhaHash", ignore = true)
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "tipo", ignore = true)
    @Mapping(target = "criadoEm", ignore = true)
    Usuario toEntity(TutorRequestDTO dto);

    TutorResponseDTO toResponse(Usuario usuario);
}
