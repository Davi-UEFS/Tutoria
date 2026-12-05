package com.Wonderwall.tutoria.config;

import org.springframework.ai.mcp.customizer.McpStatelessSyncServerCustomizer;
import org.springframework.ai.mcp.server.common.autoconfigure.properties.McpServerProperties;
import com.Wonderwall.tutoria.service.mcp.InstrucoesMcpService;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
@ConditionalOnProperty(name = "spring.ai.mcp.server.enabled", havingValue = "true", matchIfMissing = true)
public class McpInstrucoesConfig {

    @Bean
    public McpStatelessSyncServerCustomizer instrucoesMcpCustomizer(
            McpServerProperties propriedades, InstrucoesMcpService manual) {
        String instrucoes = "Tutoria MCP - versao do manual: " + manual.versao() + ".\n"
                + propriedades.getInstructions();

        // Executa as tools na thread HTTP, preservando o SecurityContext da requisição.
        return servidor -> servidor.instructions(instrucoes).immediateExecution(true);
    }
}
