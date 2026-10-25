package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.frequencia.FrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.frequencia.ItemFrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.inscricao.AlunoTurmaDTO;
import com.Wonderwall.tutoria.dto.response.notas.ItemNotaResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.NotasResponseDTO;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;

@Service
@RequiredArgsConstructor
public class RelatorioService {

    private final NotaService notaService;
    private final FrequenciaService frequenciaService;
    private final InscricaoService inscricaoService;

    private record DadosAlunoRelatorio(
            AlunoTurmaDTO aluno,
            NotasResponseDTO notas,
            FrequenciaResponseDTO frequencia
    ) {}

    private record DadosSessaoRelatorio(
            ItemNotaResponseDTO nota,
            ItemFrequenciaResponseDTO frequencia
    ) {
        private LocalDate data() {
            if (nota != null && nota.sessaoData() != null) {
                return nota.sessaoData();
            }

            return frequencia != null ? frequencia.sessaoData() : null;
        }
    }

    public byte[] gerarPlanilhaTurma(UUID turmaId, UUID tutorId)
            throws IOException {
        Map<UUID, DadosAlunoRelatorio> dados =
                buscarDadosAlunos(turmaId, tutorId);

        return gerarPlanilha(dados, "Resumo da Turma");
    }

    public byte[] gerarPlanilhaProblema(
            UUID turmaId,
            UUID problemaId,
            UUID tutorId
    ) throws IOException {
        Map<UUID, DadosAlunoRelatorio> dados =
                buscarDadosProblema(turmaId, problemaId, tutorId);

        return gerarPlanilha(dados, "Resumo do Problema");
    }

    private Map<UUID, DadosAlunoRelatorio> buscarDadosAlunos(
            UUID turmaId,
            UUID tutorId
    ) {
        return carregarDadosRelatorio(
                turmaId,
                tutorId,
                alunoId -> notaService.buscarNotasDaTurmaPorAluno(
                        turmaId,
                        alunoId,
                        tutorId
                ),
                alunoId -> frequenciaService.buscarFrequenciaDaTurma(
                        turmaId,
                        alunoId
                )
        );
    }

    private Map<UUID, DadosAlunoRelatorio> buscarDadosProblema(
            UUID turmaId,
            UUID problemaId,
            UUID tutorId
    ) {
        return carregarDadosRelatorio(
                turmaId,
                tutorId,
                alunoId -> notaService.buscarNotasDoProblemaPorAluno(
                        problemaId,
                        alunoId,
                        tutorId
                ),
                alunoId -> frequenciaService.buscarFrequenciaDoProblema(
                        problemaId,
                        alunoId
                )
        );
    }

    private Map<UUID, DadosAlunoRelatorio> carregarDadosRelatorio(
            UUID turmaId,
            UUID tutorId,
            Function<UUID, NotasResponseDTO> buscarNotas,
            Function<UUID, FrequenciaResponseDTO> buscarFrequencia
    ) {
        Map<UUID, DadosAlunoRelatorio> dados = new LinkedHashMap<>();

        Pageable pageable = PageRequest.of(
                0,
                10,
                Sort.by(Sort.Direction.ASC, "aluno.nome")
        );

        Page<AlunoTurmaDTO> pagina;

        do {
            pagina = inscricaoService.listarAlunosDaTurma(
                    turmaId,
                    tutorId,
                    pageable
            );

            for (AlunoTurmaDTO aluno : pagina.getContent()) {
                NotasResponseDTO notas = buscarNotas.apply(aluno.id());
                FrequenciaResponseDTO frequencia =
                        buscarFrequencia.apply(aluno.id());

                dados.put(
                        aluno.id(),
                        new DadosAlunoRelatorio(aluno, notas, frequencia)
                );
            }

            if (pagina.hasNext()) {
                pageable = pagina.nextPageable();
            }
        } while (pagina.hasNext());

        return dados;
    }

    private byte[] gerarPlanilha(
            Map<UUID, DadosAlunoRelatorio> dados,
            String nomeAbaResumo
    ) throws IOException {
        try (
                XSSFWorkbook workbook = new XSSFWorkbook();
                ByteArrayOutputStream outputStream = new ByteArrayOutputStream()
        ) {
            CellStyle estiloCabecalho = criarEstiloCabecalho(workbook);
            CellStyle estiloCelula = criarEstiloCelula(workbook);
            CellStyle estiloNota = criarEstiloNumerico(
                    workbook,
                    estiloCelula,
                    "0.00"
            );
            CellStyle estiloPercentual = criarEstiloNumerico(
                    workbook,
                    estiloCelula,
                    "0.00\"%\""
            );

            Sheet resumo = workbook.createSheet(nomeAbaResumo);
            criarResumo(
                    resumo,
                    dados,
                    estiloCabecalho,
                    estiloCelula,
                    estiloNota,
                    estiloPercentual
            );

            Sheet historico = workbook.createSheet("Histórico Detalhado");
            criarHistoricoDetalhado(
                    historico,
                    dados,
                    estiloCabecalho,
                    estiloCelula,
                    estiloNota
            );

            configurarPlanilha(resumo, 10);
            configurarPlanilha(historico, 10);

            workbook.write(outputStream);
            return outputStream.toByteArray();
        }
    }

