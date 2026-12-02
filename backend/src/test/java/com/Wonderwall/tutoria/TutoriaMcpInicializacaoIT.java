package com.Wonderwall.tutoria;

import com.Wonderwall.tutoria.repository.TurmaRepository;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import com.Wonderwall.tutoria.repository.SessaoRepository;
import com.Wonderwall.tutoria.dto.request.CriterioModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.ModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.RubricaModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.request.turma.CriarTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.ConfigurarCriterioTurmaDTO;
import com.Wonderwall.tutoria.dto.request.sessao.SessaoRequestDTO;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.service.ModeloService;
import com.Wonderwall.tutoria.service.TurmaService;
import com.Wonderwall.tutoria.service.ProblemaService;
import com.Wonderwall.tutoria.service.SessaoService;
import com.Wonderwall.tutoria.service.InscricaoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Import;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "R2_ACCOUNT_ID=conta-teste", "R2_ACCESS_KEY_ID=chave-teste",
        "R2_SECRET_ACCESS_KEY=segredo-teste", "R2_BUCKET_NAME=bucket-teste",
        "brevo.api-key=teste", "brevo.from=test@example.com",
        "tutoria.mcp.usuario-id=00000000-0000-0000-0000-000000000001",
        "spring.docker.compose.enabled=false", "spring.jpa.show-sql=false"})
@Import(TestcontainersConfiguration.class)
class TutoriaMcpInicializacaoIT {
    private static final UUID TUTOR_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    @LocalServerPort private int porta;
    @Autowired private Environment ambiente;
    @Autowired private ApplicationContext contexto;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private TurmaRepository turmas;
    @Autowired private ModeloService modeloService;
    @Autowired private TurmaService turmaService;
    @Autowired private ProblemaService problemaService;
    @Autowired private SessaoService sessaoService;
    @Autowired private InscricaoService inscricaoService;
    @Autowired private ParticipacaoSessaoRepository participacoes;
    @Autowired private SessaoRepository sessoes;
    private final JsonMapper json = new JsonMapper();

    @BeforeEach
    void cadastrarTutorDoMcp() {
        jdbc.update("""
                insert into usuario (id, nome, ativo, email, senha_hash, tipo, criado_em)
                values (?, ?, true, ?, ?, 'TUTOR', current_timestamp)
                on conflict (id) do nothing
                """, TUTOR_ID, "Tutor MCP", "tutor-mcp@example.com", "hash-ficticio-de-teste");
    }

    @Test
    void iniciaAplicacaoCompletaSemPerfilComConfiguracaoR2DeTesteEPostgresIsolado() throws Exception {
        assertThat(ambiente.getActiveProfiles()).isEmpty();
        assertThat(contexto.getBeanNamesForType(S3Client.class)).hasSize(1);
        assertThat(contexto.getBeanNamesForType(S3Presigner.class)).hasSize(1);

        var requisicao = HttpRequest.newBuilder(URI.create("http://localhost:" + porta + "/mcp"))
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/json")
                .header("Accept", "application/json, text/event-stream")
                .POST(HttpRequest.BodyPublishers.ofString("""
                        {"jsonrpc":"2.0","id":1,"method":"initialize","params":{
                          "protocolVersion":"2025-06-18","capabilities":{},
                          "clientInfo":{"name":"teste-inicializacao","version":"1.0"}}}
                        """))
                .build();
        try (var cliente = HttpClient.newHttpClient()) {
            var resposta = cliente.send(requisicao, HttpResponse.BodyHandlers.ofString());
            assertThat(resposta.statusCode()).isEqualTo(200);
            assertThat(resposta.body()).contains("serverInfo", "tutoria");
        }
    }

