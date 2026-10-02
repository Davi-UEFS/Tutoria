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
import org.springframework.data.domain.PageImpl;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ModeloController.class)
@AutoConfigureMockMvc(addFilters = false)
class ModeloControllerTest {

    private static final String URL = "/api/modelos";
    private static final UUID ID = UUID.fromString("11111111-1111-1111-1111-111111111111");

    @Autowired
    MockMvc mockMvc;

    @MockitoBean ModeloService modeloService;
    @MockitoBean TokenService tokenService;
    @MockitoBean UserRepository userRepository;

    @Test
    void deveCadastrarModeloERetornar201() throws Exception {
        when(modeloService.cadastrarModelo(any(ModeloCadastroDTO.class))).thenReturn(modeloResponse());

        mockMvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(requisicaoValida()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(ID.toString()));

        verify(modeloService).cadastrarModelo(any(ModeloCadastroDTO.class));
    }

    @Test
    void deveListarModelos() throws Exception {
        when(modeloService.listarModelos(eq("empreendedorismo"), any()))
                .thenReturn(new PageImpl<>(List.of(modeloResponse())));

        mockMvc.perform(get(URL).param("termo", "empreendedorismo"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].codigoDisciplina").value("EXA616 - EMPREENDEDORISMO"));
    }

    @Test
    void deveBuscarModeloPorId() throws Exception {
        when(modeloService.buscarModeloPorId(ID)).thenReturn(modeloResponse());

        mockMvc.perform(get(URL + "/{id}", ID))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(ID.toString()));
    }

    @Test
    void deveAtualizarModelo() throws Exception {
        when(modeloService.atualizarModelo(eq(ID), any(ModeloCadastroDTO.class))).thenReturn(modeloResponse());

        mockMvc.perform(put(URL + "/{id}", ID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requisicaoValida()))
                .andExpect(status().isOk());
    }

    @Test
    void deveExcluirModelo() throws Exception {
        mockMvc.perform(delete(URL + "/{id}", ID)).andExpect(status().isNoContent());
        verify(modeloService).excluirModelo(ID);
    }

    @Test
    void naoDeveCadastrarQuandoRubricaObrigatoriaEstaAusente() throws Exception {
        mockMvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content("""
                {"nome":"Modelo padrão","codigoDisciplina":"EXA616 - EMPREENDEDORISMO","criterios":[
                  {"nome":"Participação","pesoPadrao":100,"descricao":"Participação nas sessões"}
                ]}
                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(modeloService);
    }

    private ModeloCadastroResponseDTO modeloResponse() {
        return new ModeloCadastroResponseDTO(ID, "Modelo padrão", "EXA616 - EMPREENDEDORISMO", List.of(), 0);
    }

    private String requisicaoValida() {
        return """
                {"nome":"Modelo padrão","codigoDisciplina":"EXA616 - EMPREENDEDORISMO","criterios":[{
                  "id":"1","nome":"Participação","pesoPadrao":100,"descricao":"Participação nas sessões",
                  "rubrica":{"p0":"Não atende","p25":"Atende pouco","p50":"Atende parcialmente","p75":"Atende bem","p100":"Atende completamente"}
                }]}
                """;
    }
}
