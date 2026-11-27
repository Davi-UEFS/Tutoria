package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.avaliacao.NotasProblemaResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.ResumoNotasResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.repository.AvaliacaoParRepository;
import com.Wonderwall.tutoria.repository.NotaCriterioSessaoRepository;
import com.Wonderwall.tutoria.repository.NotaFinalProblemaRepository;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.Objects;
import java.util.function.Function;
import java.util.UUID;

@Service
@AllArgsConstructor
public class CalculoNotaService {

    private static final BigDecimal DIVISOR_RUBRICAS = new BigDecimal("1000");

    private final ParticipacaoSessaoRepository participacaoSessaoRepository;
    private final NotaFinalProblemaRepository notaFinalProblemaRepository;
    private final AvaliacaoParRepository avaliacaoParRepository;
    private final NotaCriterioSessaoRepository notaCriterioSessaoRepository;

    @Transactional
    public void recalcularNotaSessao(ParticipacaoSessao participacao) {
        List<NotaCriterioSessao> criterios = notaCriterioSessaoRepository
                .findByParticipacaoSessao_Id(participacao.getId());
        if (participacao.getSessao().getModeloAvaliacao() != com.Wonderwall.tutoria.entity.ModeloAvaliacao.DIRETA) {
            participacao.setNotaTutorSessao(calcularNotaTutor(criterios));
        }
        atualizarNotasDosAlunos(participacao);
        participacao.setNotaSessaoFinal(calcularNotaFinalSessao(participacao));
        participacaoSessaoRepository.save(participacao);
    }

    public BigDecimal calcularNotaCriterio(BigDecimal percentual, BigDecimal peso) {
        return percentual.multiply(peso).divide(DIVISOR_RUBRICAS, 2, RoundingMode.HALF_UP);
    }

    public BigDecimal calcularNotaComPapel(BigDecimal notaRubricas, BigDecimal notaFixa, String nomePapel) {
        if (notaRubricas == null) {
            return null;
        }
        if (notaFixa == null) {
            if (nomePapel != null) {
                throw new RegraDeNegocioException("O papel '" + nomePapel + "' não tem nota fixa configurada.");
            }
            return notaRubricas;
        }

        BigDecimal pesoDasRubricas = BigDecimal.TEN.subtract(notaFixa);
        return notaFixa.add(notaRubricas.multiply(pesoDasRubricas)
                .divide(BigDecimal.TEN, 2, RoundingMode.HALF_UP));
    }

    /**
     * Auxiliar público para uso pelo NotaService na montagem dos DTOs de notas.
     * Extrai os dados da participação e reutiliza a fórmula existente de ajuste pelo papel.
     */
    public BigDecimal calcularNotaTutorComPapel(ParticipacaoSessao participacao) {
        if (participacao.getSessao().getModeloAvaliacao() == com.Wonderwall.tutoria.entity.ModeloAvaliacao.DIRETA) {
            return participacao.getNotaTutorSessao();
        }
        Papel papel = participacao.getPapel();
        if (participacao.getSessao().getBonusPapelMaximo() != null) {
            if (papel == null || participacao.getBonusPapel() == null) {
                return participacao.getNotaTutorSessao();
            }
            return participacao.getNotaTutorSessao() == null
                    ? null
                    : participacao.getNotaTutorSessao().add(participacao.getBonusPapel())
                            .min(BigDecimal.TEN)
                            .setScale(2, RoundingMode.HALF_UP);
        }
        return calcularNotaComPapel(
                participacao.getNotaTutorSessao(),
                papel != null ? papel.getNotaFixa() : null,
                papel != null ? papel.getNome() : null);
    }

    private boolean papelAlterouNota(ParticipacaoSessao participacao) {
        BigDecimal notaOriginal = participacao.getNotaTutorSessao();
        BigDecimal notaAjustada = calcularNotaTutorComPapel(participacao);
        return notaOriginal != null && notaAjustada != null
                && notaOriginal.setScale(2, RoundingMode.HALF_UP)
                .compareTo(notaAjustada.setScale(2, RoundingMode.HALF_UP)) != 0;
    }

