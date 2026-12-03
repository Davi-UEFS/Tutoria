package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AutenticacaoServiceTest {
    @Mock UserRepository repository;
    @InjectMocks AutenticacaoService service;

    @Test
    void deveCarregarUsuarioAtivoComPerfilESenha() {
        var usuario = new Usuario();
        usuario.setEmail("aluno@example.com");
        usuario.setSenhaHash("hash-teste");
        usuario.setTipo(Role.ALUNO);
        when(repository.findByEmailAndAtivoTrue(usuario.getEmail())).thenReturn(Optional.of(usuario));

        var resultado = service.loadUserByUsername(usuario.getEmail());

        assertSame(usuario, resultado);
        assertEquals("aluno@example.com", resultado.getUsername());
        assertEquals("hash-teste", resultado.getPassword());
        assertTrue(resultado.isEnabled());
        assertEquals("ROLE_ALUNO", resultado.getAuthorities().iterator().next().getAuthority());
        verify(repository).findByEmailAndAtivoTrue(usuario.getEmail());
        verifyNoMoreInteractions(repository);
    }

    @Test
    void deveRecusarEmailInexistente() {
        when(repository.findByEmailAndAtivoTrue("ausente@example.com")).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class,
                () -> service.loadUserByUsername("ausente@example.com"));
        verify(repository, never()).findByEmail(anyString());
    }

    @Test
    void deveRecusarContaInativaSemBuscarPorEmailSemFiltro() {
        // A consulta filtrada retorna vazio para contas existentes desativadas.
        when(repository.findByEmailAndAtivoTrue("inativo@example.com")).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class,
                () -> service.loadUserByUsername("inativo@example.com"));
        verify(repository).findByEmailAndAtivoTrue("inativo@example.com");
        verifyNoMoreInteractions(repository);
    }
}
