package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.response.ProblemaResponseDTO;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.ProblemaService;
import com.Wonderwall.tutoria.service.TokenService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Testa somente a camada web: rotas, JSON, binding, validação e status HTTP.
// A autorização por @PreAuthorize não é testada aqui, pois os filtros estão desabilitados.
@WebMvcTest(ProblemaController.class)
@AutoConfigureMockMvc(addFilters = false)
class ProblemaControllerTest {

    private static final String URL_PROBLEMAS_TURMA =
            "/api/turmas/{turmaId}/problemas";

    private static final String URL_PROBLEMA =
            "/api/problemas/{problemaId}";

    private static final String URL_PROBLEMA_HARD =
            "/api/problemas/hard-delete/{problemaId}";

    private static final UUID USUARIO_ID =
            UUID.fromString("11111111-1111-1111-1111-111111111111");

    private static final UUID TURMA_ID =
            UUID.fromString("22222222-2222-2222-2222-222222222222");

    private static final UUID PROBLEMA_ID =
            UUID.fromString("33333333-3333-3333-3333-333333333333");

    private static final LocalDate DATA_INICIO =
            LocalDate.of(2026, 10, 10);

    private static final LocalDate DATA_FIM =
            LocalDate.of(2026, 10, 20);

    @Autowired
    MockMvc mockMvc;

    @MockitoBean
    ProblemaService problemaService;

    @MockitoBean
    TokenService tokenService;

    @MockitoBean
    UserRepository userRepository;

