package com.Wonderwall.tutoria.dto.request.turma;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.Valid;
import org.jspecify.annotations.Nullable;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.math.BigDecimal;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;

public record CriarTurmaDTO(
        @NotBlank(message = "O nome da turma não pode ser vazio")
        String nome,

        @NotBlank(message = "O nome da disciplina não pode ser vazio")
        String nomeDisciplina,

        @NotNull(message = "A data de início do período letivo não pode ser nula")
        LocalDate dataInicioPeriodo,

        @NotNull(message = "A data de término do período letivo não pode ser nula")
        LocalDate dataFimPeriodo,

        @NotNull(message = "A carga horária não pode ser nula")
        @Positive(message = "A carga horária deve ser maior que zero")
        Integer cargaHoraria,

        // Como a turma será criada pelo professor, não é necessário validar se o professorId existe no banco de dados,
        // pois ele será obtido a partir do usuário autenticado.
        // Admin pode criar turmas para qualquer professor, então nesse caso, o professorId será validado no serviço.
        @Nullable UUID professorId,

        // NOVO CAMPO: Opcional, enviado caso o professor selecione um modelo no frontend
        @Nullable UUID modeloEstruturalId,

        @Nullable List<@Valid ConfigurarCriterioTurmaDTO> criteriosConfigurados,

        @NotNull(message = "O peso da nota do tutor é obrigatório")
        @Min(value = 0, message = "O peso não pode ser negativo")
        Double pesoTutor,

        @NotNull(message = "O peso da autoavaliação é obrigatório")
        @Min(value = 0, message = "O peso não pode ser negativo")
        Double pesoAutovaliacao,

        @NotNull(message = "O peso da avaliação por pares é obrigatório")
        @Min(value = 0, message = "O peso não pode ser negativo")
        Double pesoAvaliacaoPares,

        @DecimalMin(value = "0.00", message = "O bônus máximo por papel não pode ser negativo")
        @DecimalMax(value = "2.00", message = "O bônus máximo por papel não pode ser maior que 2")
        @Nullable BigDecimal bonusPapelMaximo,

        @NotNull(message = "É obrigatório informar se a autoavaliação padrão está ativa")
        Boolean autoavaliacao,

        @NotNull(message = "É obrigatório informar se a avaliação por pares padrão está ativa")
        Boolean avaliacaoPares
) {
}
