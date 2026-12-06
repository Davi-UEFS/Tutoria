package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.relatorio.RelatorioOptions;
import com.Wonderwall.tutoria.dto.response.frequencia.FrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.frequencia.ItemFrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.frequencia.ResumoFrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.inscricao.AlunoTurmaDTO;
import com.Wonderwall.tutoria.dto.response.notas.ItemNotaResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.NotasResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.ResumoNotasResponseDTO;
import com.Wonderwall.tutoria.entity.Sessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.SessaoRepository;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFColor;
import org.apache.poi.ss.util.CellRangeAddress;
import org.openpdf.text.*;
import org.openpdf.text.Font;
import org.openpdf.text.pdf.PdfPCell;
import org.openpdf.text.pdf.PdfPTable;
import org.openpdf.text.pdf.PdfWriter;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.List;
import java.util.function.Function;

@Service
@RequiredArgsConstructor
public class RelatorioService {

    private static final String LEGENDA_SAIDA = "Esse registro é de um aluno que já saiu da turma.";

    private static final String LEGENDA_AJUSTE_PAPEL =
            "* Nota do tutor ajustada pelo papel. Na média, indica sessões com ajuste.";

    private static final Color COR_NOTA_DESCONSIDERADA = new Color(255, 247, 214);
    private static final String LEGENDA_NOTA_DESCONSIDERADA =
            "Nota foi desconsiderada pelo tutor. Nas médias, indica a presença de uma ou mais notas "
                    + "desconsideradas no cálculo.";

    private final NotaService notaService;
    private final FrequenciaService frequenciaService;
    private final InscricaoService inscricaoService;
    private final SessaoRepository sessaoRepository;

    private record DadosAlunoRelatorio(AlunoTurmaDTO aluno, NotasResponseDTO notas,
                                       FrequenciaResponseDTO frequencia) {}

    private record DadosSessaoRelatorio(ItemNotaResponseDTO nota, ItemFrequenciaResponseDTO frequencia) {
        private LocalDate data() {
            if (nota != null && nota.sessaoData() != null) return nota.sessaoData();
            return frequencia != null ? frequencia.sessaoData() : null;
        }

        private String problemaNome() {
            if (nota != null && nota.problemaNome() != null) return nota.problemaNome();
            return frequencia != null ? frequencia.problemaNome() : "—";
        }
    }

    // Entradas públicas: Excel
    public byte[] gerarPlanilhaTurma(UUID turmaId, UUID tutorId,
                                     RelatorioOptions options ) throws IOException {
        return gerarPlanilha(
                buscarDadosTurma(turmaId, tutorId, options),
                "Resumo da Turma",
                options);
    }

    public byte[] gerarPlanilhaProblema(UUID turmaId, UUID problemaId, UUID tutorId,
                                        RelatorioOptions options) throws IOException {
        return gerarPlanilha(
                buscarDadosProblema(turmaId, problemaId, tutorId, options),
                "Resumo do Problema",
                options);
    }

    @Transactional(readOnly = true)
    public byte[] gerarPlanilhaSessao(UUID turmaId, UUID sessaoId, UUID tutorId,
                                      RelatorioOptions options) throws IOException {
        return gerarPlanilha(
                buscarDadosSessao(turmaId, sessaoId, tutorId, options),
                "Resumo da Sessão",
                options);
    }

    public byte[] gerarPdfTurma(UUID turmaId, UUID tutorId,
                                RelatorioOptions options) throws IOException {
        return gerarPdf(
                buscarDadosTurma(turmaId, tutorId, options),
                "Relatório Consolidado da Turma",
                        options);
    }

    public byte[] gerarPdfProblema(UUID turmaId, UUID problemaId, UUID tutorId,
                                   RelatorioOptions options) throws IOException {
        return gerarPdf(
                buscarDadosProblema(turmaId, problemaId, tutorId, options),
                "Relatório do Problema",
                options);
    }

    @Transactional(readOnly = true)
    public byte[] gerarPdfSessao(UUID turmaId, UUID sessaoId, UUID tutorId,
                                 RelatorioOptions options) throws IOException {
        return gerarPdf(
                buscarDadosSessao(turmaId, sessaoId, tutorId, options),
                "Relatório da Sessão",
                options);
    }

    private Map<UUID, DadosAlunoRelatorio> buscarDadosSessao(
            UUID turmaId, UUID sessaoId, UUID tutorId, RelatorioOptions options) {
        Sessao sessao = buscarSessaoConcluida(turmaId, sessaoId, tutorId);
        Map<UUID, DadosAlunoRelatorio> dadosDoProblema =
                buscarDadosProblema(turmaId, sessao.getProblema().getId(), tutorId, options);
        Map<UUID, DadosAlunoRelatorio> dadosDaSessao = new LinkedHashMap<>();

        for (var entrada : dadosDoProblema.entrySet()) {
            DadosAlunoRelatorio dadosAluno = entrada.getValue();
            ItemNotaResponseDTO nota = dadosAluno.notas().historico().stream()
                    .filter(item -> sessaoId.equals(item.sessaoId()))
                    .findFirst()
                    .orElse(null);
            ItemFrequenciaResponseDTO frequencia = dadosAluno.frequencia() == null
                    ? null
                    : dadosAluno.frequencia().historico().stream()
                            .filter(item -> sessaoId.equals(item.sessaoId()))
                            .findFirst()
                            .orElse(null);

            if (nota == null && frequencia == null) {
                continue;
            }

            dadosDaSessao.put(entrada.getKey(), new DadosAlunoRelatorio(
                    dadosAluno.aluno(),
                    resumirNotaDaSessao(nota),
                    resumirFrequenciaDaSessao(frequencia)));
        }

        return dadosDaSessao;
    }

