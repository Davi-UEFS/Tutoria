package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.frequencia.FrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.frequencia.ItemFrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.inscricao.AlunoTurmaDTO;
import com.Wonderwall.tutoria.dto.response.notas.ItemNotaResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.NotasResponseDTO;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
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

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.List;
import java.util.function.Function;

@Service
@RequiredArgsConstructor
public class RelatorioService {

    private final NotaService notaService;
    private final FrequenciaService frequenciaService;
    private final InscricaoService inscricaoService;

    private record DadosAlunoRelatorio(AlunoTurmaDTO aluno, NotasResponseDTO notas,
                                       FrequenciaResponseDTO frequencia) {}

    private record DadosSessaoRelatorio(ItemNotaResponseDTO nota, ItemFrequenciaResponseDTO frequencia) {
        private LocalDate data() {
            if (nota != null && nota.sessaoData() != null) return nota.sessaoData();
            return frequencia != null ? frequencia.sessaoData() : null;
        }
    }

    // Entradas públicas: Excel
    public byte[] gerarPlanilhaTurma(UUID turmaId, UUID tutorId) throws IOException {
        return gerarPlanilha(
                buscarDadosTurma(turmaId, tutorId),
                "Resumo da Turma");
    }

    public byte[] gerarPlanilhaProblema(UUID turmaId, UUID problemaId, UUID tutorId) throws IOException {
        return gerarPlanilha(
                buscarDadosProblema(turmaId, problemaId, tutorId),
                "Resumo do Problema");
    }

    public byte[] gerarPdfTurma(UUID turmaId, UUID tutorId) throws IOException {
        return gerarPdf(buscarDadosTurma(turmaId, tutorId), "Relatório Consolidado da Turma");
    }

    public byte[] gerarPdfProblema(UUID turmaId, UUID problemaId, UUID tutorId) throws IOException {
        return gerarPdf(buscarDadosProblema(turmaId, problemaId, tutorId), "Relatório do Problema");
    }

    private Map<UUID, DadosAlunoRelatorio> buscarDadosTurma(UUID turmaId, UUID tutorId) {
        return carregarDadosRelatorio(turmaId, tutorId,
                alunoId -> notaService.buscarNotasDaTurmaPorAluno(turmaId, alunoId, tutorId),
                alunoId -> frequenciaService.buscarFrequenciaDaTurma(turmaId, alunoId));
    }

    private Map<UUID, DadosAlunoRelatorio> buscarDadosProblema(UUID turmaId, UUID problemaId, UUID tutorId) {
        return carregarDadosRelatorio(turmaId, tutorId,
                alunoId -> notaService.buscarNotasDoProblemaPorAluno(problemaId, alunoId, tutorId),
                alunoId -> frequenciaService.buscarFrequenciaDoProblema(problemaId, alunoId));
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
            pagina = inscricaoService.listarAlunosDaTurma(turmaId, tutorId, pageable);
            for (AlunoTurmaDTO aluno : pagina.getContent()) {
                dados.put(
                        aluno.id(),
                        new DadosAlunoRelatorio(
                                aluno,
                                buscarNotas.apply(aluno.id()),
                                buscarFrequencia.apply(aluno.id())
                        ));
            }
            if (pagina.hasNext()) pageable = pagina.nextPageable();
        } while (pagina.hasNext());

