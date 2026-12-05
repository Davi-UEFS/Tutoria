package com.Wonderwall.tutoria.service.mcp;

import com.Wonderwall.tutoria.dto.request.chamada.ItemChamadaRequestDTO;
import com.Wonderwall.tutoria.dto.request.chamada.RegistrarChamadaRequestDTO;
import com.Wonderwall.tutoria.dto.request.mcp.ChamadaMcpRequestDTO;
import com.Wonderwall.tutoria.dto.response.chamada.ChamadaResponseDTO;
import com.Wonderwall.tutoria.dto.response.chamada.ItemChamadaResponseDTO;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.service.ChamadaService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ChamadaMcpServiceTest {
    @Mock private ChamadaService chamadaService;
    @Mock private AcessoMcpService acesso;
    @InjectMocks private ChamadaMcpService service;
    private final UUID sessaoId = UUID.randomUUID();
    private final UUID tutorId = UUID.randomUUID();

    @BeforeEach
    void preparar() {
        when(acesso.validar(any())).thenAnswer(invocacao -> invocacao.getArgument(0));
    }

    @Test
    void registraComTutorFixoSemNotasGeradasPeloClienteERetornaChamadaSalva() {
        var itens = List.of(new ItemChamadaRequestDTO(UUID.randomUUID(), true, false, null, "Participou"));
        var resposta = new ChamadaResponseDTO(sessaoId, UUID.randomUUID(), "Turma", null, null, List.of());
        when(acesso.tutorId()).thenReturn(tutorId);
        when(chamadaService.obterChamada(sessaoId, tutorId)).thenReturn(resposta);

        assertSame(resposta, service.registrar(new ChamadaMcpRequestDTO(sessaoId, itens)));

        var ordem = inOrder(chamadaService);
        ordem.verify(chamadaService).obterChamada(sessaoId, tutorId);
        ordem.verify(chamadaService).realizarChamada(sessaoId, tutorId,
                new RegistrarChamadaRequestDTO(sessaoId, null, null, itens));
        ordem.verify(chamadaService).obterChamada(sessaoId, tutorId);
    }

    @Test
    void rejeitaAlunoDuplicadoAntesDeAlterarChamada() {
        var item = new ItemChamadaRequestDTO(UUID.randomUUID(), true, false, null, null);
        assertThrows(RegraDeNegocioException.class,
                () -> service.registrar(new ChamadaMcpRequestDTO(sessaoId, List.of(item, item))));
        verifyNoInteractions(chamadaService);
    }

    @Test
    void rejeitaPapelJaAtribuidoAAlunoOmitidoNaEdicaoParcial() {
        UUID papelId = UUID.randomUUID();
        var existente = new ItemChamadaResponseDTO(UUID.randomUUID(), UUID.randomUUID(), "Aluno", "123",
                null, true, false, papelId, "Coordenador", null, null, true);
        when(acesso.tutorId()).thenReturn(tutorId);
        when(chamadaService.obterChamada(sessaoId, tutorId)).thenReturn(
                new ChamadaResponseDTO(sessaoId, UUID.randomUUID(), "Turma", null, null, List.of(existente)));
        var item = new ItemChamadaRequestDTO(UUID.randomUUID(), true, false, papelId, null);

        assertThrows(RegraDeNegocioException.class,
                () -> service.registrar(new ChamadaMcpRequestDTO(sessaoId, List.of(item))));
        verify(chamadaService, never()).realizarChamada(any(), any(), any());
    }
}
