package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.notas.ItemNotaResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.NotasResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.ResumoNotasResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.NotaMapper;
import com.Wonderwall.tutoria.repository.*;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
@AllArgsConstructor
public class NotaService {

    private final ParticipacaoSessaoRepository participacaoSessaoRepository;
    private final TurmaRepository turmaRepository;
    private final ProblemaRepository problemaRepository;
    private final SessaoRepository sessaoRepository;
    private final InscricaoRepository inscricaoRepository;
    private final NotaMapper notaMapper;

    /**
     * Consulta a nota de uma sessão pelo próprio aluno ou pelo tutor da turma.
     */
    @Transactional(readOnly = true)
    public ItemNotaResponseDTO buscarNotaDaSessaoAluno(
            UUID sessaoId, UUID alunoId, UUID usuarioAutenticadoId) {

        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

        Turma turma = sessao.getProblema().getTurma();
        validarAcessoVisualizacaoNotas(turma, alunoId, usuarioAutenticadoId);

        if (sessao.getStatus() != StatusSessao.CONCLUIDA) {
            throw new RegraDeNegocioException(
                    "Esta sessão não foi concluída e, portanto, não foi avaliada");
        }

        if (sessao.getHorarioChamadaRealizada() == null) {
            throw new RegraDeNegocioException(
                    "O professor ainda não fez a chamada desta sessão.");
        }

        ParticipacaoSessao participacao = participacaoSessaoRepository
                .findBySessao_IdAndAluno_Id(sessaoId, alunoId)
                .orElseThrow(() -> new ResourceNotFoundException("Participação não encontrada"));

        return notaMapper.toResponse(participacao);
    }

    /** Consulta notas do próprio aluno autenticado. */
    public ItemNotaResponseDTO buscarMinhaNotaDaSessao(UUID sessaoId, UUID alunoId) {
        return buscarNotaDaSessaoAluno(sessaoId, alunoId, alunoId);
    }

    public NotasResponseDTO buscarMinhasNotasDoProblema(UUID problemaId, UUID alunoId) {
        return buscarNotasDoProblemaPorAluno(problemaId, alunoId, alunoId);
    }

    public NotasResponseDTO buscarMinhasNotasDaTurma(UUID turmaId, UUID alunoId) {
        return buscarNotasDaTurmaPorAluno(turmaId, alunoId, alunoId);
    }

    public NotasResponseDTO buscarNotasDoProblemaPorAluno(
            UUID problemaId, UUID alunoId, UUID usuarioAutenticadoId) {

        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado"));

        validarAcessoVisualizacaoNotas(
                problema.getTurma(), alunoId, usuarioAutenticadoId);

        List<ParticipacaoSessao> participacoes = participacaoSessaoRepository
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA);