        return dados;
    }

    // Geração compartilhada: Excel
    private byte[] gerarPlanilha(Map<UUID, DadosAlunoRelatorio> dados, String nomeAbaResumo) throws IOException {

        // Cria um workbook pra fazer a planilha e o Stream de Array que seria o xslx em byte.
        try (XSSFWorkbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {

            CellStyle cabecalho = criarEstiloCabecalho(workbook);
            CellStyle celula = criarEstiloCelula(workbook);
            CellStyle nota = criarEstiloNumerico(workbook, celula, "0.00");
            CellStyle percentual = criarEstiloNumerico(workbook, celula, "0.00\"%\"");

            // Aba de resumo geral
            Sheet resumo = workbook.createSheet(nomeAbaResumo);
            criarResumoExcel(resumo, dados, cabecalho, celula, nota, percentual);

            // Aba de historico detalhado
            Sheet historico = workbook.createSheet("Histórico Detalhado");
            criarHistoricoExcel(historico, dados, cabecalho, celula, nota);

            // Organizacao
            configurarPlanilha(resumo, 10);
            configurarPlanilha(historico, 10);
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
                                  CellStyle cabecalho, CellStyle celula, CellStyle nota, CellStyle percentual) {

        criarCabecalhoExcel(
                sheet,
                new String[]{"Matrícula", "Nome", "Sessões Realizadas", "Sessões com Avaliações",
                "Média Final", "Média Tutor", "Média Autoavaliações", "Média por Pares", "Frequência (%)",
                "Faltas Justificadas"},
                cabecalho);

        int linha = 1;
        for (DadosAlunoRelatorio d : dados.values()) {
            Row row = sheet.createRow(linha++);
            criarCelulaTexto(row, 0, d.aluno().matricula(), celula);
            criarCelulaTexto(row, 1, d.aluno().nome(), celula);
            criarCelulaInteiro(row, 2, d.notas().resumo().totalSessoes(), celula);
            criarCelulaInteiro(row, 3, d.notas().resumo().sessoesComNotaFinal(), celula);
            criarCelulaNota(row, 4, d.notas().resumo().mediaFinal(), nota, celula);
            criarCelulaNota(row, 5, d.notas().resumo().mediaTutor(), nota, celula);
            criarCelulaNota(row, 6, d.notas().resumo().mediaAuto(), nota, celula);
            criarCelulaNota(row, 7, d.notas().resumo().mediaPares(), nota, celula);
            criarCelulaPercentual(row, 8, d.frequencia().resumo().percentualFrequencia(), percentual);
            criarCelulaInteiro(row, 9, d.frequencia().resumo().faltasJustificadas(), celula);
            row.setHeightInPoints(24);
        }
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
                                     CellStyle cabecalho, CellStyle celula, CellStyle nota) {
        criarCabecalhoExcel(sheet, new String[]{"Aluno", "Matrícula", "Data da Sessão", "Problema", "Nota Final",
                "Nota Tutor", "Autoavaliação", "Avaliação por Pares", "Presença", "Falta Justificada"}, cabecalho);

        int linha = 1;
        for (DadosAlunoRelatorio d : dados.values()) {
            for (DadosSessaoRelatorio s : obterSessoesOrdenadas(d)) {
                ItemNotaResponseDTO n = s.nota();
                ItemFrequenciaResponseDTO f = s.frequencia();
                Row row = sheet.createRow(linha++);
                criarCelulaTexto(row, 0, d.aluno().nome(), celula);
                criarCelulaTexto(row, 1, d.aluno().matricula(), celula);
                criarCelulaTexto(row, 2, s.data() == null ? "—" : s.data().toString(), celula);
                criarCelulaTexto(row, 3, f == null ? "—" : f.problemaNome(), celula);
                criarCelulaNota(row, 4, n == null ? null : n.notaFinal(), nota, celula);
                criarCelulaNota(row, 5, n == null ? null : n.notaTutor(), nota, celula);
                criarCelulaNota(row, 6, n == null ? null : n.notaAuto(), nota, celula);
                criarCelulaNota(row, 7, n == null ? null : n.notaPares(), nota, celula);
                criarCelulaTexto(row, 8, f == null ? "—" : f.presente() ? "Sim" : "Não", celula);
                criarCelulaTexto(row, 9, f == null ? "—" : f.faltaJustificada() ? "Sim" : "Não", celula);
                row.setHeightInPoints(24);
            }
        }
    }

    private List<DadosSessaoRelatorio> obterSessoesOrdenadas(DadosAlunoRelatorio dados) {

        // Obtem as sessoes ordenadas. Associa cada ID ao seu DTO de historico.
        Map<UUID, DadosSessaoRelatorio> sessoes = new LinkedHashMap<>();
        for (ItemFrequenciaResponseDTO f : dados.frequencia().historico()) {
            sessoes.putIfAbsent(f.sessaoId(), new DadosSessaoRelatorio(null, f));
        }
        for (ItemNotaResponseDTO n : dados.notas().historico()) {
            sessoes.merge(n.sessaoId(), new DadosSessaoRelatorio(n, null),
                    (existente, nova) -> new DadosSessaoRelatorio(nova.nota(), existente.frequencia()));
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

    private CellStyle criarEstiloNumerico(Workbook workbook, CellStyle base, String formato) {
        CellStyle estilo = workbook.createCellStyle();
        estilo.cloneStyleFrom(base);
        estilo.setDataFormat(workbook.createDataFormat().getFormat(formato));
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
    private byte[] gerarPdf(Map<UUID, DadosAlunoRelatorio> dados, String titulo) throws IOException {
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
                documento.add(criarTabelaResumoPdf(dados));

                documento.newPage();
                Paragraph historicoTitulo = new Paragraph("Histórico Detalhado", fonteTitulo);
                historicoTitulo.setAlignment(Element.ALIGN_CENTER);
                historicoTitulo.setSpacingAfter(12);
                documento.add(historicoTitulo);
                documento.add(criarTabelaHistoricoPdf(dados));
                documento.close();
                return output.toByteArray();
            } catch (DocumentException e) {
                if (documento.isOpen()) documento.close();
                throw new IOException("Erro ao gerar o relatório PDF.", e);
            }
        }
    }

    private PdfPTable criarTabelaResumoPdf(Map<UUID, DadosAlunoRelatorio> dados) throws DocumentException {
        PdfPTable tabela = new PdfPTable(new float[]{1.4f, 2.0f, 1.2f, 1.4f, 1.1f, 1.1f, 1.3f, 1.2f, 1.2f, 1.3f});
        tabela.setWidthPercentage(100);
        tabela.setHeaderRows(1);
        adicionarCabecalhosPdf(tabela, "Matrícula", "Nome", "Sessões", "Sessões com Notas", "Média Final",
                "Média Tutor", "Média Auto", "Média Pares", "Frequência", "Faltas Justificadas");

        for (DadosAlunoRelatorio d : dados.values()) {
            adicionarCelulaPdf(tabela, d.aluno().matricula(), false);
            adicionarCelulaPdf(tabela, d.aluno().nome(), false);
            adicionarCelulaPdf(tabela, String.valueOf(d.notas().resumo().totalSessoes()), false);
            adicionarCelulaPdf(tabela, String.valueOf(d.notas().resumo().sessoesComNotaFinal()), false);
            adicionarCelulaPdf(tabela, formatarNota(d.notas().resumo().mediaFinal()), false);
            adicionarCelulaPdf(tabela, formatarNota(d.notas().resumo().mediaTutor()), false);
            adicionarCelulaPdf(tabela, formatarNota(d.notas().resumo().mediaAuto()), false);
            adicionarCelulaPdf(tabela, formatarNota(d.notas().resumo().mediaPares()), false);
            adicionarCelulaPdf(tabela, formatarNumero(d.frequencia().resumo().percentualFrequencia()) + "%", false);
            adicionarCelulaPdf(tabela, String.valueOf(d.frequencia().resumo().faltasJustificadas()), false);
        }
        return tabela;
    }

    private PdfPTable criarTabelaHistoricoPdf(Map<UUID, DadosAlunoRelatorio> dados) throws DocumentException {
        PdfPTable tabela = new PdfPTable(new float[]{2.0f, 1.3f, 1.2f, 2.0f, 1.0f, 1.0f, 1.1f, 1.2f, 1.0f, 1.3f});
        tabela.setWidthPercentage(100);
        tabela.setHeaderRows(1);
        adicionarCabecalhosPdf(tabela, "Aluno", "Matrícula", "Data", "Problema", "Nota Final", "Nota Tutor",
                "Autoavaliação", "Avaliação por Pares", "Presença", "Falta Justificada");
        DateTimeFormatter formatoData = DateTimeFormatter.ofPattern("dd/MM/yyyy");

        for (DadosAlunoRelatorio d : dados.values()) {
            for (DadosSessaoRelatorio s : obterSessoesOrdenadas(d)) {
                ItemNotaResponseDTO n = s.nota();
                ItemFrequenciaResponseDTO f = s.frequencia();
                adicionarCelulaPdf(tabela, d.aluno().nome(), false);
                adicionarCelulaPdf(tabela, d.aluno().matricula(), false);
                adicionarCelulaPdf(tabela, s.data() == null ? "—" : s.data().format(formatoData), false);
                adicionarCelulaPdf(tabela, f == null ? "—" : f.problemaNome(), false);
                adicionarCelulaPdf(tabela, formatarNota(n == null ? null : n.notaFinal()), false);
                adicionarCelulaPdf(tabela, formatarNota(n == null ? null : n.notaTutor()), false);
                adicionarCelulaPdf(tabela, formatarNota(n == null ? null : n.notaAuto()), false);
                adicionarCelulaPdf(tabela, formatarNota(n == null ? null : n.notaPares()), false);
                adicionarCelulaPdf(tabela, f == null ? "—" : f.presente() ? "Sim" : "Não", false);
                adicionarCelulaPdf(tabela, f == null ? "—" : f.faltaJustificada() ? "Sim" : "Não", false);
            }
        }
        return tabela;
    }

    private void adicionarCabecalhosPdf(PdfPTable tabela, String... cabecalhos) {
        for (String cabecalho : cabecalhos) adicionarCelulaPdf(tabela, cabecalho, true);
    }

    private void adicionarCelulaPdf(PdfPTable tabela, String texto, boolean cabecalho) {
        Color azul = new Color(31, 78, 121);
        Font fonte = cabecalho ? new Font(Font.HELVETICA, 7, Font.BOLD, Color.WHITE)
                : new Font(Font.HELVETICA, 7, Font.NORMAL, Color.BLACK);
        PdfPCell celula = new PdfPCell(new Phrase(texto == null ? "—" : texto, fonte));
        celula.setHorizontalAlignment(Element.ALIGN_CENTER);
        celula.setVerticalAlignment(Element.ALIGN_MIDDLE);
        celula.setPadding(5);
        celula.setBackgroundColor(cabecalho ? azul : Color.WHITE);
        celula.setBorderColor(new Color(220, 220, 220));
        tabela.addCell(celula);
    }

    private String formatarNota(BigDecimal valor) {
        return valor == null ? "—" : formatarNumero(valor.doubleValue());
    }

    private String formatarNumero(double valor) {
        return String.format(Locale.forLanguageTag("pt-BR"), "%.2f", valor);
    }
}