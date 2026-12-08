package com.Wonderwall.tutoria.mcp;

import com.Wonderwall.tutoria.dto.request.sessao.SessaoAtualizarDTO;
import com.Wonderwall.tutoria.dto.request.sessao.SessaoRequestDTO;
import com.Wonderwall.tutoria.dto.response.mcp.PaginaMcpDTO;
import com.Wonderwall.tutoria.dto.response.sessao.SessaoResponseDTO;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.service.SessaoService;
import com.Wonderwall.tutoria.service.mcp.AcessoMcpService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

import java.util.UUID;
import java.time.LocalDate;
import org.springframework.data.domain.Sort;

@Component
@RequiredArgsConstructor
public class SessaoTools {
    private final SessaoService sessaoService;
    private final AcessoMcpService acesso;

    @McpTool(name = "listar_sessoes_turma", description = "Lista sessões da turma. Sem status, omite as arquivadas. Status possíveis: PLANEJADA, EM_ANDAMENTO, CONCLUIDA e ARQUIVADA.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public PaginaMcpDTO<SessaoResponseDTO> listarPorTurma(
            @McpToolParam(description = "UUID da turma", required = true) UUID turmaId,
            @McpToolParam(required = false, description = "Filtro opcional de status") StatusSessao status,
            @McpToolParam(required = false, description = "Número da página a partir de 0") Integer pagina,
            @McpToolParam(required = false, description = "Quantidade por página entre 1 e 100") Integer tamanho) {
        return PaginaMcpDTO.de(sessaoService.listarSessaoPorTurma(acesso.idObrigatorio(turmaId),
                acesso.tutorId(), status, acesso.pagina(pagina, tamanho)));
    }

    @McpTool(name = "listar_sessoes_problema", description = "Lista as sessões de um problema. Sem status, omite as arquivadas.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public PaginaMcpDTO<SessaoResponseDTO> listarPorProblema(
            @McpToolParam(description = "UUID do problema", required = true) UUID problemaId,
            @McpToolParam(required = false, description = "Filtro opcional de status") StatusSessao status,
            @McpToolParam(required = false, description = "Número da página a partir de 0") Integer pagina,
            @McpToolParam(required = false, description = "Quantidade por página entre 1 e 100") Integer tamanho) {
        return PaginaMcpDTO.de(sessaoService.listarSessaoPorProblema(acesso.idObrigatorio(problemaId),
                acesso.tutorId(), status, acesso.pagina(pagina, tamanho)));
    }

    @McpTool(name = "obter_sessao", description = "Consulta data, status, problema e modalidade de avaliação de uma sessão.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public SessaoResponseDTO obterSessao(@McpToolParam(description = "UUID da sessão", required = true) UUID sessaoId) {
        return sessaoService.buscarSessao(acesso.idObrigatorio(sessaoId), acesso.tutorId());
    }

    @McpTool(name = "criar_sessao", description = "Cria uma sessão vinculada a um problema. Data em AAAA-MM-DD. modeloAvaliacao pode ser RUBRICAS ou DIRETA; padrão RUBRICAS. Os pesos da turma são copiados para a sessão.",
            annotations = @McpTool.McpAnnotations(destructiveHint = false, openWorldHint = false))
    public SessaoResponseDTO criarSessao(@McpToolParam(description = "Problema, data, status e modalidades da sessão", required = true) SessaoRequestDTO dados) {
        return sessaoService.criarSessao(acesso.validar(dados), acesso.tutorId());
    }

    @McpTool(name = "atualizar_sessao", description = "Atualiza os dados completos da sessão, inclusive status. Use para iniciar ou concluir uma sessão; consulte obter_sessao antes para preservar seus campos.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, openWorldHint = false))
    public SessaoResponseDTO atualizarSessao(@McpToolParam(description = "Dados completos, incluindo IDs sessao e problema", required = true) SessaoAtualizarDTO dados) {
        return sessaoService.atualizarSessao(acesso.validar(dados), acesso.tutorId());
    }

    @McpTool(name = "arquivar_sessao", description = "Arquiva a sessão do tutor, preservando seu histórico.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, openWorldHint = false))
    public String arquivarSessao(@McpToolParam(description = "UUID da sessão", required = true) UUID sessaoId) {
        sessaoService.arquivarSessao(acesso.idObrigatorio(sessaoId), acesso.tutorId());
        return "Sessão arquivada.";
    }

    @McpTool(name = "listar_historico_sessoes", description = "Lista sessões planejadas ou concluídas anteriores à data informada, da mais recente para a mais antiga.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public PaginaMcpDTO<SessaoResponseDTO> listarHistorico(
            @McpToolParam(description = "UUID da turma", required = true) UUID turmaId,
            @McpToolParam(description = "Data de corte exclusiva em AAAA-MM-DD", required = true) LocalDate dataAntesDe,
            @McpToolParam(required = false, description = "Número da página a partir de 0") Integer pagina,
            @McpToolParam(required = false, description = "Quantidade por página entre 1 e 100") Integer tamanho) {
        acesso.validar(dataAntesDe);
        return PaginaMcpDTO.de(sessaoService.listarHistoricoSessoesPorTurma(acesso.idObrigatorio(turmaId),
                acesso.tutorId(), dataAntesDe, acesso.pagina(pagina, tamanho)
                        .withSort(Sort.Direction.DESC, "dataPlanejada")));
    }
}
