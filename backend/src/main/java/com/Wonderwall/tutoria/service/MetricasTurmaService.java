package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.turma.MetricasTurmaResponseDTO;
import com.Wonderwall.tutoria.dto.response.turma.MetricasTurmaResponseDTO.MediaCriterioDTO;
import com.Wonderwall.tutoria.dto.response.turma.MetricasTurmaResponseDTO.PontoEvolucaoDTO;
import com.Wonderwall.tutoria.dto.response.turma.MetricasTurmaResponseDTO.PontoSessaoDTO;
import com.Wonderwall.tutoria.entity.Inscricao;
import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Sessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.NotaCriterioSessaoRepository;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import com.Wonderwall.tutoria.repository.ProblemaRepository;
import com.Wonderwall.tutoria.repository.SessaoRepository;
import com.Wonderwall.tutoria.repository.SessaoRepository.ContagemPorStatus;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MetricasTurmaService {

    private final TurmaRepository turmaRepository;
    private final InscricaoRepository inscricaoRepository;
    private final ProblemaRepository problemaRepository;
    private final SessaoRepository sessaoRepository;
    private final ParticipacaoSessaoRepository participacaoSessaoRepository;
    private final NotaCriterioSessaoRepository notaCriterioSessaoRepository;
    private final CalculoNotaService calculoNotaService;

    @Transactional(readOnly = true)
    public MetricasTurmaResponseDTO buscarMetricas(UUID turmaId, UUID tutorId) {
        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Turma não encontrada."));
        if (!turma.getProfessor().getId().equals(tutorId)) {
            throw new AutorizacaoInvalidaException("O usuário não é tutor desta turma.");
        }

        List<ParticipacaoSessao> participacoes = participacaoSessaoRepository
                .findBySessao_Problema_Turma_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, StatusSessao.CONCLUIDA);
        List<Inscricao> inscricoesAtivas = inscricaoRepository.findByTurma_IdAndAtivaTrue(turmaId);
        Map<StatusSessao, Long> sessoesPorStatus = sessaoRepository
                .contarPorStatusNaTurma(turmaId, StatusSessao.ARQUIVADA).stream()
                .collect(Collectors.toMap(ContagemPorStatus::getStatus, ContagemPorStatus::getQuantidade));
        FrequenciaTurma frequencia = resumirFrequencia(participacoes);
        List<MediaCriterioDTO> criterios = notaCriterioSessaoRepository
                .buscarMediasPorCriterioDaTurma(turmaId, StatusSessao.CONCLUIDA).stream()
                .map(criterio -> new MediaCriterioDTO(criterio.getCriterioModeloId(), criterio.getNome(),
                        criterio.getMediaPercentual(), criterio.getAvaliacoes()))
                .toList();

        return new MetricasTurmaResponseDTO(
                calculoNotaService.calcularMediaGeralDaTurma(participacoes),
                frequencia.presenca(), frequencia.coberturaAvaliacao(),
                frequencia.faltasJustificadas(), frequencia.faltasNaoJustificadas(),
                sessoesPorStatus.getOrDefault(StatusSessao.CONCLUIDA, 0L),
                sessoesPorStatus.getOrDefault(StatusSessao.PLANEJADA, 0L),
                sessoesPorStatus.values().stream().mapToLong(Long::longValue).sum(),
                inscricoesAtivas.size(),
                montarEvolucao(turmaId, participacoes),
                montarEvolucaoPorSessao(participacoes),
                calcularMediasPorAluno(participacoes),
                criterios
        );
    }

    private List<PontoEvolucaoDTO> montarEvolucao(UUID turmaId, List<ParticipacaoSessao> participacoes) {
        Map<UUID, List<ParticipacaoSessao>> porProblema = participacoes.stream()
                .collect(Collectors.groupingBy(p -> p.getSessao().getProblema().getId()));
        return problemaRepository.findByTurmaIdAndAtivoTrue(turmaId).stream()
                .filter(problema -> porProblema.containsKey(problema.getId()))
                .sorted(Comparator.comparing(Problema::getDataInicio, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Problema::getTitulo)
                        .thenComparing(Problema::getId))
                .map(problema -> {
                    var resumo = calculoNotaService.calcularResumoMediaGeralDoProblema(porProblema.get(problema.getId()));
                    return new PontoEvolucaoDTO(problema.getId(), problema.getTitulo(),
                            resumo.mediaFinal(), resumo.sessoesComNota());
                })
                .filter(ponto -> ponto.nota() != null)
                .toList();
    }

    private List<PontoSessaoDTO> montarEvolucaoPorSessao(List<ParticipacaoSessao> participacoes) {
        Map<UUID, List<ParticipacaoSessao>> porSessao = participacoes.stream()
                .collect(Collectors.groupingBy(p -> p.getSessao().getId()));
        return porSessao.values().stream()
                .map(itens -> {
                    Sessao sessao = itens.getFirst().getSessao();
                    BigDecimal nota = calculoNotaService.calcularMediaGeralDaSessao(itens);
                    int alunosComNota = (int) itens.stream()
                            .filter(p -> !p.isFaltaJustificada())
                            .filter(p -> p.getNotaSessaoFinal() != null)
                            .count();
                    return new PontoSessaoDTO(
                            sessao.getId(),
                            sessao.getDataPlanejada(),
                            sessao.getProblema().getTitulo(),
                            nota,
                            alunosComNota
                    );
                })
                .filter(ponto -> ponto.nota() != null)
                .sorted(Comparator.comparing(PontoSessaoDTO::dataPlanejada)
                        .thenComparing(PontoSessaoDTO::sessaoId))
                .toList();
    }

    private List<BigDecimal> calcularMediasPorAluno(List<ParticipacaoSessao> participacoes) {
        Map<UUID, List<ParticipacaoSessao>> porAluno = participacoes.stream()
                .collect(Collectors.groupingBy(p -> p.getAluno().getId()));
        return porAluno.values().stream()
                .map(notas -> calculoNotaService.calcularResumoNotasDaTurma(notas).mediaFinal())
                .filter(Objects::nonNull)
                .toList();
    }

    private FrequenciaTurma resumirFrequencia(List<ParticipacaoSessao> participacoes) {
        long presencas = 0;
        long presencasAvaliadas = 0;
        long faltasJustificadas = 0;
        for (ParticipacaoSessao participacao : participacoes) {
            if (participacao.isPresente()) {
                presencas++;
                if (participacao.getNotaTutorSessao() != null) {
                    presencasAvaliadas++;
                }
            } else if (participacao.isFaltaJustificada()) {
                faltasJustificadas++;
            }
        }
        return new FrequenciaTurma(
                calcularPercentual(presencas, participacoes.size()),
                calcularPercentual(presencasAvaliadas, presencas),
                faltasJustificadas,
                participacoes.size() - presencas - faltasJustificadas
        );
    }

    private Double calcularPercentual(long quantidade, long total) {
        return total == 0 ? null : 100.0 * quantidade / total;
    }

    private record FrequenciaTurma(
            Double presenca, Double coberturaAvaliacao, long faltasJustificadas, long faltasNaoJustificadas
    ) {}
}
