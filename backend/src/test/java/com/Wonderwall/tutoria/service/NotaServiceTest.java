package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.notas.ItemNotaResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.NotasResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.mapper.NotaMapper;
import com.Wonderwall.tutoria.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mapstruct.factory.Mappers;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotaServiceTest {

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
    private NotaMapper notaMapper;

    @Spy
    private CalculoNotaService calculoNotaService = new CalculoNotaService(
            mock(ParticipacaoSessaoRepository.class), mock(NotaFinalProblemaRepository.class),
            mock(AvaliacaoParRepository.class), mock(NotaCriterioSessaoRepository.class));

    @InjectMocks
    private NotaService notaService;

    private UUID sessaoId;
    private UUID problemaId;
    private UUID turmaId;
    private UUID alunoId;
    private UUID tutorId;
    private UUID outroUsuarioId;

    private Turma turma;
    private Problema problema;
    private Sessao sessao;
    private ParticipacaoSessao participacao;

    @BeforeEach
    void setUp() {
        sessaoId = UUID.randomUUID();
        problemaId = UUID.randomUUID();
        turmaId = UUID.randomUUID();
        alunoId = UUID.randomUUID();
        tutorId = UUID.randomUUID();
        outroUsuarioId = UUID.randomUUID();

        Usuario professor = new Usuario();
        professor.setId(tutorId);

        Usuario aluno = new Usuario();
        aluno.setId(alunoId);

        turma = new Turma();
        turma.setId(turmaId);
        turma.setProfessor(professor);
        turma.setAtiva(true);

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
        participacao.setAluno(aluno);
        participacao.setPresente(true);
        participacao.setFaltaJustificada(false);
        participacao.setNotaTutorSessao(new BigDecimal("8.0"));
        participacao.setNotaSessaoFinal(new BigDecimal("8.5"));
        participacao.setNotaAutoavaliacao(new BigDecimal("9.0"));
        participacao.setNotaAvaliacaoPares(new BigDecimal("8.5"));
    }

    @Test
    void buscarNotaDaSessaoAluno_DeveRetornarNotaComSucesso_QuandoSolicitadoPeloProprioAluno() {
        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.of(sessao));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId)).thenReturn(true);
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));

        ItemNotaResponseDTO mockResponse = mock(ItemNotaResponseDTO.class);
        when(notaMapper.toResponse(participacao, participacao.getNotaTutorSessao())).thenReturn(mockResponse);

        ItemNotaResponseDTO response = notaService.buscarNotaDaSessaoAluno(sessaoId, alunoId, alunoId);

        assertNotNull(response);
        verify(inscricaoRepository).existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId);
        verify(participacaoSessaoRepository).findBySessao_IdAndAluno_Id(sessaoId, alunoId);
    }

    @Test
    void deveBuscarMinhaNotaDaSessao() {
        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.of(sessao));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId)).thenReturn(true);
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));

        ItemNotaResponseDTO mockResponse = mock(ItemNotaResponseDTO.class);
        when(notaMapper.toResponse(participacao, participacao.getNotaTutorSessao())).thenReturn(mockResponse);

        ItemNotaResponseDTO response = notaService.buscarMinhaNotaDaSessao(sessaoId, alunoId);

        assertNotNull(response);
    }

    @Test
    void deveBuscarMinhasNotasDoProblema() {
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId)).thenReturn(true);
        when(participacaoSessaoRepository.findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                problemaId, alunoId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(participacao));

        NotasResponseDTO response = notaService.buscarMinhasNotasDoProblema(problemaId, alunoId);

        assertNotNull(response);
    }

    @Test
    void deveBuscarMinhasNotasDaTurma() {
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId)).thenReturn(true);
        when(participacaoSessaoRepository.findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                turmaId, alunoId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(participacao));

        NotasResponseDTO response = notaService.buscarMinhasNotasDaTurma(turmaId, alunoId);

        assertNotNull(response);
    }

    @Test
    void deveBuscarNotasDoProblemaPorAluno_quandoTutorSolicita() {
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        when(inscricaoRepository.existsByAluno_IdAndTurma_Id(alunoId, turmaId)).thenReturn(true);
        when(participacaoSessaoRepository.findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                problemaId, alunoId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(participacao));

        NotasResponseDTO response = notaService.buscarNotasDoProblemaPorAluno(problemaId, alunoId, tutorId);

        assertNotNull(response);
    }

    @Test
    void deveBuscarNotasDaTurmaPorAluno_quandoTutorSolicita() {
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        when(inscricaoRepository.existsByAluno_IdAndTurma_Id(alunoId, turmaId)).thenReturn(true);
        when(participacaoSessaoRepository.findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                turmaId, alunoId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(participacao));

        NotasResponseDTO response = notaService.buscarNotasDaTurmaPorAluno(turmaId, alunoId, tutorId);

        assertNotNull(response);
    }

    @Test
    void buscarNotaDaSessaoAluno_DeveRetornarNotaComSucesso_QuandoSolicitadoPeloTutor() {
        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.of(sessao));
        when(inscricaoRepository.existsByAluno_IdAndTurma_Id(alunoId, turmaId)).thenReturn(true);

        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));

        ItemNotaResponseDTO mockResponse = mock(ItemNotaResponseDTO.class);
        when(notaMapper.toResponse(participacao, participacao.getNotaTutorSessao())).thenReturn(mockResponse);

        ItemNotaResponseDTO response = notaService.buscarNotaDaSessaoAluno(sessaoId, alunoId, tutorId);

        assertNotNull(response);
        verify(inscricaoRepository).existsByAluno_IdAndTurma_Id(alunoId, turmaId);
    }

    @Test
    void deveLancarExcecao_quandoBuscarNotaDaSessaoSemChamadaRealizada() {
        sessao.setHorarioChamadaRealizada(null);
        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.of(sessao));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId)).thenReturn(true);

        RegraDeNegocioException exception = assertThrows(RegraDeNegocioException.class, () ->
                notaService.buscarNotaDaSessaoAluno(sessaoId, alunoId, alunoId));

        assertEquals("O professor ainda não fez a chamada desta sessão.", exception.getMessage());
    }

    @Test
    void deveLancarExcecao_quandoBuscarMediaDaSessaoPorUsuarioQueNaoETutor() {
        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.of(sessao));

        AutorizacaoInvalidaException exception = assertThrows(AutorizacaoInvalidaException.class, () ->
                notaService.buscarMediaDaSessao(sessaoId, alunoId));

        assertEquals("O usuário não tem permissão para visualizar estas notas.", exception.getMessage());
    }

    @Test
    void buscarNotaDaSessaoAluno_DeveLancarExcecao_QuandoSessaoNaoEstiverConcluida() {
        sessao.setStatus(StatusSessao.EM_ANDAMENTO);
        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.of(sessao));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId)).thenReturn(true);

        RegraDeNegocioException exception = assertThrows(RegraDeNegocioException.class, () ->
                notaService.buscarNotaDaSessaoAluno(sessaoId, alunoId, alunoId));

        assertEquals("Esta sessão não foi concluída e, portanto, não foi avaliada", exception.getMessage());
    }

    @Test
    void buscarNotaDaSessaoAluno_DeveLancarExcecao_QuandoUsuarioNaoTiverPermissao() {
        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.of(sessao));

        AutorizacaoInvalidaException exception = assertThrows(AutorizacaoInvalidaException.class, () ->
                notaService.buscarNotaDaSessaoAluno(sessaoId, alunoId, outroUsuarioId));

        assertEquals("O usuário não tem permissão para visualizar estas notas.", exception.getMessage());
    }

    @Test
    void buscarNotasDoProblemaPorAluno_DeveCalcularMediasTratandoNulosSemErro() {
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId)).thenReturn(true);

        ParticipacaoSessao partComNulos = new ParticipacaoSessao();
        Sessao sessao2 = new Sessao();
        sessao2.setDataPlanejada(LocalDate.now().minusDays(1));
        sessao2.setStatus(StatusSessao.CONCLUIDA);
        sessao2.setHorarioChamadaRealizada(LocalDateTime.now());
        partComNulos.setSessao(sessao2);
        partComNulos.setPresente(true);
        partComNulos.setNotaTutorSessao(new BigDecimal("7.0"));
        partComNulos.setNotaSessaoFinal(null);
        partComNulos.setNotaAutoavaliacao(null);
        partComNulos.setNotaAvaliacaoPares(null);

        when(participacaoSessaoRepository.findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                problemaId, alunoId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(participacao, partComNulos));

        NotasResponseDTO response = notaService.buscarNotasDoProblemaPorAluno(problemaId, alunoId, alunoId);

        assertNotNull(response);
        assertNotNull(response.resumo());
        assertEquals(2, response.resumo().totalSessoes());
        assertEquals(1, response.resumo().sessoesComNotaFinal());
        assertEquals(new BigDecimal("9.00"), response.resumo().mediaAuto());
        assertEquals(new BigDecimal("7.50"), response.resumo().mediaTutor());
    }

    @Test
    void buscarNotasDaTurmaPorAluno_DeveRetornarHistoricoDaTurma() {
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId)).thenReturn(true);
        when(participacaoSessaoRepository.findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                turmaId, alunoId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(participacao));

        NotasResponseDTO response = notaService.buscarNotasDaTurmaPorAluno(turmaId, alunoId, alunoId);

        assertNotNull(response);
        verify(participacaoSessaoRepository)
                .findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, alunoId, StatusSessao.CONCLUIDA);
    }

    @Test
    void alunoQueSaiuNaoPodeConsultarNotasDoProblemaOuDaTurma() {
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));

        assertThrows(RegraDeNegocioException.class,
                () -> notaService.buscarMinhasNotasDoProblema(problemaId, alunoId));
        assertThrows(RegraDeNegocioException.class,
                () -> notaService.buscarMinhasNotasDaTurma(turmaId, alunoId));
        assertThrows(RegraDeNegocioException.class,
                () -> notaService.buscarNotasConsolidadasDoProblema(problemaId, alunoId, alunoId));
        verify(participacaoSessaoRepository, never())
                .findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        any(), any(), any());
    }

    @Test
    void tutorConsultaConsolidacaoDeAlunoQueSaiuSemExigirInscricaoAtiva() {
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        when(inscricaoRepository.existsByAluno_IdAndTurma_Id(alunoId, turmaId)).thenReturn(true);

        assertNotNull(notaService.buscarNotasConsolidadasDoProblema(problemaId, alunoId, tutorId));
        verify(inscricaoRepository, never()).existsByAluno_IdAndTurma_IdAndAtivaTrue(any(), any());
    }

    @Test
    void buscarMediaDaSessao_ignoraNulosEJustificadasIncluiAusenciaZeroSemAlterarLista() {
        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.of(sessao));
        ParticipacaoSessao pendente = new ParticipacaoSessao();
        pendente.setSessao(sessao);
        ParticipacaoSessao ausente = new ParticipacaoSessao();
        ausente.setSessao(sessao);
        ausente.setNotaSessaoFinal(BigDecimal.ZERO);
        ParticipacaoSessao justificada = new ParticipacaoSessao();
        justificada.setSessao(sessao);
        justificada.setFaltaJustificada(true);
        justificada.setNotaSessaoFinal(BigDecimal.TEN);
        List<ParticipacaoSessao> registros = List.of(participacao, pendente, ausente, justificada);
        when(participacaoSessaoRepository.findBySessao_Id(sessaoId)).thenReturn(registros);

        assertEquals(new BigDecimal("4.25"), notaService.buscarMediaDaSessao(sessaoId, tutorId));
        assertEquals(4, registros.size());
    }

    @Test
    void buscarMediaDaSessao_semNotasMantemErroDeNegocio() {
        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.of(sessao));
        participacao.setNotaSessaoFinal(null);
        when(participacaoSessaoRepository.findBySessao_Id(sessaoId)).thenReturn(List.of(participacao));
        RegraDeNegocioException erro = assertThrows(RegraDeNegocioException.class,
                () -> notaService.buscarMediaDaSessao(sessaoId, tutorId));
        assertEquals("Não existem notas registradas para esta sessão.", erro.getMessage());
    }

    @Test
    void buscarMediaDaSessao_emAndamentoRecusaMesmoComNotaProvisoria() {
        sessao.setStatus(StatusSessao.EM_ANDAMENTO);
        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.of(sessao));
        assertThrows(RegraDeNegocioException.class, () -> notaService.buscarMediaDaSessao(sessaoId, tutorId));
        verify(participacaoSessaoRepository, never()).findBySessao_Id(any());
    }

    @Test
    void buscarNotasDaTurmaPorAluno_daMesmoPesoAosProblemas() {
        Problema segundoProblema = new Problema();
        segundoProblema.setId(UUID.randomUUID());
        segundoProblema.setTurma(turma);
        List<ParticipacaoSessao> registros = List.of(
                registro(problema, "8"), registro(problema, "8"), registro(problema, "8"),
                registro(segundoProblema, "2"));
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId)).thenReturn(true);
        when(participacaoSessaoRepository
                .findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, alunoId, StatusSessao.CONCLUIDA)).thenReturn(registros);

        var resposta = notaService.buscarNotasDaTurmaPorAluno(turmaId, alunoId, alunoId);
        assertEquals(new BigDecimal("5.00"), resposta.resumo().mediaFinal());
        assertEquals(new BigDecimal("5.00"), resposta.resumo().mediaTutor());
        assertEquals(4, resposta.resumo().totalSessoes());
        assertEquals(4, resposta.historico().size());
    }

    private ParticipacaoSessao registro(Problema problema, String nota) {
        Sessao sessao = new Sessao();
        sessao.setId(UUID.randomUUID());
        sessao.setProblema(problema);
        sessao.setStatus(StatusSessao.CONCLUIDA);
        sessao.setHorarioChamadaRealizada(LocalDateTime.now());
        sessao.setDataPlanejada(LocalDate.now());
        ParticipacaoSessao participacao = new ParticipacaoSessao();
        participacao.setSessao(sessao);
        participacao.setNotaSessaoFinal(new BigDecimal(nota));
        participacao.setNotaTutorSessao(new BigDecimal(nota));
        return participacao;
    }

    @Test
    void consultaDaSessaoEHistorico_expoemNotaComPapelPreservandoCamposAntigos() {
        problema.setTitulo("Problema da participação");
        Papel papel = new Papel();
        papel.setNome("Coordenador");
        papel.setNotaFixa(new BigDecimal("2.00"));
        participacao.setPapel(papel);
        NotaService serviceComMapperReal = new NotaService(participacaoSessaoRepository, turmaRepository,
                problemaRepository, sessaoRepository, inscricaoRepository,
                Mappers.getMapper(NotaMapper.class), calculoNotaService);
        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.of(sessao));
        when(inscricaoRepository.existsByAluno_IdAndTurma_Id(alunoId, turmaId)).thenReturn(true);
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));

        var notaSessao = serviceComMapperReal.buscarNotaDaSessaoAluno(sessaoId, alunoId, tutorId);
        var notasProblema = serviceComMapperReal.montarNotasDoProblema(List.of(participacao));

        assertEquals(new BigDecimal("8.40"), notaSessao.notaTutorComPapel());
        assertEquals(new BigDecimal("8.0"), notaSessao.notaTutor());
        assertEquals(new BigDecimal("8.5"), notaSessao.notaFinal());
        assertEquals(sessaoId, notaSessao.sessaoId());
        assertEquals(problemaId, notaSessao.problemaId());
        assertEquals("Problema da participação", notaSessao.problemaNome());
        assertFalse(notaSessao.excluirAutoavaliacao());
        assertFalse(notaSessao.excluirAvaliacaoPares());
        assertEquals(notaSessao, notasProblema.historico().getFirst());
        assertEquals(new BigDecimal("8.40"), notasProblema.resumo().mediaTutorComPapel());
        assertEquals(new BigDecimal("8.00"), notasProblema.resumo().mediaTutor());
        assertTrue(notasProblema.resumo().possuiAjustePapel());
    }
}
