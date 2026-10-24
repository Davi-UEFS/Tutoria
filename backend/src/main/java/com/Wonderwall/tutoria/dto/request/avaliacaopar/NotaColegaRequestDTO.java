
package com.Wonderwall.tutoria.dto.request.avaliacaopar;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Nota que o aluno atribui a um colega. Ajuste os limites à escala real de notas do sistema.
 */
public record NotaColegaRequestDTO(

        @NotNull(message = "O colega avaliado é obrigatório")
        UUID avaliadoId,

        @NotNull(message = "A nota é obrigatória")
        @DecimalMin(value = "0.0", message = "A nota não pode ser menor que 0")
        @DecimalMax(value = "10.0", message = "A nota não pode ser maior que 10")
        @Digits(
                integer = 2,
                fraction = 2,
                message = "Nota inválida (máximo 2 casas decimais)"
        )
        BigDecimal nota,

        @Size(
                max = 2000,
                message = "A justificativa deve ter no máximo 2000 caracteres"
        )
        String justificativa
) {}
