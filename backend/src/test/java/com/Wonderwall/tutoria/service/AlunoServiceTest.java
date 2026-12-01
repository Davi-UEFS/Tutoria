package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.usuario.AlunoRequestDTO;
import com.Wonderwall.tutoria.dto.response.usuario.AlunoResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AlunoServiceTest {

    // Mocka (simula) as dependências. Por si só não fazem nada.
    // Precisam do when() para simular o comportamento.
    @Mock UserRepository userRepository;
    @Mock UsuarioMapper usuarioMapper;
    @Mock PasswordEncoder passwordEncoder;
    @Mock
    FotoService fotoService;
    @Mock EmailConfirmacaoService emailConfirmacaoService;

    // Injeta os mocks acima. Equivale a: new AlunoService(usuarioMapper, userRepository, passwordEncoder, fotoService)
    @InjectMocks
    AlunoService alunoService;

    ////////////////////////////////////////////////////////////////////////////
    //////////////////////////// cadastroAluno() ///////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    // Garante que o upload NÃO é feito quando uma regra de negócio falha
    // (unifica os antigos naoDeveFazerUploadQuandoEmailJaExiste + deveLancarExcecaoQuandoEmailExistente)
    @Test
    void naoDeveCadastrarQuandoEmailJaExiste() {
        var dto = new AlunoRequestDTO("Davi", "teste@email.com", "senha123", "24111999");
        when(userRepository.existsByEmail("teste@email.com")).thenReturn(true);

        var exception = assertThrows(RegraDeNegocioException.class,
                () -> alunoService.cadastroAluno(dto, mock(MultipartFile.class)));

        // Mensagem HARDCODED no momento
        assertEquals("E-mail já cadastrado", exception.getMessage());
        verify(userRepository, never()).save(any());
        verifyNoInteractions(fotoService, usuarioMapper, passwordEncoder);
    }

    // (unifica os antigos naoDeveFazerUploadQuandoMatriculaJaExiste + deveLancarExceptionQuandoMatriculaExistente)
    @Test
    void naoDeveCadastrarQuandoMatriculaJaExiste() {
        var dto = new AlunoRequestDTO("Davi", "ana@x.com", "senha123", "24111999");
        when(userRepository.existsByMatricula("24111999")).thenReturn(true);

        var exception = assertThrows(RegraDeNegocioException.class,
                () -> alunoService.cadastroAluno(dto, mock(MultipartFile.class)));

        assertEquals("Matrícula já cadastrada", exception.getMessage());
        verify(userRepository, never()).save(any());
        verifyNoInteractions(fotoService, usuarioMapper, passwordEncoder);
    }

    // NOVO: a regra da senha mínima também deve barrar antes do upload
    @Test
    void naoDeveCadastrarQuandoSenhaMuitoCurta() {
        var dto = new AlunoRequestDTO("Davi", "teste@email.com", "123", "24111999");

        var exception = assertThrows(RegraDeNegocioException.class,
                () -> alunoService.cadastroAluno(dto, mock(MultipartFile.class)));

        assertEquals("A senha deve ter no mínimo 6 caracteres", exception.getMessage());
        verify(userRepository, never()).save(any());
        verifyNoInteractions(fotoService, usuarioMapper, passwordEncoder);
    }

    @Test
    void naoDeveSalvarQuandoUploadDaFotoFalha() {
        var dto = new AlunoRequestDTO("Davi", "teste@email.com", "senha123", "24111999");
        var foto = new MockMultipartFile("foto", "f.png", "image/png", new byte[]{1});
        when(fotoService.uploadFoto(foto)).thenThrow(new RegraDeNegocioException("Formato inválido"));

        assertThrows(RegraDeNegocioException.class, () -> alunoService.cadastroAluno(dto, foto));

        verify(userRepository, never()).save(any());
        // Se o upload falhou, não há nada para desfazer no R2
        verify(fotoService, never()).deletarFoto(any());
    }

    // Verifica se o aluno é montado corretamente antes de salvar.
    @Test
    void deveCadastrarAlunoComSucesso() {
        var dto = new AlunoRequestDTO("Davi", "davi@email.com", "senha123", "24111999");
        var foto = new MockMultipartFile("foto", "f.png", "image/png", new byte[]{1});
        var entidade = new Usuario();
        var responseDTO = mock(AlunoResponseDTO.class);

        when(fotoService.uploadFoto(foto)).thenReturn("chave-r2.png");
        when(usuarioMapper.toEntity(dto)).thenReturn(entidade);
        when(passwordEncoder.encode("senha123")).thenReturn("hash-senha");
        when(userRepository.save(entidade)).thenReturn(entidade);
        when(usuarioMapper.toResponse(entidade, fotoService)).thenReturn(responseDTO);

        var result = alunoService.cadastroAluno(dto, foto);

        assertSame(responseDTO, result);
        assertEquals("hash-senha", entidade.getSenhaHash());
        assertNotEquals("senha123", entidade.getSenhaHash());
        assertEquals("chave-r2.png", entidade.getFotoPerfilUrl());
        assertEquals(Role.ALUNO, entidade.getTipo());
        assertFalse(entidade.isAtivo());
        verify(emailConfirmacaoService).enviarCodigo(entidade);
        verify(fotoService, never()).deletarFoto(any());
    }

    // NOVO: se o save falhar depois do upload, a foto órfã precisa ser apagada do R2
    // e a exceção original precisa ser relançada (para o @Transactional dar rollback).
    @Test
    void deveDeletarFotoDoR2QuandoSalvarNoBancoFalha() {
        var dto = new AlunoRequestDTO("Davi", "davi@email.com", "senha123", "24111999");
        var foto = new MockMultipartFile("foto", "f.png", "image/png", new byte[]{1});
        var entidade = new Usuario();
        var erroDoBanco = new RuntimeException("falha no banco");

        when(fotoService.uploadFoto(foto)).thenReturn("chave-r2.png");
        when(usuarioMapper.toEntity(dto)).thenReturn(entidade);
        when(passwordEncoder.encode("senha123")).thenReturn("hash-senha");
        when(userRepository.save(entidade)).thenThrow(erroDoBanco);

        var exception = assertThrows(RuntimeException.class, () -> alunoService.cadastroAluno(dto, foto));

        assertSame(erroDoBanco, exception);
        verify(fotoService).deletarFoto("chave-r2.png");
    }

    ////////////////////////////////////////////////////////////////////////////
    //////////////////////////// listarAlunos() /////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveBuscarAlunosPorNomeIncluindoInativos() {
        Pageable pageable = Pageable.unpaged();

        var aluno = new Usuario();
        var responseDTO = mock(AlunoResponseDTO.class);

        when(userRepository.findByNomeContainingIgnoreCaseAndTipo(
                "Davi",
                Role.ALUNO,
                pageable
        )).thenReturn(new PageImpl<>(List.of(aluno)));

        when(usuarioMapper.toResponse(aluno, fotoService))
                .thenReturn(responseDTO);

        var result = alunoService.listarAlunos(
                "Davi",
                true,
                pageable
        );

        assertEquals(List.of(responseDTO), result.getContent());

        verify(userRepository).findByNomeContainingIgnoreCaseAndTipo(
                "Davi",
                Role.ALUNO,
                pageable
        );

        verify(userRepository, never())
                .findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(
                        anyString(),
                        any(Role.class),
                        any(Pageable.class)
                );

        verify(userRepository, never())
                .findByTipo(any(Role.class), any(Pageable.class));

        verify(userRepository, never())
                .findByTipoAndAtivoTrue(any(Role.class), any(Pageable.class));
    }

    @Test
    void deveBuscarApenasAlunosAtivosPorNome() {
        Pageable pageable = Pageable.unpaged();

        var aluno = new Usuario();
        var responseDTO = mock(AlunoResponseDTO.class);

        when(userRepository.findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(
                "Davi",
                Role.ALUNO,
                pageable
        )).thenReturn(new PageImpl<>(List.of(aluno)));

        when(usuarioMapper.toResponse(aluno, fotoService))
                .thenReturn(responseDTO);

        var result = alunoService.listarAlunos(
                "Davi",
                false,
                pageable
        );

        assertEquals(List.of(responseDTO), result.getContent());

        verify(userRepository)
                .findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(
                        "Davi",
                        Role.ALUNO,
                        pageable
                );

        verify(userRepository, never())
                .findByNomeContainingIgnoreCaseAndTipo(
                        anyString(),
                        any(Role.class),
                        any(Pageable.class)
                );

        verify(userRepository, never())
                .findByTipo(any(Role.class), any(Pageable.class));

        verify(userRepository, never())
                .findByTipoAndAtivoTrue(any(Role.class), any(Pageable.class));
    }

    @Test
    void deveListarTodosOsAlunosIncluindoInativosQuandoNomeVazio() {
        Pageable pageable = Pageable.unpaged();

        var aluno = new Usuario();
        var responseDTO = mock(AlunoResponseDTO.class);

        when(userRepository.findByTipo(Role.ALUNO, pageable))
                .thenReturn(new PageImpl<>(List.of(aluno)));

        when(usuarioMapper.toResponse(aluno, fotoService))
                .thenReturn(responseDTO);

        var result = alunoService.listarAlunos(
                "",
                true,
                pageable
        );

        assertEquals(List.of(responseDTO), result.getContent());

        verify(userRepository).findByTipo(Role.ALUNO, pageable);

        verify(userRepository, never())
                .findByNomeContainingIgnoreCaseAndTipo(
                        anyString(),
                        any(Role.class),
                        any(Pageable.class)
                );

        verify(userRepository, never())
                .findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(
                        anyString(),
                        any(Role.class),
                        any(Pageable.class)
                );

        verify(userRepository, never())
                .findByTipoAndAtivoTrue(
                        any(Role.class),
                        any(Pageable.class)
                );
    }

    @Test
    void deveListarApenasAlunosAtivosQuandoNomeVazio() {
        Pageable pageable = Pageable.unpaged();

        var aluno = new Usuario();
        var responseDTO = mock(AlunoResponseDTO.class);

        when(userRepository.findByTipoAndAtivoTrue(Role.ALUNO, pageable))
                .thenReturn(new PageImpl<>(List.of(aluno)));

        when(usuarioMapper.toResponse(aluno, fotoService))
                .thenReturn(responseDTO);

        var result = alunoService.listarAlunos(
                "",
                false,
                pageable
        );

        assertEquals(List.of(responseDTO), result.getContent());

        verify(userRepository)
                .findByTipoAndAtivoTrue(Role.ALUNO, pageable);

        verify(userRepository, never())
                .findByTipo(any(Role.class), any(Pageable.class));

        verify(userRepository, never())
                .findByNomeContainingIgnoreCaseAndTipo(
                        anyString(),
                        any(Role.class),
                        any(Pageable.class)
                );

        verify(userRepository, never())
                .findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(
                        anyString(),
                        any(Role.class),
                        any(Pageable.class)
                );
    }

    @Test
    void deveIgnorarFiltroQuandoNomeNulo() {
        Pageable pageable = Pageable.unpaged();

        var aluno = new Usuario();
        var responseDTO = mock(AlunoResponseDTO.class);

        when(userRepository.findByTipoAndAtivoTrue(Role.ALUNO, pageable))
                .thenReturn(new PageImpl<>(List.of(aluno)));

        when(usuarioMapper.toResponse(aluno, fotoService))
                .thenReturn(responseDTO);

        var result = alunoService.listarAlunos(
                null,
                false,
                pageable
        );

        assertEquals(List.of(responseDTO), result.getContent());

        verify(userRepository)
                .findByTipoAndAtivoTrue(Role.ALUNO, pageable);

        verify(userRepository, never())
                .findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(
                        anyString(),
                        any(Role.class),
                        any(Pageable.class)
                );
    }

    @Test
    void deveMapearTodosOsAlunosDaPagina() {
        Pageable pageable = Pageable.unpaged();

        var aluno1 = new Usuario();
        var aluno2 = new Usuario();
        var aluno3 = new Usuario();

        var responseDTO1 = mock(AlunoResponseDTO.class);
        var responseDTO2 = mock(AlunoResponseDTO.class);
        var responseDTO3 = mock(AlunoResponseDTO.class);

        when(userRepository.findByTipo(Role.ALUNO, pageable))
                .thenReturn(new PageImpl<>(
                        List.of(aluno1, aluno2, aluno3)
                ));

        when(usuarioMapper.toResponse(aluno1, fotoService))
                .thenReturn(responseDTO1);
        when(usuarioMapper.toResponse(aluno2, fotoService))
                .thenReturn(responseDTO2);
        when(usuarioMapper.toResponse(aluno3, fotoService))
                .thenReturn(responseDTO3);

        var result = alunoService.listarAlunos(
                null,
                true,
                pageable
        );

        assertEquals(
                List.of(responseDTO1, responseDTO2, responseDTO3),
                result.getContent()
        );

        verify(usuarioMapper).toResponse(aluno1, fotoService);
        verify(usuarioMapper).toResponse(aluno2, fotoService);
        verify(usuarioMapper).toResponse(aluno3, fotoService);

        verify(usuarioMapper, times(3))
                .toResponse(any(Usuario.class), eq(fotoService));
    }
}