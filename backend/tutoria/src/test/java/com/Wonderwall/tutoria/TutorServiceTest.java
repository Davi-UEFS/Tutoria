package com.Wonderwall.tutoria;

import com.Wonderwall.tutoria.dto.request.TutorCadastroDTO;
import com.Wonderwall.tutoria.dto.response.TutorResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.TutorService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TutorServiceTest {

    // O TutorService não usa FotoService, então só precisa destes 3 mocks.
    @Mock UserRepository userRepository;
    @Mock UsuarioMapper usuarioMapper;
    @Mock PasswordEncoder passwordEncoder;

    @InjectMocks
    TutorService tutorService;

    private static final UUID TEST_ID =
            UUID.fromString("00000000-0000-0000-0000-000000000001");

    private static final String TEST_TUTOR_EMAIL = "tutor@email.com";

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////////////////// helpers //////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    private TutorCadastroDTO tutorDto(String email, String matricula) {
        return new TutorCadastroDTO(matricula, "Bianca", email);
    }

    // Tutor ativo, para o assertFalse(isAtivo()) dos testes de remoção ser significativo.
    private Usuario tutorAtivo() {
        Usuario tutor = new Usuario();
        tutor.setNome("Bianca");
        tutor.setEmail(TEST_TUTOR_EMAIL);
        tutor.setMatricula("24111999");
        tutor.setTipo(Role.TUTOR);
        tutor.setAtivo(true);
        return tutor;
    }

    private Page<Usuario> paginaComUmUsuario() {
        return new PageImpl<>(List.of(new Usuario()));
    }

    ////////////////////////////////////////////////////////////////////////////
    //////////////////////////// cadastroTutor() ///////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void naoDeveCadastrarQuandoEmailJaExiste() {
        var dto = tutorDto(TEST_TUTOR_EMAIL, "24111999");
        when(userRepository.existsByEmail(TEST_TUTOR_EMAIL)).thenReturn(true);

        var exception = assertThrows(RegraDeNegocioException.class,
                () -> tutorService.cadastroTutor(dto));

        // Mensagem HARDCODED no momento (note: "Email", diferente do "E-mail" do AlunoService)
        assertEquals("Email já cadastrado", exception.getMessage());
        verify(userRepository, never()).save(any());
        verifyNoInteractions(usuarioMapper, passwordEncoder);
    }

    @Test
    void naoDeveCadastrarQuandoMatriculaJaExiste() {
        var dto = tutorDto(TEST_TUTOR_EMAIL, "24111999");
        when(userRepository.existsByMatricula("24111999")).thenReturn(true);

        var exception = assertThrows(RegraDeNegocioException.class,
                () -> tutorService.cadastroTutor(dto));

        assertEquals("Matrícula já cadastrada", exception.getMessage());
        verify(userRepository, never()).save(any());
        verifyNoInteractions(usuarioMapper, passwordEncoder);
    }

    @Test
    void deveCadastrarTutorComSucesso() {
        var dto = tutorDto(TEST_TUTOR_EMAIL, "24111999");
        var entidade = new Usuario();
        var responseDTO = mock(TutorResponseDTO.class);

        when(usuarioMapper.toEntity(dto)).thenReturn(entidade);
        when(passwordEncoder.encode(anyString())).thenReturn("hash-temporario");
        when(userRepository.save(entidade)).thenReturn(entidade);
        when(usuarioMapper.toResponse(entidade)).thenReturn(responseDTO);

        var result = tutorService.cadastroTutor(dto);

        assertSame(responseDTO, result);
        assertEquals("hash-temporario", entidade.getSenhaHash());
        assertEquals(Role.TUTOR, entidade.getTipo());
        assertTrue(entidade.isAtivo());
    }

    // A senha é gerada aleatoriamente dentro do service, então capturamos o que foi enviado ao encoder.
    @Test
    void deveCriptografarSenhaTemporariaGerada() {
        var dto = tutorDto(TEST_TUTOR_EMAIL, "24111999");
        var entidade = new Usuario();
        ArgumentCaptor<CharSequence> senhaCaptor = ArgumentCaptor.forClass(CharSequence.class);

        when(usuarioMapper.toEntity(dto)).thenReturn(entidade);
        when(passwordEncoder.encode(anyString())).thenReturn("hash-temporario");
        when(userRepository.save(entidade)).thenReturn(entidade);
        when(usuarioMapper.toResponse(entidade)).thenReturn(mock(TutorResponseDTO.class));

        tutorService.cadastroTutor(dto);

        verify(passwordEncoder).encode(senhaCaptor.capture());
        // SenhaGerador.gerarSenhaTemporaria(8): 8 caracteres, apenas letras e números
        assertTrue(senhaCaptor.getValue().toString().matches("[A-Za-z0-9]{8}"));
        // O que vai para o banco é o hash, nunca a senha em texto puro
        assertNotEquals(senhaCaptor.getValue().toString(), entidade.getSenhaHash());
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////////////// buscarTutor() ////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveBuscarTutorQuandoExiste() {
        var tutor = tutorAtivo();
        var responseDTO = mock(TutorResponseDTO.class);

        when(userRepository.findByIdAndTipo(TEST_ID, Role.TUTOR)).thenReturn(Optional.of(tutor));
        when(usuarioMapper.toResponse(tutor)).thenReturn(responseDTO);

        var result = tutorService.buscarTutor(TEST_ID);

        assertSame(responseDTO, result);
        // Garante que a busca é restrita ao tipo TUTOR (um ID de aluno não pode retornar aqui)
        verify(userRepository).findByIdAndTipo(TEST_ID, Role.TUTOR);
    }

    @Test
    void deveLancarExceptionQuandoTutorNaoEncontrado() {
        when(userRepository.findByIdAndTipo(TEST_ID, Role.TUTOR)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> tutorService.buscarTutor(TEST_ID));

        assertEquals("Tutor não encontrado com ID: " + TEST_ID, exception.getMessage());
        verifyNoInteractions(usuarioMapper);
    }

    ////////////////////////////////////////////////////////////////////////////
    //////////////////////////// listarTutor() /////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveBuscarPorNomeAtivosEInativos() {
        Pageable pageable = Pageable.unpaged();
        var usuario = new Usuario();
        var responseDTO = mock(TutorResponseDTO.class);

        when(userRepository.findByNomeContainingIgnoreCaseAndTipo("Bianca", Role.TUTOR, pageable))
                .thenReturn(new PageImpl<>(List.of(usuario)));
        when(usuarioMapper.toResponse(usuario)).thenReturn(responseDTO);

        var result = tutorService.listarTutor("Bianca", true, pageable);

        // Verifica se cada tutor da página foi convertido pelo mapper
        assertEquals(List.of(responseDTO), result.getContent());
        verify(userRepository).findByNomeContainingIgnoreCaseAndTipo("Bianca", Role.TUTOR, pageable);
        verify(userRepository, never()).findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(
                anyString(), any(Role.class), any(Pageable.class));
        verify(userRepository, never()).findByTipo(any(Role.class), any(Pageable.class));
    }

    @Test
    void deveBuscarPorNomeApenasAtivos() {
        Pageable pageable = Pageable.unpaged();

        when(userRepository.findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue("Bianca", Role.TUTOR, pageable))
                .thenReturn(paginaComUmUsuario());

        tutorService.listarTutor("Bianca", false, pageable);

        verify(userRepository).findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue("Bianca", Role.TUTOR, pageable);
        verify(userRepository, never()).findByNomeContainingIgnoreCaseAndTipo(
                anyString(), any(Role.class), any(Pageable.class));
        verify(userRepository, never()).findByTipoAndAtivoTrue(any(Role.class), any(Pageable.class));
    }

    @Test
    void deveBuscarPorTipoAtivosEInativos() {
        Pageable pageable = Pageable.unpaged();

        when(userRepository.findByTipo(Role.TUTOR, pageable)).thenReturn(paginaComUmUsuario());

        tutorService.listarTutor("", true, pageable);

        verify(userRepository).findByTipo(Role.TUTOR, pageable);
        verify(userRepository, never()).findByTipoAndAtivoTrue(any(Role.class), any(Pageable.class));
        verify(userRepository, never()).findByNomeContainingIgnoreCaseAndTipo(
                anyString(), any(Role.class), any(Pageable.class));
    }

    @Test
    void deveBuscarPorTipoApenasAtivos() {
        Pageable pageable = Pageable.unpaged();

        when(userRepository.findByTipoAndAtivoTrue(Role.TUTOR, pageable)).thenReturn(paginaComUmUsuario());

        tutorService.listarTutor("", false, pageable);

        verify(userRepository).findByTipoAndAtivoTrue(Role.TUTOR, pageable);
        verify(userRepository, never()).findByTipo(any(Role.class), any(Pageable.class));
        verify(userRepository, never()).findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(
                anyString(), any(Role.class), any(Pageable.class));
    }

    // Nome nulo e nome só com espaços devem se comportar como "sem filtro"
    @Test
    void deveIgnorarFiltroQuandoNomeNulo() {
        Pageable pageable = Pageable.unpaged();

        when(userRepository.findByTipoAndAtivoTrue(Role.TUTOR, pageable)).thenReturn(paginaComUmUsuario());

        tutorService.listarTutor(null, false, pageable);

        verify(userRepository).findByTipoAndAtivoTrue(Role.TUTOR, pageable);
    }

    @Test
    void deveIgnorarFiltroQuandoNomeSoComEspacos() {
        Pageable pageable = Pageable.unpaged();

        when(userRepository.findByTipoAndAtivoTrue(Role.TUTOR, pageable)).thenReturn(paginaComUmUsuario());

        tutorService.listarTutor("   ", false, pageable);

        verify(userRepository).findByTipoAndAtivoTrue(Role.TUTOR, pageable);
        verify(userRepository, never()).findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(
                anyString(), any(Role.class), any(Pageable.class));
    }

    ////////////////////////////////////////////////////////////////////////////
    ////////////////////////// removerTutor(UUID id) ///////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveDesativarTutorQuandoRemoverPorId() {
        var tutor = tutorAtivo();

        when(userRepository.findByIdAndTipo(TEST_ID, Role.TUTOR)).thenReturn(Optional.of(tutor));

        tutorService.removerTutor(TEST_ID);

        var captor = ArgumentCaptor.forClass(Usuario.class);
        verify(userRepository).save(captor.capture());
        assertFalse(captor.getValue().isAtivo());
        // Soft delete: nunca remove do banco
        verify(userRepository, never()).delete(any());
    }

    @Test
    void deveLancarExceptionQuandoRemoverIdNaoEncontrado() {
        when(userRepository.findByIdAndTipo(TEST_ID, Role.TUTOR)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> tutorService.removerTutor(TEST_ID));

        assertEquals("Tutor não encontrado com ID: " + TEST_ID, exception.getMessage());
        verify(userRepository, never()).save(any());
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////////// removerTutor(String email) ///////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveDesativarTutorQuandoRemoverPorEmail() {
        var tutor = tutorAtivo();

        when(userRepository.findByEmailAndTipo(TEST_TUTOR_EMAIL, Role.TUTOR)).thenReturn(Optional.of(tutor));

        tutorService.removerTutor(TEST_TUTOR_EMAIL);

        var captor = ArgumentCaptor.forClass(Usuario.class);
        verify(userRepository).save(captor.capture());
        assertFalse(captor.getValue().isAtivo());
    }

    @Test
    void deveLancarExceptionQuandoRemoverEmailNaoEncontrado() {
        when(userRepository.findByEmailAndTipo(TEST_TUTOR_EMAIL, Role.TUTOR)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> tutorService.removerTutor(TEST_TUTOR_EMAIL));

        assertEquals("Tutor não encontrado com Email: " + TEST_TUTOR_EMAIL, exception.getMessage());
        verify(userRepository, never()).save(any());
    }
}