package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.entity.Inscricao;
import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Sessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.AvaliacaoParRepository;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.NotaCriterioSessaoRepository;
import com.Wonderwall.tutoria.repository.NotaCriterioSessaoRepository.MediaCriterio;
import com.Wonderwall.tutoria.repository.NotaFinalProblemaRepository;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import com.Wonderwall.tutoria.repository.ProblemaRepository;
import com.Wonderwall.tutoria.repository.SessaoRepository;
import com.Wonderwall.tutoria.repository.SessaoRepository.ContagemPorStatus;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MetricasTurmaServiceTest {

    @Mock private TurmaRepository turmaRepository;
    @Mock private InscricaoRepository inscricaoRepository;
    @Mock private ProblemaRepository problemaRepository;
    @Mock private SessaoRepository sessaoRepository;
    @Mock private ParticipacaoSessaoRepository participacaoRepository;
    @Mock private NotaCriterioSessaoRepository notaCriterioRepository;
    @Mock private NotaFinalProblemaRepository notaFinalProblemaRepository;
    @Mock private AvaliacaoParRepository avaliacaoParRepository;

    private final UUID turmaId = UUID.randomUUID();
    private final Usuario tutor = usuario();
    private MetricasTurmaService service;

    @BeforeEach
    void setUp() {
        var calculoNotaService = new CalculoNotaService(participacaoRepository, notaFinalProblemaRepository,
                avaliacaoParRepository, notaCriterioRepository);
        service = new MetricasTurmaService(turmaRepository, inscricaoRepository, problemaRepository,
                sessaoRepository, participacaoRepository, notaCriterioRepository, calculoNotaService);
    }

    @Test
    void consolidaNotasFrequenciaSessoesEAlunosComSuasRespectivasBases() {
        cadastrarTurma();
        Usuario alunoAtivo = usuario();
        Usuario alunoDesligado = usuario();
        Problema primeiro = problema("Primeiro", LocalDate.of(2026, 11, 3));
        Problema segundo = problema("Segundo", LocalDate.of(2026, 11, 9));
        Problema semNota = problema("Sem nota", LocalDate.of(2026, 11, 10));
        Sessao primeiraSessao = sessaoConcluida(primeiro);
        Sessao sessaoSemNota = sessaoConcluida(semNota);

        var faltaJustificada = participacao(sessaoSemNota, alunoDesligado, false, "9", null);
        faltaJustificada.setFaltaJustificada(true);
        when(participacaoRepository
                .findBySessao_Problema_Turma_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(
                        participacao(primeiraSessao, alunoAtivo, true, "10", "8"),
                        participacao(primeiraSessao, alunoDesligado, false, "0", null),
                        participacao(sessaoConcluida(primeiro), alunoAtivo, true, "10", "9"),
                        participacao(sessaoConcluida(segundo), alunoAtivo, true, "0", "3"),
                        participacao(sessaoSemNota, alunoAtivo, true, null, null),
                        faltaJustificada
                ));
        when(problemaRepository.findByTurmaIdAndAtivoTrue(turmaId))
                .thenReturn(List.of(segundo, semNota, primeiro));
        when(inscricaoRepository.findByTurma_IdAndAtivaTrue(turmaId))
                .thenReturn(List.of(inscricao(alunoAtivo), inscricao(usuario())));
        var sessoesPorStatus = List.of(
                contagem(StatusSessao.CONCLUIDA, 4), contagem(StatusSessao.PLANEJADA, 1),
                contagem(StatusSessao.EM_ANDAMENTO, 1));
        when(sessaoRepository.contarPorStatusNaTurma(turmaId, StatusSessao.ARQUIVADA)).thenReturn(sessoesPorStatus);
        MediaCriterio criterio = mock(MediaCriterio.class);
        UUID criterioId = UUID.randomUUID();
        when(criterio.getCriterioModeloId()).thenReturn(criterioId);
        when(criterio.getNome()).thenReturn("Participação");
        when(criterio.getMediaPercentual()).thenReturn(72.5);
        when(criterio.getAvaliacoes()).thenReturn(2L);
        when(notaCriterioRepository.buscarMediasPorCriterioDaTurma(turmaId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(criterio));

        var metricas = service.buscarMetricas(turmaId, tutor.getId());

        assertThat(metricas.mediaTurma()).isEqualByComparingTo("3.75");
        assertThat(metricas.presenca()).isCloseTo(100.0 * 4 / 6, within(0.0001));
        assertThat(metricas.coberturaAvaliacao()).isEqualTo(75.0);
        assertThat(metricas.faltasJustificadas()).isEqualTo(1);
        assertThat(metricas.faltasNaoJustificadas()).isEqualTo(1);
        assertThat(metricas.sessoesConcluidas()).isEqualTo(4);
        assertThat(metricas.sessoesPlanejadas()).isEqualTo(1);
        assertThat(metricas.sessoesTotais()).isEqualTo(6);
        assertThat(metricas.alunos()).isEqualTo(2);
        assertThat(metricas.mediasPorAluno()).containsExactlyInAnyOrder(new BigDecimal("5.00"), new BigDecimal("0.00"));
        assertThat(metricas.evolucao()).hasSize(2);
        var primeiroPonto = metricas.evolucao().getFirst();
        assertThat(primeiroPonto.problemaId()).isEqualTo(primeiro.getId());
        assertThat(primeiroPonto.nota()).isEqualByComparingTo("7.50");
        assertThat(primeiroPonto.sessoesComNota()).isEqualTo(2);
        var segundoPonto = metricas.evolucao().getLast();
        assertThat(segundoPonto.nota()).isEqualByComparingTo("0.00");
        assertThat(segundoPonto.sessoesComNota()).isEqualTo(1);
        assertThat(metricas.criterios()).singleElement().satisfies(item -> {
            assertThat(item.criterioModeloId()).isEqualTo(criterioId);
            assertThat(item.nome()).isEqualTo("Participação");
            assertThat(item.mediaPercentual()).isEqualTo(72.5);
            assertThat(item.avaliacoes()).isEqualTo(2);
        });
    }

    @Test
    void usaNullQuandoNaoHaNotasNemChamadasRegistradas() {
        cadastrarTurma();
        var sessaoConcluida = contagem(StatusSessao.CONCLUIDA, 1);
        when(sessaoRepository.contarPorStatusNaTurma(turmaId, StatusSessao.ARQUIVADA))
                .thenReturn(List.of(sessaoConcluida));

        var metricas = service.buscarMetricas(turmaId, tutor.getId());

        assertThat(metricas.mediaTurma()).isNull();
        assertThat(metricas.presenca()).isNull();
        assertThat(metricas.coberturaAvaliacao()).isNull();
        assertThat(metricas.faltasNaoJustificadas()).isZero();
        assertThat(metricas.sessoesConcluidas()).isEqualTo(1);
        assertThat(metricas.evolucao()).isEmpty();
        assertThat(metricas.mediasPorAluno()).isEmpty();
        assertThat(metricas.criterios()).isEmpty();
    }

    @Test
    void montaEvolucaoPorSessaoEmOrdemCronologicaComMediaDosAlunosAvaliados() {
        cadastrarTurma();
        Problema problema = problema("Problema 1", LocalDate.of(2026, 11, 3));
        Sessao segundaSessao = sessaoConcluida(problema);
        segundaSessao.setDataPlanejada(LocalDate.of(2026, 11, 5));
        Sessao primeiraSessao = sessaoConcluida(problema);
        primeiraSessao.setDataPlanejada(LocalDate.of(2026, 11, 3));

        ParticipacaoSessao faltaJustificada = participacao(segundaSessao, usuario(), false, "10", null);
        faltaJustificada.setFaltaJustificada(true);
        when(participacaoRepository
                .findBySessao_Problema_Turma_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(
                        participacao(segundaSessao, usuario(), true, "6", "6"),
                        faltaJustificada,
                        participacao(primeiraSessao, usuario(), true, "8", "8"),
                        participacao(primeiraSessao, usuario(), true, "10", "10")
                ));
        when(problemaRepository.findByTurmaIdAndAtivoTrue(turmaId)).thenReturn(List.of(problema));
        when(inscricaoRepository.findByTurma_IdAndAtivaTrue(turmaId)).thenReturn(List.of());
        when(sessaoRepository.contarPorStatusNaTurma(turmaId, StatusSessao.ARQUIVADA)).thenReturn(List.of());
        when(notaCriterioRepository.buscarMediasPorCriterioDaTurma(turmaId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of());

        var metricas = service.buscarMetricas(turmaId, tutor.getId());

        assertThat(metricas.evolucaoPorSessao()).hasSize(2);
        assertThat(metricas.evolucaoPorSessao().getFirst().sessaoId()).isEqualTo(primeiraSessao.getId());
        assertThat(metricas.evolucaoPorSessao().getFirst().nota()).isEqualByComparingTo("9.00");
        assertThat(metricas.evolucaoPorSessao().getFirst().alunosComNota()).isEqualTo(2);
        assertThat(metricas.evolucaoPorSessao().getLast().sessaoId()).isEqualTo(segundaSessao.getId());
        assertThat(metricas.evolucaoPorSessao().getLast().nota()).isEqualByComparingTo("6.00");
        assertThat(metricas.evolucaoPorSessao().getLast().alunosComNota()).isEqualTo(1);
    }

    @Test
    void recusaTutorDeOutraTurmaAntesDeConsultarMetricas() {
        cadastrarTurma();

        assertThatThrownBy(() -> service.buscarMetricas(turmaId, UUID.randomUUID()))
                .isInstanceOf(AutorizacaoInvalidaException.class);
        verifyNoInteractions(inscricaoRepository, problemaRepository, sessaoRepository,
                participacaoRepository, notaCriterioRepository);
    }

    @Test
    void retornaErroParaTurmaInexistente() {
        assertThatThrownBy(() -> service.buscarMetricas(turmaId, tutor.getId()))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    private void cadastrarTurma() {
        Turma turma = new Turma();
        turma.setProfessor(tutor);
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
    }

    private static Usuario usuario() {
        Usuario usuario = new Usuario();
        usuario.setId(UUID.randomUUID());
        return usuario;
    }

    private static Problema problema(String titulo, LocalDate dataInicio) {
        Problema problema = new Problema();
        problema.setId(UUID.randomUUID());
        problema.setTitulo(titulo);
        problema.setDataInicio(dataInicio);
        return problema;
    }

    private static Sessao sessaoConcluida(Problema problema) {
        Sessao sessao = new Sessao();
        sessao.setId(UUID.randomUUID());
        sessao.setProblema(problema);
        sessao.setDataPlanejada(problema.getDataInicio());
        sessao.setStatus(StatusSessao.CONCLUIDA);
        sessao.setHorarioChamadaRealizada(problema.getDataInicio().atStartOfDay());
        return sessao;
    }

    private static ParticipacaoSessao participacao(
            Sessao sessao, Usuario aluno, boolean presente, String notaFinal, String notaTutor) {
        ParticipacaoSessao participacao = new ParticipacaoSessao();
        participacao.setSessao(sessao);
        participacao.setAluno(aluno);
        participacao.setPresente(presente);
        participacao.setNotaSessaoFinal(notaFinal == null ? null : new BigDecimal(notaFinal));
        participacao.setNotaTutorSessao(notaTutor == null ? null : new BigDecimal(notaTutor));
        return participacao;
    }

    private static Inscricao inscricao(Usuario aluno) {
        Inscricao inscricao = new Inscricao();
        inscricao.setAluno(aluno);
        return inscricao;
    }

    private static ContagemPorStatus contagem(StatusSessao status, long quantidade) {
        ContagemPorStatus contagem = mock(ContagemPorStatus.class);
        when(contagem.getStatus()).thenReturn(status);
        when(contagem.getQuantidade()).thenReturn(quantidade);
        return contagem;
    }
}
