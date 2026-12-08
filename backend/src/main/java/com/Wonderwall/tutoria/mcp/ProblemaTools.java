package com.Wonderwall.tutoria.mcp;

import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.response.ProblemaResponseDTO;
import com.Wonderwall.tutoria.service.ProblemaService;
import com.Wonderwall.tutoria.service.mcp.AcessoMcpService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class ProblemaTools {
    private final ProblemaService problemaService;
    private final AcessoMcpService acesso;

    @McpTool(name = "listar_problemas", description = "Lista os problemas ativos de uma turma do tutor.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public List<ProblemaResponseDTO> listarProblemas(@McpToolParam(description = "UUID da turma", required = true) UUID turmaId) {
        return problemaService.listarPorTurma(acesso.idObrigatorio(turmaId), acesso.tutorId());
    }

    @McpTool(name = "obter_problema", description = "Consulta os detalhes de um problema pelo ID.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public ProblemaResponseDTO obterProblema(@McpToolParam(description = "UUID do problema", required = true) UUID problemaId) {
        return problemaService.buscarPorId(acesso.idObrigatorio(problemaId), acesso.tutorId());
    }

    @McpTool(name = "criar_problema", description = "Cadastra um problema na turma. As datas usam AAAA-MM-DD e devem respeitar o período letivo e os demais problemas.",
            annotations = @McpTool.McpAnnotations(destructiveHint = false, openWorldHint = false))
    public ProblemaResponseDTO criarProblema(
            @McpToolParam(description = "UUID da turma", required = true) UUID turmaId,
            @McpToolParam(description = "Título e datas do problema", required = true) ProblemaRequestDTO dados) {
        return problemaService.cadastrarProblema(acesso.idObrigatorio(turmaId), acesso.validar(dados), acesso.tutorId());
    }

    @McpTool(name = "atualizar_problema", description = "Substitui o título e as datas do problema informado.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, idempotentHint = true, openWorldHint = false))
    public ProblemaResponseDTO atualizarProblema(
            @McpToolParam(description = "UUID do problema", required = true) UUID problemaId,
            @McpToolParam(description = "Título e datas completos", required = true) ProblemaRequestDTO dados) {
        return problemaService.atualizarProblema(acesso.idObrigatorio(problemaId), acesso.validar(dados), acesso.tutorId());
    }

    @McpTool(name = "inativar_problema", description = "Inativa o problema e arquiva suas sessões, preservando os registros.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, openWorldHint = false))
    public String inativarProblema(@McpToolParam(description = "UUID do problema", required = true) UUID problemaId) {
        problemaService.inativar(acesso.idObrigatorio(problemaId), acesso.tutorId());
        return "Problema inativado.";
    }
}
