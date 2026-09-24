package com.Wonderwall.tutoria;

import com.Wonderwall.tutoria.dto.request.AlunoRequestDTO;
import com.Wonderwall.tutoria.dto.response.AlunoResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.AlunoService;
import com.Wonderwall.tutoria.service.FotoService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.multipart.MultipartFile;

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
        assertTrue(entidade.isAtivo());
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
}