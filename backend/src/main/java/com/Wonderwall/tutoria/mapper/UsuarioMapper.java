package com.Wonderwall.tutoria.mapper;


import com.Wonderwall.tutoria.dto.request.usuario.AlunoRequestDTO;
import com.Wonderwall.tutoria.dto.request.usuario.TutorCadastroDTO;
import com.Wonderwall.tutoria.dto.request.usuario.AtualizacaoUsuarioDTO;
import com.Wonderwall.tutoria.dto.response.usuario.AlunoResponseDTO;
import com.Wonderwall.tutoria.dto.response.usuario.TutorResponseDTO;
import com.Wonderwall.tutoria.dto.response.usuario.UsuarioResponseDTO;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.service.FotoService;
import org.mapstruct.Context;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Named;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring")
public interface UsuarioMapper {

    // Faz o MAP ignorar a senha e outros atributos para o ALUNO
    @Mapping(target = "senhaHash", ignore = true)
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "tipo", ignore = true)
    @Mapping(target = "criadoEm", ignore = true)
    Usuario toEntity(AlunoRequestDTO dto);

    @Mapping(target = "senhaHash", ignore = true)
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "tipo", ignore = true)
    @Mapping(target = "criadoEm", ignore = true)
    Usuario toEntity(TutorCadastroDTO dto);

    @Mapping(target = "senhaHash", ignore = true)
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "tipo", ignore = true)
    @Mapping(target = "criadoEm", ignore = true)
    Usuario toEntity(AtualizacaoUsuarioDTO dto);


    // Mapeia o atributo fotoPerfilUrl para fotoUrl gerando a URL assinada temporária
    @Mapping(target = "fotoPerfilUrl", source = "fotoPerfilUrl", qualifiedByName = "paraUrlAssinada")
    AlunoResponseDTO toResponse(Usuario usuario, @Context FotoService fotoService);

    TutorResponseDTO toResponse(Usuario usuario);

    @Mapping(target = "fotoPerfilUrl", source = "fotoPerfilUrl", qualifiedByName = "paraUrlAssinada")
    UsuarioResponseDTO toResponseUser(Usuario usuario, @Context FotoService fotoService);

    @Named("paraUrlAssinada")
    default String paraUrlAssinada(String chaveArquivo, @Context FotoService fotoService) {
        if (chaveArquivo == null || chaveArquivo.isBlank()) {
            return null;
        }
        // Validade de 1 hora (3600 segundos) para a URL pré-assinada do R2
        return fotoService.gerarUrlAssinada(chaveArquivo, 3600);
    }
}