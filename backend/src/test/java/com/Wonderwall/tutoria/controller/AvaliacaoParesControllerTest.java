package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.avaliacaopar.AvaliacaoParesLoteRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.NotaColegaRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AvaliacaoParResponseDTO;
import com.Wonderwall.tutoria.entity.AvaliacaoPar;
import com.Wonderwall.tutoria.entity.Sessao;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.service.AvaliacaoParService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Testa o contrato HTTP do controller (rota, status, validação e origem do ID
 * do aluno).
 * A regra de acesso ({@code @PreAuthorize}) é testada em
 * AvaliacaoParesControllerSecurityTest.
 */
@ExtendWith(MockitoExtension.class)
class AvaliacaoParesControllerTest {

    private static final String URL = "/api/sessoes/{sessaoId}/avaliacoes/pares";

    @Mock
    private AvaliacaoParService avaliacaoParService;

    @InjectMocks
    private AvaliacaoParesController controller;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private MockMvc mockMvc;
    private MockedStatic<SecurityUtil> securityUtil;

    private final UUID sessaoId = UUID.randomUUID();
    private final UUID alunoId = UUID.randomUUID();
    private final UUID colegaId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        LocalValidatorFactoryBean validator = new LocalValidatorFactoryBean();
        validator.afterPropertiesSet();

        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setValidator(validator)
                .build();