        return montarResposta(participacoes);
    }

    public NotasResponseDTO buscarNotasDaTurmaPorAluno(
            UUID turmaId, UUID alunoId, UUID usuarioAutenticadoId) {

        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Turma não encontrada"));

        validarAcessoVisualizacaoNotas(turma, alunoId, usuarioAutenticadoId);

        List<ParticipacaoSessao> participacoes = participacaoSessaoRepository
                .findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, alunoId, StatusSessao.CONCLUIDA);

        return montarResposta(participacoes);
    }

    public BigDecimal buscarMediaDaSessao(
            UUID sessaoId,
            UUID usuarioAutenticadoId) {

        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Sessão não encontrada"));

        Turma turma = sessao.getProblema().getTurma();

        validarAcessoTutorDaTurma(turma, usuarioAutenticadoId);

        if (sessao.getStatus() != StatusSessao.CONCLUIDA) {
            throw new RegraDeNegocioException(
                    "Esta sessão não foi concluída e, portanto, não foi avaliada"
            );
        }

        if (sessao.getHorarioChamadaRealizada() == null) {
            throw new RegraDeNegocioException(
                    "O professor ainda não fez a chamada desta sessão."
            );
        }

        List<ParticipacaoSessao> participacoes =
                participacaoSessaoRepository.findBySessao_Id(sessaoId);

        participacoes.removeIf(participacao ->
                participacao.getNotaSessaoFinal() == null
        );

        if (participacoes.isEmpty()) {
            throw new RegraDeNegocioException(
                    "Não existem notas registradas para esta sessão."
            );
        }

        BigDecimal somaNotas = participacoes.stream()
                .map(ParticipacaoSessao::getNotaSessaoFinal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return somaNotas.divide(
                BigDecimal.valueOf(participacoes.size()),
                2,
                RoundingMode.HALF_UP
        );
    }

    private void validarAcessoTutorDaTurma(
            Turma turma,
            UUID usuarioAutenticadoId) {

        if (usuarioAutenticadoId == null) {
            throw new AutorizacaoInvalidaException(
                    "O usuário não tem permissão para visualizar estas notas.");
        }

        boolean tutorDaTurma = turma.getProfessor() != null
                && turma.getProfessor().getId() != null
                && turma.getProfessor().getId().equals(usuarioAutenticadoId);

        if (!tutorDaTurma) {
            throw new AutorizacaoInvalidaException(
                    "O usuário não tem permissão para visualizar estas notas.");
        }
    }

    private void validarAcessoVisualizacaoNotas(
            Turma turma, UUID alunoId, UUID usuarioAutenticadoId) {

        if (usuarioAutenticadoId == null) {
            throw new AutorizacaoInvalidaException(
                    "O usuário não tem permissão para visualizar estas notas.");
        }

        boolean proprioAluno = usuarioAutenticadoId.equals(alunoId);
        boolean tutorDaTurma = turma.getProfessor() != null
                && turma.getProfessor().getId() != null
                && turma.getProfessor().getId().equals(usuarioAutenticadoId);

        if (!proprioAluno && !tutorDaTurma) {
            throw new AutorizacaoInvalidaException(
                    "O usuário não tem permissão para visualizar estas notas.");
        }

        validarSeAlunoPertenceATurma(turma, alunoId);
    }

    /**
     * Calcula as médias das notas disponíveis.
     * Faltas justificadas não entram no cálculo.
     */
    private ResumoNotasResponseDTO calcularMediaDasSessoes(
            List<ParticipacaoSessao> participacoes) {

        int sessoesComNotaFinal = 0;
        int sessoesComNotaTutor = 0;
        int sessoesComAuto = 0;
        int sessoesComPares = 0;

        BigDecimal somaNotasFinais = BigDecimal.ZERO;
        BigDecimal somaNotasTutor = BigDecimal.ZERO;
        BigDecimal somaNotasAuto = BigDecimal.ZERO;
        BigDecimal somaNotasPares = BigDecimal.ZERO;

        for (ParticipacaoSessao part : participacoes) {
            if (part.isFaltaJustificada()) {
                continue;
            }

            if (part.getNotaSessaoFinal() != null) {
                sessoesComNotaFinal++;
                somaNotasFinais = somaNotasFinais.add(part.getNotaSessaoFinal());
            }

            if (part.getNotaTutorSessao() != null) {
                sessoesComNotaTutor++;
                somaNotasTutor = somaNotasTutor.add(part.getNotaTutorSessao());
            }

            if (part.getNotaAutoavaliacao() != null) {
                sessoesComAuto++;
                somaNotasAuto = somaNotasAuto.add(part.getNotaAutoavaliacao());
            }

            if (part.getNotaAvaliacaoPares() != null) {
                sessoesComPares++;
                somaNotasPares = somaNotasPares.add(part.getNotaAvaliacaoPares());
            }
        }

        return new ResumoNotasResponseDTO(
                participacoes.size(),
                sessoesComNotaFinal,
                calcularMedia(somaNotasFinais, sessoesComNotaFinal),
                calcularMedia(somaNotasTutor, sessoesComNotaTutor),
                calcularMedia(somaNotasAuto, sessoesComAuto),
                calcularMedia(somaNotasPares, sessoesComPares));
    }

    private NotasResponseDTO montarResposta(
            List<ParticipacaoSessao> participacoes) {

        List<ItemNotaResponseDTO> historico = participacoes.stream()
                .sorted(Comparator.comparing(
                        (ParticipacaoSessao p) -> p.getSessao().getDataPlanejada())
                        .reversed())
                .map(notaMapper::toResponse)
                .toList();

        ResumoNotasResponseDTO resumo = calcularMediaDasSessoes(participacoes);

        return new NotasResponseDTO(resumo, historico);
    }

    private BigDecimal calcularMedia(BigDecimal soma, int quantidade) {
        if (quantidade == 0) {
            return null;
        }

        return soma.divide(
                BigDecimal.valueOf(quantidade),
                2,
                RoundingMode.HALF_UP);
    }

    /**
     * Verifica se o aluno possui inscrição ativa na turma.
     */
    private void validarSeAlunoPertenceATurma(Turma turma, UUID alunoId) {
        boolean inscricaoAtiva = inscricaoRepository
                .existsByAluno_IdAndTurma_IdAndAtivaTrue(
                        alunoId, turma.getId());

        if (!inscricaoAtiva) {
            throw new RegraDeNegocioException(
                    "O aluno não possui inscrição ativa nesta turma.");
        }
    }
}
