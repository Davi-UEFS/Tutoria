package com.Wonderwall.tutoria.mapper;

import com.Wonderwall.tutoria.dto.request.AlunoRequestDTO;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.service.FotoService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

// Instancia direto a classe que o MapStruct gera (UsuarioMapperImpl). Fica em resources/generated-sources.
// Nos testes de service o mapper é mock, então é AQUI que a lógica de mapeamento realmente roda.
class UsuarioMapperTest {

    private final UsuarioMapper mapper = new UsuarioMapperImpl();
    private final FotoService fotoService = mock(FotoService.class);

    private Usuario usuarioComFoto(String chaveFoto) {
        Usuario usuario = new Usuario();
        usuario.setNome("Davi");
        usuario.setEmail("davi@email.com");
        usuario.setMatricula("24111999");
        usuario.setFotoPerfilUrl(chaveFoto);
        usuario.setAtivo(true);
        return usuario;
    }

    ////////////////////////////////////////////////////////////////////////////
    ////////////////// toEntity(AlunoRequestDTO) ///////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveCopiarDadosBasicosDoDtoParaEntidade() {
        var dto = new AlunoRequestDTO("Davi", "davi@email.com", "senha123", "24111999");

        Usuario usuario = mapper.toEntity(dto);

        assertEquals("Davi", usuario.getNome());
        assertEquals("davi@email.com", usuario.getEmail());
        assertEquals("24111999", usuario.getMatricula());
    }

    // Esses campos são responsabilidade do service, nunca do DTO enviado pelo cliente
    @Test
    void naoDevePreencherIdTipoNemSenhaHashAPartirDoDto() {
        var dto = new AlunoRequestDTO("Davi", "davi@email.com", "senha123", "24111999");

        Usuario usuario = mapper.toEntity(dto);

        assertNull(usuario.getId());
        assertNull(usuario.getTipo());
        assertNull(usuario.getSenhaHash());
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////// toResponse(Usuario, FotoService) /////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    // No banco fica só a chave do arquivo; na resposta vai a URL assinada (validade de 1h)
    @Test
    void deveConverterChaveDaFotoEmUrlAssinadaNoResponseDeAluno() {
        when(fotoService.gerarUrlAssinada("alunos/abc-foto.png", 3600)).thenReturn("https://url-assinada");

        var response = mapper.toResponse(usuarioComFoto("alunos/abc-foto.png"), fotoService);

        assertEquals("https://url-assinada", response.fotoPerfilUrl());
        verify(fotoService).gerarUrlAssinada("alunos/abc-foto.png", 3600);
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void deveRetornarFotoNulaSemChamarFotoServiceNoResponseDeAluno(String chave) {
        var response = mapper.toResponse(usuarioComFoto(chave), fotoService);

        assertNull(response.fotoPerfilUrl());
        verifyNoInteractions(fotoService);
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////// toResponseUser(Usuario, FotoService) /////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveConverterChaveDaFotoEmUrlAssinadaNoResponseDeUsuario() {
        when(fotoService.gerarUrlAssinada("alunos/abc-foto.png", 3600)).thenReturn("https://url-assinada");

        var response = mapper.toResponseUser(usuarioComFoto("alunos/abc-foto.png"), fotoService);

        assertEquals("https://url-assinada", response.fotoPerfilUrl());
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void deveRetornarFotoNulaSemChamarFotoServiceNoResponseDeUsuario(String chave) {
        var response = mapper.toResponseUser(usuarioComFoto(chave), fotoService);

        assertNull(response.fotoPerfilUrl());
        verifyNoInteractions(fotoService);
    }
}