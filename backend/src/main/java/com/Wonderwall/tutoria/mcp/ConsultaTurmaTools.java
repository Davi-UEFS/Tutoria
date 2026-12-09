package com.Wonderwall.tutoria.mcp;

import com.Wonderwall.tutoria.dto.response.notas.HistoricoDesempenhoTurmaResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.NotaSessaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.turma.MetricasTurmaResponseDTO;
import com.Wonderwall.tutoria.service.HistoricoDesempenhoService;
import com.Wonderwall.tutoria.service.MetricasTurmaService;
import com.Wonderwall.tutoria.service.NotaService;
import com.Wonderwall.tutoria.service.mcp.AcessoMcpService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
@RequiredArgsConstructor
public class ConsultaTurmaTools {
    private final HistoricoDesempenhoService historicoService;
    private final MetricasTurmaService metricasService;
    private final NotaService notaService;
    private final AcessoMcpService acesso;

    @McpTool(name = "obter_metricas_turma", description = "Consulta as métricas consolidadas de notas, frequência e desempenho da turma do tutor.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public MetricasTurmaResponseDTO obterMetricas(@McpToolParam(description = "UUID da turma", required = true) UUID turmaId) {
        return metricasService.buscarMetricas(acesso.idObrigatorio(turmaId), acesso.tutorId());
    }

    @McpTool(name = "obter_historico_desempenho", description = "Consulta a evolução de desempenho dos alunos ao longo das sessões da turma.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public HistoricoDesempenhoTurmaResponseDTO obterHistorico(@McpToolParam(description = "UUID da turma", required = true) UUID turmaId) {
        return historicoService.buscarHistoricoDaTurma(acesso.idObrigatorio(turmaId), acesso.tutorId());
    }

    @McpTool(name = "obter_media_sessao", description = "Consulta a média das notas da sessão, calculada pelo backend.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public NotaSessaoResponseDTO obterMedia(@McpToolParam(description = "UUID da sessão", required = true) UUID sessaoId) {
        return new NotaSessaoResponseDTO(notaService.buscarMediaDaSessao(acesso.idObrigatorio(sessaoId), acesso.tutorId()));
    }
}
