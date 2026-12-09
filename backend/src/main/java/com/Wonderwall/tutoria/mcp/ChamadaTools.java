package com.Wonderwall.tutoria.mcp;

import com.Wonderwall.tutoria.dto.request.mcp.ChamadaMcpRequestDTO;
import com.Wonderwall.tutoria.dto.response.chamada.ChamadaResponseDTO;
import com.Wonderwall.tutoria.dto.response.papel.PapelResponseDTO;
import com.Wonderwall.tutoria.service.ChamadaService;
import com.Wonderwall.tutoria.service.PapelService;
import com.Wonderwall.tutoria.service.mcp.AcessoMcpService;
import com.Wonderwall.tutoria.service.mcp.ChamadaMcpService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class ChamadaTools {
    private final ChamadaService chamadaService;
    private final ChamadaMcpService chamadaMcpService;
    private final PapelService papelService;
    private final AcessoMcpService acesso;

    @McpTool(name = "obter_chamada", description = "Consulta os alunos e suas presenças, faltas justificadas, papéis e observações na sessão. horarioChamadaRealizada nulo indica que a chamada ainda não foi realizada.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public ChamadaResponseDTO obterChamada(@McpToolParam(description = "UUID da sessão", required = true) UUID sessaoId) {
        return chamadaService.obterChamada(acesso.idObrigatorio(sessaoId), acesso.tutorId());
    }

    @McpTool(name = "listar_papeis", description = "Lista os papéis disponíveis na chamada e seus IDs, como coordenador e secretário.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public List<PapelResponseDTO> listarPapeis() {
        acesso.tutorId();
        return papelService.listarTodos();
    }

    @McpTool(name = "registrar_chamada", description = "Registra presenças, justificativas, papéis e observações. Consulte obter_chamada e listar_papeis antes. Envie uma entrada por aluno ativo, preservando os valores que não deseja alterar. Alunos omitidos permanecem como estavam. papelId e observacaoIndividual nulos removem esses valores nos alunos enviados. Cada papel só pode pertencer a um aluno presente. Retorna a chamada salva; as notas são recalculadas pelo backend.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, openWorldHint = false))
    public ChamadaResponseDTO registrarChamada(@McpToolParam(description = "Sessão e participações, sem notas calculadas", required = true) ChamadaMcpRequestDTO dados) {
        return chamadaMcpService.registrar(dados);
    }
}