    private void criarResumo(
            Sheet sheet,
            Map<UUID, DadosAlunoRelatorio> dados,
            CellStyle estiloCabecalho,
            CellStyle estiloCelula,
            CellStyle estiloNota,
            CellStyle estiloPercentual
    ) {
        String[] cabecalhos = {
                "Matrícula",
                "Nome",
                "Sessões Realizadas",
                "Sessões com Avaliações",
                "Média Final",
                "Média Tutor",
                "Média Autoavaliações",
                "Média por Pares",
                "Frequência (%)",
                "Faltas Justificadas"
        };

        criarCabecalho(sheet, cabecalhos, estiloCabecalho);

        int linha = 1;

        for (DadosAlunoRelatorio dadosAluno : dados.values()) {
            Row row = sheet.createRow(linha++);

            criarCelulaTexto(
                    row, 0, dadosAluno.aluno().matricula(), estiloCelula
            );
            criarCelulaTexto(
                    row, 1, dadosAluno.aluno().nome(), estiloCelula
            );
            criarCelulaInteiro(
                    row, 2, dadosAluno.notas().resumo().totalSessoes(), estiloCelula
            );
            criarCelulaInteiro(
                    row, 3, dadosAluno.notas().resumo().sessoesComNotaFinal(), estiloCelula
            );
            criarCelulaNota(
                    row, 4, dadosAluno.notas().resumo().mediaFinal(),
                    estiloNota, estiloCelula
            );
            criarCelulaNota(
                    row, 5, dadosAluno.notas().resumo().mediaTutor(),
                    estiloNota, estiloCelula
            );
            criarCelulaNota(
                    row, 6, dadosAluno.notas().resumo().mediaAuto(),
                    estiloNota, estiloCelula
            );
            criarCelulaNota(
                    row, 7, dadosAluno.notas().resumo().mediaPares(),
                    estiloNota, estiloCelula
            );
            criarCelulaPercentual(
                    row, 8,
                    dadosAluno.frequencia().resumo().percentualFrequencia(),
                    estiloPercentual
            );
            criarCelulaInteiro(
                    row, 9,
                    dadosAluno.frequencia().resumo().faltasJustificadas(),
                    estiloCelula
            );

            row.setHeightInPoints(24);
        }
    }