    private Sessao buscarSessaoConcluida(UUID turmaId, UUID sessaoId, UUID tutorId) {
        inscricaoService.listarAlunosDaTurma(
                turmaId, tutorId, PageRequest.of(0, 1), true);

        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada."));

        if (!turmaId.equals(sessao.getProblema().getTurma().getId())) {
            throw new ResourceNotFoundException("Sessão não encontrada nesta turma.");
        }
        if (sessao.getStatus() != StatusSessao.CONCLUIDA) {
            throw new RegraDeNegocioException("O relatório só pode ser gerado para sessões concluídas.");
        }
        if (sessao.getHorarioChamadaRealizada() == null) {
            throw new RegraDeNegocioException("Esta sessão não possui chamada registrada.");
        }

        return sessao;
    }

    private NotasResponseDTO resumirNotaDaSessao(ItemNotaResponseDTO nota) {
        BigDecimal notaTutor = nota == null ? null : nota.notaTutor();
        BigDecimal notaTutorComPapel = nota == null ? null : nota.notaTutorComPapel();
        boolean ajustePapel = notaTutor != null && notaTutorComPapel != null
                && notaTutor.compareTo(notaTutorComPapel) != 0;
        ResumoNotasResponseDTO resumo = new ResumoNotasResponseDTO(
                1,
                nota != null && nota.notaFinal() != null ? 1 : 0,
                nota == null ? null : nota.notaFinal(),
                notaTutor,
                nota == null ? null : nota.notaAuto(),
                nota == null ? null : nota.notaPares(),
                notaTutorComPapel,
                ajustePapel);
        return new NotasResponseDTO(resumo, nota == null ? List.of() : List.of(nota));
    }

    private FrequenciaResponseDTO resumirFrequenciaDaSessao(ItemFrequenciaResponseDTO frequencia) {
        if (frequencia == null) {
            return null;
        }

        int presenca = frequencia.presente() ? 1 : 0;
        int falta = frequencia.presente() ? 0 : 1;
        int faltaJustificada = !frequencia.presente() && frequencia.faltaJustificada() ? 1 : 0;
        return new FrequenciaResponseDTO(
                new ResumoFrequenciaResponseDTO(
                        1, presenca, falta, faltaJustificada, presenca == 1 ? 100.0 : 0.0),
                List.of(frequencia));
    }

    private Map<UUID, DadosAlunoRelatorio> buscarDadosTurma(UUID turmaId, UUID tutorId, RelatorioOptions options) {
        return carregarDadosRelatorio(turmaId, tutorId,
                alunoId -> notaService.buscarNotasDaTurmaPorAluno(turmaId, alunoId, tutorId),

                // Pula a busca por frequencia se o usuario nao pediu
                options.incluirPresenca() ?
                alunoId -> frequenciaService.buscarFrequenciaDaTurma(turmaId, alunoId, tutorId)
                : alunoId -> null
        );
    }

    private Map<UUID, DadosAlunoRelatorio> buscarDadosProblema(UUID turmaId, UUID problemaId, UUID tutorId, RelatorioOptions options) {
        return carregarDadosRelatorio(turmaId, tutorId,
                alunoId -> notaService.buscarNotasDoProblemaPorAluno(problemaId, alunoId, tutorId),

                // Pula a busca por frequencia se o usuario nao pediu
                options.incluirPresenca() ?
                alunoId -> frequenciaService.buscarFrequenciaDoProblema(problemaId, alunoId, tutorId)
                : alunoId -> null
        );
    }

    private Map<UUID, DadosAlunoRelatorio> carregarDadosRelatorio(
            UUID turmaId, UUID tutorId,
            Function<UUID, NotasResponseDTO> buscarNotas,
            Function<UUID, FrequenciaResponseDTO> buscarFrequencia) {

        Map<UUID, DadosAlunoRelatorio> dados = new LinkedHashMap<>();
        Pageable pageable = PageRequest.of(0, 10, Sort.by(Sort.Direction.ASC, "aluno.nome"));
        Page<AlunoTurmaDTO> pagina;


        // Passa por todas as paginas retornada pelo InscricaoService.
        // Passo um pageable de 10, entao sao retornados 10 alunos por pagina.
        do {
            pagina = inscricaoService.listarAlunosDaTurma(turmaId, tutorId, pageable, true);
            for (AlunoTurmaDTO aluno : pagina.getContent()) {
                NotasResponseDTO notas = buscarNotas.apply(aluno.id());
                if (!aluno.inscricaoAtiva() && notas.historico().isEmpty()) continue;
                dados.put(
                        aluno.id(),
                        new DadosAlunoRelatorio(
                                aluno,
                                notas,
                                buscarFrequencia.apply(aluno.id())
                        ));
            }
            if (pagina.hasNext()) pageable = pagina.nextPageable();
        } while (pagina.hasNext());

        return dados;
    }

