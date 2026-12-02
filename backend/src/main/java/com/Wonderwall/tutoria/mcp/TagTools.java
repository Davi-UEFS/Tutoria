package com.Wonderwall.tutoria.mcp;

import com.Wonderwall.tutoria.dto.request.tag.TagRequestDTO;
import com.Wonderwall.tutoria.dto.response.tag.TagResponseDTO;
import com.Wonderwall.tutoria.dto.response.mcp.PaginaMcpDTO;
import com.Wonderwall.tutoria.service.TagService;
import com.Wonderwall.tutoria.service.mcp.AcessoMcpService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class TagTools {
    private final TagService tagService;
    private final AcessoMcpService acesso;

    @McpTool(name = "listar_tags", description = "Lista tags ativas do tutor e tags globais disponíveis.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public PaginaMcpDTO<TagResponseDTO> listarTags(
            @McpToolParam(required = false, description = "Número da página a partir de 0") Integer pagina,
            @McpToolParam(required = false, description = "Quantidade por página entre 1 e 100") Integer tamanho) {
        return PaginaMcpDTO.de(tagService.listarTags(acesso.tutorId(), acesso.pagina(pagina, tamanho)));
    }

    @McpTool(name = "criar_tag", description = "Cria uma tag do tutor ou reativa uma tag própria inativa de mesmo nome. O nome é normalizado; não pode repetir tag global ou ativa.",
            annotations = @McpTool.McpAnnotations(destructiveHint = false, openWorldHint = false))
    public TagResponseDTO criarTag(@McpToolParam(description = "Nome da tag, até 100 caracteres", required = true) TagRequestDTO dados) {
        return tagService.criarTag(acesso.validar(dados), acesso.tutorId());
    }

    @McpTool(name = "inativar_tag", description = "Inativa uma tag própria do tutor. Tags globais não podem ser inativadas pelo tutor.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, idempotentHint = true, openWorldHint = false))
    public String inativarTag(@McpToolParam(description = "UUID da tag", required = true) UUID tagId) {
        tagService.deletarTag(acesso.idObrigatorio(tagId), acesso.tutorId());
        return "Tag inativada.";
    }

    @McpTool(name = "listar_tags_participacao", description = "Lista as tags de um aluno em uma sessão. participacaoId é retornado por obter_chamada e difere de alunoId e sessaoId.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public Set<TagResponseDTO> listarTagsParticipacao(
            @McpToolParam(description = "UUID da participação do aluno na sessão", required = true) UUID participacaoId) {
        return tagService.listarTagsDaParticipacao(acesso.idObrigatorio(participacaoId), acesso.tutorId());
    }

    @McpTool(name = "adicionar_tag_participacao", description = "Associa uma tag ativa à participação de um aluno presente. Consulte obter_chamada para descobrir participacaoId e listar_tags para tagId.",
            annotations = @McpTool.McpAnnotations(destructiveHint = false, openWorldHint = false))
    public TagResponseDTO adicionarTag(
            @McpToolParam(description = "UUID da participação", required = true) UUID participacaoId,
            @McpToolParam(description = "UUID da tag", required = true) UUID tagId) {
        return tagService.adicionarTag(acesso.idObrigatorio(participacaoId), acesso.idObrigatorio(tagId), acesso.tutorId());
    }

    @McpTool(name = "remover_tag_participacao", description = "Remove a associação de uma tag à participação do aluno.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, openWorldHint = false))
    public String removerTag(
            @McpToolParam(description = "UUID da participação", required = true) UUID participacaoId,
            @McpToolParam(description = "UUID da tag", required = true) UUID tagId) {
        tagService.removerTag(acesso.idObrigatorio(participacaoId), acesso.idObrigatorio(tagId), acesso.tutorId());
        return "Tag removida da participação.";
    }
}
