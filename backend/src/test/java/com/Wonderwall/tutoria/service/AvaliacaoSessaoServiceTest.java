package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.avaliacao.AvaliarAlunoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacao.DecisaoNotasRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacao.AtualizarPesosRubricasSessaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacao.ItemAvaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.AvaliacaoAlunoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.DecisaoNotasResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
public class AvaliacaoSessaoServiceTest {

    @Mock
    private SessaoRepository sessaoRepository;
    @Mock
    private ParticipacaoSessaoRepository participacaoSessaoRepository;
    @Mock
    private TurmaCriterioConfigRepository turmaCriterioConfigRepository;
    @Mock
    private SessaoCriterioConfigRepository sessaoCriterioConfigRepository;
    @Mock
    private NotaCriterioSessaoRepository notaCriterioSessaoRepository;
    @Mock
    private TurmaRepository turmaRepository;
    @Mock
    private AvaliacaoParRepository avaliacaoParRepository;
    @Mock
    private NotaFinalProblemaRepository notaFinalProblemaRepository;

    private AvaliacaoPapelService avaliacaoPapelService;
    private CalculoNotaService calculoNotaService;
    private AvaliacaoSessaoService service;

    private UUID sessaoId;
    private UUID tutorId;
    private UUID turmaId;
    private UUID alunoId;
    private Turma turma;
    private Sessao sessao;
    private ParticipacaoSessao participacao;
    private TurmaCriterioConfig criterio1;
    private TurmaCriterioConfig criterio2;
    private final List<NotaCriterioSessao> notasSalvas = new ArrayList<>();

