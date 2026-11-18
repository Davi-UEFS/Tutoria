package com.Wonderwall.tutoria.dto.response.turma;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record MetricasTurmaResponseDTO(
        BigDecimal mediaTurma,
        Double presenca,
        Double coberturaAvaliacao,
        long faltasJustificadas,
        long faltasNaoJustificadas,
        long sessoesConcluidas,
        long sessoesPlanejadas,
        long sessoesTotais,
        int alunos,
        List<PontoEvolucaoDTO> evolucao,
        List<BigDecimal> mediasPorAluno,
        List<MediaCriterioDTO> criterios
) {
    public record PontoEvolucaoDTO(UUID problemaId, String rotulo, BigDecimal nota, int sessoesComNota) {}

    public record MediaCriterioDTO(UUID criterioModeloId, String nome, double mediaPercentual, long avaliacoes) {}
}
