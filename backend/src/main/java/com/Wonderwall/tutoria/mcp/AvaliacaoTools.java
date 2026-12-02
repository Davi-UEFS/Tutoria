package com.Wonderwall.tutoria.mcp;

import com.Wonderwall.tutoria.dto.request.avaliacao.AvaliarAlunoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacao.DecisaoNotasRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacao.NotaDiretaRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.RetificacaoAutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AutoavaliacoesSessaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AvaliacaoParResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.AvaliacaoAlunoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.DecisaoNotasResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.NotasProblemaResponseDTO;
import com.Wonderwall.tutoria.service.AvaliacaoSessaoService;
import com.Wonderwall.tutoria.service.NotaService;
import com.Wonderwall.tutoria.service.AvaliacaoParService;
import com.Wonderwall.tutoria.service.mcp.AcessoMcpService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
@RequiredArgsConstructor
public class AvaliacaoTools {
    private final AvaliacaoSessaoService avaliacaoService;
    private final NotaService notaService;
    private final AvaliacaoParService avaliacaoParService;
    private final AcessoMcpService acesso;

    @McpTool(name = "obter_avaliacao_aluno", description = "Consulta a avaliação e as notas calculadas de um aluno na sessão, incluindo rubricas de papel. A chamada deve ter sido registrada.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public AvaliacaoAlunoResponseDTO obterAvaliacao(
            @McpToolParam(description = "UUID da sessão", required = true) UUID sessaoId,
            @McpToolParam(description = "UUID do aluno", required = true) UUID alunoId) {
        return avaliacaoService.obterAvaliacaoAluno(acesso.idObrigatorio(sessaoId), acesso.idObrigatorio(alunoId), acesso.tutorId());
    }

    @McpTool(name = "avaliar_aluno_rubricas", description = "Salva a avaliação por rubricas. Consulte obter_configuracao_avaliacao e envie exatamente todos os criterioModeloId da turma e os respectivos nivelOrdem. Para aluno sem papel, omita nivelAvaliacaoPapel. Para aluno com papel, informe o nível escolhido quando houver avaliação do papel. O aluno deve estar presente e a sessão em andamento ou concluída. O backend calcula as notas.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, idempotentHint = true, openWorldHint = false))
    public AvaliacaoAlunoResponseDTO avaliarPorRubricas(
            @McpToolParam(description = "UUID da sessão", required = true) UUID sessaoId,
            @McpToolParam(description = "UUID do aluno", required = true) UUID alunoId,
            @McpToolParam(description = "Critérios, níveis e avaliação opcional do papel", required = true) AvaliarAlunoRequestDTO dados) {
        return avaliacaoService.avaliarAluno(acesso.idObrigatorio(sessaoId), acesso.idObrigatorio(alunoId),
                acesso.tutorId(), acesso.validar(dados));
    }

    @McpTool(name = "avaliar_aluno_nota_direta", description = "Salva nota de 0 a 10, com até duas casas decimais, apenas em sessão com modeloAvaliacao DIRETA. O backend recalcula a nota final.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, idempotentHint = true, openWorldHint = false))
    public AvaliacaoAlunoResponseDTO avaliarDiretamente(
            @McpToolParam(description = "UUID da sessão", required = true) UUID sessaoId,
            @McpToolParam(description = "UUID do aluno", required = true) UUID alunoId,
            @McpToolParam(description = "Nota entre 0 e 10", required = true) NotaDiretaRequestDTO dados) {
        return avaliacaoService.avaliarDiretamente(acesso.idObrigatorio(sessaoId), acesso.idObrigatorio(alunoId),
                acesso.tutorId(), acesso.validar(dados).nota());
    }

    @McpTool(name = "obter_decisao_notas", description = "Consulta se autoavaliação e avaliação por pares estão excluídas da nota do aluno nesta sessão.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public DecisaoNotasResponseDTO obterDecisao(
            @McpToolParam(description = "UUID da sessão", required = true) UUID sessaoId,
            @McpToolParam(description = "UUID do aluno", required = true) UUID alunoId) {
        return avaliacaoService.obterDecisaoNotas(acesso.idObrigatorio(sessaoId), acesso.idObrigatorio(alunoId), acesso.tutorId());
    }

    @McpTool(name = "atualizar_decisao_notas", description = "Define a exclusão da autoavaliação e da avaliação por pares da nota do aluno. O backend recalcula a nota final.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, idempotentHint = true, openWorldHint = false))
    public DecisaoNotasResponseDTO atualizarDecisao(
            @McpToolParam(description = "UUID da sessão", required = true) UUID sessaoId,
            @McpToolParam(description = "UUID do aluno", required = true) UUID alunoId,
            @McpToolParam(description = "Flags excluirAutoavaliacao e excluirAvaliacaoPares", required = true) DecisaoNotasRequestDTO dados) {
        return avaliacaoService.atualizarDecisaoNotas(acesso.idObrigatorio(sessaoId), acesso.idObrigatorio(alunoId),
                acesso.tutorId(), acesso.validar(dados));
    }

    @McpTool(name = "obter_notas_problema", description = "Consulta as notas consolidadas de um aluno em um problema da turma do tutor.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public NotasProblemaResponseDTO obterNotasProblema(
            @McpToolParam(description = "UUID do problema", required = true) UUID problemaId,
            @McpToolParam(description = "UUID do aluno", required = true) UUID alunoId) {
        return notaService.buscarNotasConsolidadasDoProblema(acesso.idObrigatorio(problemaId),
                acesso.idObrigatorio(alunoId), acesso.tutorId());
    }

    @McpTool(name = "listar_autoavaliacoes_sessao", description = "Consulta as autoavaliações dos alunos e seus IDs para eventual retificação pelo tutor.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public AutoavaliacoesSessaoResponseDTO listarAutoavaliacoes(
            @McpToolParam(description = "UUID da sessão", required = true) UUID sessaoId) {
        return avaliacaoParService.consultarAutoavaliacoesDaSessao(acesso.idObrigatorio(sessaoId), acesso.tutorId());
    }

    @McpTool(name = "retificar_autoavaliacao", description = "Retifica uma autoavaliação de sessão concluída com nota entre 0 e 10 e justificativa obrigatória de até 2000 caracteres. Consulte listar_autoavaliacoes_sessao para o avaliacaoId; o backend recalcula as notas.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, openWorldHint = false))
    public AvaliacaoParResponseDTO retificarAutoavaliacao(
            @McpToolParam(description = "UUID da avaliação", required = true) UUID avaliacaoId,
            @McpToolParam(description = "Nova nota e justificativa", required = true) RetificacaoAutoavaliacaoRequestDTO dados) {
        return avaliacaoParService.retificarAutoavaliacao(acesso.idObrigatorio(avaliacaoId),
                acesso.tutorId(), acesso.validar(dados));
    }
}