    @BeforeEach
    void setup() {
        sessaoId = UUID.randomUUID();
        tutorId = UUID.randomUUID();
        turmaId = UUID.randomUUID();
        alunoId = UUID.randomUUID();

        avaliacaoPapelService = new AvaliacaoPapelService();

        calculoNotaService = spy(new CalculoNotaService(
                participacaoSessaoRepository,
                notaFinalProblemaRepository,
                avaliacaoParRepository,
                notaCriterioSessaoRepository));

        service = new AvaliacaoSessaoService(
                sessaoRepository,
                participacaoSessaoRepository,
                turmaCriterioConfigRepository,
                sessaoCriterioConfigRepository,
                notaCriterioSessaoRepository,
                calculoNotaService,
                avaliacaoPapelService,
                avaliacaoParRepository);

        turma = new Turma();
        turma.setId(turmaId);
        turma.setProfessor(usuario(tutorId, "Tutor", Role.TUTOR));
        turma.setAtiva(true);
        turma.setBloqueada(false);

        Problema problema = new Problema();
        problema.setTurma(turma);

        sessao = new Sessao();
        sessao.setId(sessaoId);
        sessao.setProblema(problema);
        sessao.setStatus(StatusSessao.EM_ANDAMENTO);
        sessao.setModeloAvaliacao(ModeloAvaliacao.RUBRICAS);

        participacao = new ParticipacaoSessao();
        participacao.setId(UUID.randomUUID());
        participacao.setSessao(sessao);
        participacao.setAluno(usuario(alunoId, "Aluno", Role.ALUNO));
        participacao.setPresente(true);

        criterio1 = criterio("50", 1);
        criterio2 = criterio("50", 2);

        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.of(sessao));
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));
        when(turmaCriterioConfigRepository.findByTurmaId(turmaId))
                .thenReturn(List.of(criterio1, criterio2));
        when(sessaoCriterioConfigRepository.findBySessao_Id(sessaoId)).thenReturn(List.of());
        when(sessaoCriterioConfigRepository.saveAll(anyList()))
                .thenAnswer(invocacao -> invocacao.getArgument(0));
        when(notaCriterioSessaoRepository
                .findByParticipacaoSessao_IdAndTurmaCriterioConfig_Id(any(), any()))
                .thenReturn(Optional.empty());
        when(notaCriterioSessaoRepository.save(any(NotaCriterioSessao.class))).thenAnswer(invocacao -> {
            NotaCriterioSessao nota = invocacao.getArgument(0);
            notasSalvas.add(nota);
            return nota;
        });
        when(notaCriterioSessaoRepository.findByParticipacaoSessao_Id(participacao.getId()))
                .thenReturn(notasSalvas);
    }

    @Test
    void deveSalvarNotaDiretaEManterNotaAoRecalcular() {
        sessao.setModeloAvaliacao(ModeloAvaliacao.DIRETA);
        sessao.setPesoNotaTutor(100);
        AvaliacaoAlunoResponseDTO resposta = service.avaliarDiretamente(sessaoId, alunoId, tutorId,
                new BigDecimal("8.35"));
        assertNota("8.35", resposta.notaTutorSessao());
        assertNota("8.35", participacao.getNotaTutorSessao());
    }

    @Test
    void devePermitirAvaliacaoDiretaComNotaZero() {
        sessao.setModeloAvaliacao(ModeloAvaliacao.DIRETA);
        AvaliacaoAlunoResponseDTO resposta = service.avaliarDiretamente(sessaoId, alunoId, tutorId, BigDecimal.ZERO);
        assertNota("0.00", resposta.notaTutorSessao());
        assertNota("0.00", participacao.getNotaTutorSessao());
    }

    @Test
    void devePermitirAvaliacaoDiretaComNotaDez() {
        sessao.setModeloAvaliacao(ModeloAvaliacao.DIRETA);
        AvaliacaoAlunoResponseDTO resposta = service.avaliarDiretamente(sessaoId, alunoId, tutorId, BigDecimal.TEN);
        assertNota("10.00", resposta.notaTutorSessao());
        assertNota("10.00", participacao.getNotaTutorSessao());
    }

    @Test
    void deveLancarExcecao_quandoAvaliacaoDiretaTiverPrecisaoInvalida() {
        sessao.setModeloAvaliacao(ModeloAvaliacao.DIRETA);
        BigDecimal notaComTresCasas = new BigDecimal("8.333");
        assertThrows(RegraDeNegocioException.class,
                () -> service.avaliarDiretamente(sessaoId, alunoId, tutorId, notaComTresCasas));
    }

    @Test
    void deveConfirmarAusenciaDeBonusPorPapelNaAvaliacaoDireta() {
        sessao.setModeloAvaliacao(ModeloAvaliacao.DIRETA);
        Papel papel = new Papel();
        papel.setId(UUID.randomUUID());
        papel.setNome("Coordenador");
        participacao.setPapel(papel);

        AvaliacaoAlunoResponseDTO resposta = service.avaliarDiretamente(sessaoId, alunoId, tutorId,
                new BigDecimal("7.50"));

        assertNota("7.50", resposta.notaTutorSessao());
        assertNota("7.50", resposta.notaComPapel());
        assertNull(resposta.bonusPapel());
    }

    @Test
    void deveRecusarNotaDiretaForaDoIntervaloOuDeOutraModalidade() {
        assertThrows(RegraDeNegocioException.class,
                () -> service.avaliarDiretamente(sessaoId, alunoId, tutorId, BigDecimal.TEN));
        sessao.setModeloAvaliacao(ModeloAvaliacao.DIRETA);
        assertThrows(RegraDeNegocioException.class,
                () -> service.avaliarDiretamente(sessaoId, alunoId, tutorId, new BigDecimal("10.01")));
        assertThrows(RegraDeNegocioException.class,
                () -> service.avaliarDiretamente(sessaoId, alunoId, tutorId, new BigDecimal("-1")));
    }

    @Test
    void deveRecusarNotaDiretaParaAlunoAusenteOuOutroTutor() {
        sessao.setModeloAvaliacao(ModeloAvaliacao.DIRETA);
        participacao.setPresente(false);
        assertThrows(RegraDeNegocioException.class,
                () -> service.avaliarDiretamente(sessaoId, alunoId, tutorId, BigDecimal.ONE));
        assertThrows(AutorizacaoInvalidaException.class,
                () -> service.avaliarDiretamente(sessaoId, alunoId, UUID.randomUUID(), BigDecimal.ONE));
    }

    @Test
    void deveCalcularNotaDasRubricasSemPapel() {
        AvaliacaoAlunoResponseDTO resposta = avaliar(item(criterio1, 5), item(criterio2, 3));

        assertNota("7.50", resposta.notaTutorSessao());
        assertNota("7.50", resposta.notaComPapel());
        assertNull(resposta.papelNome());
        assertNull(resposta.notaFixaPapel());
        assertNota("7.50", participacao.getNotaTutorSessao());

        assertEquals(2, resposta.itens().size());
        assertNota("5.00", resposta.itens().get(0).valorCalculado());
        assertNota("2.50", resposta.itens().get(1).valorCalculado());
    }

    @Test
    void deveManterNotaTutorComoRubricasEExporNotaComPapel() {
        participacao.setPapel(papel("Coordenador", "1.00"));

        AvaliacaoAlunoResponseDTO resposta = avaliar(item(criterio1, 5), item(criterio2, 3));

        assertNota("7.50", resposta.notaTutorSessao());
        assertNota("7.75", resposta.notaComPapel());
        assertNota("7.50", participacao.getNotaTutorSessao());
        assertEquals("Coordenador", resposta.papelNome());
        assertNota("1.00", resposta.notaFixaPapel());
    }

    @Test
    void avaliarSessaoConcluida_incluiPapelUmaVezEAplicaPadroesDeFechamento() {
        sessao.setStatus(StatusSessao.CONCLUIDA);
        sessao.setHabilitaAutoavaliacao(true);
        sessao.setHabilitaAvaliacaoPares(true);
        sessao.setPesoNotaTutor(60);
        sessao.setPesoAutoavaliacao(20);
        sessao.setPesoAvaliacaoPares(20);
        participacao.setPapel(papel("Coordenador", "1.00"));

        AvaliacaoAlunoResponseDTO resposta = avaliar(item(criterio1, 5), item(criterio2, 3));

        assertNota("7.50", resposta.notaTutorSessao());
        assertNota("7.75", resposta.notaComPapel());
        assertNota("0.00", participacao.getNotaAutoavaliacao());
        assertNota("10.00", participacao.getNotaAvaliacaoPares());
        assertNota("6.65", resposta.notaSessaoFinal());
    }

    @Test
    void deveUsarPesosDaSessaoEmVezDaConfiguracaoAtualDaTurma() {
        SessaoCriterioConfig pesoZero = configuracaoDaSessao(criterio1, "0");
        SessaoCriterioConfig pesoTotal = configuracaoDaSessao(criterio2, "100");
        when(sessaoCriterioConfigRepository.findBySessao_Id(sessaoId))
                .thenReturn(List.of(pesoZero, pesoTotal));

        AvaliacaoAlunoResponseDTO resposta = avaliar(item(criterio1, 5), item(criterio2, 3));

        assertNota("5.00", resposta.notaTutorSessao());
        assertNota("0.00", resposta.itens().get(0).pesoCriterioMomento());
        assertNota("100.00", resposta.itens().get(1).pesoCriterioMomento());
    }

    @Test
    void deveAtualizarPesosDaSessaoERecalcularAsNotasSalvas() {
        avaliar(item(criterio1, 5), item(criterio2, 3));
        List<SessaoCriterioConfig> configuracoes = List.of(
                configuracaoDaSessao(criterio1, "50"),
                configuracaoDaSessao(criterio2, "50"));
        when(sessaoCriterioConfigRepository.findBySessao_Id(sessaoId)).thenReturn(configuracoes);
        when(participacaoSessaoRepository.findBySessao_Id(sessaoId)).thenReturn(List.of(participacao));

        service.atualizarPesosRubricasSessao(sessaoId, tutorId,
                new AtualizarPesosRubricasSessaoRequestDTO(List.of(
                        new AtualizarPesosRubricasSessaoRequestDTO.ItemPesoRubricaDTO(
                                criterio1.getCriterioModelo().getId(), new BigDecimal("80")),
                        new AtualizarPesosRubricasSessaoRequestDTO.ItemPesoRubricaDTO(
                                criterio2.getCriterioModelo().getId(), new BigDecimal("20")))));

        assertNota("80", configuracoes.get(0).getPeso());
        assertNota("20", configuracoes.get(1).getPeso());
        assertNota("8.00", notasSalvas.get(0).getValorCalculado());
        assertNota("1.00", notasSalvas.get(1).getValorCalculado());
        assertNota("9.00", participacao.getNotaTutorSessao());
        verify(participacaoSessaoRepository, times(2)).save(participacao);
    }

    @Test
    void naoDeveAtualizarPesosQuandoASomaNaoForCem() {
        when(sessaoCriterioConfigRepository.findBySessao_Id(sessaoId)).thenReturn(List.of(
                configuracaoDaSessao(criterio1, "50"),
                configuracaoDaSessao(criterio2, "50")));

        assertThrows(RegraDeNegocioException.class, () -> service.atualizarPesosRubricasSessao(
                sessaoId, tutorId,
                new AtualizarPesosRubricasSessaoRequestDTO(List.of(
                        new AtualizarPesosRubricasSessaoRequestDTO.ItemPesoRubricaDTO(
                                criterio1.getCriterioModelo().getId(), new BigDecimal("50")),
                        new AtualizarPesosRubricasSessaoRequestDTO.ItemPesoRubricaDTO(
                                criterio2.getCriterioModelo().getId(), new BigDecimal("40"))))));

        verify(sessaoCriterioConfigRepository, never()).saveAll(anyList());
        verify(participacaoSessaoRepository, never()).findBySessao_Id(sessaoId);
    }

    @Test
    void deveAtualizarNotaExistenteSemCriarOutra() {
        NotaCriterioSessao existente = new NotaCriterioSessao();
        when(notaCriterioSessaoRepository
                .findByParticipacaoSessao_IdAndTurmaCriterioConfig_Id(participacao.getId(), criterio1.getId()))
                .thenReturn(Optional.of(existente));

        avaliar(item(criterio1, 5), item(criterio2, 3));

        assertSame(criterio1, existente.getTurmaCriterioConfig());
        assertNota("5.00", existente.getValorCalculado());
        verify(notaCriterioSessaoRepository).save(existente);
        verify(notaCriterioSessaoRepository, times(2)).save(any(NotaCriterioSessao.class));
    }

    @Test
    void deveManterATurmaEditavelAposAPrimeiraAvaliacao() {
        avaliar(item(criterio1, 5), item(criterio2, 3));

        assertFalse(turma.getBloqueada());
        verify(turmaRepository, never()).save(any());
    }

    @Test
    void naoDeveAlterarOBloqueioDeUmaTurmaJaMarcadaComoBloqueada() {
        turma.setBloqueada(true);

        AvaliacaoAlunoResponseDTO resposta = avaliar(item(criterio1, 5), item(criterio2, 3));

        assertNota("7.50", resposta.notaTutorSessao());
        verify(turmaRepository, never()).save(any());
    }

    @Test
    void devePermitirAvaliarSessaoConcluida() {
        sessao.setStatus(StatusSessao.CONCLUIDA);

        AvaliacaoAlunoResponseDTO resposta = avaliar(item(criterio1, 5), item(criterio2, 3));

        assertNota("7.50", resposta.notaTutorSessao());
    }

    @Test
    void deveRecalcularNotaAoExcluirAutoavaliacao() {
        sessao.setHabilitaAutoavaliacao(true);
        sessao.setHabilitaAvaliacaoPares(true);
        participacao.setNotaTutorSessao(new BigDecimal("8.00"));
        participacao.setNotaAutoavaliacao(new BigDecimal("10.00"));
        participacao.setNotaAvaliacaoPares(new BigDecimal("8.00"));

        DecisaoNotasRequestDTO dto = new DecisaoNotasRequestDTO(true, false);
        DecisaoNotasResponseDTO resposta = service.atualizarDecisaoNotas(sessaoId, alunoId, tutorId, dto);

        assertTrue(resposta.excluirAutoavaliacao());
        assertFalse(resposta.excluirAvaliacaoPares());
        assertTrue(participacao.getExcluirAutoavaliacao());
    }

    @Test
    void deveRecalcularNotaAoExcluirAvaliacaoPares() {
        sessao.setHabilitaAutoavaliacao(true);
        sessao.setHabilitaAvaliacaoPares(true);
        participacao.setNotaTutorSessao(new BigDecimal("8.00"));
        participacao.setNotaAutoavaliacao(new BigDecimal("8.00"));
        participacao.setNotaAvaliacaoPares(new BigDecimal("10.00"));

        DecisaoNotasRequestDTO dto = new DecisaoNotasRequestDTO(false, true);
        DecisaoNotasResponseDTO resposta = service.atualizarDecisaoNotas(sessaoId, alunoId, tutorId, dto);

        assertFalse(resposta.excluirAutoavaliacao());
        assertTrue(resposta.excluirAvaliacaoPares());
        assertTrue(participacao.getExcluirAvaliacaoPares());
    }

    @Test
    void deveRecalcularNotaAoReincluirAutoavaliacaoEAvaliacaoPares() {
        sessao.setHabilitaAutoavaliacao(true);
        sessao.setHabilitaAvaliacaoPares(true);
        participacao.setExcluirAutoavaliacao(true);
        participacao.setExcluirAvaliacaoPares(true);

        DecisaoNotasRequestDTO dto = new DecisaoNotasRequestDTO(false, false);
        DecisaoNotasResponseDTO resposta = service.atualizarDecisaoNotas(sessaoId, alunoId, tutorId, dto);

        assertFalse(resposta.excluirAutoavaliacao());
        assertFalse(resposta.excluirAvaliacaoPares());
        assertFalse(participacao.getExcluirAutoavaliacao());
        assertFalse(participacao.getExcluirAvaliacaoPares());
    }

    @Test
    void deveLancarExcecao_quandoExcluirAutoavaliacaoDesabilitadaNaSessao() {
        sessao.setHabilitaAutoavaliacao(false);
        sessao.setHabilitaAvaliacaoPares(true);

        DecisaoNotasRequestDTO dto = new DecisaoNotasRequestDTO(true, false);
        assertThrows(RegraDeNegocioException.class,
                () -> service.atualizarDecisaoNotas(sessaoId, alunoId, tutorId, dto));
    }

    @Test
    void deveLancarExcecao_quandoExcluirAvaliacaoParesDesabilitadaNaSessao() {
        sessao.setHabilitaAutoavaliacao(true);
        sessao.setHabilitaAvaliacaoPares(false);

        DecisaoNotasRequestDTO dto = new DecisaoNotasRequestDTO(false, true);
        assertThrows(RegraDeNegocioException.class,
                () -> service.atualizarDecisaoNotas(sessaoId, alunoId, tutorId, dto));
    }

    @Test
    void naoDeveAvaliarQuandoSessaoNaoExiste() {
        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> avaliar(item(criterio1, 5), item(criterio2, 3)));

        verifyNoInteractions(participacaoSessaoRepository, notaCriterioSessaoRepository, turmaRepository);
    }

    @Test
    void naoDeveAvaliarQuandoTutorNaoEResponsavel() {
        assertThrows(AutorizacaoInvalidaException.class,
                () -> service.avaliarAluno(sessaoId, alunoId, UUID.randomUUID(),
                        pedido(item(criterio1, 5), item(criterio2, 3))));

        verifyNoInteractions(participacaoSessaoRepository, notaCriterioSessaoRepository);
    }

    @Test
    void naoDeveAvaliarSessaoPlanejadaOuArquivada() {
        for (StatusSessao status : List.of(StatusSessao.PLANEJADA, StatusSessao.ARQUIVADA)) {
            sessao.setStatus(status);

            assertThrows(RegraDeNegocioException.class,
                    () -> avaliar(item(criterio1, 5), item(criterio2, 3)));
        }

        verifyNoInteractions(participacaoSessaoRepository);
    }

    @Test
    void naoDeveAvaliarQuandoTurmaEstaInativa() {
        turma.setAtiva(false);

        assertThrows(RegraDeNegocioException.class,
                () -> avaliar(item(criterio1, 5), item(criterio2, 3)));

        verifyNoInteractions(participacaoSessaoRepository);
    }

    @Test
    void naoDeveAvaliarQuandoAChamadaNaoFoiFeita() {
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> avaliar(item(criterio1, 5), item(criterio2, 3)));

        verify(notaCriterioSessaoRepository, never()).save(any());
    }

    @Test
    void naoDeveAvaliarAlunoAusente() {
        participacao.setPresente(false);

        assertThrows(RegraDeNegocioException.class,
                () -> avaliar(item(criterio1, 5), item(criterio2, 3)));

        verify(notaCriterioSessaoRepository, never()).save(any());
        verify(participacaoSessaoRepository, never()).save(any());
        assertNull(participacao.getNotaTutorSessao());
    }

    @Test
    void naoDeveAvaliarQuandoTurmaNaoTemCriterios() {
        when(turmaCriterioConfigRepository.findByTurmaId(turmaId)).thenReturn(List.of());

        assertThrows(RegraDeNegocioException.class,
                () -> avaliar(item(criterio1, 5), item(criterio2, 3)));

        verify(notaCriterioSessaoRepository, never()).save(any());
    }

    @Test
    void naoDeveAvaliarQuandoFaltaUmCriterio() {
        assertThrows(RegraDeNegocioException.class, () -> avaliar(item(criterio1, 5)));

        verify(notaCriterioSessaoRepository, never()).save(any());
    }

    @Test
    void naoDeveAvaliarQuandoUmCriterioVemRepetido() {
        assertThrows(RegraDeNegocioException.class,
                () -> avaliar(item(criterio1, 5), item(criterio1, 3)));

        verify(notaCriterioSessaoRepository, never()).save(any());
    }

    @Test
    void naoDeveAvaliarCriterioDeOutroModelo() {
        ItemAvaliacaoRequestDTO deOutroModelo = new ItemAvaliacaoRequestDTO(UUID.randomUUID(), 5);

        assertThrows(RegraDeNegocioException.class,
                () -> avaliar(deOutroModelo, item(criterio2, 3)));

        verify(notaCriterioSessaoRepository, never()).save(any());
    }

    @Test
    void naoDeveAvaliarComNivelInexistente() {
        assertThrows(RegraDeNegocioException.class,
                () -> avaliar(item(criterio1, 9), item(criterio2, 3)));

        verify(notaCriterioSessaoRepository, never()).save(any());
        verify(turmaRepository, never()).save(any());
    }

    @Test
    void deveAvaliarPapelComRubricaMesmoSemNotaFixaLegada() {
        participacao.setPapel(papel("Coordenador", null));

        AvaliacaoAlunoResponseDTO resposta = avaliar(item(criterio1, 5), item(criterio2, 3));

        assertNota("0.25", resposta.bonusPapel());
        assertNota("7.75", resposta.notaComPapel());
        assertEquals(5, resposta.rubricasPapel().size());
    }

    @Test
    void deveRetornarAvaliacaoVaziaParaAlunoAusente() {
        participacao.setPresente(false);

        AvaliacaoAlunoResponseDTO resposta = service.obterAvaliacaoAluno(sessaoId, alunoId, tutorId);

        assertFalse(resposta.presente());
        assertTrue(resposta.itens().isEmpty());
        assertNull(resposta.notaTutorSessao());
        assertNull(resposta.notaComPapel());
    }

    @Test
    void deveRetornarAvaliacaoVaziaQuandoAlunoAindaNaoFoiAvaliado() {
        AvaliacaoAlunoResponseDTO resposta = service.obterAvaliacaoAluno(sessaoId, alunoId, tutorId);

        assertTrue(resposta.itens().isEmpty());
        assertNull(resposta.notaTutorSessao());
        assertNull(resposta.notaComPapel());
        assertTrue(resposta.presente());
    }

    @Test
    void deveRetornarAvaliacaoJaSalvaNaOrdemDosCriterios() {
        participacao.setNotaTutorSessao(new BigDecimal("7.50"));
        notasSalvas.add(nota(criterio2, 3, "2.50"));
        notasSalvas.add(nota(criterio1, 5, "5.00"));

        AvaliacaoAlunoResponseDTO resposta = service.obterAvaliacaoAluno(sessaoId, alunoId, tutorId);

        assertNota("7.50", resposta.notaTutorSessao());
        assertEquals(2, resposta.itens().size());
        assertEquals(Integer.valueOf(5), resposta.itens().get(0).nivelOrdem());
        assertEquals(Integer.valueOf(3), resposta.itens().get(1).nivelOrdem());
    }

    @Test
    void naoDeveObterAvaliacaoQuandoTutorNaoEResponsavel() {
        assertThrows(AutorizacaoInvalidaException.class,
                () -> service.obterAvaliacaoAluno(sessaoId, alunoId, UUID.randomUUID()));

        verifyNoInteractions(notaCriterioSessaoRepository);
    }

    @Test
    void naoDeveObterAvaliacaoQuandoNaoHaParticipacao() {
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> service.obterAvaliacaoAluno(sessaoId, alunoId, tutorId));
    }

    private AvaliacaoAlunoResponseDTO avaliar(ItemAvaliacaoRequestDTO... itens) {
        return service.avaliarAluno(sessaoId, alunoId, tutorId, pedido(itens));
    }

    private AvaliarAlunoRequestDTO pedido(ItemAvaliacaoRequestDTO... itens) {
        return new AvaliarAlunoRequestDTO(
                List.of(itens),
                participacao.getPapel() != null ? 2 : null);
    }

    private ItemAvaliacaoRequestDTO item(TurmaCriterioConfig criterio, int nivel) {
        return new ItemAvaliacaoRequestDTO(criterio.getCriterioModelo().getId(), nivel);
    }

    private void assertNota(String esperado, BigDecimal real) {
        assertNotNull(real, "a nota veio nula");
        assertEquals(0, new BigDecimal(esperado).compareTo(real),
                "esperado " + esperado + " mas foi " + real);
    }

    private TurmaCriterioConfig criterio(String peso, int ordem) {
        CriterioModelo modelo = new CriterioModelo();
        modelo.setId(UUID.randomUUID());
        modelo.setOrdem(ordem);
        modelo.setNomeCriterio("Critério " + ordem);

        TurmaCriterioConfig criterio = new TurmaCriterioConfig();
        criterio.setId(UUID.randomUUID());
        criterio.setTurma(turma);
        criterio.setCriterioModelo(modelo);
        criterio.setPeso(new BigDecimal(peso));

        int[] percentuais = { 0, 25, 50, 75, 100 };
        for (int i = 0; i < percentuais.length; i++) {
            TurmaRubricaConfig rubrica = new TurmaRubricaConfig();
            rubrica.setId(UUID.randomUUID());
            rubrica.setNivelOrdem(i + 1);
            rubrica.setPercentual(new BigDecimal(percentuais[i]));
            rubrica.setDescricaoCustomizada("Nível " + (i + 1));
            criterio.adicionarRubrica(rubrica);
        }
        return criterio;
    }

    private Papel papel(String nome, String notaFixa) {
        Papel papel = new Papel();
        papel.setId(UUID.randomUUID());
        papel.setNome(nome);
        papel.setNotaFixa(notaFixa == null ? null : new BigDecimal(notaFixa));
        return papel;
    }

    private SessaoCriterioConfig configuracaoDaSessao(TurmaCriterioConfig criterio, String peso) {
        SessaoCriterioConfig configuracao = new SessaoCriterioConfig();
        configuracao.setSessao(sessao);
        configuracao.setTurmaCriterioConfig(criterio);
        configuracao.setPeso(new BigDecimal(peso));
        return configuracao;
    }

    private Usuario usuario(UUID id, String nome, Role role) {
        Usuario usuario = new Usuario();
        usuario.setId(id);
        usuario.setNome(nome);
        usuario.setTipo(role);
        return usuario;
    }

    private NotaCriterioSessao nota(TurmaCriterioConfig criterio, int nivel, String valor) {
        NotaCriterioSessao nota = new NotaCriterioSessao();
        nota.setParticipacaoSessao(participacao);
        nota.setTurmaCriterioConfig(criterio);
        nota.setTurmaRubricaConfig(criterio.getRubricas().get(nivel - 1));
        nota.setPesoCriterioMomento(criterio.getPeso());
        nota.setValorCalculado(new BigDecimal(valor));
        return nota;
    }
}
