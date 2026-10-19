package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.sessao.FeedbackIndividualDTO;
import com.Wonderwall.tutoria.dto.response.sessao.FeedbackIndividualResponseDTO;
import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FeedbackIndividualService {

    private final ParticipacaoSessaoRepository participacaoSessaoRepository;

    public void registrarFeedbackIndividual(
            FeedbackIndividualDTO feedbackIndividual,
            UUID sessaoId,
            UUID alunoId,
            UUID tutorId) {

        ParticipacaoSessao participacaoSessao =
                participacaoSessaoRepository
                        .findBySessao_IdAndAluno_Id(sessaoId, alunoId)
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Participação do aluno nesta sessão não encontrada"
                        ));

        Turma turma = participacaoSessao.getSessao()
                .getProblema()
                .getTurma();

        UUID idTutorResponsavel = turma.getProfessor().getId();

        if (!idTutorResponsavel.equals(tutorId)) {
            throw new AutorizacaoInvalidaException(
                    "O tutor não é responsável por esta turma"
            );
        }

        participacaoSessao.setObservacaoIndividual(feedbackIndividual.observacaoIndividual());
        participacaoSessaoRepository.save(participacaoSessao);
    }



    public FeedbackIndividualResponseDTO alunoVisualizarFeedbackIndividual(
            UUID sessaoId,
            UUID alunoId
    ) {
        ParticipacaoSessao participacaoSessao =
                participacaoSessaoRepository
                        .findBySessao_IdAndAluno_Id(sessaoId, alunoId)
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Participação do aluno nesta sessão não encontrada"
                        ));

        String feedback = participacaoSessao.getObservacaoIndividual();

        if (feedback == null || feedback.isBlank()) {
            feedback = "Nenhum feedback individual foi atribuído até o momento";
        }

        return new FeedbackIndividualResponseDTO(feedback);
    }


}