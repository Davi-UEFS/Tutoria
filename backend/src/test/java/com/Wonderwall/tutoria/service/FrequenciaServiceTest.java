package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.frequencia.FrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.frequencia.ItemFrequenciaResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.FrequenciaMapper;
import com.Wonderwall.tutoria.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FrequenciaServiceTest {

    @Mock
    private ParticipacaoSessaoRepository participacaoSessaoRepository;

    @Mock
    private TurmaRepository turmaRepository;

    @Mock
    private ProblemaRepository problemaRepository;

    @Mock
    private SessaoRepository sessaoRepository;

    @Mock
    private InscricaoRepository inscricaoRepository;

    @Mock
    private FrequenciaMapper frequenciaMapper;

    @InjectMocks
    private FrequenciaService frequenciaService;

    private UUID alunoId;
    private UUID turmaId;
    private UUID problemaId;
    private UUID sessaoId;

    private Turma turma;
    private Problema problema;
    private Sessao sessao;
    private ParticipacaoSessao participacao;
    private ItemFrequenciaResponseDTO itemResponse;

    @BeforeEach
    void setUp() {

        alunoId = UUID.randomUUID();
        turmaId = UUID.randomUUID();
        problemaId = UUID.randomUUID();
        sessaoId = UUID.randomUUID();

        turma = new Turma();
        turma.setId(turmaId);

        problema = new Problema();
        problema.setId(problemaId);
        problema.setTurma(turma);

        sessao = new Sessao();
        sessao.setId(sessaoId);
        sessao.setProblema(problema);
        sessao.setStatus(StatusSessao.CONCLUIDA);
        sessao.setHorarioChamadaRealizada(LocalDateTime.now());
        sessao.setDataPlanejada(LocalDate.now());

        participacao = new ParticipacaoSessao();
        participacao.setId(UUID.randomUUID());
        participacao.setSessao(sessao);
        participacao.setPresente(true);
        participacao.setFaltaJustificada(false);

        itemResponse = new ItemFrequenciaResponseDTO(
                sessaoId,
                problemaId,
                "Problema 1",
                sessao.getDataPlanejada(),
                sessao.getHorarioChamadaRealizada(),
                true,
                false
        );
    }

    @Test
    void tutorConsultaFrequenciaHistoricaDeAlunoQueSaiu() {
        Usuario tutor = new Usuario();
        tutor.setId(UUID.randomUUID());
        turma.setProfessor(tutor);
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        when(inscricaoRepository.existsByAluno_IdAndTurma_Id(alunoId, turmaId)).thenReturn(true);
        when(participacaoSessaoRepository
                .findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, alunoId, StatusSessao.CONCLUIDA)).thenReturn(List.of(participacao));
        when(participacaoSessaoRepository
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA)).thenReturn(List.of(participacao));
        when(frequenciaMapper.toResponse(participacao)).thenReturn(itemResponse);

        assertEquals(1, frequenciaService.buscarFrequenciaDaTurma(turmaId, alunoId, tutor.getId()).resumo().totalSessoes());
        assertEquals(1, frequenciaService.buscarFrequenciaDoProblema(problemaId, alunoId, tutor.getId()).resumo().totalSessoes());
        assertThrows(AutorizacaoInvalidaException.class,
                () -> frequenciaService.buscarFrequenciaDaTurma(turmaId, alunoId));
    }

    @Test
    void consultaHistoricaDaFrequenciaRecusaOutroTutor() {
        Usuario tutor = new Usuario();
        tutor.setId(UUID.randomUUID());
        turma.setProfessor(tutor);
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));

        assertThrows(AutorizacaoInvalidaException.class,
                () -> frequenciaService.buscarFrequenciaDaTurma(turmaId, alunoId, UUID.randomUUID()));
        verifyNoInteractions(participacaoSessaoRepository);
    }

    // =========================================================
    // buscarFrequenciaDaSessao
    // =========================================================

    @Test
    void deveBuscarFrequenciaDaSessaoComSucesso() {

        when(sessaoRepository.findById(sessaoId))
                .thenReturn(Optional.of(sessao));

        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, turmaId))
                .thenReturn(true);

        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(
                sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));

        when(frequenciaMapper.toResponse(participacao))
                .thenReturn(itemResponse);

        ItemFrequenciaResponseDTO resultado =
                frequenciaService.buscarFrequenciaDaSessao(sessaoId, alunoId);

        assertNotNull(resultado);
        assertEquals(itemResponse, resultado);

        verify(sessaoRepository).findById(sessaoId);

        verify(inscricaoRepository)
                .existsByAluno_IdAndTurma_IdAndAtivaTrue(
                        alunoId, turmaId);

        verify(participacaoSessaoRepository)
                .findBySessao_IdAndAluno_Id(sessaoId, alunoId);

        verify(frequenciaMapper).toResponse(participacao);
    }

    @Test
    void deveLancarExcecaoQuandoSessaoNaoExiste() {

        when(sessaoRepository.findById(sessaoId))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> frequenciaService.buscarFrequenciaDaSessao(
                        sessaoId, alunoId)
        );

        verify(sessaoRepository).findById(sessaoId);

        verifyNoInteractions(
                inscricaoRepository,
                participacaoSessaoRepository,
                frequenciaMapper
        );
    }

    @Test
    void deveLancarExcecaoQuandoAlunoNaoPertenceATurma() {

        when(sessaoRepository.findById(sessaoId))
                .thenReturn(Optional.of(sessao));

        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, turmaId))
                .thenReturn(false);

        assertThrows(
                AutorizacaoInvalidaException.class,
                () -> frequenciaService.buscarFrequenciaDaSessao(
                        sessaoId, alunoId)
        );

        verify(inscricaoRepository)
                .existsByAluno_IdAndTurma_IdAndAtivaTrue(
                        alunoId, turmaId);

        verifyNoInteractions(
                participacaoSessaoRepository,
                frequenciaMapper
        );
    }

    @Test
    void deveLancarExcecaoQuandoSessaoNaoEstaConcluida() {

        sessao.setStatus(StatusSessao.EM_ANDAMENTO);

        when(sessaoRepository.findById(sessaoId))
                .thenReturn(Optional.of(sessao));

        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, turmaId))
                .thenReturn(true);

        assertThrows(
                RegraDeNegocioException.class,
                () -> frequenciaService.buscarFrequenciaDaSessao(
                        sessaoId, alunoId)
        );

        verifyNoInteractions(
                participacaoSessaoRepository,
                frequenciaMapper
        );
    }

    @Test
    void deveLancarExcecaoQuandoSessaoNaoPossuiChamada() {

        sessao.setHorarioChamadaRealizada(null);

        when(sessaoRepository.findById(sessaoId))
                .thenReturn(Optional.of(sessao));

        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, turmaId))
                .thenReturn(true);

        assertThrows(
                RegraDeNegocioException.class,
                () -> frequenciaService.buscarFrequenciaDaSessao(
                        sessaoId, alunoId)
        );

        verifyNoInteractions(
                participacaoSessaoRepository,
                frequenciaMapper
        );
    }

    @Test
    void deveLancarExcecaoQuandoChamadaNaoExiste() {

        when(sessaoRepository.findById(sessaoId))
                .thenReturn(Optional.of(sessao));

        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, turmaId))
                .thenReturn(true);

        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(
                sessaoId, alunoId))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> frequenciaService.buscarFrequenciaDaSessao(
                        sessaoId, alunoId)
        );

        verify(frequenciaMapper, never()).toResponse(any());
    }

    // =========================================================
    // buscarFrequenciaDoProblema
    // =========================================================

    @Test
    void deveBuscarFrequenciaDoProblemaComSucesso() {

        when(problemaRepository.findById(problemaId))
                .thenReturn(Optional.of(problema));

        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, turmaId))
                .thenReturn(true);

        when(participacaoSessaoRepository
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(participacao));

        FrequenciaResponseDTO resultado =
                frequenciaService.buscarFrequenciaDoProblema(
                        problemaId, alunoId);

        assertNotNull(resultado);
        assertNotNull(resultado.resumo());
        assertNotNull(resultado.historico());

        assertEquals(1, resultado.resumo().totalSessoes());
        assertEquals(1, resultado.resumo().presencas());
        assertEquals(0, resultado.resumo().faltas());
        assertEquals(0, resultado.resumo().faltasJustificadas());
        assertEquals(100.0, resultado.resumo().percentualFrequencia());

        verify(participacaoSessaoRepository)
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA);
    }

    @Test
    void deveLancarExcecaoQuandoProblemaNaoExiste() {

        when(problemaRepository.findById(problemaId))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> frequenciaService.buscarFrequenciaDoProblema(
                        problemaId, alunoId)
        );

        verifyNoInteractions(
                inscricaoRepository,
                participacaoSessaoRepository,
                frequenciaMapper
        );
    }

    @Test
    void deveLancarExcecaoQuandoAlunoNaoPertenceAoProblema() {

        when(problemaRepository.findById(problemaId))
                .thenReturn(Optional.of(problema));

        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, turmaId))
                .thenReturn(false);

        assertThrows(
                AutorizacaoInvalidaException.class,
                () -> frequenciaService.buscarFrequenciaDoProblema(
                        problemaId, alunoId)
        );

        verifyNoInteractions(
                participacaoSessaoRepository,
                frequenciaMapper
        );
    }

    // =========================================================
    // buscarFrequenciaDaTurma
    // =========================================================

    @Test
    void deveBuscarFrequenciaDaTurmaComSucesso() {

        when(turmaRepository.findById(turmaId))
                .thenReturn(Optional.of(turma));

        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, turmaId))
                .thenReturn(true);

        when(participacaoSessaoRepository
                .findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, alunoId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(participacao));

        FrequenciaResponseDTO resultado =
                frequenciaService.buscarFrequenciaDaTurma(
                        turmaId, alunoId);

        assertNotNull(resultado);

        assertEquals(1, resultado.resumo().totalSessoes());
        assertEquals(1, resultado.resumo().presencas());
        assertEquals(100.0, resultado.resumo().percentualFrequencia());

        verify(participacaoSessaoRepository)
                .findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, alunoId, StatusSessao.CONCLUIDA);
    }

    @Test
    void deveLancarExcecaoQuandoTurmaNaoExiste() {

        when(turmaRepository.findById(turmaId))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> frequenciaService.buscarFrequenciaDaTurma(
                        turmaId, alunoId)
        );

        verifyNoInteractions(
                inscricaoRepository,
                participacaoSessaoRepository,
                frequenciaMapper
        );
    }

    @Test
    void deveLancarExcecaoQuandoAlunoNaoPertenceATurmaNaFrequenciaDaTurma() {

        when(turmaRepository.findById(turmaId))
                .thenReturn(Optional.of(turma));

        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, turmaId))
                .thenReturn(false);

        assertThrows(
                AutorizacaoInvalidaException.class,
                () -> frequenciaService.buscarFrequenciaDaTurma(
                        turmaId, alunoId)
        );

        verifyNoInteractions(
                participacaoSessaoRepository,
                frequenciaMapper
        );
    }

    // =========================================================
    // buscarFrequenciaGeral
    // =========================================================

    @Test
    void deveBuscarFrequenciaGeralConsiderandoApenasTurmasComInscricaoAtiva() {

        UUID turmaAtivaId = UUID.randomUUID();
        UUID turmaInativaId = UUID.randomUUID();

        Turma turmaAtiva = new Turma();
        turmaAtiva.setId(turmaAtivaId);

        Turma turmaInativa = new Turma();
        turmaInativa.setId(turmaInativaId);

        Problema problemaAtivo = new Problema();
        problemaAtivo.setId(UUID.randomUUID());
        problemaAtivo.setTurma(turmaAtiva);

        Problema problemaInativo = new Problema();
        problemaInativo.setId(UUID.randomUUID());
        problemaInativo.setTurma(turmaInativa);

        Sessao sessaoAtiva = new Sessao();
        sessaoAtiva.setId(UUID.randomUUID());
        sessaoAtiva.setProblema(problemaAtivo);
        sessaoAtiva.setStatus(StatusSessao.CONCLUIDA);
        sessaoAtiva.setHorarioChamadaRealizada(LocalDateTime.now());
        sessaoAtiva.setDataPlanejada(LocalDate.now());

        Sessao sessaoInativa = new Sessao();
        sessaoInativa.setId(UUID.randomUUID());
        sessaoInativa.setProblema(problemaInativo);
        sessaoInativa.setStatus(StatusSessao.CONCLUIDA);
        sessaoInativa.setHorarioChamadaRealizada(LocalDateTime.now());
        sessaoInativa.setDataPlanejada(LocalDate.now());

        ParticipacaoSessao chamadaAtiva = new ParticipacaoSessao();
        chamadaAtiva.setSessao(sessaoAtiva);
        chamadaAtiva.setPresente(true);
        chamadaAtiva.setFaltaJustificada(false);

        ParticipacaoSessao chamadaInativa = new ParticipacaoSessao();
        chamadaInativa.setSessao(sessaoInativa);
        chamadaInativa.setPresente(false);
        chamadaInativa.setFaltaJustificada(false);

        Inscricao inscricaoAtiva = new Inscricao();
        inscricaoAtiva.setTurma(turmaAtiva);
        inscricaoAtiva.setAtiva(true);

        when(participacaoSessaoRepository
                .findByAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        alunoId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(chamadaAtiva, chamadaInativa));

        when(inscricaoRepository.findByAluno_IdAndAtivaTrue(alunoId))
                .thenReturn(List.of(inscricaoAtiva));

        FrequenciaResponseDTO resultado =
                frequenciaService.buscarFrequenciaGeral(alunoId);

        assertNotNull(resultado);

        assertEquals(1, resultado.resumo().totalSessoes());
        assertEquals(1, resultado.resumo().presencas());
        assertEquals(0, resultado.resumo().faltas());
        assertEquals(100.0, resultado.resumo().percentualFrequencia());

        verify(inscricaoRepository)
                .findByAluno_IdAndAtivaTrue(alunoId);
    }

    @Test
    void deveRetornarFrequenciaVaziaQuandoAlunoNaoPossuiInscricoesAtivas() {

        when(participacaoSessaoRepository
                .findByAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        alunoId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(participacao));

        when(inscricaoRepository.findByAluno_IdAndAtivaTrue(alunoId))
                .thenReturn(List.of());

        FrequenciaResponseDTO resultado =
                frequenciaService.buscarFrequenciaGeral(alunoId);

        assertNotNull(resultado);

        assertEquals(0, resultado.resumo().totalSessoes());
        assertEquals(0, resultado.resumo().presencas());
        assertEquals(0, resultado.resumo().faltas());
        assertEquals(0, resultado.resumo().faltasJustificadas());
        assertEquals(0.0, resultado.resumo().percentualFrequencia());

        assertTrue(resultado.historico().isEmpty());
    }

    // =========================================================
    // Cálculo do resumo
    // =========================================================

    @Test
    void deveCalcularCorretamentePresencasFaltasEFaltasJustificadas() {

        ParticipacaoSessao presenca = new ParticipacaoSessao();
        presenca.setSessao(sessao);
        presenca.setPresente(true);
        presenca.setFaltaJustificada(false);

        ParticipacaoSessao falta = new ParticipacaoSessao();
        falta.setSessao(sessao);
        falta.setPresente(false);
        falta.setFaltaJustificada(false);

        ParticipacaoSessao faltaJustificada = new ParticipacaoSessao();
        faltaJustificada.setSessao(sessao);
        faltaJustificada.setPresente(false);
        faltaJustificada.setFaltaJustificada(true);

        when(problemaRepository.findById(problemaId))
                .thenReturn(Optional.of(problema));

        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, turmaId))
                .thenReturn(true);

        when(participacaoSessaoRepository
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(
                        presenca,
                        falta,
                        faltaJustificada
                ));

        FrequenciaResponseDTO resultado =
                frequenciaService.buscarFrequenciaDoProblema(
                        problemaId, alunoId);

        assertEquals(3, resultado.resumo().totalSessoes());
        assertEquals(1, resultado.resumo().presencas());
        assertEquals(2, resultado.resumo().faltas());
        assertEquals(1, resultado.resumo().faltasJustificadas());

        assertEquals(33.3, resultado.resumo().percentualFrequencia());
    }
}