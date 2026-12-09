package com.Wonderwall.tutoria.mcp;

import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.response.ProblemaResponseDTO;
import com.Wonderwall.tutoria.dto.response.chamada.ChamadaResponseDTO;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.service.*;
import com.Wonderwall.tutoria.service.mcp.AcessoMcpService;
import com.Wonderwall.tutoria.service.mcp.ChamadaMcpService;
import com.Wonderwall.tutoria.service.mcp.InstrucoesMcpService;
import io.modelcontextprotocol.server.McpServerFeatures.SyncToolSpecification;
import io.modelcontextprotocol.spec.McpSchema.CallToolRequest;
import io.modelcontextprotocol.spec.McpSchema.TextContent;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.ai.mcp.annotation.provider.tool.SyncMcpToolProvider;
import org.springframework.core.io.ClassPathResource;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.time.LocalDate;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class McpToolsTest {
    private final ChamadaService chamadaService = mock(ChamadaService.class);
    private final ProblemaService problemaService = mock(ProblemaService.class);
    private final AcessoMcpService acesso = mock(AcessoMcpService.class);
    private final UUID tutorId = UUID.randomUUID();
    private Map<String, SyncToolSpecification> ferramentas;

    @BeforeEach
    void registrarFerramentas() throws Exception {
        var objetos = List.<Object>of(
                new TurmaTools(mock(TurmaService.class), mock(InscricaoService.class), mock(ModeloService.class), acesso),
                new ProblemaTools(problemaService, acesso),
                new SessaoTools(mock(SessaoService.class), acesso),
                new ChamadaTools(chamadaService, mock(ChamadaMcpService.class), mock(PapelService.class), acesso),
                new AvaliacaoTools(mock(AvaliacaoSessaoService.class), mock(NotaService.class), mock(AvaliacaoParService.class), acesso),
                new TagTools(mock(TagService.class), acesso),
                new FeedbackTools(mock(FeedbackIndividualService.class), mock(FeedbackColetivoService.class), acesso),
                new ConsultaTurmaTools(mock(HistoricoDesempenhoService.class), mock(MetricasTurmaService.class), mock(NotaService.class), acesso),
                new RegrasTools(new InstrucoesMcpService(new ClassPathResource("mcp/instrucoes.md")), acesso));
        ferramentas = new SyncMcpToolProvider(objetos).getToolSpecifications().stream()
                .collect(Collectors.toMap(spec -> spec.tool().name(), spec -> spec));
    }

    @Test
    void descobreFerramentasComSchemasEHintsDeLeituraEEscrita() {
        assertEquals(46, ferramentas.size());
        ferramentas.values().forEach(ferramenta -> assertFalse(
                ((Map<?, ?>) ferramenta.tool().inputSchema().get("properties")).containsKey("tutorId")));
        var consulta = ferramentas.get("obter_chamada").tool();
        assertTrue(consulta.annotations().readOnlyHint());
        assertEquals(List.of("sessaoId"), consulta.inputSchema().get("required"));
        assertFalse(((Map<?, ?>) consulta.inputSchema().get("properties")).containsKey("tutorId"));
        var escrita = ferramentas.get("registrar_chamada").tool();
        assertTrue(escrita.annotations().destructiveHint());
        assertEquals(List.of("dados"), escrita.inputSchema().get("required"));
        assertNotNull(((Map<?, ?>) escrita.inputSchema().get("properties")).get("dados"));
        assertTrue(((List<?>) ferramentas.get("listar_turmas").tool().inputSchema()
                .getOrDefault("required", List.of())).isEmpty());
    }

    @Test
    void descobreConsultaDeRegrasSomenteLeituraComArgumentosOpcionais() {
        var consulta = ferramentas.get("consultar_regras_tutoria").tool();
        assertTrue(consulta.annotations().readOnlyHint());
        assertTrue(consulta.annotations().idempotentHint());
        assertTrue(((List<?>) consulta.inputSchema().getOrDefault("required", List.of())).isEmpty());
        var indice = ferramentas.get("consultar_regras_tutoria").callHandler().apply(null,
                new CallToolRequest("consultar_regras_tutoria", Map.of()));
        assertFalse(Boolean.TRUE.equals(indice.isError()));
        assertTrue(((TextContent) indice.content().getFirst()).text().contains("sessoes"));
        verify(acesso).tutorId();
    }

    @Test
    void consultaDeRegrasInformaPaginaInvalidaSemDevolverManualInteiro() {
        var resultado = ferramentas.get("consultar_regras_tutoria").callHandler().apply(null,
                new CallToolRequest("consultar_regras_tutoria", Map.of("assunto", "sessoes", "pagina", -1)));
        assertTrue(Boolean.TRUE.equals(resultado.isError()));
        assertTrue(((TextContent) resultado.content().getFirst()).text().contains("Página inválida"));
    }

    @Test
    void schemaDeTurmaPermiteOmitirCamposOpcionais() {
        var criacao = (Map<?, ?>) ((Map<?, ?>) ferramentas.get("criar_turma").tool()
                .inputSchema().get("properties")).get("dados");
        var obrigatoriosCriacao = (List<?>) criacao.get("required");
        assertTrue(obrigatoriosCriacao.containsAll(List.of("nome", "nomeDisciplina", "pesoTutor")));
        for (String campo : List.of("professorId", "modeloEstruturalId", "criteriosConfigurados", "bonusPapelMaximo")) {
            assertFalse(obrigatoriosCriacao.contains(campo), campo);
        }

        var edicao = (Map<?, ?>) ((Map<?, ?>) ferramentas.get("atualizar_turma").tool()
                .inputSchema().get("properties")).get("dados");
        var obrigatoriosEdicao = (List<?>) edicao.get("required");
        assertTrue(obrigatoriosEdicao.contains("nomeDisciplina"));
        for (String campo : List.of("modeloId", "criteriosConfigurados", "bonusPapelMaximo")) {
            assertFalse(obrigatoriosEdicao.contains(campo), campo);
        }
    }

    @Test
    void schemaDeAvaliacaoPermiteAlunoSemPapel() {
        var dados = dadosDoSchema("avaliar_aluno_rubricas");
        var obrigatorios = (List<?>) dados.get("required");
        assertTrue(obrigatorios.contains("itens"));
        assertFalse(obrigatorios.contains("nivelAvaliacaoPapel"));
        var itens = (Map<?, ?>) ((Map<?, ?>) dados.get("properties")).get("itens");
        assertEquals(List.of("criterioModeloId", "nivelOrdem"),
                ((Map<?, ?>) itens.get("items")).get("required"));
    }

    @Test
    void schemasDeChamadaESessaoPreservamCamposOpcionais() {
        var participacoes = (Map<?, ?>) ((Map<?, ?>) dadosDoSchema("registrar_chamada")
                .get("properties")).get("participacoes");
        var itens = (Map<?, ?>) participacoes.get("items");
        var obrigatorios = (List<?>) itens.get("required");
        assertTrue(obrigatorios.containsAll(List.of("alunoId", "presente", "faltaJustificada")));
        assertFalse(obrigatorios.contains("papelId"));
        assertFalse(obrigatorios.contains("observacaoIndividual"));
        assertFalse(((List<?>) dadosDoSchema("criar_sessao").get("required")).contains("modeloAvaliacao"));
        var atualizacao = (List<?>) dadosDoSchema("atualizar_sessao").get("required");
        assertFalse(atualizacao.contains("observacaoGeral"));
        assertFalse(atualizacao.contains("modeloAvaliacao"));

        var criterios = (Map<?, ?>) ((Map<?, ?>) dadosDoSchema("criar_turma")
                .get("properties")).get("criteriosConfigurados");
        var camposCriterio = (List<?>) ((Map<?, ?>) criterios.get("items")).get("required");
        assertFalse(camposCriterio.contains("rubricas"));
        assertFalse(camposCriterio.contains("ehBonus"));
    }

    private Map<?, ?> dadosDoSchema(String ferramenta) {
        return (Map<?, ?>) ((Map<?, ?>) ferramentas.get(ferramenta).tool()
                .inputSchema().get("properties")).get("dados");
    }

    @Test
    void chamadaMcpConverteUuidEDevolveDtoSemEntidade() {
        UUID sessaoId = UUID.randomUUID();
        when(acesso.idObrigatorio(sessaoId)).thenReturn(sessaoId);
        when(acesso.tutorId()).thenReturn(tutorId);
        when(chamadaService.obterChamada(sessaoId, tutorId)).thenReturn(
                new ChamadaResponseDTO(sessaoId, UUID.randomUUID(), "Turma MCP", null, null, List.of()));

        var resultado = ferramentas.get("obter_chamada").callHandler().apply(null,
                new CallToolRequest("obter_chamada", Map.of("sessaoId", sessaoId.toString())));

        assertFalse(Boolean.TRUE.equals(resultado.isError()));
        assertTrue(((TextContent) resultado.content().getFirst()).text().contains("Turma MCP"));
        verify(chamadaService).obterChamada(sessaoId, tutorId);
    }

    @Test
    void comunicaErroDeDominioComoErroDaTool() {
        when(acesso.tutorId()).thenThrow(new RegraDeNegocioException("Tutor fixo inválido"));
        var resultado = ferramentas.get("listar_papeis").callHandler().apply(null,
                new CallToolRequest("listar_papeis", Map.of()));
        assertTrue(resultado.isError());
        assertTrue(((TextContent) resultado.content().getFirst()).text().contains("Tutor fixo inválido"));
    }

    @Test
    void converteObjetoAninhadoComDatasAntesDeCadastrarProblema() {
        UUID turmaId = UUID.randomUUID();
        var dados = new ProblemaRequestDTO("Problema MCP", LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 15));
        when(acesso.idObrigatorio(turmaId)).thenReturn(turmaId);
        when(acesso.tutorId()).thenReturn(tutorId);
        when(acesso.validar(any())).thenAnswer(invocacao -> invocacao.getArgument(0));
        when(problemaService.cadastrarProblema(turmaId, dados, tutorId)).thenReturn(
                new ProblemaResponseDTO(UUID.randomUUID(), dados.titulo(), dados.dataInicio(), dados.dataFim(), true));

        var resultado = ferramentas.get("criar_problema").callHandler().apply(null,
                new CallToolRequest("criar_problema", Map.of("turmaId", turmaId.toString(), "dados",
                        Map.of("titulo", dados.titulo(), "dataInicio", "2026-12-01", "dataFim", "2026-12-15"))));

        assertFalse(Boolean.TRUE.equals(resultado.isError()));
        verify(problemaService).cadastrarProblema(turmaId, dados, tutorId);
    }
}
