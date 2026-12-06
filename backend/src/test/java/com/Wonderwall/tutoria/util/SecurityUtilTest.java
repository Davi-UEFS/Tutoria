package com.Wonderwall.tutoria.util;

import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.UsuarioNaoAutenticadoException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

@ExtendWith(MockitoExtension.class)
class SecurityUtilTest {
    @BeforeEach
    @AfterEach
    void limparContexto() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void deveRetornarUsuarioIdEEmailAutenticados() {
        var usuario = new Usuario();
        usuario.setId(UUID.randomUUID());
        usuario.setEmail("lucas@example.com");
        usuario.setTipo(Role.ALUNO);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(usuario, null, usuario.getAuthorities()));
        assertSame(usuario, SecurityUtil.getUsuarioAutenticado());
        assertEquals(usuario.getId(), SecurityUtil.getIdUsuarioAutenticado());
        assertEquals(usuario.getEmail(), SecurityUtil.getEmailUsuarioAutenticado());
    }

    @Test
    void deveRecusarContextoSemAutenticacao() {
        assertThrows(UsuarioNaoAutenticadoException.class, SecurityUtil::getUsuarioAutenticado);
        assertThrows(UsuarioNaoAutenticadoException.class, SecurityUtil::getIdUsuarioAutenticado);
        assertThrows(UsuarioNaoAutenticadoException.class, SecurityUtil::getEmailUsuarioAutenticado);
    }

    @Test
    void deveRecusarPrincipalAnonimo() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("anonymousUser", null, java.util.List.of()));
        assertThrows(UsuarioNaoAutenticadoException.class, SecurityUtil::getUsuarioAutenticado);
    }

    @Test
    void deveRecusarTokenAindaNaoAutenticadoMesmoComPrincipalUsuario() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(new Usuario(), "senha-teste"));
        assertThrows(UsuarioNaoAutenticadoException.class, SecurityUtil::getUsuarioAutenticado);
    }
}
