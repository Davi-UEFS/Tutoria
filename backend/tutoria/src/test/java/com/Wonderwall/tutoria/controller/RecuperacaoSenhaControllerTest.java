package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.EmailDTO;
import com.Wonderwall.tutoria.dto.request.NovaSenhaDTO;
import com.Wonderwall.tutoria.exception.CodigoRecuperacaoInvalidoException;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.RecuperacaoSenhaService;
import com.Wonderwall.tutoria.service.TokenService;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(RecuperacaoSenhaController.class)
@AutoConfigureMockMvc(addFilters = false)
class RecuperacaoSenhaControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private RecuperacaoSenhaService service;

    // Precisa mockar essas dependencias por que o Bean do Security Filter sobe, mesmo no teste.
    @MockitoBean
    TokenService tokenService;
    @MockitoBean
    UserRepository userRepository;


    @Test
    @DisplayName("POST /api/recuperacao-senha retorna 200 e repassa o e-mail ao service")
    void solicitarRecuperacao_retorna200() throws Exception {
        mockMvc.perform(post("/api/recuperacao-senha")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "davi@uefs.br"}
                                """))
                .andExpect(status().isOk());

        ArgumentCaptor<EmailDTO> captor = ArgumentCaptor.forClass(EmailDTO.class);
        verify(service).verificarEmail(captor.capture());
        assertThat(captor.getValue().email()).isEqualTo("davi@uefs.br");
    }

    @Test
    @DisplayName("POST /api/recuperacao-senha com JSON malformado retorna 400 e não chama o service")
    void solicitarRecuperacao_jsonInvalido_retorna400() throws Exception {
        mockMvc.perform(post("/api/recuperacao-senha")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{ isso nao e json"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }

    @Test
    @DisplayName("POST /api/recuperacao-senha/redefinir com dados válidos retorna 200")
    void redefinir_dadosValidos_retorna200() throws Exception {
        mockMvc.perform(post("/api/recuperacao-senha/redefinir")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "davi@uefs.br", "codigo": 123456, "novaSenha": "senhaNova1"}
                                """))
                .andExpect(status().isOk());

        verify(service).novaSenha(any(NovaSenhaDTO.class));
    }

    @Test
    @DisplayName("POST /redefinir com código inválido retorna erro 4xx (não 200 nem 500)")
    void redefinir_codigoInvalido_retornaErroCliente() throws Exception {
        doThrow(new CodigoRecuperacaoInvalidoException("Código inválido ou expirado."))
                .when(service).novaSenha(any(NovaSenhaDTO.class));

        mockMvc.perform(post("/api/recuperacao-senha/redefinir")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "davi@uefs.br", "codigo": 654321, "novaSenha": "senhaNova1"}
                                """))
                .andExpect(status().is4xxClientError());
    }

    @Test
    @DisplayName("POST /redefinir com JSON malformado retorna 400 e não chama o service")
    void redefinir_jsonInvalido_retorna400() throws Exception {
        mockMvc.perform(post("/api/recuperacao-senha/redefinir")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{ isso nao e json"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }

    @Test
    @DisplayName("POST /redefinir com e-mail inválido retorna 400 e não chama o service")
    void redefinir_emailInvalido_retorna400() throws Exception {
        mockMvc.perform(post("/api/recuperacao-senha/redefinir")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "isso-nao-e-email", "codigo": 123456, "novaSenha": "senhaNova1"}
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }

    @Test
    @DisplayName("POST /redefinir sem código retorna 400 e não chama o service")
    void redefinir_semCodigo_retorna400() throws Exception {
        mockMvc.perform(post("/api/recuperacao-senha/redefinir")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "davi@uefs.br", "novaSenha": "senhaNova1"}
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }

    @Test
    @DisplayName("POST /redefinir com senha de menos de 6 caracteres retorna 400 e não chama o service")
    void redefinir_senhaCurta_retorna400() throws Exception {
        mockMvc.perform(post("/api/recuperacao-senha/redefinir")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "davi@uefs.br", "codigo": 123456, "novaSenha": "12345"}
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }

    @Test
    @DisplayName("POST /redefinir com senha em branco retorna 400 e não chama o service")
    void redefinir_senhaEmBranco_retorna400() throws Exception {
        mockMvc.perform(post("/api/recuperacao-senha/redefinir")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "davi@uefs.br", "codigo": 123456, "novaSenha": "      "}
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }

    @Test
    @Disabled
    @DisplayName("POST /redefinir com senha menor que 6 retorna 400 e não chama o service")
    void redefinir_senhaPequena_retorna400() throws Exception {
        mockMvc.perform(post("/api/recuperacao-senha/redefinir")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "davi@uefs.br", "codigo": 123456, "novaSenha": "123"}
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }
}