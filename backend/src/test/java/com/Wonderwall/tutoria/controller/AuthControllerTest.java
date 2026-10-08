package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.LoginDTO;
import com.Wonderwall.tutoria.dto.response.AuthResponseDTO;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.AuthService;
import com.Wonderwall.tutoria.service.TokenService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Testa só a camada web do AuthController: rota, binding do JSON, validação (@Valid)
// e status HTTP. O AuthService é mock; a autenticação de verdade é dele.
@WebMvcTest(AuthController.class)
@AutoConfigureMockMvc(addFilters = false)
class AuthControllerTest {

    // Ajuste para bater com o @RequestMapping do AuthController
    private static final String LOGIN_URL = "/api/auth/login";

    @Autowired MockMvc mockMvc;

    @MockitoBean AuthService authService;

    // Necessários porque o SecurityFilter sobe em qualquer @WebMvcTest
    @MockitoBean TokenService tokenService;
    @MockitoBean UserRepository userRepository;

    @Test
    void deveAutenticarComSucesso() throws Exception {
        when(authService.autenticar(any(LoginDTO.class)))
                .thenReturn(new AuthResponseDTO("token-fake-jwt", "Davi", "ALUNO", null));

        mockMvc.perform(post(LOGIN_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "email": "davi@email.com",
                                    "senha": "123456"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("token-fake-jwt"))
                .andExpect(jsonPath("$.nome").value("Davi"));
    }

    @Test
    void naoDeveAutenticarComEmailVazio() throws Exception {
        mockMvc.perform(post(LOGIN_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "email": "",
                                    "senha": "123456"
                                }
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(authService);
    }

    @Test
    void naoDeveAutenticarComEmailFormatoInvalido() throws Exception {
        mockMvc.perform(post(LOGIN_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "email": "nao-e-email",
                                    "senha": "123456"
                                }
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(authService);
    }

    @Test
    void naoDeveAutenticarComSenhaVazia() throws Exception {
        mockMvc.perform(post(LOGIN_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "email": "davi@email.com",
                                    "senha": ""
                                }
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(authService);
    }

    // Depende de um @ExceptionHandler mapeando BadCredentialsException para 401
    @Test
    void deveRejeitarCredenciaisInvalidas() throws Exception {
        when(authService.autenticar(any(LoginDTO.class)))
                .thenThrow(new BadCredentialsException("Email ou senha inválidos"));

        mockMvc.perform(post(LOGIN_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "email": "davi@email.com",
                                    "senha": "senhaerrada"
                                }
                                """))
                .andExpect(status().isUnauthorized());
    }

}