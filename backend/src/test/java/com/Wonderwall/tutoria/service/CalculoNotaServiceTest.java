package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.repository.NotaFinalProblemaRepository;
import com.Wonderwall.tutoria.repository.NotaCriterioSessaoRepository;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.repository.AvaliacaoParRepository;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.function.Function;
import org.mockito.ArgumentCaptor;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CalculoNotaServiceTest {

    private CalculoNotaService service;
    private AvaliacaoParRepository avaliacoes;
    private NotaCriterioSessaoRepository criterios;
    private ParticipacaoSessaoRepository participacoes;
    private NotaFinalProblemaRepository notasProblema;

    @BeforeEach
    void setUp() {
        avaliacoes = mock(AvaliacaoParRepository.class);
        criterios = mock(NotaCriterioSessaoRepository.class);
        participacoes = mock(ParticipacaoSessaoRepository.class);
        notasProblema = mock(NotaFinalProblemaRepository.class);
        service = new CalculoNotaService(participacoes, notasProblema, avaliacoes, criterios);
    }

    private Sessao sessao(StatusSessao status, boolean auto, boolean pares) {
        Sessao s = new Sessao();
        s.setId(UUID.randomUUID());
        s.setStatus(status);
        s.setPesoNotaTutor(60);
        s.setPesoAutoavaliacao(20);
        s.setPesoAvaliacaoPares(20);
        s.setHabilitaAutoavaliacao(auto);
        s.setHabilitaAvaliacaoPares(pares);
        return s;
    }

    private ParticipacaoSessao participacao(Sessao s, String tutor, String auto, String pares) {
        ParticipacaoSessao p = new ParticipacaoSessao();
        p.setId(UUID.randomUUID());
        p.setSessao(s);
        Usuario aluno = new Usuario();
        aluno.setId(UUID.randomUUID());
        p.setAluno(aluno);
        p.setPresente(true);
        p.setFaltaJustificada(false);
        when(criterios.findByParticipacaoSessao_Id(p.getId()))
                .thenReturn(tutor == null ? List.of()
                        : List.of(criterio(new BigDecimal(tutor).multiply(BigDecimal.TEN).toPlainString(), "100")));
        p.setNotaAutoavaliacao(auto == null ? null : new BigDecimal(auto));
        p.setNotaAvaliacaoPares(pares == null ? null : new BigDecimal(pares));
        AvaliacaoPar autoavaliacao = new AvaliacaoPar();
        autoavaliacao.setNota(p.getNotaAutoavaliacao());
        when(avaliacoes.findBySessao_IdAndAvaliador_IdAndAvaliado_Id(s.getId(), aluno.getId(), aluno.getId()))
                .thenReturn(auto == null ? Optional.empty() : Optional.of(autoavaliacao));
        when(avaliacoes.findNotasRecebidasDePares(s.getId(), aluno.getId()))
                .thenReturn(pares == null ? List.of() : List.of(new BigDecimal(pares)));
        return p;
    }

    @Test
    void tudoHabilitadoComNotas_aplica60_20_20() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, true, true), "8.00", "10.00", "6.00");
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("8.00"); // (480+200+120)/100
    }

    @Test
    void componentesDesabilitados_resultadoIgualAoAtual() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, false, false), "8.00", "10.00", "6.00");
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("8.00");
    }

    @Test
    void habilitadoSemNota_emAndamento_ficaProvisorio() {
        var p = participacao(sessao(StatusSessao.EM_ANDAMENTO, true, true), "8.00", null, null);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("8.00");
    }

    @Test
    void semEnvios_concluida_autoZeroEParesDez() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, true, true), "8.00", null, null);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("6.80");
        assertThat(p.getNotaAutoavaliacao()).isEqualByComparingTo("0.00");
        assertThat(p.getNotaAvaliacaoPares()).isEqualByComparingTo("10.00");
    }

    @Test
    void somenteAutoHabilitada_redistribuiPesos() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, true, false), "8.00", "10.00", null);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("8.50"); // (480+200)/80
    }

    @Test
    void semNotaDoTutor_continuaPendente() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, true, true), null, "10.00", "6.00");
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaSessaoFinal()).isNull();
    }

    @Test
    void ausente_zero_e_faltaJustificada_null() {
        var ausente = participacao(sessao(StatusSessao.CONCLUIDA, true, true), "8.00", "10.00", "6.00");
        ausente.setPresente(false);
        service.recalcularNotaSessao(ausente);
        assertThat(ausente.getNotaSessaoFinal()).isEqualByComparingTo("0.00");

        var justificada = participacao(sessao(StatusSessao.CONCLUIDA, true, true), "8.00", "10.00", "6.00");
        justificada.setPresente(false);
        justificada.setFaltaJustificada(true);
        service.recalcularNotaSessao(justificada);
        assertThat(justificada.getNotaSessaoFinal()).isNull();
    }

    @Test
    void reabrirSessao_removePadroesSemInventarAvaliacoes() {
        var p = participacao(sessao(StatusSessao.EM_ANDAMENTO, true, true), "8", null, null);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("8.00");
        assertThat(p.getNotaAutoavaliacao()).isNull();
        assertThat(p.getNotaAvaliacaoPares()).isNull();

        p.getSessao().setStatus(StatusSessao.CONCLUIDA);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("6.80");

        p.getSessao().setStatus(StatusSessao.EM_ANDAMENTO);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaAutoavaliacao()).isNull();
        assertThat(p.getNotaAvaliacaoPares()).isNull();
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("8.00");
        verify(avaliacoes, never()).save(any());
    }

    @Test
    void pares_contaSomenteVotosRecebidosIncluindoZeroExplicito() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, false, true), "8", null, null);
        when(avaliacoes.findNotasRecebidasDePares(p.getSessao().getId(), p.getAluno().getId()))
                .thenReturn(List.of(new BigDecimal("0"), new BigDecimal("8")));
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaAvaliacaoPares()).isEqualByComparingTo("4.00");
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("7.00");
    }

    @Test
    void autoavaliacaoRetificada_usaNotaEfetiva() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, true, false), "8", "10", null);
        AvaliacaoPar autoavaliacao = new AvaliacaoPar();
        autoavaliacao.setAvaliador(p.getAluno());
        autoavaliacao.setAvaliado(p.getAluno());
        autoavaliacao.setNota(BigDecimal.TEN);
        autoavaliacao.retificar(new BigDecimal("6"), "Revisão", java.time.LocalDateTime.now());
        when(avaliacoes.findBySessao_IdAndAvaliador_IdAndAvaliado_Id(
                p.getSessao().getId(), p.getAluno().getId(), p.getAluno().getId()))
                .thenReturn(Optional.of(autoavaliacao));
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaAutoavaliacao()).isEqualByComparingTo("6");
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("7.50");
    }

    @Test
    void faltaJustificada_naoRecebeZeroNemDezNosComponentes() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, true, true), null, null, null);
        p.setPresente(false);
        p.setFaltaJustificada(true);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaSessaoFinal()).isNull();
        assertThat(p.getNotaAutoavaliacao()).isNull();
        assertThat(p.getNotaAvaliacaoPares()).isNull();
    }

    @Test
    void ausenciaSemJustificativa_autoavaliacaoZeroENotaFinalZero() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, true, true), null, null, null);
        p.setPresente(false);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaAutoavaliacao()).isEqualByComparingTo("0.00");
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("0.00");
    }

    @Test
    void recalculeComPapel_naoAplicaNotaFixaDuasVezes() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, false, false), "7.50", null, null);
        Papel papel = new Papel();
        papel.setNome("Coordenador");
        papel.setNotaFixa(new BigDecimal("1"));
        p.setPapel(papel);
        service.recalcularNotaSessao(p);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaTutorSessao()).isEqualByComparingTo("7.50");
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("7.75");
    }

    @Test
    void trocarERemoverPapel_preservaNotaTutorDasRubricas() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, false, false), "7.50", null, null);
        Papel papel = new Papel();
        papel.setNome("Coordenador");
        papel.setNotaFixa(new BigDecimal("1"));
        p.setPapel(papel);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("7.75");

        papel.setNotaFixa(new BigDecimal("2"));
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("8.00");

        p.setPapel(null);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaTutorSessao()).isEqualByComparingTo("7.50");
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("7.50");
    }

    @Test
    void componentesDesabilitados_naoGuardamValoresDeFechamento() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, true, true), "8", null, null);
        service.recalcularNotaSessao(p);
        p.getSessao().setHabilitaAutoavaliacao(false);
        p.getSessao().setHabilitaAvaliacaoPares(false);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaAutoavaliacao()).isNull();
        assertThat(p.getNotaAvaliacaoPares()).isNull();
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("8");
    }

    @Test
    void pesosZerados_retornaNotaTutor() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, true, true), "8", "10", "6");
        p.getSessao().setPesoNotaTutor(0);
        p.getSessao().setPesoAutoavaliacao(0);
        p.getSessao().setPesoAvaliacaoPares(0);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("8.00");
    }

    @Test
    void rubricas_usamPesoRegistradoNaAvaliacao() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, false, false), null, null, null);
        NotaCriterioSessao primeiro = criterio("100", "25");
        NotaCriterioSessao segundo = criterio("50", "75");
        primeiro.getTurmaCriterioConfig().setPeso(BigDecimal.ZERO);
        segundo.getTurmaCriterioConfig().setPeso(new BigDecimal("100"));
        when(criterios.findByParticipacaoSessao_Id(p.getId())).thenReturn(List.of(primeiro, segundo));

        service.recalcularNotaSessao(p);

        assertThat(p.getNotaTutorSessao()).isEqualByComparingTo("6.25");
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("6.25");
        verify(participacoes).save(p);
    }

    @Test
    void rubricas_arredondaTotalDepoisDaSomaDosProdutos() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, false, false), null, null, null);
        List<NotaCriterioSessao> notas = List.of(
                criterio("100", "33.33"), criterio("100", "33.33"), criterio("100", "33.34"));
        notas.forEach(nota -> nota.setValorCalculado(new BigDecimal("3.33")));
        when(criterios.findByParticipacaoSessao_Id(p.getId())).thenReturn(notas);

        service.recalcularNotaSessao(p);

        assertThat(p.getNotaTutorSessao()).isEqualByComparingTo("10.00");
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("10.00");
    }

    @Test
    void reavaliarRubricas_atualizaNotaTutorENotaFinal() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, false, false), "8", null, null);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaTutorSessao()).isEqualByComparingTo("8.00");

        when(criterios.findByParticipacaoSessao_Id(p.getId())).thenReturn(List.of(criterio("60", "100")));
        service.recalcularNotaSessao(p);

        assertThat(p.getNotaTutorSessao()).isEqualByComparingTo("6.00");
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("6.00");
    }

    @Test
    void rubricasComZero_saoAvaliacaoValida() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, false, false), "0", null, null);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaTutorSessao()).isEqualByComparingTo("0.00");
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("0.00");
    }

    @ParameterizedTest
    @CsvSource({"100, 50, 5.00", "75, 33.33, 2.50", "0, 100, 0.00", "100, 0, 0.00"})
    void calculaContribuicaoDoCriterio(String percentual, String peso, String esperado) {
        assertThat(service.calcularNotaCriterio(new BigDecimal(percentual), new BigDecimal(peso)))
                .isEqualByComparingTo(esperado);
    }

    @ParameterizedTest
    @CsvSource({", 1.00, Coordenador,", "7.50, , , 7.50", "7.50, 1.00, Coordenador, 7.75", "10.00, 2.00, Monitor, 10.00"})
    void calculaNotaComPapel(String rubricas, String fixa, String papel, String esperado) {
        BigDecimal resultado = service.calcularNotaComPapel(
                rubricas == null ? null : new BigDecimal(rubricas),
                fixa == null ? null : new BigDecimal(fixa), papel);
        if (esperado == null) {
            assertThat(resultado).isNull();
        } else {
            assertThat(resultado).isEqualByComparingTo(esperado);
        }
    }

    @ParameterizedTest
    @CsvSource({"Coordenador", "Líder"})
    void recusaPapelSemNotaFixa(String nomePapel) {
        assertThatThrownBy(() -> service.calcularNotaComPapel(new BigDecimal("7.50"), null, nomePapel))
                .isInstanceOf(RegraDeNegocioException.class);
    }

    @Test
    void media_ignoraNulosIncluiZeroEArredondaNoFinal() {
        assertThat(service.calcularMedia(Arrays.asList(null, BigDecimal.ZERO,
                new BigDecimal("7.50"), new BigDecimal("8.51")), Function.identity()))
                .isEqualByComparingTo("5.34");
        assertThat(service.calcularMedia(List.<BigDecimal>of(), Function.identity())).isNull();
        assertThat(service.calcularMedia(Arrays.<BigDecimal>asList(null, null), Function.identity())).isNull();
    }

    @Test
    void resumo_excluiJustificadasEContaCadaComponenteSeparadamente() {
        ParticipacaoSessao avaliada = notaRegistrada("8");
        avaliada.setNotaTutorSessao(new BigDecimal("7"));
        avaliada.setNotaAutoavaliacao(BigDecimal.TEN);
        avaliada.setNotaAvaliacaoPares(new BigDecimal("9"));
        ParticipacaoSessao ausente = notaRegistrada("0");
        ParticipacaoSessao justificada = notaRegistrada("10");
        justificada.setFaltaJustificada(true);
        justificada.setNotaTutorSessao(BigDecimal.TEN);
        justificada.setNotaAutoavaliacao(BigDecimal.TEN);
        justificada.setNotaAvaliacaoPares(BigDecimal.TEN);

        var resumo = service.calcularResumoNotas(List.of(avaliada, ausente, justificada));

        assertThat(resumo.totalSessoes()).isEqualTo(3);
        assertThat(resumo.sessoesComNotaFinal()).isEqualTo(2);
        assertThat(resumo.mediaFinal()).isEqualByComparingTo("4.00");
        assertThat(resumo.mediaTutor()).isEqualByComparingTo("7.00");
        assertThat(resumo.mediaAuto()).isEqualByComparingTo("10.00");
        assertThat(resumo.mediaPares()).isEqualByComparingTo("9.00");
    }

    @Test
    void resumo_semNotasRetornaMediasNulas() {
        var resumo = service.calcularResumoNotas(List.of(notaRegistrada(null)));
        assertThat(resumo.totalSessoes()).isEqualTo(1);
        assertThat(resumo.sessoesComNotaFinal()).isZero();
        assertThat(resumo.mediaFinal()).isNull();
        assertThat(resumo.mediaTutor()).isNull();
        assertThat(resumo.mediaAuto()).isNull();
        assertThat(resumo.mediaPares()).isNull();
    }

    @Test
    void problema_consolidaConcluidasComChamadaIgnorandoPendentesEJustificadas() {
        UUID problemaId = UUID.randomUUID();
        UUID alunoId = UUID.randomUUID();
        ParticipacaoSessao avaliada = notaRegistrada("8");
        ParticipacaoSessao justificada = notaRegistrada("10");
        justificada.setFaltaJustificada(true);
        when(participacoes
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(avaliada, notaRegistrada("0"), notaRegistrada(null), justificada));

        service.recalcularNotaProblema(problemaId, alunoId);

        ArgumentCaptor<NotaFinalProblema> captor = ArgumentCaptor.forClass(NotaFinalProblema.class);
        verify(notasProblema).save(captor.capture());
        assertThat(captor.getValue().getNotaFinal()).isEqualByComparingTo("4.00");
        assertThat(captor.getValue().getProblema()).isSameAs(avaliada.getSessao().getProblema());
        assertThat(captor.getValue().getAluno()).isSameAs(avaliada.getAluno());
        verify(participacoes, never()).findBySessao_Problema_IdAndAluno_Id(any(), any());
    }

    @Test
    void problema_atualizaRegistroExistentePreservandoFeedback() {
        UUID problemaId = UUID.randomUUID();
        UUID alunoId = UUID.randomUUID();
        NotaFinalProblema existente = new NotaFinalProblema();
        existente.setId(UUID.randomUUID());
        existente.setComentarioFeedback("Feedback registrado");
        when(notasProblema.findByProblema_IdAndAluno_Id(problemaId, alunoId)).thenReturn(Optional.of(existente));
        when(participacoes
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA))
                .thenReturn(List.of(notaRegistrada("7")));

        service.recalcularNotaProblema(problemaId, alunoId);

        verify(notasProblema).save(existente);
        assertThat(existente.getNotaFinal()).isEqualByComparingTo("7.00");
        assertThat(existente.getComentarioFeedback()).isEqualTo("Feedback registrado");
    }

    @Test
    void reabertura_semSessoesElegiveisRemoveConsolidacaoMasMantemProvisoria() {
        UUID problemaId = UUID.randomUUID();
        UUID alunoId = UUID.randomUUID();
        ParticipacaoSessao reaberta = participacao(sessao(StatusSessao.CONCLUIDA, true, true), "8", null, null);
        service.recalcularNotaSessao(reaberta);
        assertThat(reaberta.getNotaSessaoFinal()).isEqualByComparingTo("6.80");
        reaberta.getSessao().setStatus(StatusSessao.EM_ANDAMENTO);
        service.recalcularNotaSessao(reaberta);
        NotaFinalProblema existente = new NotaFinalProblema();
        when(notasProblema.findByProblema_IdAndAluno_Id(problemaId, alunoId)).thenReturn(Optional.of(existente));
        when(participacoes
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA)).thenReturn(List.of());

        service.recalcularNotaProblema(problemaId, alunoId);

        verify(notasProblema).delete(existente);
        verify(notasProblema, never()).save(any());
        assertThat(reaberta.getNotaSessaoFinal()).isEqualByComparingTo("8");
    }

    @Test
    void consultaProblema_detalhaSomenteConcluidasComChamada() {
        UUID problemaId = UUID.randomUUID();
        UUID alunoId = UUID.randomUUID();
        ParticipacaoSessao concluida = notaRegistrada("8");
        ParticipacaoSessao pendente = notaRegistrada(null);
        when(participacoes
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA)).thenReturn(List.of(concluida, pendente));

        var resposta = service.obterNotasDoProblema(problemaId, alunoId);

        assertThat(resposta.sessoes()).hasSize(2);
        assertThat(resposta.sessoes()).allSatisfy(sessao -> assertThat(sessao.status()).isEqualTo("CONCLUIDA"));
        assertThat(resposta.sessoes().getFirst().notaSessaoFinal()).isEqualByComparingTo("8");
        assertThat(resposta.sessoes().get(1).notaSessaoFinal()).isNull();
        verify(participacoes, never()).findBySessao_Problema_IdAndAluno_Id(any(), any());
    }

    private ParticipacaoSessao notaRegistrada(String notaFinal) {
        ParticipacaoSessao participacao = new ParticipacaoSessao();
        Sessao sessao = new Sessao();
        sessao.setId(UUID.randomUUID());
        sessao.setStatus(StatusSessao.CONCLUIDA);
        sessao.setHorarioChamadaRealizada(LocalDateTime.now());
        sessao.setProblema(new Problema());
        participacao.setSessao(sessao);
        participacao.setAluno(new Usuario());
        participacao.setNotaSessaoFinal(notaFinal == null ? null : new BigDecimal(notaFinal));
        return participacao;
    }

    private NotaCriterioSessao criterio(String percentual, String peso) {
        TurmaRubricaConfig rubrica = new TurmaRubricaConfig();
        rubrica.setPercentual(new BigDecimal(percentual));
        TurmaCriterioConfig configuracao = new TurmaCriterioConfig();
        configuracao.setPeso(new BigDecimal(peso));
        NotaCriterioSessao nota = new NotaCriterioSessao();
        nota.setTurmaRubricaConfig(rubrica);
        nota.setTurmaCriterioConfig(configuracao);
        nota.setPesoCriterioMomento(new BigDecimal(peso));
        return nota;
    }
}
