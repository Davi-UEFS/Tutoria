package com.Wonderwall.tutoria.dto.response.frequencia;

public record ResumoFrequenciaResponseDTO(
        int totalSessoes,
        int presencas,
        int faltas,
        int faltasJustificadas,
        double percentualFrequencia
) {
}
