package com.Wonderwall.tutoria.mcp;

import com.Wonderwall.tutoria.config.McpInstrucoesConfig;
import com.Wonderwall.tutoria.config.OAuthAuthorizationServerConfig;
import com.Wonderwall.tutoria.config.SecurityConfig;
import com.Wonderwall.tutoria.config.SecurityFilter;
import com.Wonderwall.tutoria.dto.response.sessao.SessaoResponseDTO;
import com.Wonderwall.tutoria.entity.ModeloAvaliacao;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.*;
import com.Wonderwall.tutoria.service.mcp.AcessoMcpService;
import com.Wonderwall.tutoria.service.mcp.ChamadaMcpService;
import com.Wonderwall.tutoria.service.mcp.InstrucoesMcpService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import org.junit.jupiter.api.BeforeEach;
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
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.proc.SecurityContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

// JWT e transporte reais, com o domínio e a consulta de usuários simulados.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        classes = McpServerIT.Aplicacao.class,
        properties = {"spring.docker.compose.enabled=false", "spring.persistence.exceptiontranslation.enabled=false",
                "api.security.token.secret=segredo-ficticio-do-teste-http-mcp", "tutoria.test.mcp-http=true"})
class McpServerIT {
    private static final String INICIALIZAR = """
            {"jsonrpc":"2.0","id":1,"method":"initialize","params":{
              "protocolVersion":"2025-06-18","capabilities":{},
              "clientInfo":{"name":"teste-tutoria","version":"1.0"}}}
            """;
    @LocalServerPort private int porta;
    @Autowired private UserRepository usuarios;
    @Autowired private PapelService papeis;
    @Autowired private SessaoService sessoes;
    @Autowired private TokenService tokens;
    @Autowired private JWKSource<SecurityContext> chavesOAuth;
    @Autowired private Environment ambiente;
    @Autowired private InstrucoesMcpService instrucoes;
    private final HttpClient cliente = HttpClient.newHttpClient();
    private final JsonMapper json = new JsonMapper();
    private Usuario tutor;

    @BeforeEach
    void preparar() {
        reset(usuarios, papeis, sessoes);
        tutor = usuario(Role.TUTOR, true);
    }

    @Test
    void inicializaComOAuthEntregaResumoCurtoELista46ToolsSemSessao() throws Exception {
        assertEquals(0, ambiente.getActiveProfiles().length);
        String token = tokenOAuth(tutor);
        var inicializacao = enviar(INICIALIZAR, token);
        assertEquals(200, inicializacao.statusCode());
        var dados = resultado(inicializacao.body()).path("result");
        assertEquals("tutoria", dados.path("serverInfo").path("name").asText());
        assertTrue(inicializacao.headers().firstValue("Mcp-Session-Id").isEmpty());
        String resumo = dados.path("instructions").asText();
        assertTrue(resumo.contains(instrucoes.versao()));
        assertTrue(resumo.contains(ambiente.getRequiredProperty("spring.ai.mcp.server.instructions")));
        assertTrue(resumo.length() < 2000, "O resumo inicial deve permanecer curto");
        assertTrue(resumo.contains("dataPlanejada"));
        assertTrue(resumo.contains("consultar_regras_tutoria"));
        assertFalse(resumo.contains("# Contexto e regras de negócio do Tutoria"));
        assertFalse(resumo.contains("mesmo tutor ativo configurado"));

        assertEquals(202, enviar("{\"jsonrpc\":\"2.0\",\"method\":\"notifications/initialized\"}", token).statusCode());
        var listagem = enviar("{\"jsonrpc\":\"2.0\",\"id\":2,\"method\":\"tools/list\"}", token);
        assertEquals(200, listagem.statusCode());
        assertEquals(46, resultado(listagem.body()).path("result").path("tools").size());

        when(papeis.listarTodos()).thenReturn(List.of());
        var chamada = enviar("""
                {"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"listar_papeis","arguments":{}}}
                """, token);
        assertEquals(200, chamada.statusCode());
        assertFalse(resultado(chamada.body()).path("result").path("isError").asBoolean());
        verify(papeis).listarTodos();
    }

