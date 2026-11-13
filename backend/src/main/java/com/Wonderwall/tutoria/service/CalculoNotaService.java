package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.avaliacao.NotasProblemaResponseDTO;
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
import java.util.List;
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
        participacao.setNotaTutorSessao(calcularNotaTutor(criterios));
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

    @Transactional
    public void recalcularNotaProblema(UUID problemaId, UUID alunoId) {
        // Pega as participações do aluno nas sessões CONCLUIDA do problema que tenham nota não nula
        List<ParticipacaoSessao> participacoesValidas = participacaoSessaoRepository
                .findBySessao_Problema_IdAndAluno_Id(problemaId, alunoId).stream()
                .filter(p -> p.getSessao().getStatus() == StatusSessao.CONCLUIDA)
                .filter(p -> p.getNotaSessaoFinal() != null)
                .toList();

        // Se não houver nenhuma, remova a nota do problema existente ou não crie
        if (participacoesValidas.isEmpty()) {
            notaFinalProblemaRepository.findByProblema_IdAndAluno_Id(problemaId, alunoId)
                    .ifPresent(notaFinalProblemaRepository::delete);
            return;
        }

        // Faz a média e arredonda uma vez só, em 2 casas e HALF_UP
        BigDecimal somaNotas = BigDecimal.ZERO;
        for (ParticipacaoSessao p : participacoesValidas) {
            somaNotas = somaNotas.add(p.getNotaSessaoFinal());
        }

        BigDecimal mediaFinal = somaNotas.divide(
                BigDecimal.valueOf(participacoesValidas.size()),
                2,
                RoundingMode.HALF_UP
        );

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

        // 2. Busca todas as participações/sessões desse aluno para o problema
        List<ParticipacaoSessao> participacoes = participacaoSessaoRepository
                .findBySessao_Problema_IdAndAluno_Id(problemaId, alunoId);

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

        Papel papel = participacao.getPapel();
        BigDecimal notaComPapel = calcularNotaComPapel(
                participacao.getNotaTutorSessao(),
                papel != null ? papel.getNotaFixa() : null,
                papel != null ? papel.getNome() : null);
        Sessao sessao = participacao.getSessao();
        List<ComponenteNota> componentes = List.of(
                new ComponenteNota(notaComPapel, sessao.getPesoNotaTutor(), true),
                new ComponenteNota(participacao.getNotaAutoavaliacao(), sessao.getPesoAutoavaliacao(),
                        sessao.isHabilitaAutoavaliacao()),
                new ComponenteNota(participacao.getNotaAvaliacaoPares(), sessao.getPesoAvaliacaoPares(),
                        sessao.isHabilitaAvaliacaoPares()));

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
        if (notas.isEmpty()) {
            return null;
        }
        return notas.stream().reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(notas.size()), 2, RoundingMode.HALF_UP);
    }

    private record ComponenteNota(BigDecimal nota, double peso, boolean habilitado) {
    }
}
