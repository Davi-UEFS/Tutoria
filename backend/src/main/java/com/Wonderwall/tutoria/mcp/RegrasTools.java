package com.Wonderwall.tutoria.mcp;

import com.Wonderwall.tutoria.dto.response.mcp.RegrasMcpDTO;
import com.Wonderwall.tutoria.service.mcp.AcessoMcpService;
import com.Wonderwall.tutoria.service.mcp.InstrucoesMcpService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class RegrasTools {
    private final InstrucoesMcpService instrucoes;
    private final AcessoMcpService acesso;

    @McpTool(name = "consultar_regras_tutoria", description = "Lê o manual instrucoes.md do Tutoria em páginas pequenas. Consulte antes de alterar registros. Sem assunto, retorna o índice de códigos e a quantidade de páginas. Informe o código e leia até proximaPagina ser nula. Use sessoes para datas e estados, avaliacoes para avaliação e completo para todo o documento. A versão identifica o conteúdo carregado no servidor; o arquivo não precisa existir no ambiente do cliente.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, idempotentHint = true, openWorldHint = false))
    public RegrasMcpDTO consultar(
            @McpToolParam(required = false, description = "Código obtido no índice; omita para listar os assuntos. completo retorna o documento inteiro por páginas.") String assunto,
            @McpToolParam(required = false, description = "Número da página a partir de 0; padrão 0. Siga proximaPagina para continuar.") Integer pagina) {
        acesso.tutorId();
        return instrucoes.consultar(assunto, pagina);
    }
}
