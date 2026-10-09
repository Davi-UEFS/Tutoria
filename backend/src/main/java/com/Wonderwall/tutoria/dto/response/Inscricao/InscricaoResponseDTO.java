package com.Wonderwall.tutoria.dto.response.Inscricao;

import java.time.LocalDate;
import java.util.UUID;

public record InscricaoResponseDTO(
        UUID aluno_id,
        UUID turma_id,
        LocalDate dataIngresso,
        boolean ativa
){}
