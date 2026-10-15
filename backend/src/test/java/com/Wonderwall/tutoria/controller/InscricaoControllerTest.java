package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.InscricaoService;
import com.Wonderwall.tutoria.service.TokenService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.data.domain.*;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Testa só a camada web: rotas, binding (JSON, path, query), validação, paginação e status HTTP.
// Autorização (@PreAuthorize) NÃO é testada aqui: ver observações no final.
@WebMvcTest(InscricaoController.class)
@AutoConfigureMockMvc(addFilters = false)
class InscricaoControllerTest {

    private static final String URL_INSCRICAO = "/api/turmas/inscricao";
    private static final String URL_MINHAS_TURMAS = "/api/me/turmas";

    private static final UUID USUARIO_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID TURMA_ID   = UUID.fromString("22222222-2222-2222-2222-222222222222");
    private static final UUID ALUNO_ID   = UUID.fromString("33333333-3333-3333-3333-333333333333");

    @Autowired MockMvc mockMvc;
    @MockitoBean InscricaoService inscricaoService;

    @MockitoBean TokenService tokenService;
    @MockitoBean UserRepository userRepository;

    // O controller chama SecurityUtil.getIdUsuarioAutenticado() (estático). Como addFilters = false,
    // não há SecurityContext, então mockamos o estático. Funciona porque o MockMvc roda na mesma thread.
    @BeforeEach
    void autenticar() {
        Usuario usuarioAutenticado = new Usuario();
        usuarioAutenticado.setId(USUARIO_ID);
        usuarioAutenticado.setEmail("davi@uefs.br");
        usuarioAutenticado.setAtivo(true);

        // Agora coloca o usuario completo, pois o getUsuarioAutenticado
        // espera um Usuario pra puxar o ID. Antes puxava
        // com base no email, que nao e mais usado.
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

    private <T> Page<T> paginaVazia() {
        return new PageImpl<>(List.of(), PageRequest.of(0, 10), 0);
    }

    // =====================================================================
    // POST /api/turmas/inscricao
    // =====================================================================

    @Test
    void deveIngressarEmTurmaERetornar201() throws Exception {
        mockMvc.perform(post(URL_INSCRICAO)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"codigoConvite": "ABC123"}
                                """))
                .andExpect(status().isCreated());

        // Código vem do body; id vem do usuário autenticado
        verify(inscricaoService).ingressarEmTurma("ABC123", USUARIO_ID);
    }


    @ParameterizedTest
    @ValueSource(strings = {
            "{}",
            "{\"codigoConvite\": null}",
            "{\"codigoConvite\": \"\"}",
            "{\"codigoConvite\": \"   \"}"
    })
    void naoDeveIngressarComCodigoConviteInvalido(String json) throws Exception {
        mockMvc.perform(post(URL_INSCRICAO)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(inscricaoService);
    }

    @Test
    void naoDeveIngressarSemCorpo() throws Exception {
        mockMvc.perform(post(URL_INSCRICAO)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(inscricaoService);
    }

    @Test
    void naoDeveIngressarComJsonMalformado() throws Exception {
        mockMvc.perform(post(URL_INSCRICAO)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{codigoConvite: "))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(inscricaoService);
    }

    @Test
    void deveRejeitarContentTypeNaoJsonComo415() throws Exception {
        mockMvc.perform(post(URL_INSCRICAO)
                        .contentType(MediaType.TEXT_PLAIN)
                        .content("ABC123"))
                .andExpect(status().isUnsupportedMediaType());

        verifyNoInteractions(inscricaoService);
    }

    @Test
    void deveRetornarErro409QuandoRegraDeNegocioFalhaAoIngressar() throws Exception {
        when(inscricaoService.ingressarEmTurma(any(), any()))
                .thenThrow(new RegraDeNegocioException("Aluno já presente nesta turma"));

        mockMvc.perform(post(URL_INSCRICAO)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"codigoConvite\": \"ABC123\"}"))
                .andExpect(status().isConflict());
    }

    // =====================================================================
    // GET /api/me/turmas
    // =====================================================================

    @Test
    void deveListarMinhasTurmasComPadroesQuandoSemParametros() throws Exception {
        when(inscricaoService.listarTurmas(any(), anyBoolean(), any(Pageable.class)))
                .thenReturn(paginaVazia());

        mockMvc.perform(get(URL_MINHAS_TURMAS))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());

        var pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(inscricaoService).listarTurmas(eq(USUARIO_ID), eq(true), pageableCaptor.capture());

        // @PageableDefault sem argumentos = página 0, tamanho 10, por data de ingresso ASC
        assertEquals(0, pageableCaptor.getValue().getPageNumber());
        assertEquals(10, pageableCaptor.getValue().getPageSize());
        assertEquals(Sort.Direction.ASC, pageableCaptor.getValue().getSort().getOrderFor("dataIngresso").getDirection());
    }

    @Test
    void deveRepassarFlagAtivaEParametrosDePaginacao() throws Exception {
        when(inscricaoService.listarTurmas(any(), anyBoolean(), any(Pageable.class)))
                .thenReturn(paginaVazia());

        mockMvc.perform(get(URL_MINHAS_TURMAS)
                        .param("ativa", "true")
                        .param("page", "2")
                        .param("size", "5"))
                .andExpect(status().isOk());

        var pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(inscricaoService).listarTurmas(eq(USUARIO_ID), eq(true), pageableCaptor.capture());

        assertEquals(2, pageableCaptor.getValue().getPageNumber());
        assertEquals(5, pageableCaptor.getValue().getPageSize());
    }

    @Test
    void naoDeveListarMinhasTurmasComFlagAtivaInvalida() throws Exception {
        mockMvc.perform(get(URL_MINHAS_TURMAS).param("ativa", "talvez"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(inscricaoService);
    }

    // =====================================================================
    // GET /api/turmas/{turmaId}/alunos
    // =====================================================================

    @Test
    void deveListarAlunosDaTurmaRepassandoIdsEPaginacao() throws Exception {
        when(inscricaoService.listarAlunosDaTurma(any(), any(), any(Pageable.class)))
                .thenReturn(this.paginaVazia());

        mockMvc.perform(get("/api/turmas/{turmaId}/alunos", TURMA_ID)
                        .param("page", "1")
                        .param("size", "15"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());

        var pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(inscricaoService).listarAlunosDaTurma(eq(TURMA_ID), eq(USUARIO_ID), pageableCaptor.capture());

        assertEquals(1, pageableCaptor.getValue().getPageNumber());
        assertEquals(15, pageableCaptor.getValue().getPageSize());
    }

    @Test
    void naoDeveListarAlunosComTurmaIdQueNaoEUuid() throws Exception {
        mockMvc.perform(get("/api/turmas/{turmaId}/alunos", "nao-e-uuid"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(inscricaoService);
    }

    // =====================================================================
    // DELETE /api/turmas/{turmaId}/alunos/{alunoId}  (tutor expulsa aluno)
    // =====================================================================

    @Test
    void deveExpulsarAlunoERetornar204() throws Exception {
        mockMvc.perform(delete("/api/turmas/{turmaId}/alunos/{alunoId}", TURMA_ID, ALUNO_ID))
                .andExpect(status().isNoContent());

        verify(inscricaoService).expulsarAluno(ALUNO_ID, TURMA_ID, USUARIO_ID);
    }

    @Test
    void naoDeveExpulsarComIdsQueNaoSaoUuid() throws Exception {
        mockMvc.perform(delete("/api/turmas/{turmaId}/alunos/{alunoId}", TURMA_ID, "xyz"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(delete("/api/turmas/{turmaId}/alunos/{alunoId}", "xyz", ALUNO_ID))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(inscricaoService);
    }

    // =====================================================================
    // DELETE /api/turmas/{turmaId}/inscricao  (aluno sai da turma)
    // =====================================================================

    @Test
    void deveSairDaTurmaERetornar204() throws Exception {
        mockMvc.perform(delete("/api/turmas/{turmaId}/inscricao", TURMA_ID))
                .andExpect(status().isNoContent());

        // Assinatura: removerInscricao(alunoId, turmaId)
        verify(inscricaoService).removerInscricao(USUARIO_ID, TURMA_ID);
    }

    @Test
    void naoDeveSairDaTurmaComIdQueNaoEUuid() throws Exception {
        mockMvc.perform(delete("/api/turmas/{turmaId}/inscricao", "xyz"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(inscricaoService);
    }

    @Test
    void deveRetornarErro404QuandoSaidaDaTurmaFalha() throws Exception {
        doThrow(new ResourceNotFoundException("Inscrição não encontrada"))
                .when(inscricaoService).removerInscricao(any(), any());

        mockMvc.perform(delete("/api/turmas/{turmaId}/inscricao", TURMA_ID))
                .andExpect(status().isNotFound());
    }

    @Test
    void deveRetornar403QuandoServiceLancaAutorizacaoInvalida() throws Exception {
        doThrow(new AutorizacaoInvalidaException("O usuário não é tutor da turma"))
                .when(inscricaoService).expulsarAluno(any(), any(), any());

        mockMvc.perform(delete("/api/turmas/{t}/alunos/{a}", TURMA_ID, ALUNO_ID))
                .andExpect(status().isForbidden());
    }
}