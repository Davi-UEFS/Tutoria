package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.mapper.NotaMapper;
import com.Wonderwall.tutoria.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class HistoricoDesempenhoServiceTest {

    @Mock private TurmaRepository turmaRepository;
    @Mock private InscricaoRepository inscricaoRepository;
    @Mock private ProblemaRepository problemaRepository;
    @Mock private ParticipacaoSessaoRepository participacaoRepository;

    private HistoricoDesempenhoService service;
    private UUID turmaId;
    private UUID tutorId;
    private Turma turma;
    private Usuario ana;
    private Usuario bruno;
    private Problema problema;

    @BeforeEach
    void setUp() {
        turmaId = UUID.randomUUID();
        tutorId = UUID.randomUUID();
        turma = new Turma();
        turma.setId(turmaId);
        turma.setProfessor(usuario(tutorId, "Tutor"));
        ana = usuario(UUID.randomUUID(), "Ana");
        bruno = usuario(UUID.randomUUID(), "Bruno");
        problema = problema("Problema 1");
        CalculoNotaService calculo = new CalculoNotaService(participacaoRepository,
                mock(NotaFinalProblemaRepository.class), mock(AvaliacaoParRepository.class),
                mock(NotaCriterioSessaoRepository.class));
        NotaService notas = new NotaService(participacaoRepository, turmaRepository, problemaRepository,
                mock(SessaoRepository.class), inscricaoRepository, Mappers.getMapper(NotaMapper.class), calculo);
        service = new HistoricoDesempenhoService(turmaRepository, inscricaoRepository,
                problemaRepository, notas, calculo, participacaoRepository);
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
    }

    @Test
    void deveConsolidarNotasDaTurmaPorAlunoEProblemaComUmaBuscaDeParticipacoes() {
        Sessao sessao = sessao(problema);
        prepararDados(List.of(problema), List.of(ana, bruno), List.of(nota(sessao, ana, "8"), nota(sessao, bruno, "6")));

        var resposta = service.buscarHistoricoDaTurma(turmaId, tutorId);

        assertEquals(new BigDecimal("7.00"), resposta.mediaFinalTurma());
        assertEquals(2, resposta.alunos().size());
        assertEquals("Ana", resposta.alunos().getFirst().nome());
        assertEquals(new BigDecimal("8.00"), resposta.alunos().getFirst().notasDaTurma().resumo().mediaFinal());
        assertEquals("Problema 1", resposta.alunos().getFirst().problemas().getFirst().tituloProblema());
        assertEquals(new BigDecimal("8.00"), resposta.alunos().getFirst().problemas().getFirst().notas().resumo().mediaFinal());
        verify(participacaoRepository, times(1))
                .findBySessao_Problema_Turma_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, StatusSessao.CONCLUIDA);
        verify(participacaoRepository, never())
                .findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        any(), any(), any());
        verify(participacaoRepository, never())
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        any(), any(), any());
    }

    @Test
    void deveRecusarTutorQueNaoPertenceATurma() {
        assertThrows(AutorizacaoInvalidaException.class,
                () -> service.buscarHistoricoDaTurma(turmaId, UUID.randomUUID()));
        verifyNoInteractions(participacaoRepository);
    }

    @Test
    void mediaDaTurma_ignoraAlunoSemMediaEIncluiZero() {
        Sessao sessao = sessao(problema);
        prepararDados(List.of(problema), List.of(ana, bruno),
                List.of(nota(sessao, ana, "0"), nota(sessao, bruno, null)));
        var resposta = service.buscarHistoricoDaTurma(turmaId, tutorId);
        assertEquals(new BigDecimal("0.00"), resposta.mediaFinalTurma());
        assertNull(resposta.alunos().get(1).notasDaTurma().resumo().mediaFinal());
    }

    @Test
    void mediaDaTurma_todosSemNotaRetornaNull() {
        Sessao sessao = sessao(problema);
        prepararDados(List.of(problema), List.of(ana, bruno),
                List.of(nota(sessao, ana, null), nota(sessao, bruno, null)));
        assertNull(service.buscarHistoricoDaTurma(turmaId, tutorId).mediaFinalTurma());
    }

    @Test
    void mediaDaTurma_semAlunosRetornaNull() {
        prepararDados(List.of(), List.of(), List.of());
        assertNull(service.buscarHistoricoDaTurma(turmaId, tutorId).mediaFinalTurma());
    }

    @Test
    void historicoGeralEIndividual_respeitamAsRespectivasHierarquias() {
        Problema segundo = problema("Problema 2");
        Sessao s1 = sessao(problema);
        Sessao s2 = sessao(problema);
        Sessao s3 = sessao(segundo);
        ParticipacaoSessao justificada = nota(s2, bruno, null);
        justificada.setFaltaJustificada(true);
        prepararDados(List.of(problema, segundo), List.of(ana, bruno), List.of(
                nota(s1, ana, "10"), nota(s1, bruno, "0"), nota(s2, ana, "10"), justificada,
                nota(s3, ana, "2"), nota(s3, bruno, "2")));

        var resposta = service.buscarHistoricoDaTurma(turmaId, tutorId);

        assertEquals(new BigDecimal("4.75"), resposta.mediaFinalTurma());
        assertEquals(new BigDecimal("6.00"), resposta.alunos().getFirst().notasDaTurma().resumo().mediaFinal());
        assertEquals(new BigDecimal("1.00"), resposta.alunos().get(1).notasDaTurma().resumo().mediaFinal());
        assertEquals(3, resposta.alunos().getFirst().notasDaTurma().resumo().totalSessoes());
    }

    @Test
    void preservaQuemSaiuSemAdicionarProblemasOuSessoesSemParticipacao() {
        Problema novo = problema("Problema novo");
        prepararDados(List.of(problema, novo), List.of(ana, bruno), List.of(nota(sessao(problema), bruno, "8")));
        var inscricoes = inscricaoRepository.findByTurma_Id(turmaId);
        inscricoes.get(1).setAtiva(false);
        Inscricao saiuSemParticipacao = new Inscricao();
        saiuSemParticipacao.setAluno(usuario(UUID.randomUUID(), "Sem histórico"));
        saiuSemParticipacao.setAtiva(false);
        when(inscricaoRepository.findByTurma_Id(turmaId))
                .thenReturn(List.of(inscricoes.getFirst(), inscricoes.get(1), saiuSemParticipacao));

        var resposta = service.buscarHistoricoDaTurma(turmaId, tutorId);
        var historico = resposta.alunos().get(1);

        assertEquals(2, resposta.alunos().size());
        assertTrue(resposta.alunos().getFirst().inscricaoAtiva());
        assertFalse(historico.inscricaoAtiva());
        assertEquals(new BigDecimal("8.00"), resposta.mediaFinalTurma());
        assertEquals(1, historico.notasDaTurma().historico().size());
        assertEquals(List.of(problema.getId()), historico.problemas().stream().map(p -> p.problemaId()).toList());
    }

    @Test
    void preservaParticipacaoSemNotaDeAlunoQueSaiu() {
        prepararDados(List.of(problema), List.of(bruno), List.of(nota(sessao(problema), bruno, null)));
        inscricaoRepository.findByTurma_Id(turmaId).getFirst().setAtiva(false);

        var historico = service.buscarHistoricoDaTurma(turmaId, tutorId).alunos().getFirst();

        assertFalse(historico.inscricaoAtiva());
        assertNull(historico.notasDaTurma().resumo().mediaFinal());
        assertEquals(1, historico.notasDaTurma().historico().size());
    }

    private void prepararDados(List<Problema> problemas, List<Usuario> alunos, List<ParticipacaoSessao> notas) {
        when(problemaRepository.findByTurmaId(turmaId)).thenReturn(problemas);
        when(inscricaoRepository.findByTurma_Id(turmaId)).thenReturn(alunos.stream().map(aluno -> {
            Inscricao inscricao = new Inscricao();
            inscricao.setAluno(aluno);
            inscricao.setTurma(turma);
            inscricao.setAtiva(true);
            return inscricao;
        }).toList());
        when(participacaoRepository
                .findBySessao_Problema_Turma_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, StatusSessao.CONCLUIDA)).thenReturn(notas);
    }

    private Usuario usuario(UUID id, String nome) {
        Usuario usuario = new Usuario();
        usuario.setId(id);
        usuario.setNome(nome);
        usuario.setMatricula("2024001");
        return usuario;
    }

    private Problema problema(String titulo) {
        Problema problema = new Problema();
        problema.setId(UUID.randomUUID());
        problema.setTitulo(titulo);
        problema.setTurma(turma);
        return problema;
    }

    private Sessao sessao(Problema problema) {
        Sessao sessao = new Sessao();
        sessao.setId(UUID.randomUUID());
        sessao.setProblema(problema);
        sessao.setStatus(StatusSessao.CONCLUIDA);
        sessao.setHorarioChamadaRealizada(LocalDateTime.now());
        sessao.setDataPlanejada(LocalDate.now());
        return sessao;
    }

    private ParticipacaoSessao nota(Sessao sessao, Usuario aluno, String valor) {
        ParticipacaoSessao participacao = new ParticipacaoSessao();
        participacao.setSessao(sessao);
        participacao.setAluno(aluno);
        participacao.setNotaSessaoFinal(valor == null ? null : new BigDecimal(valor));
        return participacao;
    }
}
