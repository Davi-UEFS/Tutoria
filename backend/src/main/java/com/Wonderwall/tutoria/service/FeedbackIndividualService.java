package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.sessao.FeedbackIndividualDTO;
import com.Wonderwall.tutoria.dto.response.sessao.FeedbackIndividualResponseDTO;
import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FeedbackIndividualService {

        private final ParticipacaoSessaoRepository participacaoSessaoRepository;
        private final FotoService fotoService;

        public void registrarFeedbackIndividual(
                        FeedbackIndividualDTO feedbackIndividual,
                        UUID sessaoId,
                        UUID alunoId,
                        UUID tutorId) {

                ParticipacaoSessao participacaoSessao = participacaoSessaoRepository
                                .findBySessao_IdAndAluno_Id(sessaoId, alunoId)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Participação do aluno nesta sessão não encontrada"));

                Turma turma = participacaoSessao.getSessao()
                                .getProblema()
                                .getTurma();

                UUID idTutorResponsavel = turma.getProfessor().getId();

                if (!idTutorResponsavel.equals(tutorId)) {
                        throw new AutorizacaoInvalidaException(
                                        "O tutor não é responsável por esta turma");
                }

                participacaoSessao.setFeedbackIndividual(feedbackIndividual.feedbackIndividual());
                participacaoSessaoRepository.save(participacaoSessao);
        }

        @Transactional(readOnly = true)
        public FeedbackIndividualResponseDTO alunoVisualizarFeedbackIndividual(
                        UUID sessaoId,
                        UUID alunoId) {
                ParticipacaoSessao participacaoSessao = participacaoSessaoRepository
                                .findBySessao_IdAndAluno_Id(sessaoId, alunoId)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Participação do aluno nesta sessão não encontrada"));

                if (participacaoSessao.getSessao().getStatus() != StatusSessao.CONCLUIDA) {
                        throw new AutorizacaoInvalidaException(
                                        "O feedback só fica disponível após a conclusão da sessão");
                }

                return new FeedbackIndividualResponseDTO(
                                participacaoSessao.isPresente(),
                                participacaoSessao.isFaltaJustificada(),
                                participacaoSessao.getNotaSessaoFinal(),
                                participacaoSessao.isPresente()
                                                ? participacaoSessao.getFeedbackIndividual()
                                                : null,
                                fotoService.gerarUrlAssinada(
                                                participacaoSessao.getSessao().getProblema().getTurma()
                                                                .getProfessor().getFotoPerfilUrl(),
                                                3600));
        }

}
