package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.turma.AtualizarTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.CriarTurmaDTO;
import com.Wonderwall.tutoria.dto.response.turma.CriterioTurmaConfiguradoResponseDTO;
import com.Wonderwall.tutoria.dto.response.turma.RubricaTurmaConfiguradaResponseDTO;
import com.Wonderwall.tutoria.dto.response.turma.TurmaResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.TokenService;
import com.Wonderwall.tutoria.service.TurmaService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.AfterEach;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(TurmaController.class)
@AutoConfigureMockMvc(addFilters = false)
class TurmaControllerTest {

    private static final String URL = "/api/turmas";
    private static final UUID TUTOR_ID = UUID.fromString("77777777-7777-7777-7777-777777777777");
    private static final UUID TURMA_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID MODELO_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");
    private static final UUID CRITERIO_1_ID = UUID.fromString("33333333-3333-3333-3333-333333333333");
    private static final UUID CRITERIO_2_ID = UUID.fromString("44444444-4444-4444-4444-444444444444");
    private static final UUID RUBRICA_1_ID = UUID.fromString("55555555-5555-5555-5555-555555555555");
    private static final UUID NOVO_MODELO_ID = UUID.fromString("66666666-6666-6666-6666-666666666666");

    @Autowired
    MockMvc mockMvc;

    @MockitoBean TurmaService turmaService;
    @MockitoBean TokenService tokenService;
    @MockitoBean UserRepository userRepository;

