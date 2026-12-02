package com.Wonderwall.tutoria.mcp;

import com.Wonderwall.tutoria.dto.request.turma.CriarTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.AtualizarTurmaDTO;
import com.Wonderwall.tutoria.dto.response.ModeloCadastroResponseDTO;
import com.Wonderwall.tutoria.dto.response.inscricao.AlunoTurmaDTO;
import com.Wonderwall.tutoria.dto.response.mcp.PaginaMcpDTO;
import com.Wonderwall.tutoria.dto.response.turma.CriterioTurmaConfiguradoResponseDTO;
import com.Wonderwall.tutoria.dto.response.turma.TurmaResponseDTO;
import com.Wonderwall.tutoria.service.InscricaoService;
import com.Wonderwall.tutoria.service.ModeloService;
import com.Wonderwall.tutoria.service.TurmaService;
import com.Wonderwall.tutoria.service.mcp.AcessoMcpService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class TurmaTools {
    private final TurmaService turmaService;
    private final InscricaoService inscricaoService;
    private final ModeloService modeloService;
    private final AcessoMcpService acesso;

    @McpTool(name = "listar_turmas", description = "Lista as turmas do tutor autenticado. Use os IDs retornados nas demais ferramentas. Paginação começa em 0; tamanho padrão 20, máximo 100.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public PaginaMcpDTO<TurmaResponseDTO> listarTurmas(
            @McpToolParam(required = false, description = "Incluir turmas inativas; padrão false") Boolean incluirInativas,
            @McpToolParam(required = false, description = "Número da página a partir de 0") Integer pagina,
            @McpToolParam(required = false, description = "Quantidade por página entre 1 e 100") Integer tamanho) {
        return PaginaMcpDTO.de(turmaService.listarMinhasTurmas(acesso.tutorId(),
                Boolean.TRUE.equals(incluirInativas), acesso.pagina(pagina, tamanho)));
    }

    @McpTool(name = "obter_turma", description = "Consulta os detalhes, pesos de avaliação e configurações de uma turma do tutor.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public TurmaResponseDTO obterTurma(@McpToolParam(description = "UUID da turma", required = true) UUID turmaId) {
        return turmaService.buscarPorId(acesso.idObrigatorio(turmaId), acesso.tutorId());
    }

    @McpTool(name = "criar_turma", description = "Cria uma turma para o tutor autenticado. Os pesos devem somar 100%. Para usar rubricas, consulte listar_modelos e informe modeloEstruturalId e criteriosConfigurados. professorId é ignorado para o tutor.",
            annotations = @McpTool.McpAnnotations(destructiveHint = false, openWorldHint = false))
    public TurmaResponseDTO criarTurma(@McpToolParam(description = "Dados de criação da turma", required = true) CriarTurmaDTO dados) {
        return turmaService.criar(acesso.validar(dados), acesso.tutorId());
    }

    @McpTool(name = "listar_alunos_turma", description = "Lista os alunos da turma e seus IDs. Por padrão inclui apenas inscrições ativas.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public PaginaMcpDTO<AlunoTurmaDTO> listarAlunos(
            @McpToolParam(description = "UUID da turma", required = true) UUID turmaId,
            @McpToolParam(required = false, description = "Incluir alunos que saíram; padrão false") Boolean incluirHistorico,
            @McpToolParam(required = false, description = "Número da página a partir de 0") Integer pagina,
            @McpToolParam(required = false, description = "Quantidade por página entre 1 e 100") Integer tamanho) {
        return PaginaMcpDTO.de(inscricaoService.listarAlunosDaTurma(acesso.idObrigatorio(turmaId),
                acesso.tutorId(), acesso.pagina(pagina, tamanho), Boolean.TRUE.equals(incluirHistorico)));
    }

    @McpTool(name = "listar_modelos", description = "Lista modelos de avaliação e seus critérios e níveis de rubrica, para configurar novas turmas.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public PaginaMcpDTO<ModeloCadastroResponseDTO> listarModelos(
            @McpToolParam(required = false, description = "Termo opcional para buscar modelos") String termo,
            @McpToolParam(required = false, description = "Número da página a partir de 0") Integer pagina,
            @McpToolParam(required = false, description = "Quantidade por página entre 1 e 100") Integer tamanho) {
        acesso.tutorId();
        return PaginaMcpDTO.de(modeloService.listarModelos(termo, acesso.pagina(pagina, tamanho)));
    }

    @McpTool(name = "obter_configuracao_avaliacao", description = "Consulta os critérios, pesos e níveis de rubricas configurados na turma. Use criterioModeloId e nivelOrdem para avaliar alunos; os cálculos ficam no backend.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public List<CriterioTurmaConfiguradoResponseDTO> obterConfiguracao(
            @McpToolParam(description = "UUID da turma", required = true) UUID turmaId) {
        return turmaService.buscarConfiguracaoAvaliacao(acesso.idObrigatorio(turmaId), acesso.tutorId());
    }

    @McpTool(name = "atualizar_turma", description = "Atualiza dados, pesos, rubricas, modalidade padrão e estado ativo da turma. Consulte obter_turma e obter_configuracao_avaliacao para preservar os valores atuais. Pesos devem somar 100%. Turmas bloqueadas restringem alterações na avaliação.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, openWorldHint = false))
    public TurmaResponseDTO atualizarTurma(
            @McpToolParam(description = "UUID da turma", required = true) UUID turmaId,
            @McpToolParam(description = "Dados completos da turma", required = true) AtualizarTurmaDTO dados) {
        return turmaService.atualizar(acesso.idObrigatorio(turmaId), acesso.validar(dados), acesso.tutorId());
    }

    @McpTool(name = "aplicar_modelo_turma", description = "Substitui o modelo estrutural e a configuração de critérios da turma. Consulte listar_modelos. A turma não pode estar bloqueada.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, openWorldHint = false))
    public String aplicarModelo(
            @McpToolParam(description = "UUID da turma", required = true) UUID turmaId,
            @McpToolParam(description = "UUID do modelo estrutural", required = true) UUID modeloId) {
        turmaService.aplicarModeloEstruturalEmTurma(acesso.idObrigatorio(turmaId), acesso.idObrigatorio(modeloId), acesso.tutorId());
        return "Modelo aplicado à turma.";
    }

    @McpTool(name = "inativar_turma", description = "Inativa uma turma do tutor, preservando seu histórico.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, openWorldHint = false))
    public String inativarTurma(@McpToolParam(description = "UUID da turma", required = true) UUID turmaId) {
        turmaService.inativar(acesso.idObrigatorio(turmaId), acesso.tutorId());
        return "Turma inativada.";
    }

    @McpTool(name = "remover_aluno_turma", description = "Remove a inscrição ativa do aluno na turma, preservando participações e notas anteriores.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, openWorldHint = false))
    public String removerAluno(
            @McpToolParam(description = "UUID da turma", required = true) UUID turmaId,
            @McpToolParam(description = "UUID do aluno", required = true) UUID alunoId) {
        inscricaoService.expulsarAluno(acesso.idObrigatorio(alunoId), acesso.idObrigatorio(turmaId), acesso.tutorId());
        return "Aluno removido da turma.";
    }
}
