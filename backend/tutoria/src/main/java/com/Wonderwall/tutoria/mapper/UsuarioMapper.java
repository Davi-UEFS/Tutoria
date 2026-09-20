package com.Wonderwall.tutoria.mapper;


import com.Wonderwall.tutoria.dto.request.AlunoRequestDTO;
import com.Wonderwall.tutoria.dto.response.AlunoResponseDTO;
import com.Wonderwall.tutoria.entity.Usuario;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring")
public interface UsuarioMapper {

    // Faz o MAP ignorar a senha e outros atributos
    @Mapping(target = "senhaHash", ignore = true)
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "tipo", ignore = true)
    @Mapping(target = "criadoEm", ignore = true)
    @Mapping(target = "fotoPerfilUrl", ignore = true)
    Usuario toEntity(AlunoRequestDTO dto);

    AlunoResponseDTO toResponse(Usuario usuario);
}