    private void criarHistoricoDetalhado(
            Sheet sheet,
            Map<UUID, DadosAlunoRelatorio> dados,
            CellStyle estiloCabecalho,
            CellStyle estiloCelula,
            CellStyle estiloNota
    ) {
        String[] cabecalhos = {
                "Aluno",
                "Matrícula",
                "Data da Sessão",
                "Problema",
                "Nota Final",
                "Nota Tutor",
                "Autoavaliação",
                "Avaliação por Pares",
                "Presença",
                "Falta Justificada"
        };

        criarCabecalho(sheet, cabecalhos, estiloCabecalho);

        int linha = 1;

        for (DadosAlunoRelatorio dadosAluno : dados.values()) {
            Map<UUID, DadosSessaoRelatorio> sessoes = new LinkedHashMap<>();

            for (ItemFrequenciaResponseDTO frequencia :
                    dadosAluno.frequencia().historico()) {
                sessoes.putIfAbsent(
                        frequencia.sessaoId(),
                        new DadosSessaoRelatorio(null, frequencia)
                );
            }

            for (ItemNotaResponseDTO nota : dadosAluno.notas().historico()) {
                sessoes.merge(
                        nota.sessaoId(),
                        new DadosSessaoRelatorio(nota, null),
                        (existente, nova) -> new DadosSessaoRelatorio(
                                nova.nota(),
                                existente.frequencia()
                        )
                );
            }

            List<DadosSessaoRelatorio> sessoesOrdenadas =
                    new ArrayList<>(sessoes.values());

            sessoesOrdenadas.sort(
                    Comparator.comparing(
                            DadosSessaoRelatorio::data,
                            Comparator.nullsLast(Comparator.naturalOrder())
                    )
            );

            for (DadosSessaoRelatorio sessao : sessoesOrdenadas) {
                ItemNotaResponseDTO nota = sessao.nota();
                ItemFrequenciaResponseDTO frequencia = sessao.frequencia();

                Row row = sheet.createRow(linha++);

                criarCelulaTexto(
                        row, 0, dadosAluno.aluno().nome(), estiloCelula
                );
                criarCelulaTexto(
                        row, 1, dadosAluno.aluno().matricula(), estiloCelula
                );
                criarCelulaTexto(
                        row, 2,
                        sessao.data() != null ? sessao.data().toString() : "—",
                        estiloCelula
                );
                criarCelulaTexto(
                        row, 3,
                        frequencia != null ? frequencia.problemaNome() : "—",
                        estiloCelula
                );
                criarCelulaNota(
                        row, 4, nota != null ? nota.notaFinal() : null,
                        estiloNota, estiloCelula
                );
                criarCelulaNota(
                        row, 5, nota != null ? nota.notaTutor() : null,
                        estiloNota, estiloCelula
                );
                criarCelulaNota(
                        row, 6, nota != null ? nota.notaAuto() : null,
                        estiloNota, estiloCelula
                );
                criarCelulaNota(
                        row, 7, nota != null ? nota.notaPares() : null,
                        estiloNota, estiloCelula
                );
                criarCelulaTexto(
                        row, 8,
                        frequencia == null
                                ? "—"
                                : frequencia.presente() ? "Sim" : "Não",
                        estiloCelula
                );
                criarCelulaTexto(
                        row, 9,
                        frequencia == null
                                ? "—"
                                : frequencia.faltaJustificada() ? "Sim" : "Não",
                        estiloCelula
                );

                row.setHeightInPoints(24);
            }
        }
    }

    private void criarCabecalho(
            Sheet sheet,
            String[] cabecalhos,
            CellStyle estiloCabecalho
    ) {
        Row row = sheet.createRow(0);

        for (int coluna = 0; coluna < cabecalhos.length; coluna++) {
            Cell cell = row.createCell(coluna);
            cell.setCellValue(cabecalhos[coluna]);
            cell.setCellStyle(estiloCabecalho);
        }

        row.setHeightInPoints(32);
    }

    private CellStyle criarEstiloCabecalho(Workbook workbook) {
        CellStyle estilo = workbook.createCellStyle();

        Font fonte = workbook.createFont();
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

    private CellStyle criarEstiloNumerico(
            Workbook workbook,
            CellStyle estiloBase,
            String formato
    ) {
        CellStyle estilo = workbook.createCellStyle();
        estilo.cloneStyleFrom(estiloBase);
        estilo.setDataFormat(workbook.createDataFormat().getFormat(formato));
        return estilo;
    }

    private void criarCelulaTexto(
            Row row,
            int coluna,
            String valor,
            CellStyle estilo
    ) {
        Cell cell = row.createCell(coluna);
        cell.setCellValue(valor != null ? valor : "—");
        cell.setCellStyle(estilo);
    }

    private void criarCelulaInteiro(
            Row row,
            int coluna,
            int valor,
            CellStyle estilo
    ) {
        Cell cell = row.createCell(coluna);
        cell.setCellValue(valor);
        cell.setCellStyle(estilo);
    }

    private void criarCelulaPercentual(
            Row row,
            int coluna,
            double percentual,
            CellStyle estilo
    ) {
        Cell cell = row.createCell(coluna);
        cell.setCellValue(percentual);
        cell.setCellStyle(estilo);
    }

    private void criarCelulaNota(
            Row row,
            int coluna,
            BigDecimal nota,
            CellStyle estiloNota,
            CellStyle estiloCelula
    ) {
        Cell cell = row.createCell(coluna);

        if (nota != null) {
            cell.setCellValue(nota.doubleValue());
            cell.setCellStyle(estiloNota);
        } else {
            cell.setCellValue("—");
            cell.setCellStyle(estiloCelula);
        }
    }

    private void configurarPlanilha(Sheet sheet, int quantidadeColunas) {
        for (int coluna = 0; coluna < quantidadeColunas; coluna++) {
            sheet.autoSizeColumn(coluna);
            int largura = sheet.getColumnWidth(coluna);
            sheet.setColumnWidth(coluna, Math.min(largura + 512, 50 * 256));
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

        PrintSetup printSetup = sheet.getPrintSetup();
        printSetup.setLandscape(true);
        printSetup.setFitWidth((short) 1);
        printSetup.setFitHeight((short) 0);
    }
}
