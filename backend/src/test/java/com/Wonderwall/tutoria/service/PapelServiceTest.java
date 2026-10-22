package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.papel.PapelResponseDTO;
import com.Wonderwall.tutoria.entity.Papel;
import com.Wonderwall.tutoria.repository.PapelRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class PapelServiceTest {

    @Mock
    private PapelRepository papelRepository;

    @InjectMocks
    private PapelService papelService;

    @Test
    void deveListarTodosOsPapeisMapeandoOsDados() {
        UUID coordenadorId = UUID.randomUUID();
        UUID relatorId = UUID.randomUUID();
        Papel coordenador = criaPapel(coordenadorId, "Coordenador", "2.50");
        Papel relator = criaPapel(relatorId, "Relator", "1.00");

        when(papelRepository.findAll()).thenReturn(List.of(coordenador, relator));

        List<PapelResponseDTO> response = papelService.listarTodos();

        assertEquals(List.of(
                new PapelResponseDTO(coordenadorId, "Coordenador", new BigDecimal("2.50")),
                new PapelResponseDTO(relatorId, "Relator", new BigDecimal("1.00"))
        ), response);
        verify(papelRepository).findAll();
    }

    @Test
    void deveRetornarListaVaziaQuandoNaoExistemPapeis() {
        when(papelRepository.findAll()).thenReturn(List.of());

        assertEquals(List.of(), papelService.listarTodos());

        verify(papelRepository).findAll();
    }

    private Papel criaPapel(UUID id, String nome, String notaFixa) {
        Papel papel = new Papel();
        papel.setId(id);
        papel.setNome(nome);
        papel.setNotaFixa(new BigDecimal(notaFixa));
        return papel;
    }
}
