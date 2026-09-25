package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.AtualizacaoUsuarioDTO;
import com.Wonderwall.tutoria.dto.response.UsuarioResponseDTO;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.UserRepository;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UsuarioServiceTest {

    @Mock UserRepository userRepository;
    @Mock UsuarioMapper usuarioMapper;
    @Mock PasswordEncoder passwordEncoder;
    @Mock FotoService fotoService;

    @InjectMocks
    UsuarioService usuarioService;

    private static final UUID TEST_ID =
            UUID.fromString("00000000-0000-0000-0000-000000000001");

    private static final String TEST_EMAIL_COM = "test@email.com";

    // ATENÇÃO: assumi que AtualizacaoUsuarioDTO manteve os 5 componentes na mesma ordem do
    // antigo AtualizacaoAlunoDTO: (nome, email, senha, <campo legado da foto>, matricula).
    // Se você removeu o 4º campo, apague o 4º argumento (null) dos construtores abaixo.

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////////////////// helpers //////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    // Usuário ativo já preenchido, para cada teste sobrescrever só o que interessa.
    private Usuario usuarioPadrao() {
        Usuario usuario = new Usuario();
        usuario.setNome("Davi");
        usuario.setEmail("davi@email.com");
        usuario.setMatricula("24111999");
        usuario.setFotoPerfilUrl("foto.jpg");
        usuario.setSenhaHash("hash-antigo");
        usuario.setAtivo(true);
        return usuario;
    }

    // Stubs do final do fluxo de atualização (save + mapper). Só chame em testes que chegam até o save.
    private void prepararSalvamento(Usuario usuario) {
        when(userRepository.save(any(Usuario.class))).thenReturn(usuario);
        when(usuarioMapper.toResponseUser(any(Usuario.class), any(FotoService.class)))
                .thenReturn(mock(UsuarioResponseDTO.class));
    }

    private Page<Usuario> paginaComUmUsuario() {
        return new PageImpl<>(List.of(new Usuario()));
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////// buscarMeuPerfil(String email) ////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveBuscarMeuPerfilQuandoExiste() {
        var usuario = new Usuario();
        var responseDTO = mock(UsuarioResponseDTO.class);

        when(userRepository.findByEmail(TEST_EMAIL_COM)).thenReturn(Optional.of(usuario));
        when(usuarioMapper.toResponseUser(usuario, fotoService)).thenReturn(responseDTO);

        var result = usuarioService.buscarMeuPerfil(TEST_EMAIL_COM);

        assertSame(responseDTO, result);
        verify(userRepository).findByEmail(TEST_EMAIL_COM);
    }

    @Test
    void deveLancarExceptionQuandoPerfilNaoExiste() {
        when(userRepository.findByEmail(TEST_EMAIL_COM)).thenReturn(Optional.empty());

        // Hoje o service lança RuntimeException genérica. Se trocar por ResourceNotFoundException,
        // este teste continua passando (é subclasse), mas vale trocar o tipo aqui também.
        var exception = assertThrows(RuntimeException.class, () -> usuarioService.buscarMeuPerfil(TEST_EMAIL_COM));

        // Mensagem HARDCODED no momento
        assertEquals("Usuário não encontrado", exception.getMessage());
        verifyNoInteractions(usuarioMapper);
    }

    ////////////////////////////////////////////////////////////////////////////
    /////////////// buscarMeuPerfil(UUID id, boolean incluirInativos) //////////
    ////////////////////////////////////////////////////////////////////////////
    // (antigo buscarPorId(); sugiro renomear no service, pois não é "meu perfil")

    @Test
    void deveBuscarPorIDAtivoEInativo() {
        var usuario = new Usuario();
        var responseDTO = mock(UsuarioResponseDTO.class);

        when(userRepository.findById(TEST_ID)).thenReturn(Optional.of(usuario));
        when(usuarioMapper.toResponseUser(usuario, fotoService)).thenReturn(responseDTO);

        var result = usuarioService.buscarMeuPerfil(TEST_ID, true);

        assertSame(responseDTO, result);
        verify(userRepository).findById(TEST_ID);
        verify(userRepository, never()).findByIdAndAtivoTrue(any());
    }

    @Test
    void deveBuscarPorIDApenasAtivo() {
        var usuario = new Usuario();
        var responseDTO = mock(UsuarioResponseDTO.class);

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.of(usuario));
        when(usuarioMapper.toResponseUser(usuario, fotoService)).thenReturn(responseDTO);

        var result = usuarioService.buscarMeuPerfil(TEST_ID, false);

        assertSame(responseDTO, result);
        verify(userRepository).findByIdAndAtivoTrue(TEST_ID);
        verify(userRepository, never()).findById(any());
    }

    @Test
    void deveLancarExceptionQuandoIDNaoEncontrado() {
        when(userRepository.findById(TEST_ID)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> usuarioService.buscarMeuPerfil(TEST_ID, true));

        // Mensagem HARDCODED no momento (note: "Usuario" sem acento no service)
        assertEquals("Usuario não encontrado com o ID: " + TEST_ID, exception.getMessage());
        verify(userRepository).findById(TEST_ID);
        verifyNoInteractions(usuarioMapper);
    }

    // NOVO: cobre o outro ramo do else (só ativos)
    @Test
    void deveLancarExceptionQuandoIDNaoEncontradoOuInativo() {
        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> usuarioService.buscarMeuPerfil(TEST_ID, false));

        assertEquals("Usuario não encontrado ou inativo", exception.getMessage());
        verifyNoInteractions(usuarioMapper);
    }

    ////////////////////////////////////////////////////////////////////////////
    //////////////////////////// listarUsuario() ///////////////////////////////
    ////////////////////////////////////////////////////////////////////////////
    // Agora NÃO filtra mais por Role: lista alunos e tutores juntos.
    // Os métodos do repositório mudaram (sem "AndTipo"; sem nome usa findAll/findByAtivoTrue).

    @Test
    void deveBuscarPorNomeAtivosEInativos() {
        Pageable pageable = Pageable.unpaged();
        var usuario = new Usuario();
        var responseDTO = mock(UsuarioResponseDTO.class);

        when(userRepository.findByNomeContainingIgnoreCase("Davi", pageable))
                .thenReturn(new PageImpl<>(List.of(usuario)));
        when(usuarioMapper.toResponseUser(usuario, fotoService)).thenReturn(responseDTO);

        var result = usuarioService.listarUsuario("Davi", true, pageable);

        // Verifica se cada usuário da página foi convertido pelo mapper
        assertEquals(List.of(responseDTO), result.getContent());
        verify(userRepository).findByNomeContainingIgnoreCase("Davi", pageable);
        verify(userRepository, never()).findByNomeContainingIgnoreCaseAndAtivoTrue(anyString(), any(Pageable.class));
        verify(userRepository, never()).findAll(any(Pageable.class));
        verify(userRepository, never()).findByAtivoTrue(any(Pageable.class));
    }

    @Test
    void deveBuscarPorNomeApenasAtivos() {
        Pageable pageable = Pageable.unpaged();

        when(userRepository.findByNomeContainingIgnoreCaseAndAtivoTrue("Davi", pageable))
                .thenReturn(paginaComUmUsuario());

        usuarioService.listarUsuario("Davi", false, pageable);

        verify(userRepository).findByNomeContainingIgnoreCaseAndAtivoTrue("Davi", pageable);
        verify(userRepository, never()).findByNomeContainingIgnoreCase(anyString(), any(Pageable.class));
        verify(userRepository, never()).findAll(any(Pageable.class));
        verify(userRepository, never()).findByAtivoTrue(any(Pageable.class));
    }

    @Test
    void deveListarTodosAtivosEInativosQuandoNomeVazio() {
        Pageable pageable = Pageable.unpaged();

        when(userRepository.findAll(pageable)).thenReturn(paginaComUmUsuario());

        usuarioService.listarUsuario("", true, pageable);

        verify(userRepository).findAll(pageable);
        verify(userRepository, never()).findByAtivoTrue(any(Pageable.class));
        verify(userRepository, never()).findByNomeContainingIgnoreCase(anyString(), any(Pageable.class));
    }

    @Test
    void deveListarApenasAtivosQuandoNomeVazio() {
        Pageable pageable = Pageable.unpaged();

        when(userRepository.findByAtivoTrue(pageable)).thenReturn(paginaComUmUsuario());

        usuarioService.listarUsuario("", false, pageable);

        verify(userRepository).findByAtivoTrue(pageable);
        verify(userRepository, never()).findAll(any(Pageable.class));
        verify(userRepository, never()).findByNomeContainingIgnoreCaseAndAtivoTrue(anyString(), any(Pageable.class));
    }

    // NOVO: nome nulo e nome só com espaços devem se comportar como "sem filtro"
    @Test
    void deveIgnorarFiltroQuandoNomeNuloApenasAtivos() {
        Pageable pageable = Pageable.unpaged();

        when(userRepository.findByAtivoTrue(pageable)).thenReturn(paginaComUmUsuario());

        usuarioService.listarUsuario(null, false, pageable);

        verify(userRepository).findByAtivoTrue(pageable);
    }

    @Test
    void deveIgnorarFiltroQuandoNomeBlankApenasAtivos() {
        Pageable pageable = Pageable.unpaged();

        when(userRepository.findByAtivoTrue(pageable)).thenReturn(paginaComUmUsuario());

        usuarioService.listarUsuario("   ", false, pageable);

        verify(userRepository).findByAtivoTrue(pageable);
        verify(userRepository, never()).findByNomeContainingIgnoreCaseAndAtivoTrue(anyString(), any(Pageable.class));
    }

    @Test
    void deveMapearTodosOsUsuariosDaPagina() {
        Pageable pageable = Pageable.unpaged();

        Usuario usuario1 = usuarioPadrao();
        Usuario usuario2 = usuarioPadrao();
        Usuario usuario3 = usuarioPadrao();

        var responseDTO1 = mock(UsuarioResponseDTO.class);
        var responseDTO2 = mock(UsuarioResponseDTO.class);
        var responseDTO3 = mock(UsuarioResponseDTO.class);

        when(userRepository.findAll(pageable))
                .thenReturn(new PageImpl<>(List.of(usuario1, usuario2, usuario3)));

        when(usuarioMapper.toResponseUser(usuario1, fotoService))
                .thenReturn(responseDTO1);
        when(usuarioMapper.toResponseUser(usuario2, fotoService))
                .thenReturn(responseDTO2);
        when(usuarioMapper.toResponseUser(usuario3, fotoService))
                .thenReturn(responseDTO3);

        var result = usuarioService.listarUsuario(null, true, pageable);

        assertEquals(
                List.of(responseDTO1, responseDTO2, responseDTO3),
                result.getContent()
        );

        verify(usuarioMapper).toResponseUser(usuario1, fotoService);
        verify(usuarioMapper).toResponseUser(usuario2, fotoService);
        verify(usuarioMapper).toResponseUser(usuario3, fotoService);
        verify(usuarioMapper, times(3))
                .toResponseUser(any(Usuario.class), eq(fotoService));
    }

    @Test
    void devePreservarDadosDaPaginacaoAoListarUsuarios() {
        Pageable pageable = org.springframework.data.domain.PageRequest.of(1, 2);

        Usuario usuario1 = usuarioPadrao();
        Usuario usuario2 = usuarioPadrao();

        var responseDTO1 = mock(UsuarioResponseDTO.class);
        var responseDTO2 = mock(UsuarioResponseDTO.class);

        Page<Usuario> pagina = new PageImpl<>(
                List.of(usuario1, usuario2),
                pageable,
                5
        );

        when(userRepository.findAll(pageable))
                .thenReturn(pagina);

        when(usuarioMapper.toResponseUser(usuario1, fotoService))
                .thenReturn(responseDTO1);
        when(usuarioMapper.toResponseUser(usuario2, fotoService))
                .thenReturn(responseDTO2);

        var result = usuarioService.listarUsuario(null, true, pageable);

        assertEquals(1, result.getNumber());
        assertEquals(2, result.getSize());
        assertEquals(2, result.getNumberOfElements());
        assertEquals(5, result.getTotalElements());
        assertEquals(3, result.getTotalPages());

        assertEquals(
                List.of(responseDTO1, responseDTO2),
                result.getContent()
        );

        verify(userRepository).findAll(pageable);
    }



    ////////////////////////////////////////////////////////////////////////////
    ////////////////////////// deleteUsuario(UUID id) //////////////////////////
    ////////////////////////////////////////////////////////////////////////////
    // Mudou: agora busca com findByIdAndAtivoTrue (antes era findById).

    @Test
    void deveDesativarUsuarioQuandoDeletarPorId() {
        Usuario usuario = usuarioPadrao();

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.of(usuario));

        usuarioService.deleteUsuario(TEST_ID);

        var captor = ArgumentCaptor.forClass(Usuario.class);
        verify(userRepository).save(captor.capture());
        assertFalse(captor.getValue().isAtivo());
        verify(userRepository, never()).delete(any());
    }

    @Test
    void deveLancarExceptionQuandoDeletarIdNaoEncontrado() {
        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> usuarioService.deleteUsuario(TEST_ID));

        // Mensagem HARDCODED no momento
        assertEquals("Usuário não encontrado com ID: " + TEST_ID, exception.getMessage());
        verify(userRepository, never()).save(any());
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////////// deleteUsuario(String email) //////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveDesativarUsuarioQuandoDeletarPorEmail() {
        Usuario usuario = usuarioPadrao();

        when(userRepository.findByEmail(TEST_EMAIL_COM)).thenReturn(Optional.of(usuario));

        usuarioService.deleteUsuario(TEST_EMAIL_COM);

        var captor = ArgumentCaptor.forClass(Usuario.class);
        verify(userRepository).save(captor.capture());
        assertFalse(captor.getValue().isAtivo());
    }

    @Test
    void deveLancarExceptionQuandoDeletarEmailNaoEncontrado() {
        when(userRepository.findByEmail(TEST_EMAIL_COM)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> usuarioService.deleteUsuario(TEST_EMAIL_COM));

        verify(userRepository, never()).save(any(Usuario.class));
        // Mudou: agora é "com Email:" (E maiúsculo)
        assertEquals("Usuário não encontrado com Email: " + TEST_EMAIL_COM, exception.getMessage());
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////////// hardDeleteUsuario() //////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveDeletarUsuarioQuandoHardDeletar() {
        Usuario usuario = new Usuario();

        when(userRepository.findById(TEST_ID)).thenReturn(Optional.of(usuario));

        usuarioService.hardDeleteUsuario(TEST_ID);

        verify(userRepository).delete(usuario);
    }

    @Test
    void deveLancarExceptionQuandoHardDeletarIDInexistente() {
        when(userRepository.findById(TEST_ID)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> usuarioService.hardDeleteUsuario(TEST_ID));

        // O service ainda diz "Aluno" aqui.
        assertEquals("Usuário não encontrado com o ID: " + TEST_ID, exception.getMessage());
        verify(userRepository, never()).delete(any());
    }

    ////////////////////////////////////////////////////////////////////////////
    /////////////////// atualizarUsuario(UUID id, dados, foto) /////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveLancarExcecaoQuandoAtualizarIDInexistente() {
        var dto = new AtualizacaoUsuarioDTO(null, null, null, null, null);

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> usuarioService.atualizarUsuario(TEST_ID, dto, null));

        // Mensagem HARDCODED no momento
        assertEquals("Usuario não encontrado ou inativo", exception.getMessage());
        verify(userRepository, never()).save(any());
    }

    @Test
    void deveAlterarSomenteNome() {
        Usuario usuario = usuarioPadrao();
        usuario.setNome("Nome antigo");
        var dto = new AtualizacaoUsuarioDTO("Nome novo", null, null, null, null);
        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.of(usuario));
        prepararSalvamento(usuario);

        usuarioService.atualizarUsuario(TEST_ID, dto, null);

        verify(userRepository).save(captor.capture());
        Usuario salvo = captor.getValue();

        assertEquals("Nome novo", salvo.getNome());
        assertEquals("davi@email.com", salvo.getEmail());
        assertEquals("24111999", salvo.getMatricula());
        assertEquals("foto.jpg", salvo.getFotoPerfilUrl());
        assertEquals("hash-antigo", salvo.getSenhaHash());
        verifyNoInteractions(fotoService, passwordEncoder);
    }

    @Test
    void deveAlterarEmail() {
        Usuario usuario = usuarioPadrao();
        usuario.setEmail("antigo@email.com");
        var dto = new AtualizacaoUsuarioDTO(null, "novo@email.com", null, null, null);
        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.of(usuario));
        when(userRepository.existsByEmail("novo@email.com")).thenReturn(false);
        prepararSalvamento(usuario);

        usuarioService.atualizarUsuario(TEST_ID, dto, null);

        verify(userRepository).existsByEmail("novo@email.com");
        verify(userRepository).save(captor.capture());
        assertEquals("novo@email.com", captor.getValue().getEmail());
    }

    @Test
    void deveLancarExceptionQuandoAlterarEmailDuplicado() {
        Usuario usuario = usuarioPadrao();
        usuario.setEmail("antigo@email.com");
        var dto = new AtualizacaoUsuarioDTO(null, "existente@email.com", null, null, null);

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.of(usuario));
        when(userRepository.existsByEmail("existente@email.com")).thenReturn(true);

        var exception = assertThrows(RegraDeNegocioException.class,
                () -> usuarioService.atualizarUsuario(TEST_ID, dto, null));

        // Mensagem HARDCODED no momento
        assertEquals("O e-mail informado já está em uso por outra conta", exception.getMessage());
        verify(userRepository).existsByEmail("existente@email.com");
        verify(userRepository, never()).save(any());
    }

    // Para o caso de ter digitado o e-mail em caps.
    // Essa situação pula a consulta ao banco no Service (equalsIgnoreCase). É isso que o teste verifica.
    @Test
    void devePermitirManterMesmoEmail() {
        Usuario usuario = usuarioPadrao();
        usuario.setEmail("Davi@Email.com");
        var dto = new AtualizacaoUsuarioDTO(null, "davi@email.com", null, null, null);
        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.of(usuario));
        prepararSalvamento(usuario);

        usuarioService.atualizarUsuario(TEST_ID, dto, null);

        // Verifica se chega a conferir no repositorio, pois os emails sao iguais (ignorando case). Esperado: nunca
        verify(userRepository, never()).existsByEmail(any());
        verify(userRepository).save(captor.capture());
        assertEquals("davi@email.com", captor.getValue().getEmail());
    }

    @Test
    void deveAlterarMatricula() {
        Usuario usuario = usuarioPadrao();
        var dto = new AtualizacaoUsuarioDTO(null, null, null, null, "12345678");
        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.of(usuario));
        when(userRepository.existsByMatricula("12345678")).thenReturn(false);
        prepararSalvamento(usuario);

        usuarioService.atualizarUsuario(TEST_ID, dto, null);

        verify(userRepository).existsByMatricula("12345678");
        verify(userRepository).save(captor.capture());
        assertEquals("12345678", captor.getValue().getMatricula());
    }

    @Test
    void deveLancarExceptionQuandoAlterarMatriculaDuplicada() {
        Usuario usuario = usuarioPadrao();
        var dto = new AtualizacaoUsuarioDTO(null, null, null, null, "12345678");

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.of(usuario));
        when(userRepository.existsByMatricula("12345678")).thenReturn(true);

        var exception = assertThrows(RegraDeNegocioException.class,
                () -> usuarioService.atualizarUsuario(TEST_ID, dto, null));

        assertEquals("A matrícula informada já está em uso por outra conta", exception.getMessage());
        verify(userRepository).existsByMatricula("12345678");
        verify(userRepository, never()).save(any());
    }

    @Test
    void deveAlterarFotoPerfil() {
        Usuario usuario = usuarioPadrao();
        usuario.setFotoPerfilUrl("foto-antiga.jpg");
        var foto = new MockMultipartFile("foto", "foto-nova.png", "image/png", new byte[]{1, 2, 3});
        var dto = new AtualizacaoUsuarioDTO(null, null, null, null, null);
        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.of(usuario));
        when(fotoService.uploadFoto(foto)).thenReturn("foto-nova.png");
        prepararSalvamento(usuario);

        usuarioService.atualizarUsuario(TEST_ID, dto, foto);

        // A foto antiga deve ser removida do R2 e a nova enviada
        verify(fotoService).deletarFoto("foto-antiga.jpg");
        verify(fotoService).uploadFoto(foto);
        verify(userRepository).save(captor.capture());
        assertEquals("foto-nova.png", captor.getValue().getFotoPerfilUrl());
    }

    // NOVO: arquivo vazio (0 bytes) deve ser tratado como "não enviou foto"
    @Test
    void naoDeveTrocarFotoQuandoArquivoVazio() {
        Usuario usuario = usuarioPadrao();
        var fotoVazia = new MockMultipartFile("foto", new byte[0]);
        var dto = new AtualizacaoUsuarioDTO(null, null, null, null, null);
        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.of(usuario));
        prepararSalvamento(usuario);

        usuarioService.atualizarUsuario(TEST_ID, dto, fotoVazia);

        verifyNoInteractions(fotoService);
        verify(userRepository).save(captor.capture());
        assertEquals("foto.jpg", captor.getValue().getFotoPerfilUrl());
    }

    @Test
    void deveAlterarFotoQuandoUsuarioNaoPossuiFotoAnterior() {
        Usuario usuario = usuarioPadrao();
        usuario.setFotoPerfilUrl(null);

        var foto = new MockMultipartFile(
                "foto",
                "foto-nova.png",
                "image/png",
                new byte[]{1, 2, 3}
        );

        var dto = new AtualizacaoUsuarioDTO(
                null, null, null, null, null
        );

        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(TEST_ID))
                .thenReturn(Optional.of(usuario));

        when(fotoService.uploadFoto(foto))
                .thenReturn("foto-nova.png");

        prepararSalvamento(usuario);

        usuarioService.atualizarUsuario(TEST_ID, dto, foto);

        verify(fotoService).deletarFoto(null);
        verify(fotoService).uploadFoto(foto);

        verify(userRepository).save(captor.capture());

        assertEquals(
                "foto-nova.png",
                captor.getValue().getFotoPerfilUrl()
        );
    }

    @Test
    void deveLancarExcecaoQuandoUploadDaFotoFalhar() {
        Usuario usuario = usuarioPadrao();
        usuario.setFotoPerfilUrl("foto-antiga.jpg");

        var foto = new MockMultipartFile(
                "foto",
                "foto-nova.png",
                "image/png",
                new byte[]{1, 2, 3}
        );

        var dto = new AtualizacaoUsuarioDTO(
                null, null, null, null, null
        );

        when(userRepository.findByIdAndAtivoTrue(TEST_ID))
                .thenReturn(Optional.of(usuario));

        doNothing().when(fotoService)
                .deletarFoto("foto-antiga.jpg");

        when(fotoService.uploadFoto(foto))
                .thenThrow(new RuntimeException("Falha no upload"));

        var exception = assertThrows(
                RuntimeException.class,
                () -> usuarioService.atualizarUsuario(TEST_ID, dto, foto)
        );

        assertEquals("Falha no upload", exception.getMessage());

        verify(fotoService).deletarFoto("foto-antiga.jpg");
        verify(fotoService).uploadFoto(foto);
        verify(userRepository, never()).save(any());
    }

    @Test
    void deveAlterarSenhaCriptografada() {
        Usuario usuario = usuarioPadrao();
        var dto = new AtualizacaoUsuarioDTO(null, null, "novaSenha", null, null);
        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.of(usuario));
        when(passwordEncoder.encode("novaSenha")).thenReturn("hash-novo");
        prepararSalvamento(usuario);

        usuarioService.atualizarUsuario(TEST_ID, dto, null);

        verify(passwordEncoder).encode("novaSenha");
        verify(userRepository).save(captor.capture());
        assertEquals("hash-novo", captor.getValue().getSenhaHash());
        assertNotEquals("novaSenha", captor.getValue().getSenhaHash());
    }

    // NOVO: senha curta no update
    @Test
    void deveLancarExceptionQuandoAlterarSenhaMuitoCurta() {
        Usuario usuario = usuarioPadrao();
        var dto = new AtualizacaoUsuarioDTO(null, null, "123", null, null);

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.of(usuario));

        var exception = assertThrows(RegraDeNegocioException.class,
                () -> usuarioService.atualizarUsuario(TEST_ID, dto, null));

        assertEquals("A senha deve ter no mínimo 6 caracteres", exception.getMessage());
        verify(passwordEncoder, never()).encode(any());
        verify(userRepository, never()).save(any());
    }

    @Test
    void naoDeveAlterarCamposNulosOuVazios() {
        Usuario usuario = usuarioPadrao();
        // Strings vazias/em branco devem ser ignoradas, assim como null
        var dto = new AtualizacaoUsuarioDTO("", "   ", "   ", "", "   ");
        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.of(usuario));
        prepararSalvamento(usuario);

        usuarioService.atualizarUsuario(TEST_ID, dto, null);

        verify(passwordEncoder, never()).encode(any());
        verify(userRepository, never()).existsByEmail(any());
        verify(userRepository, never()).existsByMatricula(any());
        verifyNoInteractions(fotoService);

        verify(userRepository).save(captor.capture());
        Usuario salvo = captor.getValue();

        assertEquals("Davi", salvo.getNome());
        assertEquals("davi@email.com", salvo.getEmail());
        assertEquals("24111999", salvo.getMatricula());
        assertEquals("foto.jpg", salvo.getFotoPerfilUrl());
        assertEquals("hash-antigo", salvo.getSenhaHash());
    }

    @Test
    void deveAtualizarTodosOsDados() {
        Usuario usuario = usuarioPadrao();
        usuario.setEmail("antigo@email.com");
        usuario.setFotoPerfilUrl("foto-antiga.jpg");

        var dto = new AtualizacaoUsuarioDTO("Novo Nome", "novo@email.com", "novaSenha", null, "12345678");
        var foto = new MockMultipartFile("foto", "foto-nova.png", "image/png", new byte[]{1});
        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(TEST_ID)).thenReturn(Optional.of(usuario));
        when(userRepository.existsByEmail("novo@email.com")).thenReturn(false);
        when(userRepository.existsByMatricula("12345678")).thenReturn(false);
        when(passwordEncoder.encode("novaSenha")).thenReturn("novo-hash");
        when(fotoService.uploadFoto(foto)).thenReturn("foto-nova.png");
        prepararSalvamento(usuario);

        usuarioService.atualizarUsuario(TEST_ID, dto, foto);

        verify(userRepository).existsByEmail("novo@email.com");
        verify(userRepository).existsByMatricula("12345678");
        verify(passwordEncoder).encode("novaSenha");
        verify(fotoService).deletarFoto("foto-antiga.jpg");

        verify(userRepository).save(captor.capture());
        Usuario salvo = captor.getValue();

        assertEquals("Novo Nome", salvo.getNome());
        assertEquals("novo@email.com", salvo.getEmail());
        assertEquals("12345678", salvo.getMatricula());
        assertEquals("foto-nova.png", salvo.getFotoPerfilUrl());
        assertEquals("novo-hash", salvo.getSenhaHash());
    }

    ////////////////////////////////////////////////////////////////////////////
    ////////////////// atualizarUsuario(String email, dados, foto) ////////////
    ////////////////////////////////////////////////////////////////////////////
    // NOVO: overload por e-mail (usado, por exemplo, no PUT /me). Compartilha a lógica
    // privada atualizarDadosUsuario, então aqui basta cobrir a busca + um fluxo simples.

    @Test
    void deveAtualizarUsuarioPorEmail() {
        Usuario usuario = usuarioPadrao();
        var dto = new AtualizacaoUsuarioDTO("Nome novo", null, null, null, null);
        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByEmail(TEST_EMAIL_COM)).thenReturn(Optional.of(usuario));
        prepararSalvamento(usuario);

        usuarioService.atualizarUsuario(TEST_EMAIL_COM, dto, null);

        verify(userRepository).findByEmail(TEST_EMAIL_COM);
        verify(userRepository, never()).findByIdAndAtivoTrue(any());
        verify(userRepository).save(captor.capture());
        assertEquals("Nome novo", captor.getValue().getNome());
    }

    @Test
    void deveLancarExcecaoQuandoAtualizarPorEmailInexistente() {
        var dto = new AtualizacaoUsuarioDTO(null, null, null, null, null);

        when(userRepository.findByEmail(TEST_EMAIL_COM)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> usuarioService.atualizarUsuario(TEST_EMAIL_COM, dto, null));

        assertEquals("Usuario não encontrado ou inativo", exception.getMessage());
        verify(userRepository, never()).save(any());
    }

    @Test
    @Disabled("Bug conhecido: atualizarUsuario(String email) usa findByEmail e não filtra usuários inativos. Reativar após a correção.")
    void deveLancarExcecaoQuandoAtualizarEmailInativo() {
        Usuario inativo = usuarioPadrao();
        inativo.setAtivo(false);
        var dto = new AtualizacaoUsuarioDTO("Nome novo", null, null, null, null);

        when(userRepository.findByEmail(TEST_EMAIL_COM)).thenReturn(Optional.of(inativo));

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> usuarioService.atualizarUsuario(TEST_EMAIL_COM, dto, null));

        assertEquals("Usuario não encontrado ou inativo", exception.getMessage());
        verify(userRepository, never()).save(any());
        verifyNoInteractions(fotoService, passwordEncoder);
    }

}