    @Test
    void criaConsultaEAtualizaTurmaPeloMcpSemJwt() throws Exception {
        UUID tutorId = TUTOR_ID;
        long quantidadeInicial = turmas.count();

        try (var cliente = HttpClient.newHttpClient()) {
            String sessao = iniciarConexaoMcp(cliente);

            Map<String, Object> dados = new HashMap<>(Map.of(
                    "nome", "Teste MCP", "nomeDisciplina", "Engenharia de Software",
                    "dataInicioPeriodo", "2027-03-01", "dataFimPeriodo", "2027-06-30",
                    "cargaHoraria", 60, "pesoTutor", 100, "pesoAutovaliacao", 0,
                    "pesoAvaliacaoPares", 0, "autoavaliacao", false, "avaliacaoPares", false));
            var criada = dadosDaTool(chamarTool(cliente, sessao, 2, "criar_turma", Map.of("dados", dados)));
            UUID turmaId = UUID.fromString(criada.path("id").asText());
            assertThat(criada.path("professorId").asText()).isEqualTo(tutorId.toString());
            assertThat(criada.path("codigoConvite").asText()).isNotBlank();
            assertThat(criada.path("linkAcesso").asText()).contains(criada.path("codigoConvite").asText());
            assertThat(turmas.existsById(turmaId)).isTrue();
            assertThat(turmas.count()).isEqualTo(quantidadeInicial + 1);

            var consultada = dadosDaTool(chamarTool(cliente, sessao, 3, "obter_turma",
                    Map.of("turmaId", turmaId.toString())));
            assertThat(consultada.path("nome").asText()).isEqualTo("Teste MCP");
            assertThat(consultada.path("codigoConvite").asText()).isEqualTo(criada.path("codigoConvite").asText());

            Map<String, Object> dadosAtualizacao = new HashMap<>(dados);
            dadosAtualizacao.remove("nomeDisciplina");
            dadosAtualizacao.put("nome", "Teste MCP atualizado");
            dadosAtualizacao.put("ativa", true);
            var atualizada = dadosDaTool(chamarTool(cliente, sessao, 4, "atualizar_turma",
                    Map.of("turmaId", turmaId.toString(), "dados", dadosAtualizacao)));
            assertThat(atualizada.path("nome").asText()).isEqualTo("Teste MCP atualizado");
            assertThat(turmas.findById(turmaId).orElseThrow().getNome()).isEqualTo("Teste MCP atualizado");

            dados.put("nome", "Turma inválida");
            dados.put("pesoTutor", 50);
            var erro = chamarTool(cliente, sessao, 5, "criar_turma", Map.of("dados", dados));
            assertThat(erro.path("isError").asBoolean()).isTrue();
            assertThat(turmas.count()).isEqualTo(quantidadeInicial + 1);
        }
    }

    @Test
    void avaliaRubricasNosNiveis3_4_5SemAtribuirPapelAoAluno() throws Exception {
        UUID alunoId = UUID.randomUUID();
        jdbc.update("""
                insert into usuario (id, nome, ativo, email, senha_hash, tipo, criado_em)
                values (?, ?, true, ?, ?, 'ALUNO', current_timestamp)
                """, alunoId, "Aluno sem papel", "aluno-mcp@example.com", "hash-ficticio-de-teste");
        var rubrica = new RubricaModeloCadastroDTO("Nível 1", "Nível 2", "Nível 3", "Nível 4", "Nível 5");
        var modelo = modeloService.cadastrarModelo(new ModeloCadastroDTO("Modelo MCP", "MCP-SEM-PAPEL", List.of(
                new CriterioModeloCadastroDTO(null, "Critério 1", new BigDecimal("40"), "Primeiro critério", rubrica),
                new CriterioModeloCadastroDTO(null, "Critério 2", new BigDecimal("30"), "Segundo critério", rubrica),
                new CriterioModeloCadastroDTO(null, "Critério 3", new BigDecimal("30"), "Terceiro critério", rubrica))));
        LocalDate hoje = LocalDate.now();
        var turma = turmaService.criar(new CriarTurmaDTO("Avaliação sem papel", "PBL",
                hoje.minusDays(1), hoje.plusDays(7), 60, null, modelo.id(),
                modelo.criterios().stream().map(criterio -> new ConfigurarCriterioTurmaDTO(
                        criterio.id(), criterio.pesoPadrao(), null, null)).toList(),
                100.0, 0.0, 0.0, BigDecimal.ONE, false, false), TUTOR_ID);
        inscricaoService.ingressarEmTurma(turma.codigoConvite(), alunoId);
        var problema = problemaService.cadastrarProblema(turma.id(), new ProblemaRequestDTO(
                "Problema sem papel", hoje.minusDays(1), hoje.plusDays(7)), TUTOR_ID);
        var sessao = sessaoService.criarSessao(new SessaoRequestDTO(problema.id(), hoje,
                StatusSessao.EM_ANDAMENTO, false, false), TUTOR_ID);

        try (var cliente = HttpClient.newHttpClient()) {
            String conexao = iniciarConexaoMcp(cliente);
            dadosDaTool(chamarTool(cliente, conexao, 2, "registrar_chamada", Map.of("dados", Map.of(
                    "sessaoId", sessao.id().toString(), "participacoes", List.of(Map.of(
                            "alunoId", alunoId.toString(), "presente", true, "faltaJustificada", false))))));
            var itens = List.of(
                    Map.of("criterioModeloId", modelo.criterios().get(0).id().toString(), "nivelOrdem", 3),
                    Map.of("criterioModeloId", modelo.criterios().get(1).id().toString(), "nivelOrdem", 4),
                    Map.of("criterioModeloId", modelo.criterios().get(2).id().toString(), "nivelOrdem", 5));
            var avaliacao = dadosDaTool(chamarTool(cliente, conexao, 3, "avaliar_aluno_rubricas", Map.of(
                    "sessaoId", sessao.id().toString(), "alunoId", alunoId.toString(), "dados", Map.of("itens", itens))));
            assertThat(new BigDecimal(avaliacao.path("notaTutorSessao").asText())).isEqualByComparingTo("7.25");
            assertThat(new BigDecimal(avaliacao.path("notaComPapel").asText())).isEqualByComparingTo("7.25");

            var consulta = dadosDaTool(chamarTool(cliente, conexao, 4, "obter_avaliacao_aluno", Map.of(
                    "sessaoId", sessao.id().toString(), "alunoId", alunoId.toString())));
            assertThat(consulta.path("itens").size()).isEqualTo(3);
            for (int indice = 0; indice < 3; indice++) {
                assertThat(consulta.path("itens").get(indice).path("nivelOrdem").asInt()).isEqualTo(indice + 3);
            }
            var participacao = participacoes.findBySessao_IdAndAluno_Id(sessao.id(), alunoId).orElseThrow();
            assertThat(participacao.isPresente()).isTrue();
            assertThat(participacao.getPapel()).isNull();
            assertThat(participacao.getNivelAvaliacaoPapel()).isNull();
            assertThat(participacao.getNotaTutorSessao()).isEqualByComparingTo("7.25");
            assertThat(sessoes.findById(sessao.id()).orElseThrow().getStatus()).isEqualTo(StatusSessao.EM_ANDAMENTO);

            var erro = chamarTool(cliente, conexao, 5, "avaliar_aluno_rubricas", Map.of(
                    "sessaoId", sessao.id().toString(), "alunoId", alunoId.toString(),
                    "dados", Map.of("itens", itens, "nivelAvaliacaoPapel", 0)));
            assertThat(erro.path("isError").asBoolean()).isTrue();
            assertThat(erro.toString()).contains("O aluno não possui papel nesta sessão");
        }
    }

