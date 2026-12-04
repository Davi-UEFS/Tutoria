package com.Wonderwall.tutoria.dto.response.avaliacaopar;

import com.Wonderwall.tutoria.dto.response.inscricao.AlunoTurmaDTO;
import java.util.List;
import java.util.UUID;

public record MinhasAvaliacoesResponseDTO(
        boolean autoavaliacaoLiberada,
        boolean avaliacaoParesLiberada,
        boolean autoavaliacaoEditavel,
        boolean paresEditavel,
        AvaliacaoParResponseDTO autoavaliacao,
        List<AvaliacaoParResponseDTO> avaliacoesColegas,
        List<UUID> colegasPendentes,
        List<AlunoTurmaDTO> colegas
) {}
