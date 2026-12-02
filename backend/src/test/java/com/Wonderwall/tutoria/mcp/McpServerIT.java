package com.Wonderwall.tutoria.mcp;

import com.Wonderwall.tutoria.config.McpSecurityConfig;
import com.Wonderwall.tutoria.config.SecurityConfig;
import com.Wonderwall.tutoria.config.SecurityFilter;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.*;
import com.Wonderwall.tutoria.service.mcp.AcessoMcpService;
import com.Wonderwall.tutoria.service.mcp.ChamadaMcpService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.flyway.autoconfigure.FlywayAutoConfiguration;
import org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration;
import org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.core.env.Environment;
import org.springframework.security.core.userdetails.UserDetailsService;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

// Testa o transporte HTTP real e a configuração de segurança, com o domínio simulado.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        classes = McpServerIT.Aplicacao.class,
        properties = {"spring.docker.compose.enabled=false", "spring.persistence.exceptiontranslation.enabled=false",
                "tutoria.mcp.usuario-id=00000000-0000-0000-0000-000000000001",
                "tutoria.test.mcp-http=true"})
class McpServerIT {
    @LocalServerPort private int porta;
    @Autowired private UserRepository usuarios;
    @Autowired private PapelService papeis;
    @Autowired private Environment ambiente;
    private final HttpClient cliente = HttpClient.newHttpClient();
    private final JsonMapper json = new JsonMapper();

    @Test
    void inicializaLista45ToolsEExecutaConsultaSemAbrirRotasRest() throws Exception {
        assertEquals(0, ambiente.getActiveProfiles().length);
        var inicializacao = enviar("""
                {"jsonrpc":"2.0","id":1,"method":"initialize","params":{
                  "protocolVersion":"2025-06-18","capabilities":{},
                  "clientInfo":{"name":"teste-tutoria","version":"1.0"}}}
                """, null);
        assertEquals(200, inicializacao.statusCode());
        assertEquals("tutoria", resultado(inicializacao.body()).path("result").path("serverInfo").path("name").asText());
        String sessao = inicializacao.headers().firstValue("Mcp-Session-Id").orElseThrow();

        assertEquals(202, enviar("{\"jsonrpc\":\"2.0\",\"method\":\"notifications/initialized\"}", sessao).statusCode());
        var listagem = enviar("{\"jsonrpc\":\"2.0\",\"id\":2,\"method\":\"tools/list\"}", sessao);
        assertEquals(200, listagem.statusCode());
        assertEquals(45, resultado(listagem.body()).path("result").path("tools").size());

        Usuario tutor = new Usuario();
        tutor.setId(UUID.fromString("00000000-0000-0000-0000-000000000001"));
        tutor.setTipo(Role.TUTOR);
        tutor.setAtivo(true);
        when(usuarios.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(papeis.listarTodos()).thenReturn(List.of());
        var chamada = enviar("""
                {"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"listar_papeis","arguments":{}}}
                """, sessao);
        assertEquals(200, chamada.statusCode());
        assertFalse(resultado(chamada.body()).path("result").path("isError").asBoolean());
        verify(papeis).listarTodos();

        var rotaProtegida = cliente.send(HttpRequest.newBuilder(
                        URI.create("http://localhost:" + porta + "/api/turmas/minhas-turmas")).GET().build(),
                HttpResponse.BodyHandlers.ofString());
        assertEquals(401, rotaProtegida.statusCode());
    }

    private HttpResponse<String> enviar(String corpo, String sessao) throws Exception {
        var requisicao = HttpRequest.newBuilder(URI.create("http://localhost:" + porta + "/mcp"))
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/json")
                .header("Accept", "application/json, text/event-stream")
                .header("MCP-Protocol-Version", "2025-06-18")
                .POST(HttpRequest.BodyPublishers.ofString(corpo));
        if (sessao != null) requisicao.header("Mcp-Session-Id", sessao);
        return cliente.send(requisicao.build(), HttpResponse.BodyHandlers.ofString());
    }

    private JsonNode resultado(String corpo) {
        String dados = corpo.lines().filter(linha -> linha.startsWith("data:"))
                .map(linha -> linha.substring(5).trim()).findFirst().orElse(corpo);
        return json.readTree(dados);
    }

    @Configuration(proxyBeanMethods = false)
    @ConditionalOnProperty(name = "tutoria.test.mcp-http", havingValue = "true")
    @EnableAutoConfiguration(exclude = {DataSourceAutoConfiguration.class,
            HibernateJpaAutoConfiguration.class, FlywayAutoConfiguration.class})
    @Import({SecurityConfig.class, McpSecurityConfig.class, SecurityFilter.class,
            AcessoMcpService.class, ChamadaMcpService.class, TurmaTools.class, ProblemaTools.class,
            SessaoTools.class, ChamadaTools.class, AvaliacaoTools.class, TagTools.class,
            FeedbackTools.class, ConsultaTurmaTools.class})
    static class Aplicacao {
        @Bean UserRepository usuarios() { return mock(UserRepository.class); }
        @Bean UserDetailsService userDetails() { return mock(UserDetailsService.class); }
        @Bean TokenService tokens() { return mock(TokenService.class); }
        @Bean TurmaService turmas() { return mock(TurmaService.class); }
        @Bean InscricaoService inscricoes() { return mock(InscricaoService.class); }
        @Bean ModeloService modelos() { return mock(ModeloService.class); }
        @Bean ProblemaService problemas() { return mock(ProblemaService.class); }
        @Bean SessaoService sessoes() { return mock(SessaoService.class); }
        @Bean ChamadaService chamadas() { return mock(ChamadaService.class); }
        @Bean PapelService papeis() { return mock(PapelService.class); }
        @Bean AvaliacaoSessaoService avaliacoes() { return mock(AvaliacaoSessaoService.class); }
        @Bean AvaliacaoParService pares() { return mock(AvaliacaoParService.class); }
        @Bean NotaService notas() { return mock(NotaService.class); }
        @Bean TagService tags() { return mock(TagService.class); }
        @Bean FeedbackIndividualService feedbackIndividual() { return mock(FeedbackIndividualService.class); }
        @Bean FeedbackColetivoService feedbackColetivo() { return mock(FeedbackColetivoService.class); }
        @Bean HistoricoDesempenhoService historico() { return mock(HistoricoDesempenhoService.class); }
        @Bean MetricasTurmaService metricas() { return mock(MetricasTurmaService.class); }
    }
}
