package com.Wonderwall.tutoria.mcp;

import com.Wonderwall.tutoria.dto.request.feedback.FeedbackColetivoRequestDTO;
import com.Wonderwall.tutoria.dto.request.sessao.FeedbackIndividualDTO;
import com.Wonderwall.tutoria.dto.response.feedback.FeedbackColetivoResponseDTO;
import com.Wonderwall.tutoria.service.FeedbackColetivoService;
import com.Wonderwall.tutoria.service.FeedbackIndividualService;
import com.Wonderwall.tutoria.service.mcp.AcessoMcpService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
@RequiredArgsConstructor
public class FeedbackTools {
    private final FeedbackIndividualService individualService;
    private final FeedbackColetivoService coletivoService;
    private final AcessoMcpService acesso;

    @McpTool(name = "registrar_feedback_individual", description = "Registra ou substitui o feedback individual do aluno na sessão. A participação deve existir. O feedback atual pode ser consultado em obter_chamada.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, idempotentHint = true, openWorldHint = false))
    public String registrarIndividual(
            @McpToolParam(description = "UUID da sessão", required = true) UUID sessaoId,
            @McpToolParam(description = "UUID do aluno", required = true) UUID alunoId,
            @McpToolParam(description = "Texto do feedback individual", required = true) FeedbackIndividualDTO dados) {
        individualService.registrarFeedbackIndividual(acesso.validar(dados), acesso.idObrigatorio(sessaoId),
                acesso.idObrigatorio(alunoId), acesso.tutorId());
        return "Feedback individual registrado.";
    }

    @McpTool(name = "obter_feedback_coletivo", description = "Consulta o feedback coletivo do problema e se todas as sessões já foram concluídas.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public FeedbackColetivoResponseDTO obterColetivo(
            @McpToolParam(description = "UUID do problema", required = true) UUID problemaId) {
        return coletivoService.consultar(acesso.idObrigatorio(problemaId), acesso.tutorId());
    }

    @McpTool(name = "registrar_feedback_coletivo", description = "Registra o feedback coletivo do problema. Todas as sessões devem estar concluídas; só pode haver um feedback coletivo por problema.",
            annotations = @McpTool.McpAnnotations(destructiveHint = false, openWorldHint = false))
    public FeedbackColetivoResponseDTO registrarColetivo(
            @McpToolParam(description = "UUID do problema", required = true) UUID problemaId,
            @McpToolParam(description = "Texto do feedback coletivo", required = true) FeedbackColetivoRequestDTO dados) {
        return coletivoService.registrar(acesso.idObrigatorio(problemaId), acesso.validar(dados), acesso.tutorId());
    }
}
