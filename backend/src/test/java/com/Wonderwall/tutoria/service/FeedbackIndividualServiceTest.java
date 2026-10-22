package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.sessao.FeedbackIndividualResponseDTO;
import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import com.Wonderwall.tutoria.entity.Sessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FeedbackIndividualServiceTest {

    @Mock
    private ParticipacaoSessaoRepository participacaoSessaoRepository;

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

        participacao = new ParticipacaoSessao();
        participacao.setSessao(sessao);
        participacao.setPresente(true);
        participacao.setFeedbackIndividual("Boa participação na discussão.");
    }

    @Test
    void alunoPresenteVeSeuFeedbackAposSessaoConcluida() {
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));

        FeedbackIndividualResponseDTO resposta = service.alunoVisualizarFeedbackIndividual(sessaoId, alunoId);

        assertTrue(resposta.presente());
        assertEquals("Boa participação na discussão.", resposta.feedbackIndividual());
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
    void naoLiberaFeedbackAntesDaConclusaoDaSessao() {
        participacao.getSessao().setStatus(StatusSessao.EM_ANDAMENTO);
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(participacao));

        assertThrows(AutorizacaoInvalidaException.class,
                () -> service.alunoVisualizarFeedbackIndividual(sessaoId, alunoId));
    }

    @Test
    void naoMostraFeedbackDeSessaoSemParticipacaoDoAluno() {
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> service.alunoVisualizarFeedbackIndividual(sessaoId, alunoId));
    }
}
