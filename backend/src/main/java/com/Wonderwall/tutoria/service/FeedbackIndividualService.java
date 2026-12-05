package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.sessao.FeedbackIndividualDTO;
import com.Wonderwall.tutoria.dto.response.sessao.FeedbackIndividualResponseDTO;
import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FeedbackIndividualService {

        private final ParticipacaoSessaoRepository participacaoSessaoRepository;
        private final FotoService fotoService;
        private final InscricaoRepository inscricaoRepository;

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

                if (Boolean.FALSE.equals(turma.getAtiva())) {
                        throw new RegraDeNegocioException("A turma está desativada.");
                }

                if (!participacaoSessao.isPresente()) {
                        throw new RegraDeNegocioException(
                                        "O aluno não estava presente nesta sessão e não pode receber feedback individual.");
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

                if (!inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                                alunoId, participacaoSessao.getSessao().getProblema().getTurma().getId())) {
                        throw new AutorizacaoInvalidaException("O aluno não possui inscrição ativa nesta turma.");
                }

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