    @BeforeEach
    void autenticar() {
        Usuario usuarioAutenticado = new Usuario();
        usuarioAutenticado.setId(USUARIO_ID);
        usuarioAutenticado.setEmail("davi@uefs.br");
        usuarioAutenticado.setAtivo(true);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        usuarioAutenticado,
                        null,
                        List.of()
                )
        );
    }

    @AfterEach
    void limparContexto() {
        SecurityContextHolder.clearContext();
    }

    private ProblemaResponseDTO problemaResponse() {
        return new ProblemaResponseDTO(
                PROBLEMA_ID,
                "Problema de teste",
                DATA_INICIO,
                DATA_FIM,
                true
        );
    }

    private String problemaJson() {
        return """
                {
                    "titulo": "Problema de teste",
                    "dataInicio": "2026-10-10",
                    "dataFim": "2026-10-20"
                }
                """;
    }

    // =====================================================================
    // POST /api/turmas/{turmaId}/problemas
    // =====================================================================

    @Test
    void deveCadastrarProblemaERetornar201() throws Exception {
        when(problemaService.cadastrarProblema(
                eq(TURMA_ID),
                any(ProblemaRequestDTO.class),
                eq(USUARIO_ID)
        )).thenReturn(problemaResponse());

        mockMvc.perform(post(URL_PROBLEMAS_TURMA, TURMA_ID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(problemaJson()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(PROBLEMA_ID.toString()))
                .andExpect(jsonPath("$.titulo").value("Problema de teste"))
                .andExpect(jsonPath("$.dataInicio").value("2026-10-10"))
                .andExpect(jsonPath("$.dataFim").value("2026-10-20"));

        verify(problemaService).cadastrarProblema(
                eq(TURMA_ID),
                any(ProblemaRequestDTO.class),
                eq(USUARIO_ID)
        );
    }

    @Test
    void naoDeveCadastrarProblemaComJsonMalformado() throws Exception {
        mockMvc.perform(post(URL_PROBLEMAS_TURMA, TURMA_ID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{titulo: "))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(problemaService);
    }

    @Test
    void naoDeveCadastrarProblemaSemCorpo() throws Exception {
        mockMvc.perform(post(URL_PROBLEMAS_TURMA, TURMA_ID)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(problemaService);
    }

    @Test
    void naoDeveCadastrarProblemaComTurmaIdInvalido() throws Exception {
        mockMvc.perform(post(URL_PROBLEMAS_TURMA, "nao-e-uuid")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(problemaJson()))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(problemaService);
    }

    @Test
    void deveRetornar404QuandoTurmaNaoExisteAoCadastrar() throws Exception {
        when(problemaService.cadastrarProblema(
                eq(TURMA_ID),
                any(ProblemaRequestDTO.class),
                eq(USUARIO_ID)
        )).thenThrow(new ResourceNotFoundException("Turma não encontrada"));

        mockMvc.perform(post(URL_PROBLEMAS_TURMA, TURMA_ID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(problemaJson()))
                .andExpect(status().isNotFound());
    }

    @Test
    void deveRetornar403QuandoUsuarioNaoPodeCadastrarProblema() throws Exception {
        when(problemaService.cadastrarProblema(
                eq(TURMA_ID),
                any(ProblemaRequestDTO.class),
                eq(USUARIO_ID)
        )).thenThrow(
                new AutorizacaoInvalidaException(
                        "O usuário não é tutor da turma"
                )
        );

        mockMvc.perform(post(URL_PROBLEMAS_TURMA, TURMA_ID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(problemaJson()))
                .andExpect(status().isForbidden());
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "{}",
            "{\"titulo\": null}",
            "{\"titulo\": \"\"}",
            "{\"titulo\": \"   \"}"
    })
    void naoDeveCadastrarProblemaComTituloInvalido(
            String json
    ) throws Exception {

        mockMvc.perform(post(URL_PROBLEMAS_TURMA, TURMA_ID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(problemaService);
    }

    // =====================================================================
    // GET /api/turmas/{turmaId}/problemas
    // =====================================================================

    @Test
    void deveListarProblemasDaTurmaERetornar200() throws Exception {
        when(problemaService.listarPorTurma(TURMA_ID, USUARIO_ID))
                .thenReturn(List.of(problemaResponse()));

        mockMvc.perform(get(URL_PROBLEMAS_TURMA, TURMA_ID))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(PROBLEMA_ID.toString()))
                .andExpect(jsonPath("$[0].titulo").value("Problema de teste"))
                .andExpect(jsonPath("$[0].dataInicio").value("2026-10-10"))
                .andExpect(jsonPath("$[0].dataFim").value("2026-10-20"));

        verify(problemaService).listarPorTurma(TURMA_ID, USUARIO_ID);
    }

    @Test
    void deveRetornarListaVaziaQuandoTurmaNaoPossuiProblemas()
            throws Exception {
        when(problemaService.listarPorTurma(TURMA_ID, USUARIO_ID))
                .thenReturn(List.of());

        mockMvc.perform(get(URL_PROBLEMAS_TURMA, TURMA_ID))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(0));

        verify(problemaService).listarPorTurma(TURMA_ID, USUARIO_ID);
    }

    @Test
    void naoDeveListarProblemasComTurmaIdInvalido() throws Exception {
        mockMvc.perform(get(URL_PROBLEMAS_TURMA, "nao-e-uuid"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(problemaService);
    }

    @Test
    void deveRetornar404QuandoTurmaNaoExisteAoListar()
            throws Exception {
        when(problemaService.listarPorTurma(TURMA_ID, USUARIO_ID))
                .thenThrow(
                        new ResourceNotFoundException("Turma não encontrada")
                );

        mockMvc.perform(get(URL_PROBLEMAS_TURMA, TURMA_ID))
                .andExpect(status().isNotFound());
    }

    @Test
    void deveRetornar403QuandoUsuarioNaoPertenceATurma()
            throws Exception {
        when(problemaService.listarPorTurma(TURMA_ID, USUARIO_ID))
                .thenThrow(
                        new AutorizacaoInvalidaException(
                                "Usuário não pertence à esta turma"
                        )
                );

        mockMvc.perform(get(URL_PROBLEMAS_TURMA, TURMA_ID))
                .andExpect(status().isForbidden());
    }

    // =====================================================================
    // GET /api/problemas/{problemaId}
    // =====================================================================

    @Test
    void deveBuscarProblemaPorIdERetornar200() throws Exception {
        when(problemaService.buscarPorId(PROBLEMA_ID, USUARIO_ID))
                .thenReturn(problemaResponse());

        mockMvc.perform(get(URL_PROBLEMA, PROBLEMA_ID))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(PROBLEMA_ID.toString()))
                .andExpect(jsonPath("$.titulo").value("Problema de teste"))
                .andExpect(jsonPath("$.dataInicio").value("2026-10-10"))
                .andExpect(jsonPath("$.dataFim").value("2026-10-20"));

        verify(problemaService).buscarPorId(PROBLEMA_ID, USUARIO_ID);
    }

    @Test
    void naoDeveBuscarProblemaComIdInvalido() throws Exception {
        mockMvc.perform(get(URL_PROBLEMA, "nao-e-uuid"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(problemaService);
    }

    @Test
    void deveRetornar404QuandoProblemaNaoExisteAoBuscar()
            throws Exception {
        when(problemaService.buscarPorId(PROBLEMA_ID, USUARIO_ID))
                .thenThrow(
                        new ResourceNotFoundException(
                                "Problema não encontrado"
                        )
                );

        mockMvc.perform(get(URL_PROBLEMA, PROBLEMA_ID))
                .andExpect(status().isNotFound());
    }

    @Test
    void deveRetornar403QuandoUsuarioNaoPodeVisualizarProblema()
            throws Exception {
        when(problemaService.buscarPorId(PROBLEMA_ID, USUARIO_ID))
                .thenThrow(
                        new AutorizacaoInvalidaException(
                                "Usuário não pertence à esta turma"
                        )
                );

        mockMvc.perform(get(URL_PROBLEMA, PROBLEMA_ID))
                .andExpect(status().isForbidden());
    }

    // =====================================================================
    // PUT /api/problemas/{problemaId}
    // =====================================================================

    @Test
    void deveAtualizarProblemaERetornar200() throws Exception {
        when(problemaService.atualizarProblema(
                eq(PROBLEMA_ID),
                any(ProblemaRequestDTO.class),
                eq(USUARIO_ID)
        )).thenReturn(problemaResponse());

        mockMvc.perform(put(URL_PROBLEMA, PROBLEMA_ID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(problemaJson()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(PROBLEMA_ID.toString()))
                .andExpect(jsonPath("$.titulo").value("Problema de teste"))
                .andExpect(jsonPath("$.dataInicio").value("2026-10-10"))
                .andExpect(jsonPath("$.dataFim").value("2026-10-20"));

        verify(problemaService).atualizarProblema(
                eq(PROBLEMA_ID),
                any(ProblemaRequestDTO.class),
                eq(USUARIO_ID)
        );
    }

    @Test
    void naoDeveAtualizarProblemaComIdInvalido() throws Exception {
        mockMvc.perform(put(URL_PROBLEMA, "nao-e-uuid")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(problemaJson()))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(problemaService);
    }

    @Test
    void naoDeveAtualizarProblemaComJsonMalformado() throws Exception {
        mockMvc.perform(put(URL_PROBLEMA, PROBLEMA_ID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{titulo: "))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(problemaService);
    }

    @Test
    void naoDeveAtualizarProblemaSemCorpo() throws Exception {
        mockMvc.perform(put(URL_PROBLEMA, PROBLEMA_ID)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(problemaService);
    }

    @Test
    void deveRetornar404QuandoProblemaNaoExisteAoAtualizar()
            throws Exception {
        when(problemaService.atualizarProblema(
                eq(PROBLEMA_ID),
                any(ProblemaRequestDTO.class),
                eq(USUARIO_ID)
        )).thenThrow(
                new ResourceNotFoundException("Problema não encontrado")
        );

        mockMvc.perform(put(URL_PROBLEMA, PROBLEMA_ID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(problemaJson()))
                .andExpect(status().isNotFound());
    }

    @Test
    void deveRetornar403QuandoUsuarioNaoPodeAtualizarProblema()
            throws Exception {
        when(problemaService.atualizarProblema(
                eq(PROBLEMA_ID),
                any(ProblemaRequestDTO.class),
                eq(USUARIO_ID)
        )).thenThrow(
                new AutorizacaoInvalidaException(
                        "O usuário não é tutor da turma"
                )
        );

        mockMvc.perform(put(URL_PROBLEMA, PROBLEMA_ID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(problemaJson()))
                .andExpect(status().isForbidden());
    }

    // =====================================================================
    // SOFT-DELETE /api/problemas/{problemaId}
    // =====================================================================

    @Test
    void deveInativarProblemaERetornar204() throws Exception {
        doNothing().when(problemaService)
                .inativar(PROBLEMA_ID, USUARIO_ID);

        mockMvc.perform(delete(URL_PROBLEMA, PROBLEMA_ID))
                .andExpect(status().isNoContent());

        verify(problemaService)
                .inativar(PROBLEMA_ID, USUARIO_ID);
    }

    @Test
    void naoDeveInativarProblemaComIdInvalido() throws Exception {
        mockMvc.perform(delete(URL_PROBLEMA, "nao-e-uuid"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(problemaService);
    }

    @Test
    void deveRetornar404QuandoProblemaNaoExisteAoInativar()
            throws Exception {
        doThrow(
                new ResourceNotFoundException("Problema não encontrado")
        ).when(problemaService)
                .inativar(PROBLEMA_ID, USUARIO_ID);

        mockMvc.perform(delete(URL_PROBLEMA, PROBLEMA_ID))
                .andExpect(status().isNotFound());
    }

    @Test
    void deveRetornar403QuandoUsuarioNaoPodeInativarProblema()
            throws Exception {
        doThrow(
                new AutorizacaoInvalidaException(
                        "O usuário não é tutor da turma"
                )
        ).when(problemaService)
                .inativar(PROBLEMA_ID, USUARIO_ID);

        mockMvc.perform(delete(URL_PROBLEMA, PROBLEMA_ID))
                .andExpect(status().isForbidden());
    }

    // =====================================================================
    // HARD-DELETE /api/problemas/hard-delete/{problemaId}
    // =====================================================================

    @Test
    void deveDeletarProblemaERetornar204() throws Exception {
        doNothing().when(problemaService)
                .deletarProblema(PROBLEMA_ID);

        mockMvc.perform(delete(URL_PROBLEMA_HARD, PROBLEMA_ID))
                .andExpect(status().isNoContent());

        verify(problemaService)
                .deletarProblema(PROBLEMA_ID);
    }

}