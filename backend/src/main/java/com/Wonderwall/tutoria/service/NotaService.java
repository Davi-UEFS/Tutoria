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

    @Transactional(readOnly = true)
    public ItemNotaResponseDTO buscarNotaDaSessaoAluno(UUID sessaoId, UUID alunoId, UUID usuarioAutenticadoId){
        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

    /** Consulta notas do próprio aluno autenticado. */
    public ItemNotaResponseDTO buscarMinhaNotaDaSessao(UUID sessaoId, UUID alunoId) {
        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));
        validarSeAlunoPertenceATurma(sessao.getProblema().getTurma(), alunoId);
        if (sessao.getStatus() != StatusSessao.CONCLUIDA) {
            throw new RegraDeNegocioException("Esta sessão não foi concluída e, portanto, não foi avaliada");
        }
        if (sessao.getHorarioChamadaRealizada() == null) {
            throw new RegraDeNegocioException("A chamada desta sessão ainda não foi realizada.");
        }
        ParticipacaoSessao participacao = participacaoSessaoRepository
                .findBySessao_IdAndAluno_Id(sessaoId, alunoId)
                .orElseThrow(() -> new ResourceNotFoundException("Participação não encontrada"));
        return notaMapper.toResponse(participacao);
    }

    public NotasResponseDTO buscarMinhasNotasDoProblema(UUID problemaId, UUID alunoId) {
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado"));
        validarSeAlunoPertenceATurma(problema.getTurma(), alunoId);
        List<ParticipacaoSessao> participacoes = participacaoSessaoRepository
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA);
        return montarResposta(participacoes);
    }

    public NotasResponseDTO buscarMinhasNotasDaTurma(UUID turmaId, UUID alunoId) {
        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Turma não encontrada"));
        validarSeAlunoPertenceATurma(turma, alunoId);
        List<ParticipacaoSessao> participacoes = participacaoSessaoRepository
                .findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, alunoId, StatusSessao.CONCLUIDA);
        return montarResposta(participacoes);
    }

    public ItemNotaResponseDTO buscarNotaDaSessaoAluno(UUID sessaoId, UUID alunoId, UUID tutorId) {

        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

        validarSeETutorDaTurma(sessao.getProblema().getTurma(), tutorId);
        validarSeAlunoPertenceATurma(sessao.getProblema().getTurma(), alunoId);

        if (sessao.getStatus() != StatusSessao.CONCLUIDA) {
            throw new RegraDeNegocioException("Esta sessão não foi concluída e, portanto, não foi avaliada");
        }

        if (sessao.getHorarioChamadaRealizada() == null) {
            throw new RegraDeNegocioException("O professor ainda não fez a chamada desta sessão.");
        }

        ParticipacaoSessao participacao = participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId)
                .orElseThrow(() -> new ResourceNotFoundException("Participação não encontrada"));

        return notaMapper.toResponse(participacao);
    }

    public NotasResponseDTO buscarNotasDoProblemaPorAluno(UUID problemaId, UUID alunoId, UUID tutorId) {

        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado"));

        validarSeETutorDaTurma(problema.getTurma(), tutorId);
        validarSeAlunoPertenceATurma(problema.getTurma(), alunoId);

        List<ParticipacaoSessao> participacoes = participacaoSessaoRepository
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA);

        return montarResposta(participacoes);
    }

    public NotasResponseDTO buscarNotasDaTurmaPorAluno(UUID turmaId, UUID alunoId, UUID tutorId) {

        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Turma não encontrada"));

        validarAcessoVisualizacaoNotas(turma, alunoId, usuarioAutenticadoId);

        List<ParticipacaoSessao> participacoes = participacaoSessaoRepository
                .findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, alunoId, StatusSessao.CONCLUIDA);

        return montarResposta(participacoes);
    }

    /**
     * Calcula a média das notas finais das participações dadas.
     * Se a participação possuir falta justificada, a nota não entra no cálculo.
     *
     * @param participacoes A lista de participações.
     * @return O resumo das notas.
     */
    private ResumoNotasResponseDTO calcularMediaDasSessoes(List<ParticipacaoSessao> participacoes) {
        int sessoesComNotaFinal = 0;
        int sessoesComNotaTutor = 0;
        int sessoesComAuto = 0;
        int sessoesComPares = 0;
        BigDecimal somaNotasFinais = BigDecimal.ZERO;
        BigDecimal somaNotasTutor = BigDecimal.ZERO;
        BigDecimal somaNotasAuto = BigDecimal.ZERO;
        BigDecimal somaNotasPares = BigDecimal.ZERO;

        for (ParticipacaoSessao part : participacoes) {
            if (part.isFaltaJustificada())
                continue;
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
                participacoes.size(), sessoesComNotaFinal,
                calcularMedia(somaNotasFinais, sessoesComNotaFinal),
                calcularMedia(somaNotasTutor, sessoesComNotaTutor),
                calcularMedia(somaNotasAuto, sessoesComAuto),
                calcularMedia(somaNotasPares, sessoesComPares));
    }

    private NotasResponseDTO montarResposta(List<ParticipacaoSessao> participacoes) {
        List<ItemNotaResponseDTO> historico = participacoes.stream()
                .sorted(Comparator.comparing(
                        (ParticipacaoSessao p) -> p.getSessao().getDataPlanejada()).reversed())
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
     * Verifica se o aluno pertence a uma turma ativa.
     * <p>
     * </p>
     * Um aluno expulso não é considerado pertencente.
     * 
     * @param turma   A turma a ser verificada.
     * @param alunoId O ID do aluno a ser verificado.
     *
     * @throws RegraDeNegocioException, se o aluno não pertence a uma turma ativa.
     *
     */
    private void validarSeAlunoPertenceATurma(Turma turma, UUID alunoId) {
        boolean inscricaoAtiva = inscricaoRepository
                .existsByAluno_IdAndTurma_IdAndAtivaTrue(
                        alunoId,
                        turma.getId());

        if (!inscricaoAtiva) {
            throw new RegraDeNegocioException(
                    "O aluno não possui inscrição ativa nesta turma.");
        }

    private void validarSeETutorDaTurma(Turma turma, UUID tutorId) {

        if (!turma.getProfessor().getId().equals(tutorId)) {
            throw new AutorizacaoInvalidaException("O usuário não é tutor desta turma");
        }
    }
}