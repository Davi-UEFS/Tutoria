package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.sessao.FeedbackIndividualDTO;
import com.Wonderwall.tutoria.dto.response.sessao.FeedbackIndividualResponseDTO;
import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Sessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FeedbackIndividualServiceTest {

    @Mock
    private ParticipacaoSessaoRepository participacaoSessaoRepository;

    @Mock
    private FotoService fotoService;

    @Mock
    private InscricaoRepository inscricaoRepository;

    @InjectMocks
    private FeedbackIndividualService service;

    private UUID sessaoId;
    private UUID alunoId;
    private ParticipacaoSessao participacao;

    @BeforeEach
    void preparar() {
        sessaoId = UUID.randomUUID();
        alunoId = UUID.randomUUID();

        Sessao sessao = new Sessao();
        sessao.setId(sessaoId);
        sessao.setStatus(StatusSessao.CONCLUIDA);

        Usuario tutor = new Usuario();
        tutor.setId(UUID.randomUUID());
        tutor.setFotoPerfilUrl("tutores/professor.png");
        Turma turma = new Turma();
        turma.setId(UUID.randomUUID());
        turma.setProfessor(tutor);
        org.mockito.Mockito.lenient().when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, turma.getId())).thenReturn(true);
        Problema problema = new Problema();
        problema.setTurma(turma);
        sessao.setProblema(problema);

        participacao = new ParticipacaoSessao();
        participacao.setSessao(sessao);
        participacao.setPresente(true);
        participacao.setFeedbackIndividual("Boa participação na discussão.");
    }

    @Test
    void deveRegistrarFeedbackIndividualComSucesso_quandoTutorResponsavel() {
        UUID tutorResponsavelId = participacao.getSessao().getProblema().getTurma().getProfessor().getId();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));

        FeedbackIndividualDTO dto = new FeedbackIndividualDTO("Excelente participação e postura crítica.");
        service.registrarFeedbackIndividual(dto, sessaoId, alunoId, tutorResponsavelId);

        assertEquals("Excelente participação e postura crítica.", participacao.getFeedbackIndividual());
        verify(participacaoSessaoRepository).save(participacao);
    }

    @Test
    void deveLancarExcecao_quandoRegistrarFeedbackPorTutorNaoResponsavel() {
        UUID outroTutorId = UUID.randomUUID();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));

        FeedbackIndividualDTO dto = new FeedbackIndividualDTO("Feedback");
        AutorizacaoInvalidaException ex = assertThrows(AutorizacaoInvalidaException.class,
                () -> service.registrarFeedbackIndividual(dto, sessaoId, alunoId, outroTutorId));

        assertEquals("O tutor não é responsável por esta turma", ex.getMessage());
        verify(participacaoSessaoRepository, never()).save(any());
    }

    @Test
    void naoDeveRegistrarFeedbackParaAlunoAusente() {
        UUID tutorResponsavelId = participacao.getSessao().getProblema().getTurma().getProfessor().getId();
        participacao.setPresente(false);
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));

        RegraDeNegocioException ex = assertThrows(RegraDeNegocioException.class,
                () -> service.registrarFeedbackIndividual(
                        new FeedbackIndividualDTO("Feedback"), sessaoId, alunoId, tutorResponsavelId));

        assertEquals("O aluno não estava presente nesta sessão e não pode receber feedback individual.", ex.getMessage());
        verify(participacaoSessaoRepository, never()).save(any());
    }

    @Test
    void naoDeveRegistrarFeedbackEmTurmaDesativada() {
        UUID tutorResponsavelId = participacao.getSessao().getProblema().getTurma().getProfessor().getId();
        participacao.getSessao().getProblema().getTurma().setAtiva(false);
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));

        RegraDeNegocioException ex = assertThrows(RegraDeNegocioException.class,
                () -> service.registrarFeedbackIndividual(
                        new FeedbackIndividualDTO("Feedback"), sessaoId, alunoId, tutorResponsavelId));

        assertEquals("A turma está desativada.", ex.getMessage());
        verify(participacaoSessaoRepository, never()).save(any());
    }

    @Test
    void deveLancarExcecao_quandoRegistrarFeedbackEParticipacaoNaoExiste() {
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.empty());

        FeedbackIndividualDTO dto = new FeedbackIndividualDTO("Feedback");
        assertThrows(ResourceNotFoundException.class,
                () -> service.registrarFeedbackIndividual(dto, sessaoId, alunoId, UUID.randomUUID()));
    }

    @Test
    void alunoPresenteVeSeuFeedbackAposSessaoConcluida() {
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));
        when(fotoService.gerarUrlAssinada("tutores/professor.png", 3600))
                .thenReturn("tutor-foto-assinado");

        FeedbackIndividualResponseDTO resposta = service.alunoVisualizarFeedbackIndividual(sessaoId, alunoId);

        assertTrue(resposta.presente());
        assertEquals("Boa participação na discussão.", resposta.feedbackIndividual());
        assertEquals("tutor-foto-assinado", resposta.tutorFotoPerfilUrl());
    }

    @Test
    void alunoAusenteNaoRecebeTextoDeFeedback() {
        participacao.setPresente(false);
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));

        FeedbackIndividualResponseDTO resposta = service.alunoVisualizarFeedbackIndividual(sessaoId, alunoId);

        assertFalse(resposta.presente());
        assertNull(resposta.feedbackIndividual());
    }

    @Test
    void deveRetornarFeedbackNulo_quandoAlunoEstiverAusenteNaSessaoConcluida() {
        participacao.setPresente(false);
        participacao.setFeedbackIndividual("Mensagem gravada que não deve aparecer.");
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));

        FeedbackIndividualResponseDTO resposta = service.alunoVisualizarFeedbackIndividual(sessaoId, alunoId);

        assertFalse(resposta.presente());
        assertNull(resposta.feedbackIndividual());
    }

    @Test
    void naoLiberaFeedbackAntesDaConclusaoDaSessao() {
        participacao.getSessao().setStatus(StatusSessao.EM_ANDAMENTO);
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));

        assertThrows(AutorizacaoInvalidaException.class,
                () -> service.alunoVisualizarFeedbackIndividual(sessaoId, alunoId));
    }

    @Test
    void naoLiberaFeedbackParaAlunoQueSaiuMesmoComParticipacaoConcluida() {
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, participacao.getSessao().getProblema().getTurma().getId())).thenReturn(false);

        assertThrows(AutorizacaoInvalidaException.class,
                () -> service.alunoVisualizarFeedbackIndividual(sessaoId, alunoId));
    }

    @Test
    void deveLancarExcecao_quandoAlunoNaoInscritoTentaVisualizarFeedback() {
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, participacao.getSessao().getProblema().getTurma().getId())).thenReturn(false);

        AutorizacaoInvalidaException ex = assertThrows(AutorizacaoInvalidaException.class,
                () -> service.alunoVisualizarFeedbackIndividual(sessaoId, alunoId));

        assertEquals("O aluno não possui inscrição ativa nesta turma.", ex.getMessage());
    }

    @Test
    void naoMostraFeedbackDeSessaoSemParticipacaoDoAluno() {
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> service.alunoVisualizarFeedbackIndividual(sessaoId, alunoId));
    }
}
