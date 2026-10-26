package com.Wonderwall.tutoria.dto.response.frequencia;

import java.util.List;

public record FrequenciaResponseDTO (
        ResumoFrequenciaResponseDTO resumo,
        List<ItemFrequenciaResponseDTO> historico

){
}
