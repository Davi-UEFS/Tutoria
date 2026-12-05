package com.Wonderwall.tutoria.service.mcp;

import com.Wonderwall.tutoria.dto.request.chamada.RegistrarChamadaRequestDTO;
import com.Wonderwall.tutoria.dto.request.mcp.ChamadaMcpRequestDTO;
import com.Wonderwall.tutoria.dto.response.chamada.ChamadaResponseDTO;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.service.ChamadaService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.HashMap;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChamadaMcpService {
    private final ChamadaService chamadaService;
    private final AcessoMcpService acesso;

    @Transactional
    public ChamadaResponseDTO registrar(ChamadaMcpRequestDTO dados) {
        acesso.validar(dados);
        var alunos = new HashSet<UUID>();
        for (var item : dados.participacoes()) {
            if (!alunos.add(item.alunoId())) {
                throw new RegraDeNegocioException("Envie cada aluno apenas uma vez na chamada.");
            }
        }
        UUID tutorId = acesso.tutorId();
        var chamadaAtual = chamadaService.obterChamada(dados.sessaoId(), tutorId);
        // Uma edição parcial também deve respeitar os papéis de alunos omitidos.
        var papelPorAluno = new HashMap<UUID, UUID>();
        chamadaAtual.participacoes().forEach(item ->
                papelPorAluno.put(item.alunoId(), item.presente() ? item.papelId() : null));
        dados.participacoes().forEach(item ->
                papelPorAluno.put(item.alunoId(), item.presente() ? item.papelId() : null));
        var papeis = new HashSet<UUID>();
        for (UUID papelId : papelPorAluno.values()) {
            if (papelId != null && !papeis.add(papelId)) {
                throw new RegraDeNegocioException("O papel já está atribuído a outro aluno nesta sessão.");
            }
        }
        var request = new RegistrarChamadaRequestDTO(dados.sessaoId(), null, null, dados.participacoes());
        chamadaService.realizarChamada(dados.sessaoId(), tutorId, request);
        return chamadaService.obterChamada(dados.sessaoId(), tutorId);
    }
}
