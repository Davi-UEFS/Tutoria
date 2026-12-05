package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.feedback.FeedbackColetivoRequestDTO;
import com.Wonderwall.tutoria.dto.response.feedback.FeedbackColetivoResponseDTO;
import com.Wonderwall.tutoria.entity.FeedbackColetivo;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.repository.FeedbackColetivoRepository;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.ProblemaRepository;
import com.Wonderwall.tutoria.repository.SessaoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FeedbackColetivoServiceTest {

    @Mock
    private FeedbackColetivoRepository feedbackColetivoRepository;

    @Mock
    private ProblemaRepository problemaRepository;

    @Mock
    private SessaoRepository sessaoRepository;

    @Mock
    private InscricaoRepository inscricaoRepository;

    @InjectMocks
    private FeedbackColetivoService feedbackColetivoService;

    private UUID problemaId;
    private UUID tutorId;

    @BeforeEach
    void setUp() {
        problemaId = UUID.randomUUID();
        tutorId = UUID.randomUUID();

        Usuario tutor = new Usuario();
        tutor.setId(tutorId);

        Turma turma = new Turma();
        turma.setProfessor(tutor);

        Problema problema = new Problema();
        problema.setId(problemaId);
        problema.setTurma(turma);
        problema.setAtivo(true);

        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
    }

    @Test
    void deveInformarQuandoAindaNaoHaFeedbackEAsSessoesNaoForamConcluidas() {
        when(sessaoRepository.existeSessaoAtivaPorProblema(problemaId, StatusSessao.ARQUIVADA)).thenReturn(true);
        when(sessaoRepository.existeSessaoAtivaNaoConcluidaPorProblema(
                eq(problemaId), eq(StatusSessao.CONCLUIDA), eq(StatusSessao.ARQUIVADA))).thenReturn(true);
        when(feedbackColetivoRepository.findByProblema_Id(problemaId)).thenReturn(Optional.empty());

        FeedbackColetivoResponseDTO resposta = feedbackColetivoService.consultar(problemaId, tutorId);

        assertFalse(resposta.todasSessoesConcluidas());
        assertNull(resposta.texto());
    }

    @Test
    void deveRegistrarUmUnicoFeedbackAposConclusaoDasSessoes() {
        prepararSessoesAtivasConcluidas();
        when(feedbackColetivoRepository.existsByProblema_Id(problemaId)).thenReturn(false);
        when(feedbackColetivoRepository.save(any(FeedbackColetivo.class))).thenAnswer(invocacao -> {
            FeedbackColetivo feedback = invocacao.getArgument(0);
            feedback.setDataRegistro(LocalDateTime.of(2026, 10, 26, 22, 0));
            return feedback;
        });

        FeedbackColetivoResponseDTO resposta = feedbackColetivoService.registrar(
                problemaId,
                new FeedbackColetivoRequestDTO("  A turma apresentou ótimo desempenho.  "),
                tutorId);

        ArgumentCaptor<FeedbackColetivo> captor = ArgumentCaptor.forClass(FeedbackColetivo.class);
        verify(feedbackColetivoRepository).save(captor.capture());
        assertEquals("A turma apresentou ótimo desempenho.", captor.getValue().getTexto());
        assertEquals("A turma apresentou ótimo desempenho.", resposta.texto());
        assertEquals(LocalDateTime.of(2026, 10, 26, 22, 0), resposta.dataRegistro());
    }

    @Test
    void naoDeveRegistrarAntesDeConcluirTodasAsSessoes() {
        when(sessaoRepository.existeSessaoAtivaPorProblema(problemaId, StatusSessao.ARQUIVADA)).thenReturn(true);
        when(sessaoRepository.existeSessaoAtivaNaoConcluidaPorProblema(
                eq(problemaId), eq(StatusSessao.CONCLUIDA), eq(StatusSessao.ARQUIVADA))).thenReturn(true);

        RegraDeNegocioException excecao = assertThrows(RegraDeNegocioException.class, () ->
                feedbackColetivoService.registrar(
                        problemaId,
                        new FeedbackColetivoRequestDTO("Feedback"),
                        tutorId));

        assertEquals("Não é possível realizar o feedback. Conclua todas as sessões primeiro.", excecao.getMessage());
    }

    @Test
    void naoDeveRegistrarFeedbackEmTurmaDesativada() {
        Usuario tutor = new Usuario();
        tutor.setId(tutorId);
        Turma turmaDesativada = new Turma();
        turmaDesativada.setProfessor(tutor);
        turmaDesativada.setAtiva(false);
        Problema problema = new Problema();
        problema.setId(problemaId);
        problema.setAtivo(true);
        problema.setTurma(turmaDesativada);
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));

        RegraDeNegocioException excecao = assertThrows(RegraDeNegocioException.class, () ->
                feedbackColetivoService.registrar(
                        problemaId,
                        new FeedbackColetivoRequestDTO("Feedback"),
                        tutorId));

        assertEquals("A turma está desativada.", excecao.getMessage());
    }

    @Test
    void naoDeveRegistrarMaisDeUmFeedbackParaOMesmoProblema() {
        prepararSessoesAtivasConcluidas();
        when(feedbackColetivoRepository.existsByProblema_Id(problemaId)).thenReturn(true);

        assertThrows(RegraDeNegocioException.class, () -> feedbackColetivoService.registrar(
                problemaId,
                new FeedbackColetivoRequestDTO("Feedback"),
                tutorId));
    }

    @Test
    void deveImpedirTutorQueNaoEDonoDaTurma() {
        assertThrows(AutorizacaoInvalidaException.class, () -> feedbackColetivoService.consultar(
                problemaId,
                UUID.randomUUID()));
    }

    @Test
    void devePermitirFeedbackQuandoAsDemaisSessoesEstaoArquivadas() {
        prepararSessoesAtivasConcluidas();
        when(feedbackColetivoRepository.existsByProblema_Id(problemaId)).thenReturn(false);
        when(feedbackColetivoRepository.save(any(FeedbackColetivo.class)))
                .thenAnswer(invocacao -> invocacao.getArgument(0));

        FeedbackColetivoResponseDTO resposta = feedbackColetivoService.registrar(
                problemaId, new FeedbackColetivoRequestDTO("Feedback"), tutorId);

        assertEquals("Feedback", resposta.texto());
    }

    @Test
    void devePermitirAlunoMatriculadoConsultarFeedback() {
        UUID alunoId = UUID.randomUUID();
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                eq(alunoId), any())).thenReturn(true);
        when(feedbackColetivoRepository.findByProblema_Id(problemaId)).thenReturn(Optional.empty());
        prepararSessoesAtivasConcluidas();

        FeedbackColetivoResponseDTO resposta = feedbackColetivoService.consultar(problemaId, alunoId);

        assertNull(resposta.texto());
        assertEquals(true, resposta.todasSessoesConcluidas());
    }

    private void prepararSessoesAtivasConcluidas() {
        when(sessaoRepository.existeSessaoAtivaPorProblema(problemaId, StatusSessao.ARQUIVADA))
                .thenReturn(true);
        when(sessaoRepository.existeSessaoAtivaNaoConcluidaPorProblema(
                problemaId, StatusSessao.CONCLUIDA, StatusSessao.ARQUIVADA)).thenReturn(false);
    }
}