    @BeforeEach
    void autenticarTutor() {
        Usuario tutor = new Usuario();
        tutor.setId(TUTOR_ID);
        tutor.setTipo(Role.TUTOR);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(tutor, null, tutor.getAuthorities()));
    }

    @AfterEach
    void limparAutenticacao() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void deveCriarTurmaComPesosDosCriteriosConfigurados() throws Exception {
        when(turmaService.criar(any(CriarTurmaDTO.class), eq(TUTOR_ID))).thenReturn(turmaResponse());

        mockMvc.perform(post(URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requisicaoCriacaoComPesos()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(TURMA_ID.toString()));

        ArgumentCaptor<CriarTurmaDTO> captor = ArgumentCaptor.forClass(CriarTurmaDTO.class);
        verify(turmaService).criar(captor.capture(), eq(TUTOR_ID));
        assertThat(captor.getValue().modeloEstruturalId()).isEqualTo(MODELO_ID);
        assertThat(captor.getValue().criteriosConfigurados())
                .extracting(criterio -> criterio.peso())
                .containsExactly(new BigDecimal("40"), new BigDecimal("60"));
    }

    @Test
    void deveRejeitarCriacaoComPesoDeCriterioAusente() throws Exception {
        mockMvc.perform(post(URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requisicaoCriacaoComPesoAusente()))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(turmaService);
    }

    @Test
    void deveAtualizarPesosETextosDasRubricasDaTurma() throws Exception {
        when(turmaService.atualizar(eq(TURMA_ID), any(AtualizarTurmaDTO.class), eq(TUTOR_ID))).thenReturn(turmaResponse());

        mockMvc.perform(put(URL + "/{id}", TURMA_ID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requisicaoEdicaoComRubricas()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Turma PBL 2026.2"));

        ArgumentCaptor<AtualizarTurmaDTO> captor = ArgumentCaptor.forClass(AtualizarTurmaDTO.class);
        verify(turmaService).atualizar(eq(TURMA_ID), captor.capture(), eq(TUTOR_ID));
        assertThat(captor.getValue().nomeDisciplina()).isEqualTo("PBL");
        assertThat(captor.getValue().criteriosConfigurados()).hasSize(2);
        assertThat(captor.getValue().criteriosConfigurados().getFirst().rubricas().getFirst().descricaoCustomizada())
                .isEqualTo("Ainda não demonstra a competência.");
    }

    @Test
    void deveRejeitarEdicaoComTextoDeRubricaVazio() throws Exception {
        mockMvc.perform(put(URL + "/{id}", TURMA_ID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requisicaoEdicaoComTextoVazio()))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(turmaService);
    }

    @Test
    void deveRetornarConfiguracaoDaTurmaComRubricasPersonalizadas() throws Exception {
        when(turmaService.buscarConfiguracaoAvaliacao(TURMA_ID, TUTOR_ID)).thenReturn(List.of(
                new CriterioTurmaConfiguradoResponseDTO(
                        CRITERIO_1_ID, "Resolução de problemas", "Descrição", new BigDecimal("40"), List.of(
                        new RubricaTurmaConfiguradaResponseDTO(RUBRICA_1_ID, 1,
                                "Texto personalizado", BigDecimal.ZERO)))
        ));

        mockMvc.perform(get(URL + "/{id}/configuracao-avaliacao", TURMA_ID))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].peso").value(40))
                .andExpect(jsonPath("$[0].rubricas[0].descricaoCustomizada").value("Texto personalizado"));

        verify(turmaService).buscarConfiguracaoAvaliacao(TURMA_ID, TUTOR_ID);
    }

    @Test
    void deveAtualizarTurmaRecebendoNovoModeloEstruturalParaSubstituicao() throws Exception {
        when(turmaService.atualizar(eq(TURMA_ID), any(AtualizarTurmaDTO.class), eq(TUTOR_ID))).thenReturn(turmaResponse());

        mockMvc.perform(put(URL + "/{id}", TURMA_ID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requisicaoEdicaoTrocandoModelo()))
                .andExpect(status().isOk());

        ArgumentCaptor<AtualizarTurmaDTO> captor = ArgumentCaptor.forClass(AtualizarTurmaDTO.class);
        verify(turmaService).atualizar(eq(TURMA_ID), captor.capture(), eq(TUTOR_ID));

        // Verifica se o controller capturou o UUID opcional e passou para o DTO
        assertThat(captor.getValue().modeloId()).isEqualTo(NOVO_MODELO_ID);
    }

    private TurmaResponseDTO turmaResponse() {
        return new TurmaResponseDTO(TURMA_ID, "Turma PBL 2026.2", "PBL", null, null,
                LocalDate.parse("2026-08-01"), LocalDate.parse("2026-12-15"), 60,
                "ABC123", true, false, true, true, 60.0, 20.0, 20.0,
                java.math.BigDecimal.ONE, null, null, MODELO_ID);
    }

    private String requisicaoCriacaoComPesos() {
        return """
                {"nome":"Turma PBL 2026.2","nomeDisciplina":"PBL","dataInicioPeriodo":"2026-08-01",
                 "dataFimPeriodo":"2026-12-15","cargaHoraria":60,"modeloEstruturalId":"%s",
                 "criteriosConfigurados":[
                   {"criterioModeloId":"%s","peso":40,"ehBonus":false},
                   {"criterioModeloId":"%s","peso":60,"ehBonus":false}],
                 "pesoTutor":60,"pesoAutovaliacao":20,"pesoAvaliacaoPares":20,
                 "autoavaliacao":true,"avaliacaoPares":true}
                """.formatted(MODELO_ID, CRITERIO_1_ID, CRITERIO_2_ID);
    }

    private String requisicaoCriacaoComPesoAusente() {
        return requisicaoCriacaoComPesos().replace("\"peso\":40,", "");
    }

    private String requisicaoEdicaoComRubricas() {
        return """
                {"nome":"Turma PBL 2026.2","nomeDisciplina":"PBL","dataInicioPeriodo":"2026-08-01","dataFimPeriodo":"2026-12-15",
                 "cargaHoraria":60,"pesoTutor":60,"pesoAutovaliacao":20,"pesoAvaliacaoPares":20,
                 "autoavaliacao":true,"avaliacaoPares":true,"ativa":true,
                 "criteriosConfigurados":[
                   {"criterioModeloId":"%s","peso":40,"ehBonus":false,"rubricas":[
                     {"rubricaModeloId":"%s","nivelOrdem":1,"descricaoCustomizada":"Ainda não demonstra a competência.","percentual":0}]},
                   {"criterioModeloId":"%s","peso":60,"ehBonus":false,"rubricas":[
                     {"rubricaModeloId":"%s","nivelOrdem":1,"descricaoCustomizada":"Contribui com segurança.","percentual":0}]}]}
                """.formatted(CRITERIO_1_ID, RUBRICA_1_ID, CRITERIO_2_ID, RUBRICA_1_ID);
    }

    private String requisicaoEdicaoComTextoVazio() {
        return requisicaoEdicaoComRubricas().replace("Ainda não demonstra a competência.", " ");
    }

    private String requisicaoEdicaoTrocandoModelo() {
        return """
                {"nome":"Turma PBL 2026.2","nomeDisciplina":"PBL","dataInicioPeriodo":"2026-08-01","dataFimPeriodo":"2026-12-15",
                 "cargaHoraria":60,"pesoTutor":60,"pesoAutovaliacao":20,"pesoAvaliacaoPares":20,
                 "autoavaliacao":true,"avaliacaoPares":true,"ativa":true,
                 "modeloId":"%s",
                 "criteriosConfigurados":[
                   {"criterioModeloId":"%s","peso":100,"ehBonus":false}
                 ]}
                """.formatted(NOVO_MODELO_ID, CRITERIO_1_ID);
    }

}
