//package com.Wonderwall.tutoria.service;
//
//import com.Wonderwall.tutoria.dto.request.AlunoDTO;
//import com.Wonderwall.tutoria.entity.Role;
//import com.Wonderwall.tutoria.entity.Usuario;
//import com.Wonderwall.tutoria.mapper.UsuarioMapper;
//import com.Wonderwall.tutoria.repository.UserRepository;
//import org.junit.jupiter.api.DisplayName;
//import org.junit.jupiter.api.Test;
//import org.junit.jupiter.api.extension.ExtendWith;
//import org.mockito.InjectMocks;
//import org.mockito.Mock;
//import org.mockito.junit.jupiter.MockitoExtension;
//import org.springframework.security.crypto.password.PasswordEncoder;
//
//import static org.junit.jupiter.api.Assertions.*;
//import static org.mockito.ArgumentMatchers.any;
//import static org.mockito.ArgumentMatchers.anyString;
//import static org.mockito.Mockito.*;
//
//@ExtendWith(MockitoExtension.class)
//class AuthServiceTest {
//
//    @InjectMocks
//    private AuthService authService;
//
//    @Mock
//    private UserRepository userRepository;
//
//    @Mock
//    private UsuarioMapper usuarioMapper;
//
//    @Mock
//    private PasswordEncoder passwordEncoder;
//
//    // Se o seu AuthService tiver dependências de Token ou AuthenticationManager,
//    // declare-os aqui com @Mock também para o Mockito não reclamar na injeção.
//
//    @Test
//    @DisplayName("Deve cadastrar um aluno com sucesso quando o e-mail não existe")
//    void deveCadastrarAlunoComSucesso() {
//        // Arrange (Preparação)
//        AlunoDTO dto = new AlunoDTO("Nicolas", "nicolas@uefs.br", "senha123", "202612345", null);
//        // Instancie a sua entidade Usuario (ajuste se o construtor for diferente)
//        var usuarioMock = new Usuario();
//
//        when(userRepository.existsByEmail(anyString())).thenReturn(false);
//        when(usuarioMapper.toEntity(dto)).thenReturn(usuarioMock);
//        when(passwordEncoder.encode(anyString())).thenReturn("senha_criptografada");
//
//        // Act (Ação)
//        authService.cadastroAluno(dto);
//
//        // Assert (Verificação)
//        verify(userRepository, times(1)).save(usuarioMock); // Garante que chamou o save do banco
//        assertEquals("senha_criptografada", usuarioMock.getSenhaHash()); // Garante que a senha foi alterada
//        assertEquals(Role.ALUNO, usuarioMock.getTipo()); // Garante que o cargo correto foi aplicado
//    }
//
//    @Test
//    @DisplayName("Deve lançar exceção ao tentar cadastrar aluno com e-mail já existente")
//    void deveLancarErroQuandoEmailJaExiste() {
//        // Arrange
//        AlunoDTO dto = new AlunoDTO("Nicolas", "nicolas@uefs.br", "senha123", "202612345", null);
//
//        when(userRepository.existsByEmail(dto.email())).thenReturn(true);
//
//        // Act & Assert
//        RuntimeException exception = assertThrows(RuntimeException.class, () -> {
//            authService.cadastroAluno(dto);
//        });
//
//        assertEquals("E-mail já cadastrado", exception.getMessage());
//        verify(userRepository, never()).save(any()); // Garante que o save NUNCA foi chamado
//    }
//}