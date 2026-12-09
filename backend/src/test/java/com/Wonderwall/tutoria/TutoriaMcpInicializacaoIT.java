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
import org.springframework.security.crypto.password.PasswordEncoder;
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
        "api.security.token.secret=segredo-ficticio-do-teste-mcp-isolado",
        "spring.docker.compose.enabled=false", "spring.jpa.show-sql=false"})
@Import(TestcontainersConfiguration.class)
class TutoriaMcpInicializacaoIT {
    private static final UUID TUTOR_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final String EMAIL_TUTOR = "tutor-mcp@example.com";
    private static final String SENHA_TUTOR = "senha-ficticia-do-teste-mcp";
    @LocalServerPort private int porta;
    @Autowired private Environment ambiente;
    @Autowired private ApplicationContext contexto;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private PasswordEncoder senhas;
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
                """, TUTOR_ID, "Tutor MCP", EMAIL_TUTOR, senhas.encode(SENHA_TUTOR));
    }

    @Test
    void iniciaAplicacaoCompletaSemPerfilComConfiguracaoR2DeTesteEPostgresIsolado() throws Exception {
        assertThat(ambiente.getActiveProfiles()).isEmpty();
        assertThat(contexto.getBeanNamesForType(S3Client.class)).hasSize(1);
        assertThat(contexto.getBeanNamesForType(S3Presigner.class)).hasSize(1);

        try (var cliente = HttpClient.newHttpClient()) {
            autenticarEIniciarMcp(cliente, EMAIL_TUTOR);
        }
    }

    @Test
    void criaConsultaEAtualizaTurmaPeloMcpComJwtObtidoNoLogin() throws Exception {
        UUID tutorId = TUTOR_ID;
        long quantidadeInicial = turmas.count();

        try (var cliente = HttpClient.newHttpClient()) {
            String token = autenticarEIniciarMcp(cliente, EMAIL_TUTOR);

            Map<String, Object> dados = new HashMap<>(Map.of(
                    "nome", "Teste MCP", "nomeDisciplina", "Engenharia de Software",
                    "dataInicioPeriodo", "2027-03-01", "dataFimPeriodo", "2027-06-30",
                    "cargaHoraria", 60, "pesoTutor", 100, "pesoAutovaliacao", 0,
                    "pesoAvaliacaoPares", 0, "autoavaliacao", false, "avaliacaoPares", false));
            var criada = dadosDaTool(chamarTool(cliente, token, 2, "criar_turma", Map.of("dados", dados)));
            UUID turmaId = UUID.fromString(criada.path("id").asText());
            assertThat(criada.path("professorId").asText()).isEqualTo(tutorId.toString());
            assertThat(criada.path("codigoConvite").asText()).isNotBlank();
            assertThat(criada.path("linkAcesso").asText()).contains(criada.path("codigoConvite").asText());
            assertThat(turmas.existsById(turmaId)).isTrue();
            assertThat(turmas.count()).isEqualTo(quantidadeInicial + 1);

            var consultada = dadosDaTool(chamarTool(cliente, token, 3, "obter_turma",
                    Map.of("turmaId", turmaId.toString())));
            assertThat(consultada.path("nome").asText()).isEqualTo("Teste MCP");
            assertThat(consultada.path("codigoConvite").asText()).isEqualTo(criada.path("codigoConvite").asText());

            Map<String, Object> dadosAtualizacao = new HashMap<>(dados);
            dadosAtualizacao.put("nome", "Teste MCP atualizado");
            dadosAtualizacao.put("nomeDisciplina", "Engenharia de Software atualizada");
            dadosAtualizacao.put("ativa", true);
            var atualizada = dadosDaTool(chamarTool(cliente, token, 4, "atualizar_turma",
                    Map.of("turmaId", turmaId.toString(), "dados", dadosAtualizacao)));
            assertThat(atualizada.path("nome").asText()).isEqualTo("Teste MCP atualizado");
            assertThat(atualizada.path("nomeDisciplina").asText())
                    .isEqualTo("Engenharia de Software atualizada");
            assertThat(turmas.findById(turmaId).orElseThrow().getNome()).isEqualTo("Teste MCP atualizado");
            assertThat(turmas.findById(turmaId).orElseThrow().getNomeDisciplina())
                    .isEqualTo("Engenharia de Software atualizada");

            dados.put("nome", "Turma inválida");
            dados.put("pesoTutor", 50);
            var erro = chamarTool(cliente, token, 5, "criar_turma", Map.of("dados", dados));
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
            String token = autenticarEIniciarMcp(cliente, EMAIL_TUTOR);
            dadosDaTool(chamarTool(cliente, token, 2, "registrar_chamada", Map.of("dados", Map.of(
                    "sessaoId", sessao.id().toString(), "participacoes", List.of(Map.of(
                            "alunoId", alunoId.toString(), "presente", true, "faltaJustificada", false))))));
            var itens = List.of(
                    Map.of("criterioModeloId", modelo.criterios().get(0).id().toString(), "nivelOrdem", 3),
                    Map.of("criterioModeloId", modelo.criterios().get(1).id().toString(), "nivelOrdem", 4),
                    Map.of("criterioModeloId", modelo.criterios().get(2).id().toString(), "nivelOrdem", 5));
            var avaliacao = dadosDaTool(chamarTool(cliente, token, 3, "avaliar_aluno_rubricas", Map.of(
                    "sessaoId", sessao.id().toString(), "alunoId", alunoId.toString(), "dados", Map.of("itens", itens))));
            assertThat(new BigDecimal(avaliacao.path("notaTutorSessao").asText())).isEqualByComparingTo("7.25");
            assertThat(new BigDecimal(avaliacao.path("notaComPapel").asText())).isEqualByComparingTo("7.25");

            var consulta = dadosDaTool(chamarTool(cliente, token, 4, "obter_avaliacao_aluno", Map.of(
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

            var erro = chamarTool(cliente, token, 5, "avaliar_aluno_rubricas", Map.of(
                    "sessaoId", sessao.id().toString(), "alunoId", alunoId.toString(),
                    "dados", Map.of("itens", itens, "nivelAvaliacaoPapel", 0)));
            assertThat(erro.path("isError").asBoolean()).isTrue();
            assertThat(erro.toString()).contains("O aluno não possui papel nesta sessão");
        }
    }

    @Test
    void isolaTutoresAutenticadosNasConsultasEAlteracoesComServicosReais() throws Exception {
        UUID outroTutor = UUID.randomUUID();
        String outroEmail = outroTutor + "@example.com";
        jdbc.update("""
                insert into usuario (id, nome, ativo, email, senha_hash, tipo, criado_em)
                values (?, 'Outro tutor MCP', true, ?, ?, 'TUTOR', current_timestamp)
                """, outroTutor, outroEmail, senhas.encode(SENHA_TUTOR));
        LocalDate hoje = LocalDate.now();
        Map<String, Object> dados = new HashMap<>(Map.of(
                "nome", "Turma do primeiro tutor", "nomeDisciplina", "PBL",
                "dataInicioPeriodo", hoje.toString(), "dataFimPeriodo", hoje.plusDays(7).toString(),
                "cargaHoraria", 60, "pesoTutor", 100, "pesoAutovaliacao", 0,
                "pesoAvaliacaoPares", 0, "autoavaliacao", false, "avaliacaoPares", false));

        try (var cliente = HttpClient.newHttpClient()) {
            String tokenA = autenticarEIniciarMcp(cliente, EMAIL_TUTOR);
            String tokenB = autenticarEIniciarMcp(cliente, outroEmail);
            // Mesmo recebendo professorId de outra pessoa, o service usa o tutor do JWT.
            dados.put("professorId", outroTutor.toString());
            var turmaA = dadosDaTool(chamarTool(cliente, tokenA, 2, "criar_turma", Map.of("dados", dados)));
            UUID turmaId = UUID.fromString(turmaA.path("id").asText());
            assertThat(turmaA.path("professorId").asText()).isEqualTo(TUTOR_ID.toString());
            dados.put("nome", "Turma do segundo tutor");
            dados.put("professorId", TUTOR_ID.toString());
            var turmaB = dadosDaTool(chamarTool(cliente, tokenB, 3, "criar_turma", Map.of("dados", dados)));
            assertThat(turmaB.path("professorId").asText()).isEqualTo(outroTutor.toString());

            var listaA = dadosDaTool(chamarTool(cliente, tokenA, 4, "listar_turmas", Map.of()));
            var listaB = dadosDaTool(chamarTool(cliente, tokenB, 5, "listar_turmas", Map.of()));
            assertThat(listaA.toString()).contains(turmaId.toString()).doesNotContain(turmaB.path("id").asText());
            assertThat(listaB.toString()).contains(turmaB.path("id").asText()).doesNotContain(turmaId.toString());
            for (String ferramenta : List.of("obter_turma", "listar_alunos_turma", "obter_configuracao_avaliacao",
                    "listar_problemas", "listar_sessoes_turma", "obter_metricas_turma", "obter_historico_desempenho")) {
                assertThat(chamarTool(cliente, tokenB, 6, ferramenta, Map.of("turmaId", turmaId.toString()))
                        .path("isError").asBoolean()).as("Acesso de outro tutor em %s", ferramenta).isTrue();
            }

            Map<String, Object> atualizacao = new HashMap<>(dados);
            atualizacao.remove("nomeDisciplina");
            atualizacao.remove("professorId");
            atualizacao.put("ativa", true);
            assertThat(chamarTool(cliente, tokenB, 7, "atualizar_turma",
                    Map.of("turmaId", turmaId.toString(), "dados", atualizacao)).path("isError").asBoolean()).isTrue();
            assertThat(chamarTool(cliente, tokenB, 8, "inativar_turma", Map.of("turmaId", turmaId.toString()))
                    .path("isError").asBoolean()).isTrue();
            assertThat(turmas.findById(turmaId).orElseThrow().getNome()).isEqualTo("Turma do primeiro tutor");
            assertThat(turmas.findById(turmaId).orElseThrow().getAtiva()).isTrue();

            var problema = problemaService.cadastrarProblema(turmaId,
                    new ProblemaRequestDTO("Problema privado", hoje, hoje.plusDays(7)), TUTOR_ID);
            var sessao = sessaoService.criarSessao(new SessaoRequestDTO(problema.id(), hoje,
                    StatusSessao.EM_ANDAMENTO, false, false), TUTOR_ID);
            for (String ferramenta : List.of("obter_sessao", "obter_chamada")) {
                assertThat(chamarTool(cliente, tokenB, 9, ferramenta, Map.of("sessaoId", sessao.id().toString()))
                        .path("isError").asBoolean()).isTrue();
            }
            assertThat(dadosDaTool(chamarTool(cliente, tokenA, 10, "obter_sessao",
                    Map.of("sessaoId", sessao.id().toString()))).path("id").asText()).isEqualTo(sessao.id().toString());
            jdbc.update("update usuario set ativo = false where id = ?", outroTutor);
            assertThat(enviar(cliente, Map.of("jsonrpc", "2.0", "id", 11, "method", "tools/list"), tokenB)
                    .statusCode()).isEqualTo(401);
        }
    }

    private String autenticarEIniciarMcp(HttpClient cliente, String email) throws Exception {
        var login = HttpRequest.newBuilder(URI.create("http://localhost:" + porta + "/api/auth/login"))
                .timeout(Duration.ofSeconds(15)).header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(
                        Map.of("email", email, "senha", SENHA_TUTOR)))).build();
        var autenticacao = cliente.send(login, HttpResponse.BodyHandlers.ofString());
        assertThat(autenticacao.statusCode()).isEqualTo(200);
        String token = json.readTree(autenticacao.body()).path("token").asText();
        assertThat(token).isNotBlank();
        var inicializacao = enviar(cliente, Map.of("jsonrpc", "2.0", "id", 1, "method", "initialize",
                "params", Map.of("protocolVersion", "2025-06-18", "capabilities", Map.of(),
                        "clientInfo", Map.of("name", "teste-tutoria", "version", "1.0"))), token);
        assertThat(inicializacao.statusCode()).isEqualTo(200);
        assertThat(inicializacao.body()).contains("serverInfo", "tutoria");
        assertThat(inicializacao.headers().firstValue("Mcp-Session-Id")).isEmpty();
        assertThat(enviar(cliente, Map.of("jsonrpc", "2.0", "method", "notifications/initialized"), token)
                .statusCode()).isEqualTo(202);
        return token;
    }

    private JsonNode chamarTool(HttpClient cliente, String token, int id, String nome,
                               Map<String, Object> argumentos) throws Exception {
        var resposta = enviar(cliente, Map.of("jsonrpc", "2.0", "id", id, "method", "tools/call",
                "params", Map.of("name", nome, "arguments", argumentos)), token);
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

    private HttpResponse<String> enviar(HttpClient cliente, Object corpo, String token) throws Exception {
        var requisicao = HttpRequest.newBuilder(URI.create("http://localhost:" + porta + "/mcp"))
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/json")
                .header("Accept", "application/json, text/event-stream")
                .header("MCP-Protocol-Version", "2025-06-18")
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(corpo)));
        if (token != null) requisicao.header("Authorization", "Bearer " + token);
        return cliente.send(requisicao.build(), HttpResponse.BodyHandlers.ofString());
    }
}