    @Test
    void consultaManualPelaToolComOAuthAteOUltimoTrechoSemTruncamentoDoServidor() throws Exception {
        String token = tokenOAuth(tutor);
        var indice = consultarRegras(Map.of(), token);
        assertEquals(instrucoes.versao(), indice.path("versaoDocumento").asText());
        assertTrue(indice.path("assuntos").size() > 1);
        assertEquals("completo", indice.path("assuntos").get(0).path("codigo").asText());
        StringBuilder manual = new StringBuilder();
        int total = indice.path("assuntos").get(0).path("totalPaginas").asInt();
        assertTrue(total > 1);
        for (int numero = 0; numero < total; numero++) {
            var pagina = consultarRegras(Map.of("assunto", "completo", "pagina", numero), token);
            assertEquals(instrucoes.versao(), pagina.path("versaoDocumento").asText());
            assertEquals(numero, pagina.path("pagina").asInt());
            assertEquals(total, pagina.path("totalPaginas").asInt());
            String texto = pagina.path("texto").asText();
            assertTrue(texto.codePointCount(0, texto.length()) <= 2400);
            if (numero + 1 < total) assertEquals(numero + 1, pagina.path("proximaPagina").asInt());
            else assertTrue(pagina.path("proximaPagina").isNull());
            manual.append(texto);
        }
        assertEquals(new ClassPathResource("mcp/instrucoes.md").getContentAsString(StandardCharsets.UTF_8),
                manual.toString());
    }

    private JsonNode consultarRegras(Map<String, Object> argumentos, String token) throws Exception {
        var resposta = enviar(json.writeValueAsString(Map.of("jsonrpc", "2.0", "id", 10, "method", "tools/call",
                "params", Map.of("name", "consultar_regras_tutoria", "arguments", argumentos))), token);
        assertEquals(200, resposta.statusCode());
        var dados = resultado(resposta.body()).path("result");
        assertFalse(dados.path("isError").asBoolean());
        return json.readTree(dados.path("content").get(0).path("text").asText());
    }

    @Test
    void exigeCredencialEmTodaRequisicaoEEmTodosOsMetodosHttp() throws Exception {
        assertEquals(200, enviar(INICIALIZAR, tokenOAuth(tutor)).statusCode());
        for (String corpo : List.of(INICIALIZAR,
                "{\"jsonrpc\":\"2.0\",\"id\":2,\"method\":\"tools/list\"}",
                "{\"jsonrpc\":\"2.0\",\"id\":3,\"method\":\"tools/call\",\"params\":{\"name\":\"listar_papeis\",\"arguments\":{}}}")) {
            assertEquals(401, enviar(corpo, null).statusCode());
        }
        for (String metodo : List.of("GET", "DELETE")) {
            assertEquals(401, cliente.send(HttpRequest.newBuilder(endpoint("/mcp"))
                            .method(metodo, HttpRequest.BodyPublishers.noBody())
                            .header("Mcp-Session-Id", "sessao-nao-e-credencial").build(),
                    HttpResponse.BodyHandlers.ofString()).statusCode());
        }
        assertEquals(401, cliente.send(HttpRequest.newBuilder(endpoint("/mcp/subrota")).GET().build(),
                HttpResponse.BodyHandlers.ofString()).statusCode());
        assertEquals(401, cliente.send(HttpRequest.newBuilder(endpoint("/api/turmas/minhas-turmas")).GET().build(),
                HttpResponse.BodyHandlers.ofString()).statusCode());
    }

    @Test
    void rejeitaTokenOAuthInvalidoSemEscopoEEsquemaDeAutenticacaoIncorreto() throws Exception {
        assertEquals(401, enviar(INICIALIZAR, "token-invalido").statusCode());
        assertEquals(401, enviar(INICIALIZAR, tokens.gerarToken(tutor)).statusCode(),
                "O JWT legado da API não é credencial MCP");
        String valido = tokenOAuth(tutor);
        assertEquals(401, cliente.send(requisicao(INICIALIZAR)
                        .header("Authorization", "Basic " + valido).build(),
                HttpResponse.BodyHandlers.ofString()).statusCode());
    }

    @Test
    void rejeitaAlunoAdministradorERevalidaSituacaoDoTutorACadaChamada() throws Exception {
        for (Role tipo : List.of(Role.ALUNO, Role.ADMIN)) {
            assertEquals(403, enviar(INICIALIZAR, tokenOAuth(usuario(tipo, true))).statusCode());
        }
        String token = tokenOAuth(tutor);
        assertEquals(200, enviar(INICIALIZAR, token).statusCode());
        tutor.setAtivo(false);
        assertEquals(401, enviar(INICIALIZAR, token).statusCode());
        tutor.setAtivo(true);
        tutor.setTipo(Role.ALUNO);
        assertEquals(403, enviar(INICIALIZAR, token).statusCode());
        when(usuarios.findByEmail(tutor.getEmail())).thenReturn(Optional.empty());
        assertEquals(401, enviar(INICIALIZAR, token).statusCode());
    }

