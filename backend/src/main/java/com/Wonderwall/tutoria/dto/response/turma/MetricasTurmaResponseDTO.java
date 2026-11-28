package com.Wonderwall.tutoria.dto.response.turma;

import java.math.BigDecimal;
import java.time.LocalDate;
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
        List<PontoSessaoDTO> evolucaoPorSessao,
        List<BigDecimal> mediasPorAluno,
        List<MediaCriterioDTO> criterios
) {
    public record PontoEvolucaoDTO(UUID problemaId, String rotulo, BigDecimal nota, int sessoesComNota) {}

    public record PontoSessaoDTO(
            UUID sessaoId, LocalDate dataPlanejada, String problemaTitulo, BigDecimal nota, int alunosComNota
    ) {}

    public record MediaCriterioDTO(UUID criterioModeloId, String nome, double mediaPercentual, long avaliacoes) {}
}
