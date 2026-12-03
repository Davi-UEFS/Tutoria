package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.auth.LoginDTO;
import com.Wonderwall.tutoria.dto.response.AuthResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @InjectMocks
    private AuthService authService;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private TokenService tokenService;

    @Mock
    private FotoService fotoService;

    @Test
    void deveRetornarIdentificacaoPerfilEFotoDoTutorAutenticado() {
        var usuario = new Usuario();
        usuario.setNome("Tutor Lucas");
        usuario.setEmail("tutor@example.com");
        usuario.setTipo(Role.TUTOR);
        usuario.setFotoPerfilUrl("tutores/foto.png");
        when(authenticationManager.authenticate(any())).thenReturn(
                new UsernamePasswordAuthenticationToken(usuario, null, usuario.getAuthorities()));
        when(tokenService.gerarToken(usuario)).thenReturn("jwt-teste");
        when(fotoService.gerarUrlAssinada("tutores/foto.png", 3600)).thenReturn("https://foto.example.com/assinada");
        var resposta = authService.autenticar(new LoginDTO("tutor@example.com", "senha-teste"));
        var captor = org.mockito.ArgumentCaptor.forClass(UsernamePasswordAuthenticationToken.class);
        verify(authenticationManager).authenticate(captor.capture());
        assertEquals("tutor@example.com", captor.getValue().getPrincipal());
        assertEquals("senha-teste", captor.getValue().getCredentials());
        assertEquals("jwt-teste", resposta.token());
        assertEquals("Tutor Lucas", resposta.nome());
        assertEquals("TUTOR", resposta.tipo());
        assertEquals("https://foto.example.com/assinada", resposta.fotoPerfilUrl());
        verify(tokenService).gerarToken(usuario);
        verify(fotoService).gerarUrlAssinada("tutores/foto.png", 3600);
    }

    @Test
    void devePropagarBloqueioDeContaInativaSemGerarTokenOuFoto() {
        when(authenticationManager.authenticate(any()))
                .thenThrow(new org.springframework.security.authentication.DisabledException("Conta inativa"));
        assertThrows(org.springframework.security.authentication.DisabledException.class,
                () -> authService.autenticar(new LoginDTO("inativo@example.com", "senha-teste")));
        verifyNoInteractions(tokenService, fotoService);
    }

    @Test
    void devePropagarFalhaDoTokenSemGerarFoto() {
        var usuario = new Usuario();
        usuario.setTipo(Role.ALUNO);
        when(authenticationManager.authenticate(any())).thenReturn(
                new UsernamePasswordAuthenticationToken(usuario, null, usuario.getAuthorities()));
        var causa = new IllegalStateException("Falha ao assinar");
        when(tokenService.gerarToken(usuario)).thenThrow(causa);
        assertSame(causa, assertThrows(IllegalStateException.class,
                () -> authService.autenticar(new LoginDTO("aluno@example.com", "senha-teste"))));
        verifyNoInteractions(fotoService);
    }

    @Test
    @DisplayName("Deve autenticar usuário e retornar token com sucesso")
    void deveAutenticarComSucesso() {
        // Arrange (Preparação)
        LoginDTO loginDTO = new LoginDTO("nicolas@uefs.br", "senha123");

        Usuario usuarioMock = new Usuario();
        usuarioMock.setEmail("nicolas@uefs.br");
        usuarioMock.setTipo(Role.ALUNO);

        // Simula o objeto de autenticação que o Spring retorna quando a senha está certa
        Authentication authenticationMock = mock(Authentication.class);

        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenReturn(authenticationMock);

        // Ensina o mock a devolver o nosso usuário quando o authService pedir o getPrincipal()
        when(authenticationMock.getPrincipal()).thenReturn(usuarioMock);

        // Simula a geração do token
        when(tokenService.gerarToken(usuarioMock)).thenReturn("token_jwt_valido");

        // Act (Ação)
        AuthResponseDTO response = authService.autenticar(loginDTO);

        // Assert (Verificação)
        assertNotNull(response);
        assertEquals("token_jwt_valido", response.token());
        assertEquals(Role.ALUNO.name(), response.tipo());
        // Garante que o Spring Security e o TokenService foram chamados exatamente 1 vez
        verify(authenticationManager, times(1)).authenticate(any());
        verify(tokenService, times(1)).gerarToken(usuarioMock);
    }

    @Test
    @DisplayName("Deve lançar exceção ao tentar logar com credenciais inválidas")
    void deveLancarErroComCredenciaisInvalidas() {
        // Arrange
        LoginDTO loginDTO = new LoginDTO("nicolas@uefs.br", "senha_errada");

        // Simula o Spring Security barrando a requisição por senha errada
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenThrow(new BadCredentialsException("Credenciais inválidas"));

        // Act & Assert
        assertThrows(BadCredentialsException.class, () -> authService.autenticar(loginDTO));

        // Garante de forma absoluta que o Token nunca será gerado se a senha estiver errada
        verify(tokenService, never()).gerarToken(any());
    }
}
