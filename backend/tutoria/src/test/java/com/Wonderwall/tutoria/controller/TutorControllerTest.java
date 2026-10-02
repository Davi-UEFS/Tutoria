
package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.TutorCadastroDTO;
import com.Wonderwall.tutoria.dto.response.TutorResponseDTO;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.TokenService;
import com.Wonderwall.tutoria.service.TutorService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Testa só a camada web do TutorController: rota, binding do JSON,
// validação (@Valid), paginação e status HTTP.
// O TutorService é mock; as regras de negócio são cobertas no TutorServiceTest.
//
// addFilters = false: desliga os filtros do Spring Security neste teste, pois a autenticação
// ainda está com outro time. Quando ela chegar, os testes de 401/403 vão numa classe separada.
@WebMvcTest(TutorController.class)
@AutoConfigureMockMvc(addFilters = false)
class TutorControllerTest {

    private static final String URL = "/api/usuarios/tutores";

    private static final UUID TEST_ID =
            UUID.fromString("00000000-0000-0000-0000-000000000001");

    @Autowired
    MockMvc mockMvc;

    @MockitoBean
    TutorService tutorService;

    // Precisa mockar essas dependencias por que o Bean do Security Filter sobe, mesmo no teste.
    @MockitoBean TokenService tokenService;
    @MockitoBean UserRepository userRepository;

    ////////////////////////////////////////////////////////////////////////////
    /////////////////////////////// POST ///////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveCadastrarTutorERetornar201() throws Exception {

        mockMvc.perform(post(URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "nome": "Davi",
                                    "email": "davi@email.com",
                                    "matricula": "24111999"
                                }
                                """))
                .andExpect(status().isCreated());

        var dtoCaptor =
                ArgumentCaptor.forClass(TutorCadastroDTO.class);

        verify(tutorService).cadastroTutor(dtoCaptor.capture());

        assertEquals("Davi", dtoCaptor.getValue().nome());
        assertEquals("davi@email.com", dtoCaptor.getValue().email());
        assertEquals("24111999", dtoCaptor.getValue().matricula());
    }

    @Test
    void naoDeveCadastrarComDadosInvalidos() throws Exception {

        mockMvc.perform(post(URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "nome": "",
                                    "email": "isso-nao-e-email",
                                    "matricula": ""
                                }
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(tutorService);
    }

    @Test
    void naoDeveCadastrarComEmailFormatoInvalido() throws Exception {

        mockMvc.perform(post(URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "nome": "Davi",
                                    "email": "isso-nao-e-email",
                                    "matricula": "24111999"
                                }
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(tutorService);
    }

    @Test
    void deveRejeitarRequisicaoMultipartComo415() throws Exception {

        mockMvc.perform(post(URL)
                        .contentType(MediaType.MULTIPART_FORM_DATA)
                        .param("nome", "Davi"))
                .andExpect(status().isUnsupportedMediaType());

        verifyNoInteractions(tutorService);
    }

    @Test
    void deveRetornarErro4xxQuandoRegraDeNegocioFalha() throws Exception {

        when(tutorService.cadastroTutor(any(TutorCadastroDTO.class)))
                .thenThrow(
                        new RegraDeNegocioException("Email já cadastrado")
                );

        mockMvc.perform(post(URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "nome": "Davi",
                                    "email": "davi@email.com",
                                    "matricula": "24111999"
                                }
                                """))
                .andExpect(status().is4xxClientError());
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////////////////// GET //////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveListarTutoresComPadroesQuandoSemParametros() throws Exception {

        when(tutorService.listarTutor(
                any(),
                anyBoolean(),
                any(Pageable.class)
        )).thenReturn(
                new PageImpl<>(
                        List.of(),
                        PageRequest.of(0, 20),
                        0
                )
        );

        mockMvc.perform(get(URL))
                .andExpect(status().isOk());

        var pageableCaptor =
                ArgumentCaptor.forClass(Pageable.class);

        verify(tutorService).listarTutor(
                isNull(),
                eq(false),
                pageableCaptor.capture()
        );

        // @PageableDefault(sort = "nome", direction = ASC)
        var ordem = pageableCaptor.getValue()
                .getSort()
                .getOrderFor("nome");

        assertNotNull(ordem);
        assertEquals(
                Sort.Direction.ASC,
                ordem.getDirection()
        );
    }

    @Test
    void deveRepassarFiltroDeNomeEInativos() throws Exception {

        when(tutorService.listarTutor(
                any(),
                anyBoolean(),
                any(Pageable.class)
        )).thenReturn(
                new PageImpl<>(
                        List.of(),
                        PageRequest.of(0, 20),
                        0
                )
        );

        mockMvc.perform(
                        get(URL)
                                .param("nome", "Davi")
                                .param("incluirInativos", "true")
                )
                .andExpect(status().isOk());

        verify(tutorService).listarTutor(
                eq("Davi"),
                eq(true),
                any(Pageable.class)
        );
    }

    ////////////////////////////////////////////////////////////////////////////
    ////////////////////////////// GET /{id} ////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveBuscarTutorPorId() throws Exception {

        mockMvc.perform(get(URL + "/" + TEST_ID))
                .andExpect(status().isOk());

        verify(tutorService).buscarTutor(TEST_ID);
    }

    @Test
    void deveRetornar404QuandoTutorNaoEncontrado() throws Exception {

        when(tutorService.buscarTutor(TEST_ID))
                .thenThrow(
                        new ResourceNotFoundException(
                        "Tutor não encontrado com ID: " + TEST_ID)
                );

        mockMvc.perform(get(URL + "/" + TEST_ID))
                .andExpect(status().isNotFound());
    }

    ////////////////////////////////////////////////////////////////////////////
    ////////////////////////////// DELETE //////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveDesativarTutorPorId() throws Exception {

        mockMvc.perform(delete(URL + "/" + TEST_ID))
                .andExpect(status().isNoContent());

        verify(tutorService).removerTutor(TEST_ID);
    }

    @Test
    void deveDesativarTutorPorEmail() throws Exception {

        mockMvc.perform(
                delete(URL).
                param("email", "davi@email.com"))
                .andExpect(status().isNoContent());

        verify(tutorService).removerTutor("davi@email.com");
    }

    @Test
    void deveRetornar404QuandoTutorNaoEncontradoAoRemover() throws Exception {

        doThrow(
                new ResourceNotFoundException(
                        "Tutor não encontrado com ID: " + TEST_ID
                )
        ).when(tutorService).removerTutor(TEST_ID);

        mockMvc.perform(delete(URL + "/" + TEST_ID))
                .andExpect(status().isNotFound());
    }

    @Test
    void deveRetornarErro4xxQuandoRegraDeNegocioFalhaAoRemover() throws Exception {

        doThrow(
                new RegraDeNegocioException("Não foi possível remover o tutor")
        ).when(tutorService).removerTutor(TEST_ID);

        mockMvc.perform(delete(URL + "/" + TEST_ID))
                .andExpect(status().is4xxClientError());
    }
}
