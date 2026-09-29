package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.ModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.response.ModeloCadastroResponseDTO;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.ModeloService;
import com.Wonderwall.tutoria.service.TokenService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ModeloController.class)
@AutoConfigureMockMvc(addFilters = false)
class ModeloControllerTest {

    private static final String URL = "/api/modelos";

    @Autowired
    MockMvc mockMvc;

    @MockitoBean
    ModeloService modeloService;

    @MockitoBean
    TokenService tokenService;

    @MockitoBean
    UserRepository userRepository;

    @Test
    void deveCadastrarModeloERetornar201() throws Exception {
        when(modeloService.cadastrarModelo(any(ModeloCadastroDTO.class)))
                .thenReturn(new ModeloCadastroResponseDTO("EXA616 - EMPREENDEDORISMO", java.util.List.of()));

        mockMvc.perform(post(URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requisicaoValida()))
                .andExpect(status().isCreated());

        verify(modeloService).cadastrarModelo(any(ModeloCadastroDTO.class));
    }

    @Test
    void naoDeveCadastrarQuandoRubricaObrigatoriaEstaAusente() throws Exception {
        mockMvc.perform(post(URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "codigoDisciplina": "EXA616 - EMPREENDEDORISMO",
                                  "criterios": [
                                    {
                                      "nome": "Participação",
                                      "pesoPadrao": 100,
                                      "descricao": "Participação nas sessões"
                                    }
                                  ]
                                }
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(modeloService);
    }

    private String requisicaoValida() {
        return """
                {
                  "nome": "Modelo Padrão",
                  "codigoDisciplina": "EXA616 - EMPREENDEDORISMO",
                  "criterios": [
                    {
                      "id": "1",
                      "nome": "Participação",
                      "pesoPadrao": 100,
                      "descricao": "Participação nas sessões",
                      "rubrica": {
                        "p0": "Não atende",
                        "p25": "Atende pouco",
                        "p50": "Atende parcialmente",
                        "p75": "Atende bem",
                        "p100": "Atende completamente"
                      }
                    }
                  ]
                }
                """;
    }
}