    private String iniciarConexaoMcp(HttpClient cliente) throws Exception {
        var inicializacao = enviar(cliente, Map.of("jsonrpc", "2.0", "id", 1, "method", "initialize",
                "params", Map.of("protocolVersion", "2025-06-18", "capabilities", Map.of(),
                        "clientInfo", Map.of("name", "teste-tutoria", "version", "1.0"))), null);
        assertThat(inicializacao.statusCode()).isEqualTo(200);
        String sessao = inicializacao.headers().firstValue("Mcp-Session-Id").orElseThrow();
        assertThat(enviar(cliente, Map.of("jsonrpc", "2.0", "method", "notifications/initialized"), sessao)
                .statusCode()).isEqualTo(202);
        return sessao;
    }

    private JsonNode chamarTool(HttpClient cliente, String sessao, int id, String nome,
                               Map<String, Object> argumentos) throws Exception {
        var resposta = enviar(cliente, Map.of("jsonrpc", "2.0", "id", id, "method", "tools/call",
                "params", Map.of("name", nome, "arguments", argumentos)), sessao);
        assertThat(resposta.statusCode()).isEqualTo(200);
        String corpo = resposta.body();
        String dados = corpo.lines().filter(linha -> linha.startsWith("data:"))
                .map(linha -> linha.substring(5).trim()).findFirst().orElse(corpo);
        JsonNode rpc = json.readTree(dados);
        assertThat(rpc.has("error")).as("Resposta MCP: %s", corpo).isFalse();
        return rpc.path("result");
    }

    private JsonNode dadosDaTool(JsonNode resultado) {
        assertThat(resultado.path("isError").asBoolean()).as("Resultado da tool: %s", resultado).isFalse();
        return json.readTree(resultado.path("content").get(0).path("text").asText());
    }

    private HttpResponse<String> enviar(HttpClient cliente, Object corpo, String sessao) throws Exception {
        var requisicao = HttpRequest.newBuilder(URI.create("http://localhost:" + porta + "/mcp"))
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/json")
                .header("Accept", "application/json, text/event-stream")
                .header("MCP-Protocol-Version", "2025-06-18")
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(corpo)));
        if (sessao != null) requisicao.header("Mcp-Session-Id", sessao);
        return cliente.send(requisicao.build(), HttpResponse.BodyHandlers.ofString());
    }
}