        securityUtil = mockStatic(SecurityUtil.class);
    }

    @AfterEach
    void tearDown() {
        securityUtil.close();
    }

    @Test
    @DisplayName("Deve retornar 201 com as avaliações salvas")
    void deveRetornar201_quandoRequisicaoValida() throws Exception {
        securityUtil.when(SecurityUtil::getIdUsuarioAutenticado).thenReturn(alunoId);

        // Monta a resposta ANTES do when(...) para não misturar com o stubbing do
        // Mockito
        AvaliacaoParResponseDTO resposta = respostaPara(alunoId, colegaId, "8.50");
        when(avaliacaoParService.submeterAvaliacoesPares(any(), any(), any()))
                .thenReturn(List.of(resposta));

        mockMvc.perform(post(URL, sessaoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(corpo(new NotaColegaRequestDTO(colegaId, new BigDecimal("8.50"), "Ótimo"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].nota").value(8.5));
    }

    @Test
    @DisplayName("Deve usar o ID do usuário autenticado e repassar sessão e lote ao service")
    void deveRepassarAlunoAutenticadoSessaoELote() throws Exception {
        securityUtil.when(SecurityUtil::getIdUsuarioAutenticado).thenReturn(alunoId);
        when(avaliacaoParService.submeterAvaliacoesPares(any(), any(), any())).thenReturn(List.of());

        mockMvc.perform(post(URL, sessaoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(corpo(new NotaColegaRequestDTO(colegaId, new BigDecimal("9.00"), "Boa"))))
                .andExpect(status().isCreated());

        ArgumentCaptor<AvaliacaoParesLoteRequestDTO> captor = ArgumentCaptor
                .forClass(AvaliacaoParesLoteRequestDTO.class);
        verify(avaliacaoParService).submeterAvaliacoesPares(eq(sessaoId), eq(alunoId), captor.capture());

        NotaColegaRequestDTO item = captor.getValue().avaliacoes().get(0);
        assertThat(item.avaliadoId()).isEqualTo(colegaId);
        assertThat(item.nota()).isEqualByComparingTo("9.00");
        assertThat(item.justificativa()).isEqualTo("Boa");
    }

    @Test
    @DisplayName("Deve ignorar um 'avaliadorId' enviado no corpo e usar só o autenticado")
    void deveIgnorarAvaliadorEnviadoNoCorpo() throws Exception {
        securityUtil.when(SecurityUtil::getIdUsuarioAutenticado).thenReturn(alunoId);
        when(avaliacaoParService.submeterAvaliacoesPares(any(), any(), any())).thenReturn(List.of());

        UUID outroAluno = UUID.randomUUID();
        String json = """
                {"avaliadorId":"%s","avaliacoes":[{"avaliadoId":"%s","nota":7.0}]}
                """.formatted(outroAluno, colegaId);

        mockMvc.perform(post(URL, sessaoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
                .andExpect(status().isCreated());

        verify(avaliacaoParService).submeterAvaliacoesPares(eq(sessaoId), eq(alunoId), any());
    }

    @Test
    @DisplayName("Deve retornar 400 quando a lista de avaliações está vazia")
    void deveRetornar400_quandoListaVazia() throws Exception {
        mockMvc.perform(post(URL, sessaoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"avaliacoes\":[]}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(avaliacaoParService);
    }

    @Test
    @DisplayName("Deve retornar 400 quando a lista de avaliações é nula")
    void deveRetornar400_quandoListaNula() throws Exception {
        mockMvc.perform(post(URL, sessaoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(avaliacaoParService);
    }

    @Test
    @DisplayName("Deve retornar 400 quando um item não informa o colega avaliado")
    void deveRetornar400_quandoAvaliadoIdNulo() throws Exception {
        mockMvc.perform(post(URL, sessaoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"avaliacoes\":[{\"nota\":8.0}]}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(avaliacaoParService);
    }

    @Test
    @DisplayName("Deve retornar 400 quando um item não informa a nota")
    void deveRetornar400_quandoNotaNula() throws Exception {
        String json = "{\"avaliacoes\":[{\"avaliadoId\":\"%s\"}]}".formatted(colegaId);

        mockMvc.perform(post(URL, sessaoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(avaliacaoParService);
    }

    @Test
    @DisplayName("Deve retornar 400 quando a nota está fora da faixa permitida")
    void deveRetornar400_quandoNotaForaDaFaixa() throws Exception {
        for (String nota : List.of("-0.5", "10.5")) {
            String json = "{\"avaliacoes\":[{\"avaliadoId\":\"%s\",\"nota\":%s}]}".formatted(colegaId, nota);

            mockMvc.perform(post(URL, sessaoId)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json))
                    .andExpect(status().isBadRequest());
        }

        verifyNoInteractions(avaliacaoParService);
    }

    @Test
    @DisplayName("Deve retornar 400 quando o ID da sessão na URL não é um UUID")
    void deveRetornar400_quandoSessaoIdInvalido() throws Exception {
        mockMvc.perform(post(URL, "nao-e-uuid")
                .contentType(MediaType.APPLICATION_JSON)
                .content(corpo(new NotaColegaRequestDTO(colegaId, BigDecimal.ONE, null))))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(avaliacaoParService);
    }

    @Test
    @DisplayName("Deve retornar 400 quando o corpo não é um JSON válido")
    void deveRetornar400_quandoJsonMalformado() throws Exception {
        mockMvc.perform(post(URL, sessaoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{avaliacoes:"))
                .andExpect(status().isBadRequest());

        verify(avaliacaoParService, never()).submeterAvaliacoesPares(any(), any(), any());
    }

    @Test
    @DisplayName("Deve retornar 415 quando o Content-Type não é JSON")
    void deveRetornar415_quandoContentTypeInvalido() throws Exception {
        mockMvc.perform(post(URL, sessaoId)
                .contentType(MediaType.TEXT_PLAIN)
                .content("qualquer coisa"))
                .andExpect(status().isUnsupportedMediaType());

        verifyNoInteractions(avaliacaoParService);
    }

    // ------------------------------------------------------------------ helpers

    private String corpo(NotaColegaRequestDTO... itens) throws Exception {
        return objectMapper.writeValueAsString(new AvaliacaoParesLoteRequestDTO(List.of(itens)));
    }

    private AvaliacaoParResponseDTO respostaPara(UUID avaliadorId, UUID avaliadoId, String nota) {
        Usuario avaliador = new Usuario();
        avaliador.setId(avaliadorId);
        Usuario avaliado = new Usuario();
        avaliado.setId(avaliadoId);
        Sessao sessaoDaAvaliacao = new Sessao();
        sessaoDaAvaliacao.setId(sessaoId);

        AvaliacaoPar a = new AvaliacaoPar();
        a.setSessao(sessaoDaAvaliacao);
        a.setAvaliador(avaliador);
        a.setAvaliado(avaliado);
        a.setNota(new BigDecimal(nota));
        a.setDataSubmissao(LocalDateTime.of(2026, 10, 1, 14, 0));
        return AvaliacaoParResponseDTO.toDTO(a);
    }
}