    @Test
    void toolsRecebemContextoDoOAuthDaRequisicaoMesmoComTutoresConcorrentes() throws Exception {
        Usuario outro = usuario(Role.TUTOR, true);
        UUID sessaoId = UUID.randomUUID();
        when(sessoes.buscarSessao(eq(sessaoId), any(UUID.class))).thenAnswer(chamada -> {
            UUID tutorId = chamada.getArgument(1);
            assertEquals(tutorId, SecurityUtil.getIdUsuarioAutenticado());
            return new SessaoResponseDTO(sessaoId, UUID.randomUUID(), tutorId.toString(), LocalDate.now(),
                    StatusSessao.PLANEJADA, false, false, ModeloAvaliacao.RUBRICAS);
        });
        String corpo = """
                {"jsonrpc":"2.0","id":4,"method":"tools/call","params":{
                  "name":"obter_sessao","arguments":{"sessaoId":"%s"}}}
                """.formatted(sessaoId);
        List<CompletableFuture<Void>> chamadas = List.of(tutor, outro, tutor, outro).stream().map(usuario -> {
            var requisicao = requisicao(corpo).header("Authorization", "Bearer " + tokenOAuth(usuario))
                    .header("Mcp-Session-Id", "mesmo-id-nao-define-identidade").build();
            return cliente.sendAsync(requisicao, HttpResponse.BodyHandlers.ofString()).thenAccept(resposta -> {
                assertEquals(200, resposta.statusCode());
                var conteudo = resultado(resposta.body()).path("result");
                assertFalse(conteudo.path("isError").asBoolean());
                var sessao = json.readTree(conteudo.path("content").get(0).path("text").asText());
                assertEquals(usuario.getId().toString(), sessao.path("nomeTurma").asText());
            });
        }).toList();
        CompletableFuture.allOf(chamadas.toArray(CompletableFuture[]::new)).join();
        verify(sessoes, times(2)).buscarSessao(sessaoId, tutor.getId());
        verify(sessoes, times(2)).buscarSessao(sessaoId, outro.getId());
        assertEquals(401, enviar(corpo, null).statusCode());
    }

    private Usuario usuario(Role tipo, boolean ativo) {
        Usuario usuario = new Usuario();
        usuario.setId(UUID.randomUUID());
        usuario.setEmail(usuario.getId() + "@example.com");
        usuario.setTipo(tipo);
        usuario.setAtivo(ativo);
        when(usuarios.findByEmail(usuario.getEmail())).thenReturn(Optional.of(usuario));
        return usuario;
    }

    private URI endpoint(String caminho) {
        return URI.create("http://localhost:" + porta + caminho);
    }

    private HttpRequest.Builder requisicao(String corpo) {
        return HttpRequest.newBuilder(endpoint("/mcp")).timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/json").header("Accept", "application/json, text/event-stream")
                .header("MCP-Protocol-Version", "2025-06-18").POST(HttpRequest.BodyPublishers.ofString(corpo));
    }

    private HttpResponse<String> enviar(String corpo, String token) throws Exception {
        var requisicao = requisicao(corpo);
        if (token != null) requisicao.header("Authorization", "Bearer " + token);
        return cliente.send(requisicao.build(), HttpResponse.BodyHandlers.ofString());
    }

    private String tokenOAuth(Usuario usuario) {
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("http://localhost:8080")
                .subject(usuario.getEmail())
                .audience(List.of("http://localhost:8080/mcp"))
                .claim("scope", OAuthAuthorizationServerConfig.MCP_SCOPE)
                .issuedAt(java.time.Instant.now())
                .expiresAt(java.time.Instant.now().plusSeconds(300))
                .build();
        JwtEncoder encoder = new NimbusJwtEncoder(chavesOAuth);
        return encoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(SignatureAlgorithm.RS256).build(), claims)).getTokenValue();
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
    @Import({SecurityConfig.class, OAuthAuthorizationServerConfig.class, McpInstrucoesConfig.class, SecurityFilter.class, TokenService.class,
            AcessoMcpService.class, ChamadaMcpService.class, TurmaTools.class, ProblemaTools.class,
            SessaoTools.class, ChamadaTools.class, AvaliacaoTools.class, TagTools.class,
            FeedbackTools.class, ConsultaTurmaTools.class, RegrasTools.class, InstrucoesMcpService.class})
    static class Aplicacao {
        @Bean UserRepository usuarios() { return mock(UserRepository.class); }
        @Bean UserDetailsService userDetails() { return mock(UserDetailsService.class); }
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