    @Transactional
    public void recalcularNotaProblema(UUID problemaId, UUID alunoId) {
        List<ParticipacaoSessao> participacoesValidas = buscarParticipacoesConcluidasDoProblema(problemaId, alunoId)
                .stream()
                .filter(p -> !p.isFaltaJustificada())
                .filter(p -> p.getNotaSessaoFinal() != null)
                .toList();

        // Se não houver nenhuma, remova a nota do problema existente ou não crie
        if (participacoesValidas.isEmpty()) {
            notaFinalProblemaRepository.findByProblema_IdAndAluno_Id(problemaId, alunoId)
                    .ifPresent(notaFinalProblemaRepository::delete);
            return;
        }

        BigDecimal mediaFinal = calcularMedia(participacoesValidas, ParticipacaoSessao::getNotaSessaoFinal);

        // Atualiza ou cria a NotaFinalProblema, com dataRegistro
        NotaFinalProblema notaFinalProblema = notaFinalProblemaRepository
                .findByProblema_IdAndAluno_Id(problemaId, alunoId)
                .orElseGet(NotaFinalProblema::new);

        if (notaFinalProblema.getId() == null) {
            ParticipacaoSessao referencia = participacoesValidas.getFirst();
            notaFinalProblema.setProblema(referencia.getSessao().getProblema());
            notaFinalProblema.setAluno(referencia.getAluno());
        }

        notaFinalProblema.setNotaFinal(mediaFinal);

        // Salvamento no repositório
        notaFinalProblemaRepository.save(notaFinalProblema);
    }

    @Transactional(readOnly = true)
    public NotasProblemaResponseDTO obterNotasDoProblema(UUID problemaId, UUID alunoId) {
        // 1. Busca a nota final consolidada do problema (se existir)
        NotaFinalProblema notaFinalProblema = notaFinalProblemaRepository
                .findByProblema_IdAndAluno_Id(problemaId, alunoId)
                .orElse(null);

        List<ParticipacaoSessao> participacoes = buscarParticipacoesConcluidasDoProblema(problemaId, alunoId);

        // 3. Mapeia as sessões para o DTO interno
        List<NotasProblemaResponseDTO.SessaoNotaDTO> sessoesDto = participacoes.stream()
                .map(p -> new NotasProblemaResponseDTO.SessaoNotaDTO(
                        p.getSessao().getId(),
                        p.getSessao().getStatus().name(),
                        p.getNotaSessaoFinal()
                ))
                .toList();

        // 4. Retorna o DTO consolidado
        return new NotasProblemaResponseDTO(
                problemaId,
                alunoId,
                notaFinalProblema != null ? notaFinalProblema.getNotaFinal() : null,
                notaFinalProblema != null ? notaFinalProblema.getComentarioFeedback() : null,
                notaFinalProblema != null ? notaFinalProblema.getDataRegistro() : null,
                sessoesDto
        );
    }

