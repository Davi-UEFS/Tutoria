package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.repository.NotaFinalProblemaRepository;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class CalculoNotaServiceTest {

    private CalculoNotaService service;

    @BeforeEach
    void setUp() {
        service = new CalculoNotaService(
                Mockito.mock(ParticipacaoSessaoRepository.class),
                Mockito.mock(NotaFinalProblemaRepository.class));
    }

    private Sessao sessao(StatusSessao status, boolean auto, boolean pares) {
        Sessao s = new Sessao();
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
        p.setSessao(s);
        p.setPresente(true);
        p.setFaltaJustificada(false);
        p.setNotaTutorSessao(tutor == null ? null : new BigDecimal(tutor));
        p.setNotaAutoavaliacao(auto == null ? null : new BigDecimal(auto));
        p.setNotaAvaliacaoPares(pares == null ? null : new BigDecimal(pares));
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
    void habilitadoSemNota_concluida_contaZero() {
        var p = participacao(sessao(StatusSessao.CONCLUIDA, true, true), "8.00", null, null);
        service.recalcularNotaSessao(p);
        assertThat(p.getNotaSessaoFinal()).isEqualByComparingTo("4.80"); // 480/100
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
}