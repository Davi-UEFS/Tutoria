package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.feedback.FeedbackColetivoRequestDTO;
import com.Wonderwall.tutoria.dto.response.feedback.FeedbackColetivoResponseDTO;
import com.Wonderwall.tutoria.entity.FeedbackColetivo;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.FeedbackColetivoRepository;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.ProblemaRepository;
import com.Wonderwall.tutoria.repository.SessaoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FeedbackColetivoService {

    private final FeedbackColetivoRepository feedbackColetivoRepository;
    private final ProblemaRepository problemaRepository;
    private final SessaoRepository sessaoRepository;
    private final InscricaoRepository inscricaoRepository;

    @Transactional(readOnly = true)
    public FeedbackColetivoResponseDTO consultar(UUID problemaId, UUID usuarioId) {
        Problema problema = buscarProblemaAtivo(problemaId);
        validarPodeConsultar(problema, usuarioId);

        return feedbackColetivoRepository.findByProblema_Id(problemaId)
                .map(feedback -> resposta(feedback, todasSessoesConcluidas(problemaId)))
                .orElseGet(() -> new FeedbackColetivoResponseDTO(
                        todasSessoesConcluidas(problemaId), null, null));
    }

    @Transactional
    public FeedbackColetivoResponseDTO registrar(
            UUID problemaId,
            FeedbackColetivoRequestDTO dto,
            UUID tutorId
    ) {
        Problema problema = buscarProblemaAtivo(problemaId);
        validarTutorResponsavel(problema, tutorId);

        if (Boolean.FALSE.equals(problema.getTurma().getAtiva())) {
            throw new RegraDeNegocioException("A turma está desativada.");
        }

        if (!todasSessoesConcluidas(problemaId)) {
            throw new RegraDeNegocioException(
                    "Não é possível realizar o feedback. Conclua todas as sessões primeiro.");
        }

        if (feedbackColetivoRepository.existsByProblema_Id(problemaId)) {
            throw new RegraDeNegocioException("Já existe feedback coletivo registrado para este problema.");
        }

        FeedbackColetivo feedback = new FeedbackColetivo();
        feedback.setProblema(problema);
        feedback.setTexto(dto.texto().trim());

        return resposta(feedbackColetivoRepository.save(feedback), true);
    }

    private Problema buscarProblemaAtivo(UUID problemaId) {
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado."));

        if (!Boolean.TRUE.equals(problema.getAtivo())) {
            throw new ResourceNotFoundException("Problema não encontrado.");
        }
        return problema;
    }

    private void validarTutorResponsavel(Problema problema, UUID tutorId) {
        if (!problema.getTurma().getProfessor().getId().equals(tutorId)) {
            throw new AutorizacaoInvalidaException("O tutor não é responsável por esta turma.");
        }
    }

    private void validarPodeConsultar(Problema problema, UUID usuarioId) {
        if (problema.getTurma().getProfessor().getId().equals(usuarioId)) {
            return;
        }

        boolean alunoMatriculado = inscricaoRepository
                .existsByAluno_IdAndTurma_IdAndAtivaTrue(usuarioId, problema.getTurma().getId());
        if (!alunoMatriculado) {
            throw new AutorizacaoInvalidaException("Usuário não tem acesso a esta turma.");
        }
    }

    private boolean todasSessoesConcluidas(UUID problemaId) {
        return sessaoRepository.existeSessaoAtivaPorProblema(problemaId, StatusSessao.ARQUIVADA)
                && !sessaoRepository.existeSessaoAtivaNaoConcluidaPorProblema(
                        problemaId,
                        StatusSessao.CONCLUIDA,
                        StatusSessao.ARQUIVADA
                );
    }

    private FeedbackColetivoResponseDTO resposta(FeedbackColetivo feedback, boolean todasSessoesConcluidas) {
        return new FeedbackColetivoResponseDTO(
                todasSessoesConcluidas,
                feedback.getTexto(),
                feedback.getDataRegistro());
    }
}