    // Geração compartilhada: Excel
    private byte[] gerarPlanilha(Map<UUID, DadosAlunoRelatorio> dados, String nomeAbaResumo, RelatorioOptions options) throws IOException {

        // Cria um workbook pra fazer a planilha e o Stream de Array que seria o xslx em byte.
        try (XSSFWorkbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {

            CellStyle cabecalho = criarEstiloCabecalho(workbook);
            CellStyle celula = criarEstiloCelula(workbook);
            CellStyle nota = criarEstiloNumerico(workbook, celula, "0.00");
            CellStyle notaAjustada = criarEstiloNumerico(workbook, celula, "0.00\\*");
            CellStyle notaDesconsiderada = criarEstiloNotaDesconsiderada(workbook, nota);
            CellStyle percentual = criarEstiloNumerico(workbook, celula, "0.00\"%\"");

            // Aba de resumo geral
            Sheet resumo = workbook.createSheet(nomeAbaResumo);
            criarResumoExcel(resumo, dados, cabecalho, celula, nota, notaAjustada, notaDesconsiderada, percentual, options);

            // Aba de historico detalhado
            Sheet historico = workbook.createSheet("Histórico Detalhado");
            criarHistoricoExcel(historico, dados, cabecalho, celula, nota, notaAjustada, notaDesconsiderada, options);

            // Organizacao
            configurarPlanilha(resumo, criarTitulosResumo(options).size());
            configurarPlanilha(historico, criarTitulosHistorico(options).size());
            workbook.write(output);
            // O array que vai pro Controller
            return output.toByteArray();
        }
    }

    /** Cria a aba de Resumo da planilha. Não retorna nada, apenas cria a planilha na sheet por referência.
     * <p></p>
     * Os campos do cabeçalho e colunas são hardcoded.
     * @param sheet A planilha que vai receber os dados
     * @param dados Dados dos alunos
     * @param cabecalho Estilo da cabecalho
     * @param celula Estilo da celula
     * @param nota Estilo da nota
     * @param percentual Estilo do percentual
     *
     */
    private void criarResumoExcel(Sheet sheet, Map<UUID, DadosAlunoRelatorio> dados,
                                  CellStyle cabecalho, CellStyle celula, CellStyle nota, CellStyle notaAjustada,
                                  CellStyle notaDesconsiderada, CellStyle percentual, RelatorioOptions options) {

        List<String> titulos = criarTitulosResumo(options);

        criarCabecalhoExcel(
                sheet,
                titulos.toArray(new String[0]),
                cabecalho
        );

        CellStyle matriculaSaiu = criarEstiloMatriculaSaiu(sheet.getWorkbook(), celula);
        int linha = 1;
        for (DadosAlunoRelatorio d : dados.values()) {
            Row row = sheet.createRow(linha++);
            int coluna = 0;

            criarCelulaTexto(row, coluna++, d.aluno().matricula(),
                    d.aluno().inscricaoAtiva() ? celula : matriculaSaiu);
            criarCelulaTexto(row, coluna++, d.aluno().nome(), celula);
            criarCelulaInteiro(row, coluna++, d.notas().resumo().totalSessoes(), celula);
            criarCelulaInteiro(row, coluna++, d.notas().resumo().sessoesComNotaFinal(), celula);
            if (options.incluirPresenca()) {
                FrequenciaResponseDTO frequencia = d.frequencia();

                if (frequencia == null || frequencia.resumo() == null) {
                    criarCelulaTexto(row, coluna++, "—", celula);
                    criarCelulaTexto(row, coluna++, "—", celula);
                } else {
                    criarCelulaPercentual(row, coluna++, frequencia.resumo().percentualFrequencia(), percentual);
                    criarCelulaInteiro(row, coluna++, frequencia.resumo().faltasJustificadas(), celula);
                }
            }

            if (options.incluirDetalhes()) {
                criarCelulaNotaComIndicador(row, coluna++, d.notas().resumo().mediaTutorComPapel(),
                        d.notas().resumo().possuiAjustePapel(),
                        "Média calculada com notas do tutor ajustadas pelo papel em uma ou mais sessões.",
                        nota, notaAjustada, celula);
                criarCelulaNota(row, coluna++, d.notas().resumo().mediaAuto(),
                        possuiAutoDesconsiderada(d) ? notaDesconsiderada : nota, celula);
                criarCelulaNota(row, coluna++, d.notas().resumo().mediaPares(),
                        possuiParesDesconsiderados(d) ? notaDesconsiderada : nota, celula);
            }
            criarCelulaNota(row, coluna, d.notas().resumo().mediaFinal(), nota, celula);

            row.setHeightInPoints(24);
        }
        adicionarLegendaExcel(sheet, titulos.size(), dados.values().stream().anyMatch(d -> !d.aluno().inscricaoAtiva()),
                options.incluirDetalhes() && dados.values().stream().anyMatch(this::possuiNotasDesconsideradas));
    }

    /** Cria a aba de Histórico Detalhado da planilha. Não retorna nada, apenas cria a planilha na sheet por referência.
     * <p></p>
     * Os campos do cabeçalho e colunas são hardcoded.
     * @param sheet A planilha que vai receber os dados
     * @param dados Dados dos alunos
     * @param cabecalho Estilo da cabecalho
     * @param celula Estilo da celula
     * @param nota Estilo da nota
     *
     */
    private void criarHistoricoExcel(Sheet sheet, Map<UUID, DadosAlunoRelatorio> dados,
                                     CellStyle cabecalho, CellStyle celula, CellStyle nota, CellStyle notaAjustada,
                                     CellStyle notaDesconsiderada, RelatorioOptions options) {

        List<String> titulos = criarTitulosHistorico(options);

        criarCabecalhoExcel(
                sheet,
                titulos.toArray(new String[0]),
                cabecalho
        );

        CellStyle matriculaSaiu = criarEstiloMatriculaSaiu(sheet.getWorkbook(), celula);
        int linha = 1;
        for (DadosAlunoRelatorio d : dados.values()) {
            for (DadosSessaoRelatorio s : obterSessoesOrdenadas(d)) {
                ItemNotaResponseDTO n = s.nota();
                ItemFrequenciaResponseDTO f = s.frequencia();

                Row row = sheet.createRow(linha++);
                int coluna = 0;
                criarCelulaTexto(row, coluna++, d.aluno().nome(), celula);
                criarCelulaTexto(row, coluna++, d.aluno().matricula(),
                    d.aluno().inscricaoAtiva() ? celula : matriculaSaiu);
                criarCelulaTexto(row, coluna++, s.data() == null ? "—" : s.data().toString(), celula);
                criarCelulaTexto(row, coluna++, s.problemaNome(), celula);
                if(options.incluirPresenca()) {
                    criarCelulaTexto(row, coluna++, f == null ? "—" : f.presente() ? "Sim" : "Não", celula);
                    criarCelulaTexto(row, coluna++, f == null ? "—" : f.faltaJustificada() ? "Sim" : "Não", celula);
                }
                if (options.incluirDetalhes()) {
                    criarCelulaNotaComIndicador(row, coluna++, n == null ? null : n.notaTutorComPapel(),
                            notaTutorFoiAjustada(n),
                            n == null ? "" : "Nota do tutor: " + formatarNota(n.notaTutor())
                                    + ". Nota ajustada pelo papel: " + formatarNota(n.notaTutorComPapel()) + ".",
                            nota, notaAjustada, celula);
                    criarCelulaNota(row, coluna++, n == null ? null : n.notaAuto(),
                            notaAutoFoiDesconsiderada(n) ? notaDesconsiderada : nota, celula);
                    criarCelulaNota(row, coluna++, n == null ? null : n.notaPares(),
                            notaParesFoiDesconsiderada(n) ? notaDesconsiderada : nota, celula);
                }
                criarCelulaNota(row, coluna, n == null ? null : n.notaFinal(), nota, celula);
                row.setHeightInPoints(24);
            }
        }
        adicionarLegendaExcel(sheet, titulos.size(), dados.values().stream().anyMatch(d -> !d.aluno().inscricaoAtiva()),
                options.incluirDetalhes() && dados.values().stream().anyMatch(this::possuiNotasDesconsideradas));
    }

    private List<DadosSessaoRelatorio> obterSessoesOrdenadas(DadosAlunoRelatorio dados) {

        // Obtem as sessoes ordenadas. Associa cada ID ao seu DTO de historico.
        Map<UUID, DadosSessaoRelatorio> sessoes = new LinkedHashMap<>();

        if (dados.frequencia() != null && dados.frequencia().historico() != null) {
            for (ItemFrequenciaResponseDTO f : dados.frequencia().historico()) {
                sessoes.putIfAbsent(f.sessaoId(), new DadosSessaoRelatorio(null, f));
            }
        }
        if (dados.notas() != null && dados.notas().historico() != null) {

            for (ItemNotaResponseDTO n : dados.notas().historico()) {
                sessoes.merge(n.sessaoId(), new DadosSessaoRelatorio(n, null),
                        (existente, nova) -> new DadosSessaoRelatorio(nova.nota(), existente.frequencia()));
            }
        }
        return sessoes.values().stream()
                .sorted(Comparator.comparing(DadosSessaoRelatorio::data,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
    }

    private void criarCabecalhoExcel(Sheet sheet, String[] titulos, CellStyle estilo) {
        Row row = sheet.createRow(0);
        for (int i = 0; i < titulos.length; i++) {
            Cell cell = row.createCell(i);
            cell.setCellValue(titulos[i]);
            cell.setCellStyle(estilo);
        }
        row.setHeightInPoints(32);
    }

    private CellStyle criarEstiloCabecalho(Workbook workbook) {
        CellStyle estilo = workbook.createCellStyle();
        org.apache.poi.ss.usermodel.Font fonte = workbook.createFont();
        fonte.setBold(true);
        fonte.setColor(IndexedColors.WHITE.getIndex());
        estilo.setFont(fonte);
        estilo.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex());
        estilo.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        estilo.setAlignment(HorizontalAlignment.CENTER);
        estilo.setVerticalAlignment(VerticalAlignment.CENTER);
        estilo.setWrapText(true);
        estilo.setBorderBottom(BorderStyle.THIN);
        estilo.setBottomBorderColor(IndexedColors.GREY_50_PERCENT.getIndex());
        return estilo;
    }

    private CellStyle criarEstiloCelula(Workbook workbook) {
        CellStyle estilo = workbook.createCellStyle();
        estilo.setAlignment(HorizontalAlignment.CENTER);
        estilo.setVerticalAlignment(VerticalAlignment.CENTER);
        estilo.setBorderBottom(BorderStyle.THIN);
        estilo.setBottomBorderColor(IndexedColors.GREY_25_PERCENT.getIndex());
        return estilo;
    }

    private CellStyle criarEstiloMatriculaSaiu(Workbook workbook, CellStyle base) {
        CellStyle estilo = workbook.createCellStyle();
        estilo.cloneStyleFrom(base);
        org.apache.poi.ss.usermodel.Font fonte = workbook.createFont();
        fonte.setColor(IndexedColors.DARK_RED.getIndex());
        estilo.setFont(fonte);
        estilo.setFillForegroundColor(IndexedColors.ROSE.getIndex());
        estilo.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        return estilo;
    }

    private CellStyle criarEstiloNumerico(Workbook workbook, CellStyle base, String formato) {
        CellStyle estilo = workbook.createCellStyle();
        estilo.cloneStyleFrom(base);
        estilo.setDataFormat(workbook.createDataFormat().getFormat(formato));
        return estilo;
    }

    private CellStyle criarEstiloNotaDesconsiderada(Workbook workbook, CellStyle base) {
        XSSFCellStyle estilo = (XSSFCellStyle) workbook.createCellStyle();
        estilo.cloneStyleFrom(base);
        estilo.setFillForegroundColor(new XSSFColor(COR_NOTA_DESCONSIDERADA, null));
        estilo.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        return estilo;
    }

    private void criarCelulaTexto(Row row, int coluna, String valor, CellStyle estilo) {
        Cell cell = row.createCell(coluna);
        cell.setCellValue(valor == null ? "—" : valor);
        cell.setCellStyle(estilo);
    }

    private void criarCelulaInteiro(Row row, int coluna, int valor, CellStyle estilo) {
        Cell cell = row.createCell(coluna);
        cell.setCellValue(valor);
        cell.setCellStyle(estilo);
    }

    private void criarCelulaPercentual(Row row, int coluna, double valor, CellStyle estilo) {
        Cell cell = row.createCell(coluna);
        cell.setCellValue(valor);
        cell.setCellStyle(estilo);
    }

    private void criarCelulaNota(Row row, int coluna, BigDecimal valor, CellStyle estiloNota, CellStyle estiloCelula) {
        Cell cell = row.createCell(coluna);
        if (valor == null) {
            cell.setCellValue("—");
            cell.setCellStyle(estiloCelula);
        } else {
            cell.setCellValue(valor.doubleValue());
            cell.setCellStyle(estiloNota);
        }
    }

    private void criarCelulaNotaComIndicador(Row row, int coluna, BigDecimal valor, boolean ajustada,
                                            String explicacao, CellStyle nota, CellStyle notaAjustada,
                                            CellStyle celula) {
        criarCelulaNota(row, coluna, valor, ajustada ? notaAjustada : nota, celula);
        if (!ajustada || valor == null) return;

        Sheet sheet = row.getSheet();
        CreationHelper helper = sheet.getWorkbook().getCreationHelper();
        ClientAnchor ancora = helper.createClientAnchor();
        ancora.setCol1(coluna);
        ancora.setCol2(coluna + 3);
        ancora.setRow1(row.getRowNum());
        ancora.setRow2(row.getRowNum() + 3);
        Comment comentario = sheet.createDrawingPatriarch().createCellComment(ancora);
        comentario.setAuthor("Tutoria");
        comentario.setString(helper.createRichTextString(explicacao));
        row.getCell(coluna).setCellComment(comentario);
    }

    private void adicionarLegendaExcel(Sheet sheet, int colunas, boolean possuiSaida, boolean possuiNotaDesconsiderada) {
        int linha = sheet.getLastRowNum() + 2;
        if (!sheet.getCellComments().isEmpty()) {
            Row row = sheet.createRow(linha);
            row.createCell(0).setCellValue(LEGENDA_AJUSTE_PAPEL);
            sheet.addMergedRegion(new CellRangeAddress(linha, linha, 0, colunas - 1));
            linha++;
        }
        Workbook workbook = sheet.getWorkbook();
        CellStyle base = criarEstiloCelula(workbook);
        if (possuiSaida) {
            adicionarLegendaColoridaExcel(sheet, linha++, colunas, "Matrícula em vermelho: " + LEGENDA_SAIDA,
                    criarEstiloMatriculaSaiu(workbook, base));
        }
        if (possuiNotaDesconsiderada) {
            adicionarLegendaColoridaExcel(sheet, linha, colunas, LEGENDA_NOTA_DESCONSIDERADA,
                    criarEstiloNotaDesconsiderada(workbook, base));
        }
    }

    private void adicionarLegendaColoridaExcel(Sheet sheet, int linha, int colunas, String texto, CellStyle cor) {
        Row row = sheet.createRow(linha);
        row.createCell(0).setCellStyle(cor);
        Cell descricao = row.createCell(1);
        descricao.setCellValue(texto);
        CellStyle estilo = sheet.getWorkbook().createCellStyle();
        estilo.setWrapText(true);
        estilo.setVerticalAlignment(VerticalAlignment.CENTER);
        org.apache.poi.ss.usermodel.Font fonte = sheet.getWorkbook().createFont();
        fonte.setFontHeightInPoints((short) 10);
        fonte.setColor(IndexedColors.GREY_80_PERCENT.getIndex());
        estilo.setFont(fonte);
        descricao.setCellStyle(estilo);
        sheet.addMergedRegion(new CellRangeAddress(linha, linha, 1, colunas - 1));
        row.setHeightInPoints(36);
    }

    private void configurarPlanilha(Sheet sheet, int colunas) {
        for (int i = 0; i < colunas; i++) {
            sheet.autoSizeColumn(i);
            sheet.setColumnWidth(i, Math.min(sheet.getColumnWidth(i) + 512, 50 * 256));
        }
        sheet.setDefaultRowHeightInPoints(23);
        sheet.setMargin(Sheet.LeftMargin, 0.5);
        sheet.setMargin(Sheet.RightMargin, 0.5);
        sheet.setMargin(Sheet.TopMargin, 0.75);
        sheet.setMargin(Sheet.BottomMargin, 0.75);
        sheet.setHorizontallyCenter(true);
        sheet.setFitToPage(true);
        sheet.setPrintGridlines(false);
        sheet.createFreezePane(0, 1);
        PrintSetup setup = sheet.getPrintSetup();
        setup.setLandscape(true);
        setup.setFitWidth((short) 1);
        setup.setFitHeight((short) 0);
    }

    // Geração compartilhada: PDF
    private byte[] gerarPdf(
            Map<UUID, DadosAlunoRelatorio> dados, String titulo, RelatorioOptions options
    ) throws IOException {
        try (ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            Document documento = new Document(PageSize.A4.rotate(), 24, 24, 30, 30);
            try {
                PdfWriter.getInstance(documento, output);
                documento.open();

                Font fonteTitulo = new Font(Font.HELVETICA, 16, Font.BOLD, new Color(31, 78, 121));
                Font fonteNormal = new Font(Font.HELVETICA, 9, Font.NORMAL, Color.DARK_GRAY);
                Paragraph tituloPdf = new Paragraph(titulo, fonteTitulo);
                tituloPdf.setAlignment(Element.ALIGN_CENTER);
                tituloPdf.setSpacingAfter(8);
                documento.add(tituloPdf);

                Paragraph data = new Paragraph("Gerado em " + LocalDate.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")), fonteNormal);
                data.setAlignment(Element.ALIGN_CENTER);
                data.setSpacingAfter(18);
                documento.add(data);
                documento.add(criarTabelaResumoPdf(dados, options));
                adicionarLegendaSaidaPdf(documento, fonteNormal, dados);
                adicionarLegendaNotasDesconsideradasPdf(documento, fonteNormal, dados, options);
                if (options.incluirDetalhes() && dados.values().stream()
                        .anyMatch(d -> d.notas().resumo().possuiAjustePapel())) {
                    adicionarLegendaPdf(documento, fonteNormal);
                }

                documento.newPage();
                Paragraph historicoTitulo = new Paragraph("Histórico Detalhado", fonteTitulo);
                historicoTitulo.setAlignment(Element.ALIGN_CENTER);
                historicoTitulo.setSpacingAfter(12);
                documento.add(historicoTitulo);
                documento.add(criarTabelaHistoricoPdf(dados, options));
                adicionarLegendaSaidaPdf(documento, fonteNormal, dados);
                adicionarLegendaNotasDesconsideradasPdf(documento, fonteNormal, dados, options);
                if (options.incluirDetalhes() && dados.values().stream()
                        .flatMap(d -> d.notas().historico().stream()).anyMatch(this::notaTutorFoiAjustada)) {
                    adicionarLegendaPdf(documento, fonteNormal);
                }
                documento.close();
                return output.toByteArray();
            } catch (DocumentException e) {
                if (documento.isOpen()) documento.close();
                throw new IOException("Erro ao gerar o relatório PDF.", e);
            }
        }
    }

    private PdfPTable criarTabelaResumoPdf(
            Map<UUID, DadosAlunoRelatorio> dados,
            RelatorioOptions options
    ) throws DocumentException {

        List<String> titulos = criarTitulosResumo(options);

        PdfPTable tabela = new PdfPTable(titulos.size());
        tabela.setWidthPercentage(100);
        tabela.setHeaderRows(1);


        adicionarCabecalhosPdf(tabela, titulos.toArray(new String[0]));

        for (DadosAlunoRelatorio d : dados.values()) {
            adicionarMatriculaPdf(tabela, d.aluno());
            adicionarCelulaPdf(tabela, d.aluno().nome(), false);
            adicionarCelulaPdf(tabela, String.valueOf(d.notas().resumo().totalSessoes()), false);
            adicionarCelulaPdf(tabela, String.valueOf(d.notas().resumo().sessoesComNotaFinal()), false);
            if (options.incluirPresenca()) {
                FrequenciaResponseDTO frequencia = d.frequencia();

                if (frequencia == null || frequencia.resumo() == null) {
                    adicionarCelulaPdf(tabela, "—", false);
                    adicionarCelulaPdf(tabela, "—", false);
                } else {
                    adicionarCelulaPdf(tabela, formatarNumero(
                            frequencia.resumo().percentualFrequencia()
                            ) + "%",
                            false
                    );

                    adicionarCelulaPdf(tabela,
                            String.valueOf(
                                    frequencia.resumo().faltasJustificadas()),
                            false
                    );
                }
            }

            if (options.incluirDetalhes()) {
                adicionarCelulaPdf(tabela, formatarNotaComIndicador(d.notas().resumo().mediaTutorComPapel(),
                        d.notas().resumo().possuiAjustePapel()), false);
                adicionarCelulaNotaPdf(tabela, d.notas().resumo().mediaAuto(), possuiAutoDesconsiderada(d));
                adicionarCelulaNotaPdf(tabela, d.notas().resumo().mediaPares(), possuiParesDesconsiderados(d));
            }
            adicionarCelulaPdf(tabela, formatarNota(d.notas().resumo().mediaFinal()), false);

        }
        return tabela;
    }

    private PdfPTable criarTabelaHistoricoPdf(
            Map<UUID, DadosAlunoRelatorio> dados,
            RelatorioOptions options
    ) throws DocumentException {

        List<String> titulos = criarTitulosHistorico(options);

        PdfPTable tabela = new PdfPTable(titulos.size());
        tabela.setWidthPercentage(100);
        tabela.setHeaderRows(1);


        adicionarCabecalhosPdf(tabela, titulos.toArray(new String[0]));
        DateTimeFormatter formatoData = DateTimeFormatter.ofPattern("dd/MM/yyyy");

        for (DadosAlunoRelatorio d : dados.values()) {
            for (DadosSessaoRelatorio s : obterSessoesOrdenadas(d)) {
                ItemNotaResponseDTO n = s.nota();
                ItemFrequenciaResponseDTO f = s.frequencia();
                adicionarCelulaPdf(tabela, d.aluno().nome(), false);
                adicionarMatriculaPdf(tabela, d.aluno());
                adicionarCelulaPdf(tabela, s.data() == null ? "—" : s.data().format(formatoData), false);
                adicionarCelulaPdf(tabela, s.problemaNome(), false);
                if(options.incluirPresenca()) {
                    adicionarCelulaPdf(tabela, f == null ? "—" : f.presente() ? "Sim" : "Não", false);
                    adicionarCelulaPdf(tabela, f == null ? "—" : f.faltaJustificada() ? "Sim" : "Não", false);
                }
                if (options.incluirDetalhes()) {
                    adicionarCelulaPdf(tabela, formatarNotaComIndicador(n == null ? null : n.notaTutorComPapel(),
                            notaTutorFoiAjustada(n)), false);
                    adicionarCelulaNotaPdf(tabela, n == null ? null : n.notaAuto(), notaAutoFoiDesconsiderada(n));
                    adicionarCelulaNotaPdf(tabela, n == null ? null : n.notaPares(), notaParesFoiDesconsiderada(n));
                }
                adicionarCelulaPdf(tabela, formatarNota(n == null ? null : n.notaFinal()), false);
            }
        }
        return tabela;
    }

    private void adicionarCabecalhosPdf(PdfPTable tabela, String... cabecalhos) {
        for (String cabecalho : cabecalhos) adicionarCelulaPdf(tabela, cabecalho, true);
    }

    private void adicionarCelulaPdf(PdfPTable tabela, String texto, boolean cabecalho) {
        adicionarCelulaPdf(tabela, texto, cabecalho, Color.WHITE);
    }

    private void adicionarCelulaNotaPdf(PdfPTable tabela, BigDecimal valor, boolean desconsiderada) {
        adicionarCelulaPdf(tabela, formatarNota(valor), false,
                desconsiderada && valor != null ? COR_NOTA_DESCONSIDERADA : Color.WHITE);
    }

    private void adicionarCelulaPdf(PdfPTable tabela, String texto, boolean cabecalho, Color fundo) {
        Color azul = new Color(31, 78, 121);
        Font fonte = cabecalho ? new Font(Font.HELVETICA, 7, Font.BOLD, Color.WHITE)
                : new Font(Font.HELVETICA, 7, Font.NORMAL, Color.BLACK);
        PdfPCell celula = new PdfPCell(new Phrase(texto == null ? "—" : texto, fonte));
        celula.setHorizontalAlignment(Element.ALIGN_CENTER);
        celula.setVerticalAlignment(Element.ALIGN_MIDDLE);
        celula.setPadding(5);
        celula.setBackgroundColor(cabecalho ? azul : fundo);
        celula.setBorderColor(new Color(220, 220, 220));
        tabela.addCell(celula);
    }

    private void adicionarMatriculaPdf(PdfPTable tabela, AlunoTurmaDTO aluno) {
        if (aluno.inscricaoAtiva()) {
            adicionarCelulaPdf(tabela, aluno.matricula(), false);
            return;
        }
        Font fonte = new Font(Font.HELVETICA, 7, Font.NORMAL, new Color(153, 0, 0));
        PdfPCell celula = new PdfPCell(new Phrase(aluno.matricula() == null ? "—" : aluno.matricula(), fonte));
        celula.setHorizontalAlignment(Element.ALIGN_CENTER);
        celula.setVerticalAlignment(Element.ALIGN_MIDDLE);
        celula.setPadding(5);
        celula.setBackgroundColor(new Color(253, 236, 236));
        celula.setBorderColor(new Color(220, 220, 220));
        tabela.addCell(celula);
    }

    private void adicionarLegendaSaidaPdf(Document documento, Font fonte,
                                           Map<UUID, DadosAlunoRelatorio> dados) throws DocumentException {
        if (dados.values().stream().noneMatch(d -> !d.aluno().inscricaoAtiva())) return;
        adicionarLegendaColoridaPdf(documento, fonte, "Matrícula em vermelho: " + LEGENDA_SAIDA,
                new Color(253, 236, 236));
    }

    private void adicionarLegendaNotasDesconsideradasPdf(Document documento, Font fonte,
            Map<UUID, DadosAlunoRelatorio> dados, RelatorioOptions options) throws DocumentException {
        if (options.incluirDetalhes() && dados.values().stream().anyMatch(this::possuiNotasDesconsideradas)) {
            adicionarLegendaColoridaPdf(documento, fonte, LEGENDA_NOTA_DESCONSIDERADA, COR_NOTA_DESCONSIDERADA);
        }
    }

    private void adicionarLegendaColoridaPdf(Document documento, Font fonte, String texto, Color cor)
            throws DocumentException {
        PdfPTable legenda = new PdfPTable(new float[]{14, 780});
        legenda.setWidthPercentage(100);
        legenda.setSpacingBefore(8);
        legenda.setKeepTogether(true);
        PdfPCell amostra = new PdfPCell();
        amostra.setBackgroundColor(cor);
        amostra.setBorderColor(new Color(220, 220, 220));
        amostra.setMinimumHeight(14);
        legenda.addCell(amostra);
        PdfPCell descricao = new PdfPCell(new Phrase(texto, fonte));
        descricao.setBorder(Rectangle.NO_BORDER);
        descricao.setPaddingLeft(8);
        descricao.setVerticalAlignment(Element.ALIGN_MIDDLE);
        legenda.addCell(descricao);
        documento.add(legenda);
    }

    private void adicionarLegendaPdf(Document documento, Font fonte) throws DocumentException {
        Paragraph legenda = new Paragraph(LEGENDA_AJUSTE_PAPEL, fonte);
        legenda.setSpacingBefore(8);
        documento.add(legenda);
    }

    private boolean notaTutorFoiAjustada(ItemNotaResponseDTO nota) {
        return nota != null && nota.notaTutor() != null && nota.notaTutorComPapel() != null
                && nota.notaTutor().setScale(2, RoundingMode.HALF_UP)
                .compareTo(nota.notaTutorComPapel().setScale(2, RoundingMode.HALF_UP)) != 0;
    }

    private boolean notaAutoFoiDesconsiderada(ItemNotaResponseDTO nota) {
        return nota != null && nota.excluirAutoavaliacao() && nota.notaAuto() != null;
    }

    private boolean notaParesFoiDesconsiderada(ItemNotaResponseDTO nota) {
        return nota != null && nota.excluirAvaliacaoPares() && nota.notaPares() != null;
    }

    private boolean possuiAutoDesconsiderada(DadosAlunoRelatorio dados) {
        return dados.notas().historico().stream().anyMatch(this::notaAutoFoiDesconsiderada);
    }

    private boolean possuiParesDesconsiderados(DadosAlunoRelatorio dados) {
        return dados.notas().historico().stream().anyMatch(this::notaParesFoiDesconsiderada);
    }

    private boolean possuiNotasDesconsideradas(DadosAlunoRelatorio dados) {
        return possuiAutoDesconsiderada(dados) || possuiParesDesconsiderados(dados);
    }

    private String formatarNotaComIndicador(BigDecimal valor, boolean ajustada) {
        return formatarNota(valor) + (ajustada && valor != null ? "*" : "");
    }

    private String formatarNota(BigDecimal valor) {
        return valor == null ? "—" : formatarNumero(valor.doubleValue());
    }

    private String formatarNumero(double valor) {
        return String.format(Locale.forLanguageTag("pt-BR"), "%.2f", valor);
    }

    private List<String> criarTitulosResumo(RelatorioOptions options) {
        List<String> titulos = new ArrayList<>();

        titulos.add("Matrícula");
        titulos.add("Nome");
        titulos.add("Sessões Realizadas");
        titulos.add("Sessões com Avaliações");

        if (options.incluirPresenca()) {
            titulos.add("Frequência (%)");
            titulos.add("Faltas Justificadas");
        }

        if (options.incluirDetalhes()) {
            titulos.add("Média Tutor");
            titulos.add("Média Autoavaliações");
            titulos.add("Média por Pares");
        }

        titulos.add("Média Final");

        return titulos;
    }

    private List<String> criarTitulosHistorico(RelatorioOptions options) {
        List<String> titulos = new ArrayList<>();

        titulos.add("Aluno");
        titulos.add("Matrícula");
        titulos.add("Data da Sessão");
        titulos.add("Problema");

        if (options.incluirPresenca()) {
            titulos.add("Presença");
            titulos.add("Falta Justificada");
        }

        if (options.incluirDetalhes()) {
            titulos.add("Nota Tutor");
            titulos.add("Autoavaliação");
            titulos.add("Avaliação por Pares");
        }

        titulos.add("Nota Final");

        return titulos;
    }


}
