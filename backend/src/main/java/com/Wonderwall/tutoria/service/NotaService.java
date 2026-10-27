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

        validarAcessoVisualizacaoNotas(sessao.getProblema().getTurma(), alunoId, usuarioAutenticadoId);

        if(sessao.getStatus() != StatusSessao.CONCLUIDA){
            throw new RegraDeNegocioException("Esta sessão não foi concluída e, portanto, não foi avaliada");
        }

        if(sessao.getHorarioChamadaRealizada() == null){
            throw new RegraDeNegocioException("O professor ainda não fez a chamada desta sessão.");
        }

        ParticipacaoSessao participacao = participacaoSessaoRepository
                .findBySessao_IdAndAluno_Id(sessaoId, alunoId)
                .orElseThrow(() -> new ResourceNotFoundException("Participação não encontrada"));

        return notaMapper.toResponse(participacao);
    }

    @Transactional(readOnly = true)
    public NotasResponseDTO buscarNotasDoProblemaPorAluno(UUID problemaId, UUID alunoId, UUID usuarioAutenticadoId){
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado"));

        validarAcessoVisualizacaoNotas(problema.getTurma(), alunoId, usuarioAutenticadoId);

        List<ParticipacaoSessao> participacoes = participacaoSessaoRepository
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA
                );

        return montarResposta(participacoes);
    }

    @Transactional(readOnly = true)
    public NotasResponseDTO buscarNotasDaTurmaPorAluno(UUID turmaId, UUID alunoId, UUID usuarioAutenticadoId){
        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Turma não encontrada"));

        validarAcessoVisualizacaoNotas(turma, alunoId, usuarioAutenticadoId);

        List<ParticipacaoSessao> participacoes = participacaoSessaoRepository
                .findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, alunoId, StatusSessao.CONCLUIDA
                );

        return montarResposta(participacoes);
    }

    private ResumoNotasResponseDTO calcularMediaDasSessoes(List<ParticipacaoSessao> participacoes){
        int sessoesComNotaFinal = 0;
        int sessoesComNotaTutor = 0;
        int sessoesComAuto = 0;
        int sessoesComPares = 0;

        BigDecimal somaNotasFinais = BigDecimal.ZERO;
        BigDecimal somaNotasTutor = BigDecimal.ZERO;
        BigDecimal somaNotasAuto = BigDecimal.ZERO;
        BigDecimal somaNotasPares = BigDecimal.ZERO;

        for(ParticipacaoSessao part : participacoes){
            if(part.isFaltaJustificada() || !part.isPresente()) continue;

            // BUG CORRIGIDO: Separação das verificações de null para evitar NullPointerException
            if(part.getNotaTutorSessao() != null) {
                sessoesComNotaTutor++;
                somaNotasTutor = somaNotasTutor.add(part.getNotaTutorSessao());
            }

            if(part.getNotaSessaoFinal() != null) {
                sessoesComNotaFinal++;
                somaNotasFinais = somaNotasFinais.add(part.getNotaSessaoFinal());
            }

            if(part.getNotaAutoavaliacao() != null) {
                sessoesComAuto++;
                somaNotasAuto = somaNotasAuto.add(part.getNotaAutoavaliacao());
            }

            if(part.getNotaAvaliacaoPares() != null) {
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
                calcularMedia(somaNotasPares, sessoesComPares)
        );
    }

    private NotasResponseDTO montarResposta(List<ParticipacaoSessao> participacoes) {
        List<ItemNotaResponseDTO> historico = participacoes.stream()
                .sorted(Comparator.comparing(
                        (ParticipacaoSessao p) -> p.getSessao().getDataPlanejada()
                ).reversed())
                .map(notaMapper::toResponse)
                .toList();

        ResumoNotasResponseDTO resumo = calcularMediaDasSessoes(participacoes);

        return new NotasResponseDTO(resumo, historico);
    }

    private BigDecimal calcularMedia(BigDecimal soma, int quantidade) {
        if (quantidade == 0) return null;
        return soma.divide(BigDecimal.valueOf(quantidade), 2, RoundingMode.HALF_UP);
    }

    // NOVA VALIDAÇÃO UNIFICADA E CORRIGIDA
    private void validarAcessoVisualizacaoNotas(Turma turma, UUID alunoAlvoId, UUID usuarioAutenticadoId) {
        boolean isProprioAluno = alunoAlvoId.equals(usuarioAutenticadoId);
        boolean isTutorDaTurma = turma.getProfessor().getId().equals(usuarioAutenticadoId);

        // 1. Valida se o usuário tem permissão para acessar (ou é o próprio aluno ou é o dono da turma)
        if (!isProprioAluno && !isTutorDaTurma) {
            throw new AutorizacaoInvalidaException("O usuário não tem permissão para visualizar estas notas.");
        }

        // 2. Garante que o aluno cujas notas estão sendo buscadas de fato está matriculado na turma do problema
        boolean inscricaoAtiva = inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoAlvoId, turma.getId());
        if (!inscricaoAtiva) {
            throw new RegraDeNegocioException("O aluno não possui inscrição ativa nesta turma.");
        }
    }
}