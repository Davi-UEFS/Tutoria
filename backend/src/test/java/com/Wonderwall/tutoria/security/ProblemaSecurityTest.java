package com.Wonderwall.tutoria.security;

import com.Wonderwall.tutoria.controller.ProblemaController;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.ProblemaService;
import com.Wonderwall.tutoria.config.SecurityFilter;
import com.Wonderwall.tutoria.service.TokenService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Optional;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = ProblemaController.class)
@Import({
        com.Wonderwall.tutoria.config.SecurityConfig.class,
        SecurityFilter.class,
        TokenService.class
})
class ProblemaSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private TokenService tokenService;

    @MockitoBean
    private ProblemaService problemaService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private UserDetailsService userDetailsService;

    private Usuario aluno;
    private UUID problemaId;
    private String token;

    @BeforeEach
    void setUp() {
        aluno = new Usuario();
        aluno.setId(UUID.randomUUID());
        aluno.setNome("Aluno Teste");
        aluno.setEmail("aluno@teste.com");
        aluno.setSenhaHash("senha-hash");
        aluno.setTipo(Role.ALUNO);
        aluno.setAtivo(true);

        problemaId = UUID.randomUUID();

        token = tokenService.gerarToken(aluno);

        when(userRepository.findByEmail(aluno.getEmail()))
                .thenReturn(Optional.of(aluno));
    }

    @Test
    void deveRetornar401QuandoUsuarioNaoEstaAutenticado() throws Exception {
        mockMvc.perform(
                get("/api/problemas/{problemaId}", problemaId)
        ).andExpect(status().isUnauthorized());
    }

    @Test
    void deveRetornar401QuandoTokenEhInvalido() throws Exception {
        mockMvc.perform(
                get("/api/problemas/{problemaId}", problemaId)
                        .header("Authorization", "Bearer token-invalido")
        ).andExpect(status().isUnauthorized());
    }

    @Test
    void deveRetornar403QuandoServicoLancaExcecaoDeAutorizacao() throws Exception {
        doThrow(new AutorizacaoInvalidaException("Usuário sem permissão"))
                .when(problemaService)
                .buscarPorId(eq(problemaId), any(UUID.class));

        mockMvc.perform(
                get("/api/problemas/{problemaId}", problemaId)
                        .header("Authorization", "Bearer " + token)
        ).andExpect(status().isForbidden());
    }
}