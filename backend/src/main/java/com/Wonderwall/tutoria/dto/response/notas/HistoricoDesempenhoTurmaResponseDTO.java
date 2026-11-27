package com.Wonderwall.tutoria.dto.response.notas;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record HistoricoDesempenhoTurmaResponseDTO(
        UUID turmaId,
        BigDecimal mediaFinalTurma,
        List<AlunoHistoricoDesempenhoDTO> alunos
) {
    public record AlunoHistoricoDesempenhoDTO(
            UUID alunoId,
            String nome,
            String matricula,
            boolean inscricaoAtiva,
            NotasResponseDTO notasDaTurma,
            List<NotasPorProblemaDTO> problemas
    ) {}

    public record NotasPorProblemaDTO(
            UUID problemaId,
            String tituloProblema,
            NotasResponseDTO notas
    ) {}
}