    public <T> BigDecimal calcularMedia(Collection<T> itens, Function<T, BigDecimal> extrairNota) {
        List<BigDecimal> notas = itens.stream().map(extrairNota).filter(Objects::nonNull).toList();
        if (notas.isEmpty()) {
            return null;
        }
        return notas.stream().reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(notas.size()), 2, RoundingMode.HALF_UP);
    }

    public ResumoNotasResponseDTO calcularResumoNotas(List<ParticipacaoSessao> participacoes) {
        List<ParticipacaoSessao> concluidas = selecionarSessoesConcluidas(participacoes);
        List<ParticipacaoSessao> validas = concluidas.stream()
                .filter(p -> !p.isFaltaJustificada())
                .toList();
        int sessoesComNotaFinal = (int) validas.stream().filter(p -> p.getNotaSessaoFinal() != null).count();
        return new ResumoNotasResponseDTO(
                concluidas.size(),
                sessoesComNotaFinal,
                calcularMedia(validas, ParticipacaoSessao::getNotaSessaoFinal),
                calcularMedia(validas, ParticipacaoSessao::getNotaTutorSessao),
                calcularMedia(validas, ParticipacaoSessao::getNotaAutoavaliacao),
                calcularMedia(validas, ParticipacaoSessao::getNotaAvaliacaoPares),
                calcularMedia(validas, this::calcularNotaTutorComPapel),
                validas.stream().anyMatch(this::papelAlterouNota));
    }

    public BigDecimal calcularMediaGeralDaSessao(List<ParticipacaoSessao> participacoes) {
        List<ParticipacaoSessao> validas = selecionarSessoesConcluidas(participacoes).stream()
                .filter(p -> !p.isFaltaJustificada())
                .toList();
        return calcularMedia(validas, ParticipacaoSessao::getNotaSessaoFinal);
    }

    public BigDecimal calcularMediaGeralDoProblema(List<ParticipacaoSessao> participacoes) {
        return calcularResumoMediaGeralDoProblema(participacoes).mediaFinal();
    }

    public ResumoMediaProblema calcularResumoMediaGeralDoProblema(List<ParticipacaoSessao> participacoes) {
        Map<UUID, List<ParticipacaoSessao>> porSessao = selecionarSessoesConcluidas(participacoes).stream()
                .collect(Collectors.groupingBy(p -> p.getSessao().getId()));
        List<BigDecimal> medias = porSessao.values().stream()
                .map(this::calcularMediaGeralDaSessao)
                .filter(Objects::nonNull)
                .toList();
        return new ResumoMediaProblema(calcularMedia(medias, Function.identity()), medias.size());
    }

    public record ResumoMediaProblema(BigDecimal mediaFinal, int sessoesComNota) {}

    public BigDecimal calcularMediaGeralDaTurma(List<ParticipacaoSessao> participacoes) {
        Map<UUID, List<ParticipacaoSessao>> porProblema = agruparPorProblema(participacoes);
        return calcularMedia(porProblema.values(), this::calcularMediaGeralDoProblema);
    }

    public ResumoNotasResponseDTO calcularResumoNotasDaTurma(List<ParticipacaoSessao> participacoes) {
        List<ParticipacaoSessao> concluidas = selecionarSessoesConcluidas(participacoes);
        List<ResumoNotasResponseDTO> resumos = agruparPorProblema(concluidas).values().stream()
                .map(this::calcularResumoNotas)
                .toList();
        int sessoesComNota = resumos.stream().mapToInt(ResumoNotasResponseDTO::sessoesComNotaFinal).sum();
        return new ResumoNotasResponseDTO(
                concluidas.size(), sessoesComNota,
                calcularMedia(resumos, ResumoNotasResponseDTO::mediaFinal),
                calcularMedia(resumos, ResumoNotasResponseDTO::mediaTutor),
                calcularMedia(resumos, ResumoNotasResponseDTO::mediaAuto),
                calcularMedia(resumos, ResumoNotasResponseDTO::mediaPares),
                calcularMedia(resumos, ResumoNotasResponseDTO::mediaTutorComPapel),
                resumos.stream().anyMatch(ResumoNotasResponseDTO::possuiAjustePapel));
    }

    private Map<UUID, List<ParticipacaoSessao>> agruparPorProblema(List<ParticipacaoSessao> participacoes) {
        return selecionarSessoesConcluidas(participacoes).stream()
                .collect(Collectors.groupingBy(p -> p.getSessao().getProblema().getId()));
    }

    private List<ParticipacaoSessao> selecionarSessoesConcluidas(List<ParticipacaoSessao> participacoes) {
        return participacoes.stream()
                .filter(p -> p.getSessao().getStatus() == StatusSessao.CONCLUIDA)
                .filter(p -> p.getSessao().getHorarioChamadaRealizada() != null)
                .toList();
    }

    private List<ParticipacaoSessao> buscarParticipacoesConcluidasDoProblema(UUID problemaId, UUID alunoId) {
        return participacaoSessaoRepository
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA);
    }

    private BigDecimal calcularNotaTutor(List<NotaCriterioSessao> criterios) {
        if (criterios.isEmpty()) {
            return null;
        }

        BigDecimal somaProdutos = criterios.stream()
                .map(criterio -> criterio.getTurmaRubricaConfig().getPercentual()
                        .multiply(criterio.getPesoCriterioMomento()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return somaProdutos.divide(DIVISOR_RUBRICAS, 2, RoundingMode.HALF_UP);
    }

    private BigDecimal calcularNotaFinalSessao(ParticipacaoSessao participacao) {
        if (participacao.isFaltaJustificada()) {
            return null;
        }
        if (!participacao.isPresente()) {
            return BigDecimal.ZERO.setScale(2);
        }
        if (participacao.getNotaTutorSessao() == null) {
            return null;
        }

        BigDecimal notaComPapel = calcularNotaTutorComPapel(participacao);
        Sessao sessao = participacao.getSessao();
        boolean excluirAuto = sessao.isHabilitaAutoavaliacao()
                && Boolean.TRUE.equals(participacao.getExcluirAutoavaliacao());
        boolean excluirPares = sessao.isHabilitaAvaliacaoPares()
                && Boolean.TRUE.equals(participacao.getExcluirAvaliacaoPares());
        double pesoTutor = sessao.getPesoNotaTutor()
                + (excluirAuto ? sessao.getPesoAutoavaliacao() : 0)
                + (excluirPares ? sessao.getPesoAvaliacaoPares() : 0);
        List<ComponenteNota> componentes = List.of(
                new ComponenteNota(notaComPapel, pesoTutor, true),
                new ComponenteNota(participacao.getNotaAutoavaliacao(), sessao.getPesoAutoavaliacao(),
                        sessao.isHabilitaAutoavaliacao() && !excluirAuto),
                new ComponenteNota(participacao.getNotaAvaliacaoPares(), sessao.getPesoAvaliacaoPares(),
                        sessao.isHabilitaAvaliacaoPares() && !excluirPares));

        BigDecimal soma = BigDecimal.ZERO;
        BigDecimal somaPesos = BigDecimal.ZERO;
        for (ComponenteNota componente : componentes) {
            if (componente.habilitado() && componente.nota() != null) {
                BigDecimal peso = BigDecimal.valueOf(componente.peso());
                soma = soma.add(componente.nota().multiply(peso));
                somaPesos = somaPesos.add(peso);
            }
        }

        return somaPesos.signum() == 0
                ? notaComPapel.setScale(2, RoundingMode.HALF_UP)
                : soma.divide(somaPesos, 2, RoundingMode.HALF_UP);
    }

    private void atualizarNotasDosAlunos(ParticipacaoSessao participacao) {
        Sessao sessao = participacao.getSessao();
        UUID alunoId = participacao.getAluno().getId();
        boolean concluida = sessao.getStatus() == StatusSessao.CONCLUIDA;
        boolean justificada = participacao.isFaltaJustificada();

        BigDecimal autoavaliacao = sessao.isHabilitaAutoavaliacao() && !justificada
                ? avaliacaoParRepository
                        .findBySessao_IdAndAvaliador_IdAndAvaliado_Id(sessao.getId(), alunoId, alunoId)
                        .map(AvaliacaoPar::getNotaEfetiva)
                        .orElse(null)
                : null;
        BigDecimal pares = sessao.isHabilitaAvaliacaoPares() && !justificada
                ? calcularMediaPares(sessao.getId(), alunoId)
                : null;

        participacao.setNotaAutoavaliacao(resolverNotaAusente(autoavaliacao,
                sessao.isHabilitaAutoavaliacao() && concluida && !justificada, BigDecimal.ZERO));
        participacao.setNotaAvaliacaoPares(resolverNotaAusente(pares,
                sessao.isHabilitaAvaliacaoPares() && concluida && !justificada, BigDecimal.TEN));
    }

    private BigDecimal resolverNotaAusente(BigDecimal nota, boolean aplicarPadrao, BigDecimal padrao) {
        return nota == null && aplicarPadrao ? padrao.setScale(2) : nota;
    }

    private BigDecimal calcularMediaPares(UUID sessaoId, UUID alunoId) {
        List<BigDecimal> notas = avaliacaoParRepository.findNotasRecebidasDePares(sessaoId, alunoId);
        return calcularMedia(notas, Function.identity());
    }

    private record ComponenteNota(BigDecimal nota, double peso, boolean habilitado) {
    }
}
