package com.Wonderwall.tutoria.mapper;

import com.Wonderwall.tutoria.dto.request.usuario.AlunoRequestDTO;
import com.Wonderwall.tutoria.dto.request.usuario.TutorCadastroDTO;
import com.Wonderwall.tutoria.dto.response.usuario.TutorResponseDTO;
import com.Wonderwall.tutoria.dto.response.usuario.UsuarioResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.service.FotoService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

// Instancia direto a classe que o MapStruct gera (UsuarioMapperImpl). Fica em resources/generated-sources.
// Nos testes de service o mapper é mock, então é AQUI que a lógica de mapeamento realmente roda.
@org.junit.jupiter.api.extension.ExtendWith(org.mockito.junit.jupiter.MockitoExtension.class)
class UsuarioMapperTest {

    private final UsuarioMapper mapper = new UsuarioMapperImpl();
    @org.mockito.Mock
    private FotoService fotoService;

    @Test
    void deveTratarEntradasECamposNulosEmTodosOsMapeamentos() {
        assertNull(mapper.toEntity((AlunoRequestDTO) null));
        assertNull(mapper.toEntity((TutorCadastroDTO) null));
        assertNull(mapper.toEntity((com.Wonderwall.tutoria.dto.request.usuario.AtualizacaoUsuarioDTO) null));
        assertNull(mapper.toResponse(null));
        assertNull(mapper.toResponse(null, fotoService));
        assertNull(mapper.toResponseUser(null, fotoService));
        var usuario = mapper.toEntity(new com.Wonderwall.tutoria.dto.request.usuario.AtualizacaoUsuarioDTO(
                null, null, null, null, null));
        var resposta = mapper.toResponseUser(usuario, fotoService);
        assertNull(resposta.nome());
        assertNull(resposta.email());
        assertNull(resposta.matricula());
        assertNull(resposta.fotoPerfilUrl());
        verifyNoInteractions(fotoService);
    }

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
    ///////////////// toResponse(Usuario, FotoService) -> AlunoResponseDTO /////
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
    //////////////// toEntity(TutorCadastroDTO) ////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveCopiarDadosBasicosDoTutorDtoParaEntidade() {
        var dto = new TutorCadastroDTO(
                "24111999",
                "Davi",
                "davi@email.com"
        );

        Usuario usuario = mapper.toEntity(dto);

        assertEquals("Davi", usuario.getNome());
        assertEquals("davi@email.com", usuario.getEmail());
        assertEquals("24111999", usuario.getMatricula());
    }

    // A senha temporária, tipo, ID e demais atributos de controle
    // são responsabilidade do TutorService, não do mapper.
    @Test
    void naoDevePreencherIdTipoNemSenhaHashAPartirDoTutorDto() {
        var dto = new TutorCadastroDTO(
                "24111999",
                "Davi",
                "davi@email.com"
        );

        Usuario usuario = mapper.toEntity(dto);

        assertNull(usuario.getId());
        assertNull(usuario.getTipo());
        assertNull(usuario.getSenhaHash());
    }

    ////////////////////////////////////////////////////////////////////////////
    ////////////////////// toResponse(Usuario) -> TutorResponseDTO /////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveConverterUsuarioParaTutorResponse() {
        UUID id = UUID.randomUUID();

        Usuario usuario = usuarioComFoto("tutores/tutor-foto.png");
        usuario.setId(id);
        usuario.setTipo(Role.TUTOR);

        TutorResponseDTO response = mapper.toResponse(usuario);

        assertEquals(id, response.id());
        assertEquals("Davi", response.nome());
        assertEquals("24111999", response.matricula());
        assertEquals("davi@email.com", response.email());
        assertTrue(response.ativo());
    }

    @Test
    void naoDeveGerarUrlAssinadaAoConverterTutorResponse() {
        Usuario usuario = usuarioComFoto("tutores/tutor-foto.png");

        TutorResponseDTO response = mapper.toResponse(usuario);

        assertNotNull(response);
        verifyNoInteractions(fotoService);
    }

    ////////////////////////////////////////////////////////////////////////////
    ////////////////////// toResponseUser(Usuario, FotoService) ////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveConverterUsuarioParaUsuarioResponseComUrlAssinada() {
        UUID id = UUID.randomUUID();

        when(fotoService.gerarUrlAssinada("alunos/abc-foto.png", 3600))
                .thenReturn("https://url-assinada");

        Usuario usuario = usuarioComFoto("alunos/abc-foto.png");
        usuario.setId(id);

        UsuarioResponseDTO response =
                mapper.toResponseUser(usuario, fotoService);

        assertEquals(id, response.id());
        assertEquals("Davi", response.nome());
        assertEquals("davi@email.com", response.email());
        assertEquals("24111999", response.matricula());
        assertEquals("https://url-assinada", response.fotoPerfilUrl());
        assertTrue(response.ativo());

        verify(fotoService)
                .gerarUrlAssinada("alunos/abc-foto.png", 3600);
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void deveRetornarFotoNulaSemChamarFotoServiceNoUsuarioResponse(String chave) {
        Usuario usuario = usuarioComFoto(chave);

        UsuarioResponseDTO response =
                mapper.toResponseUser(usuario, fotoService);

        assertNull(response.fotoPerfilUrl());
        verifyNoInteractions(fotoService);
    }

    @Test
    void deveCopiarDadosBasicosParaUsuarioResponse() {
        UUID id = UUID.randomUUID();

        Usuario usuario = usuarioComFoto(null);
        usuario.setId(id);
        usuario.setAtivo(false);

        UsuarioResponseDTO response =
                mapper.toResponseUser(usuario, fotoService);

        assertEquals(id, response.id());
        assertEquals("Davi", response.nome());
        assertEquals("davi@email.com", response.email());
        assertEquals("24111999", response.matricula());
        assertNull(response.fotoPerfilUrl());
        assertFalse(response.ativo());

        verifyNoInteractions(fotoService);
    }

}
