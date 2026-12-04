package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.relatorio.RelatorioOptions;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.repository.*;
import com.Wonderwall.tutoria.mapper.NotaMapper;
import org.mapstruct.factory.Mappers;
import com.Wonderwall.tutoria.dto.response.frequencia.FrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.frequencia.ItemFrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.frequencia.ResumoFrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.inscricao.AlunoTurmaDTO;
import com.Wonderwall.tutoria.dto.response.notas.ItemNotaResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.NotasResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.ResumoNotasResponseDTO;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.openpdf.text.pdf.PdfReader;
import org.openpdf.text.pdf.parser.PdfTextExtractor;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RelatorioServiceTest {

    private static final String INDICADOR_NOTA_DESCONSIDERADA = "desconsiderada pelo tutor";

    @Mock
    private NotaService notaService;

    @Mock
    private FrequenciaService frequenciaService;

    @Mock
    private InscricaoService inscricaoService;

    @Mock
    private SessaoRepository sessaoRepository;

    @InjectMocks
    private RelatorioService relatorioService;

    private UUID turmaId;
    private UUID problemaId;
    private UUID tutorId;
    private UUID alunoId;
    private UUID sessaoId;

    private AlunoTurmaDTO aluno;
    private NotasResponseDTO notas;
    private FrequenciaResponseDTO frequencia;

    private RelatorioOptions todasOptions;
    private RelatorioOptions semPresenca;
    private RelatorioOptions semDetalhes;
    private RelatorioOptions apenasNotas;

    @BeforeEach
    void setUp() {
        turmaId = UUID.randomUUID();
        problemaId = UUID.randomUUID();
        tutorId = UUID.randomUUID();
        alunoId = UUID.randomUUID();
        sessaoId = UUID.randomUUID();

        aluno = new AlunoTurmaDTO(alunoId, "Aluno Teste", null, "2024001", true);
        notas = notas();
        frequencia = frequencia();

        todasOptions = new RelatorioOptions(true, true, false);
        semPresenca = new RelatorioOptions(false, true, false);
        semDetalhes = new RelatorioOptions(true, false, false);
        apenasNotas = new RelatorioOptions(false, false, false);
    }

    @Test
    void deveGerarPlanilhaDaTurmaComResumoHistoricoDetalhesEPresenca() throws IOException {
        prepararAlunoDaTurma();
        prepararNotasDaTurma();
        prepararFrequenciaDaTurma();

        byte[] arquivo = relatorioService.gerarPlanilhaTurma(turmaId, tutorId, todasOptions);

        assertNotNull(arquivo);
        assertTrue(arquivo.length > 0);

        try (XSSFWorkbook workbook = abrirWorkbook(arquivo)) {
            assertEquals(2, workbook.getNumberOfSheets());
            assertEquals("Resumo da Turma", workbook.getSheetName(0));
            assertEquals("Histórico Detalhado", workbook.getSheetName(1));

            var resumo = workbook.getSheet("Resumo da Turma");

            assertEquals("Matrícula", resumo.getRow(0).getCell(0).getStringCellValue());
            assertEquals("Nome", resumo.getRow(0).getCell(1).getStringCellValue());
            assertEquals("Média Tutor", resumo.getRow(0).getCell(6).getStringCellValue());
            assertEquals("Média Autoavaliações", resumo.getRow(0).getCell(7).getStringCellValue());
            assertEquals("Média por Pares", resumo.getRow(0).getCell(8).getStringCellValue());
            assertEquals("Frequência (%)", resumo.getRow(0).getCell(4).getStringCellValue());
            assertEquals("Faltas Justificadas", resumo.getRow(0).getCell(5).getStringCellValue());

            assertEquals("2024001", resumo.getRow(1).getCell(0).getStringCellValue());
            assertEquals("Aluno Teste", resumo.getRow(1).getCell(1).getStringCellValue());
            assertEquals(1, resumo.getRow(1).getCell(2).getNumericCellValue());
            assertEquals(8.5, resumo.getRow(1).getCell(9).getNumericCellValue());
            assertEquals(8.0, resumo.getRow(1).getCell(6).getNumericCellValue());
            assertEquals(9.0, resumo.getRow(1).getCell(7).getNumericCellValue());
            assertEquals(8.5, resumo.getRow(1).getCell(8).getNumericCellValue());
            assertEquals(100.0, resumo.getRow(1).getCell(4).getNumericCellValue());
            assertEquals(0, resumo.getRow(1).getCell(5).getNumericCellValue());

            var historico = workbook.getSheet("Histórico Detalhado");

            assertEquals("Aluno", historico.getRow(0).getCell(0).getStringCellValue());
            assertEquals("Matrícula", historico.getRow(0).getCell(1).getStringCellValue());
            assertEquals("Data da Sessão", historico.getRow(0).getCell(2).getStringCellValue());
            assertEquals("Problema", historico.getRow(0).getCell(3).getStringCellValue());
            assertEquals("Nota Final", historico.getRow(0).getCell(9).getStringCellValue());
            assertEquals("Nota Tutor", historico.getRow(0).getCell(6).getStringCellValue());
            assertEquals("Presença", historico.getRow(0).getCell(4).getStringCellValue());
            assertEquals("Falta Justificada", historico.getRow(0).getCell(5).getStringCellValue());

            assertEquals("Aluno Teste", historico.getRow(1).getCell(0).getStringCellValue());
            assertEquals("2024001", historico.getRow(1).getCell(1).getStringCellValue());
            assertEquals("2026-03-10", historico.getRow(1).getCell(2).getStringCellValue());
            assertEquals("Problema Teste", historico.getRow(1).getCell(3).getStringCellValue());
            assertEquals(8.5, historico.getRow(1).getCell(9).getNumericCellValue());
            assertEquals(8.0, historico.getRow(1).getCell(6).getNumericCellValue());
            assertEquals("Sim", historico.getRow(1).getCell(4).getStringCellValue());
            assertEquals("Não", historico.getRow(1).getCell(5).getStringCellValue());
        }

        verify(notaService).buscarNotasDaTurmaPorAluno(turmaId, alunoId, tutorId);
        verify(frequenciaService).buscarFrequenciaDaTurma(turmaId, alunoId, tutorId);
    }

    @Test
    void naoDeveBuscarFrequenciaQuandoPresencaNaoFoiSolicitada() throws IOException {
        prepararAlunoDaTurma();
        prepararNotasDaTurma();

        byte[] arquivo = relatorioService.gerarPlanilhaTurma(turmaId, tutorId, semPresenca);

        assertNotNull(arquivo);
        assertTrue(arquivo.length > 0);

        verify(notaService).buscarNotasDaTurmaPorAluno(turmaId, alunoId, tutorId);
        verify(frequenciaService, never()).buscarFrequenciaDaTurma(any(UUID.class), any(UUID.class), any(UUID.class));

        try (XSSFWorkbook workbook = abrirWorkbook(arquivo)) {
            var resumo = workbook.getSheet("Resumo da Turma");
            var historico = workbook.getSheet("Histórico Detalhado");

            assertEquals(8, resumo.getRow(0).getLastCellNum());

            assertEquals("Média Final", resumo.getRow(0).getCell(7).getStringCellValue());
            assertEquals("Média Tutor", resumo.getRow(0).getCell(4).getStringCellValue());
            assertEquals("Nota Final", historico.getRow(0).getCell(7).getStringCellValue());
            assertEquals("Nota Tutor", historico.getRow(0).getCell(4).getStringCellValue());
            assertEquals(8.0, resumo.getRow(1).getCell(4).getNumericCellValue());
        }
    }

    @Test
    void naoDeveGerarColunasDeDetalhesQuandoDetalhesNaoForamSolicitados() throws IOException {
        prepararAlunoDaTurma();
        prepararNotasDaTurma();
        prepararFrequenciaDaTurma();

        byte[] arquivo = relatorioService.gerarPlanilhaTurma(turmaId, tutorId, semDetalhes);

        assertNotNull(arquivo);
        assertTrue(arquivo.length > 0);

        try (XSSFWorkbook workbook = abrirWorkbook(arquivo)) {
            var resumo = workbook.getSheet("Resumo da Turma");
            var historico = workbook.getSheet("Histórico Detalhado");

            assertEquals(7, resumo.getRow(0).getLastCellNum());
            assertEquals("Média Final", resumo.getRow(0).getCell(6).getStringCellValue());
            assertEquals("Frequência (%)", resumo.getRow(0).getCell(4).getStringCellValue());
            assertEquals("Faltas Justificadas", resumo.getRow(0).getCell(5).getStringCellValue());

            assertEquals(7, historico.getRow(0).getLastCellNum());
            assertEquals("Nota Final", historico.getRow(0).getCell(6).getStringCellValue());
            assertEquals("Presença", historico.getRow(0).getCell(4).getStringCellValue());
            assertEquals("Falta Justificada", historico.getRow(0).getCell(5).getStringCellValue());
        }
    }

    @Test
    void devePermitirGerarRelatorioSemPresencaEsemDetalhes() throws IOException {
        prepararAlunoDaTurma();
        prepararNotasDaTurma();

        byte[] arquivo = relatorioService.gerarPlanilhaTurma(turmaId, tutorId, apenasNotas);

        assertNotNull(arquivo);
        assertTrue(arquivo.length > 0);

        try (XSSFWorkbook workbook = abrirWorkbook(arquivo)) {
            var resumo = workbook.getSheet("Resumo da Turma");
            var historico = workbook.getSheet("Histórico Detalhado");

            assertEquals(5, resumo.getRow(0).getLastCellNum());
            assertEquals(5, historico.getRow(0).getLastCellNum());
            assertEquals("Média Final", resumo.getRow(0).getCell(4).getStringCellValue());
            assertEquals("Nota Final", historico.getRow(0).getCell(4).getStringCellValue());
        }

        verify(frequenciaService, never()).buscarFrequenciaDaTurma(any(UUID.class), any(UUID.class), any(UUID.class));
    }

    @Test
    void deveGerarRelatorioDoProblemaComAsOptions() throws IOException {
        prepararAlunoDaTurma();
        prepararNotasDoProblema();
        prepararFrequenciaDoProblema();

        byte[] arquivo = relatorioService.gerarPlanilhaProblema(turmaId, problemaId, tutorId, todasOptions);

        assertNotNull(arquivo);
        assertTrue(arquivo.length > 0);

        try (XSSFWorkbook workbook = abrirWorkbook(arquivo)) {
            assertEquals("Resumo do Problema", workbook.getSheetName(0));
            assertEquals("Histórico Detalhado", workbook.getSheetName(1));
        }

        verify(notaService).buscarNotasDoProblemaPorAluno(problemaId, alunoId, tutorId);
        verify(frequenciaService).buscarFrequenciaDoProblema(problemaId, alunoId, tutorId);
    }

    @Test
    void deveBuscarTodosOsAlunosDeTodasAsPaginas() throws IOException {
        UUID outroAlunoId = UUID.randomUUID();
        AlunoTurmaDTO outroAluno = new AlunoTurmaDTO(outroAlunoId, "Outro Aluno", null, "2024002", true);

        when(inscricaoService.listarAlunosDaTurma(eq(turmaId), eq(tutorId), any(Pageable.class), eq(true)))
                .thenReturn(
                        new PageImpl<>(List.of(aluno), Pageable.ofSize(10), 11),
                        new PageImpl<>(List.of(outroAluno), Pageable.ofSize(10).withPage(1), 11)
                );

        when(notaService.buscarNotasDaTurmaPorAluno(eq(turmaId), any(UUID.class), eq(tutorId)))
                .thenReturn(notas);

        when(frequenciaService.buscarFrequenciaDaTurma(eq(turmaId), any(UUID.class), eq(tutorId)))
                .thenReturn(frequencia);

        byte[] arquivo = relatorioService.gerarPlanilhaTurma(turmaId, tutorId, todasOptions);

        assertNotNull(arquivo);
        assertTrue(arquivo.length > 0);

        try (XSSFWorkbook workbook = abrirWorkbook(arquivo)) {
            var resumo = workbook.getSheet("Resumo da Turma");
            assertEquals(2, resumo.getLastRowNum());
            assertEquals("Aluno Teste", resumo.getRow(1).getCell(1).getStringCellValue());
            assertEquals("Outro Aluno", resumo.getRow(2).getCell(1).getStringCellValue());
        }

        verify(notaService).buscarNotasDaTurmaPorAluno(turmaId, alunoId, tutorId);
        verify(notaService).buscarNotasDaTurmaPorAluno(turmaId, outroAlunoId, tutorId);
        verify(frequenciaService).buscarFrequenciaDaTurma(turmaId, alunoId, tutorId);
        verify(frequenciaService).buscarFrequenciaDaTurma(turmaId, outroAlunoId, tutorId);
    }

    @Test
    void deveGerarPdfDaTurmaComAsOptions() throws IOException {
        prepararAlunoDaTurma();
        prepararNotasDaTurma();
        prepararFrequenciaDaTurma();

        byte[] arquivo = relatorioService.gerarPdfTurma(turmaId, tutorId, todasOptions);

        assertNotNull(arquivo);
        assertTrue(arquivo.length > 0);

        verify(notaService).buscarNotasDaTurmaPorAluno(turmaId, alunoId, tutorId);
        verify(frequenciaService).buscarFrequenciaDaTurma(turmaId, alunoId, tutorId);
    }

    @Test
    void deveGerarPdfDoProblemaComAsOptions() throws IOException {
        prepararAlunoDaTurma();
        prepararNotasDoProblema();
        prepararFrequenciaDoProblema();

        byte[] arquivo = relatorioService.gerarPdfProblema(turmaId, problemaId, tutorId, todasOptions);

        assertNotNull(arquivo);
        assertTrue(arquivo.length > 0);

        verify(notaService).buscarNotasDoProblemaPorAluno(problemaId, alunoId, tutorId);
        verify(frequenciaService).buscarFrequenciaDoProblema(problemaId, alunoId, tutorId);
    }

    @Test
    void deveGerarRelatorioDaSessaoSomenteComOsDadosDaSessaoSelecionada() throws IOException {
        Sessao sessao = new Sessao();
        Problema problema = new Problema();
        Turma turma = new Turma();
        turma.setId(turmaId);
        problema.setId(problemaId);
        problema.setTurma(turma);
        problema.setTitulo("Problema Teste");
        sessao.setProblema(problema);
        sessao.setStatus(StatusSessao.CONCLUIDA);
        sessao.setDataPlanejada(LocalDate.of(2026, 3, 10));
        sessao.setHorarioChamadaRealizada(LocalDateTime.of(2026, 3, 10, 10, 0));
        when(sessaoRepository.findById(sessaoId)).thenReturn(java.util.Optional.of(sessao));

        UUID outraSessaoId = UUID.randomUUID();
        ItemNotaResponseDTO notaOutraSessao = new ItemNotaResponseDTO(
                outraSessaoId, problemaId, "Problema Teste", LocalDate.of(2026, 3, 17),
                BigDecimal.valueOf(4), BigDecimal.valueOf(4), null, null,
                BigDecimal.ONE, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.valueOf(4), false, false);
        ItemFrequenciaResponseDTO frequenciaOutraSessao = new ItemFrequenciaResponseDTO(
                outraSessaoId, problemaId, "Problema Teste", LocalDate.of(2026, 3, 17),
                LocalDateTime.of(2026, 3, 17, 10, 0), false, true);
        notas = new NotasResponseDTO(
                new ResumoNotasResponseDTO(2, 2, BigDecimal.valueOf(6.25), BigDecimal.valueOf(6),
                        BigDecimal.valueOf(9), BigDecimal.valueOf(8.5), BigDecimal.valueOf(6), false),
                List.of(notas.historico().get(0), notaOutraSessao));
        frequencia = new FrequenciaResponseDTO(
                new ResumoFrequenciaResponseDTO(2, 1, 1, 1, 50.0),
                List.of(frequencia.historico().get(0), frequenciaOutraSessao));

        prepararAlunoDaTurma();
        prepararNotasDoProblema();
        prepararFrequenciaDoProblema();

        byte[] excel = relatorioService.gerarPlanilhaSessao(turmaId, sessaoId, tutorId, todasOptions);
        byte[] pdf = relatorioService.gerarPdfSessao(turmaId, sessaoId, tutorId, todasOptions);

        try (XSSFWorkbook workbook = abrirWorkbook(excel); PdfReader reader = new PdfReader(pdf)) {
            var resumo = workbook.getSheet("Resumo da Sessão");
            var historico = workbook.getSheet("Histórico Detalhado");
            assertEquals(1, resumo.getLastRowNum());
            assertEquals(1, resumo.getRow(1).getCell(2).getNumericCellValue());
            assertEquals(8.5, resumo.getRow(1).getCell(9).getNumericCellValue());
            assertEquals(1, historico.getLastRowNum());
            assertEquals("2026-03-10", historico.getRow(1).getCell(2).getStringCellValue());
            assertTrue(new PdfTextExtractor(reader).getTextFromPage(2).contains("10/03/2026"));
            assertFalse(new PdfTextExtractor(reader).getTextFromPage(2).contains("17/03/2026"));
        }
    }

    @Test
    void deveUsarDataDaFrequenciaQuandoNotaNaoPossuiData() throws IOException {
        prepararAlunoDaTurma();

        LocalDate dataDaFrequencia = LocalDate.of(2026, 4, 20);

        ItemNotaResponseDTO itemNotaSemData = new ItemNotaResponseDTO(
                sessaoId, problemaId, "Problema Teste", null, BigDecimal.valueOf(8.5), BigDecimal.valueOf(8.0),
                BigDecimal.valueOf(9.0), BigDecimal.valueOf(8.5), BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.valueOf(8.0),
                false, false
        );

        NotasResponseDTO notasSemData = new NotasResponseDTO(notas.resumo(), List.of(itemNotaSemData));

        ItemFrequenciaResponseDTO itemFrequenciaComData = new ItemFrequenciaResponseDTO(
                sessaoId, problemaId, "Problema Teste", dataDaFrequencia,
                LocalDateTime.of(2026, 4, 20, 10, 0), true, false
        );

        FrequenciaResponseDTO frequenciaComData = new FrequenciaResponseDTO(
                frequencia.resumo(), List.of(itemFrequenciaComData)
        );

        when(notaService.buscarNotasDaTurmaPorAluno(turmaId, alunoId, tutorId)).thenReturn(notasSemData);
        when(frequenciaService.buscarFrequenciaDaTurma(turmaId, alunoId, tutorId)).thenReturn(frequenciaComData);

        byte[] arquivo = relatorioService.gerarPlanilhaTurma(turmaId, tutorId, todasOptions);

        try (XSSFWorkbook workbook = abrirWorkbook(arquivo)) {
            var historico = workbook.getSheet("Histórico Detalhado");
            assertEquals("2026-04-20", historico.getRow(1).getCell(2).getStringCellValue());
        }
    }

    @Test
    void deveContinuarGerandoQuandoFrequenciaForNula() throws IOException {
        prepararAlunoDaTurma();
        prepararNotasDaTurma();

        when(frequenciaService.buscarFrequenciaDaTurma(turmaId, alunoId, tutorId)).thenReturn(null);

        byte[] arquivo = relatorioService.gerarPlanilhaTurma(turmaId, tutorId, todasOptions);

        assertNotNull(arquivo);
        assertTrue(arquivo.length > 0);

        try (XSSFWorkbook workbook = abrirWorkbook(arquivo)) {
            var resumo = workbook.getSheet("Resumo da Turma");
            var historico = workbook.getSheet("Histórico Detalhado");

            assertEquals("—", resumo.getRow(1).getCell(4).getStringCellValue());
            assertEquals("—", resumo.getRow(1).getCell(5).getStringCellValue());
            assertEquals("—", historico.getRow(1).getCell(4).getStringCellValue());
            assertEquals("—", historico.getRow(1).getCell(5).getStringCellValue());
        }
    }

    @ParameterizedTest
    @CsvSource({"true, true", "true, false", "false, true", "false, false"})
    void deveExportarProblemaDaParticipacaoEmExcelEPdfIndependentementeDaPresenca(
            boolean presenca, boolean porProblema) throws IOException {
        CalculoNotaService calculo = new CalculoNotaService(mock(ParticipacaoSessaoRepository.class),
                mock(NotaFinalProblemaRepository.class), mock(AvaliacaoParRepository.class),
                mock(NotaCriterioSessaoRepository.class));
        NotaService notasReais = new NotaService(mock(ParticipacaoSessaoRepository.class), mock(TurmaRepository.class),
                mock(ProblemaRepository.class), mock(SessaoRepository.class), mock(InscricaoRepository.class),
                Mappers.getMapper(NotaMapper.class), calculo);
        ParticipacaoSessao participacao = participacao(problemaId, "8.5");
        participacao.getSessao().setId(sessaoId);
        participacao.getSessao().setDataPlanejada(LocalDate.of(2026, 3, 10));
        participacao.getSessao().getProblema().setTitulo("Problema da participação");
        notas = porProblema
                ? notasReais.montarNotasDoProblema(List.of(participacao))
                : notasReais.montarNotasDaTurma(List.of(participacao));
        prepararAlunoDaTurma();
        if (porProblema) {
            prepararNotasDoProblema();
            if (presenca) prepararFrequenciaDoProblema();
        } else {
            prepararNotasDaTurma();
            if (presenca) prepararFrequenciaDaTurma();
        }
        RelatorioOptions options = new RelatorioOptions(presenca, true, false);
        byte[] excel = porProblema
                ? relatorioService.gerarPlanilhaProblema(turmaId, problemaId, tutorId, options)
                : relatorioService.gerarPlanilhaTurma(turmaId, tutorId, options);
        byte[] pdf = porProblema
                ? relatorioService.gerarPdfProblema(turmaId, problemaId, tutorId, options)
                : relatorioService.gerarPdfTurma(turmaId, tutorId, options);

        try (XSSFWorkbook workbook = abrirWorkbook(excel); PdfReader reader = new PdfReader(pdf)) {
            var historico = workbook.getSheet("Histórico Detalhado");
            assertEquals("Problema da participação", historico.getRow(1).getCell(3).getStringCellValue());
            assertEquals(8.5, historico.getRow(1).getCell(presenca ? 9 : 7).getNumericCellValue());
            String textoPdf = new PdfTextExtractor(reader).getTextFromPage(2).replaceAll("\\s+", " ");
            assertTrue(textoPdf.contains("Problema da participação"), textoPdf);
        }
        if (!presenca) {
            verify(frequenciaService, never()).buscarFrequenciaDaTurma(any(), any(), any());
            verify(frequenciaService, never()).buscarFrequenciaDoProblema(any(), any(), any());
        }
    }

    @Test
    void planilhaDaTurma_exportaMediaDosProblemasSemAlterarNotasDoHistorico() throws IOException {
        CalculoNotaService calculo = new CalculoNotaService(mock(ParticipacaoSessaoRepository.class),
                mock(NotaFinalProblemaRepository.class), mock(AvaliacaoParRepository.class),
                mock(NotaCriterioSessaoRepository.class));
        NotaService notasReais = new NotaService(mock(ParticipacaoSessaoRepository.class), mock(TurmaRepository.class),
                mock(ProblemaRepository.class), mock(SessaoRepository.class), mock(InscricaoRepository.class),
                Mappers.getMapper(NotaMapper.class), calculo);
        UUID primeiroProblema = UUID.randomUUID();
        UUID segundoProblema = UUID.randomUUID();
        List<ParticipacaoSessao> participacoes = List.of(
                participacao(primeiroProblema, "8"), participacao(primeiroProblema, "8"),
                participacao(primeiroProblema, "8"), participacao(segundoProblema, "2"));
        prepararAlunoDaTurma();
        when(notaService.buscarNotasDaTurmaPorAluno(turmaId, alunoId, tutorId))
                .thenReturn(notasReais.montarNotasDaTurma(participacoes));

        byte[] arquivo = relatorioService.gerarPlanilhaTurma(turmaId, tutorId, semPresenca);

        try (XSSFWorkbook workbook = abrirWorkbook(arquivo)) {
            var resumo = workbook.getSheet("Resumo da Turma").getRow(1);
            assertEquals(4, resumo.getCell(2).getNumericCellValue());
            assertEquals(4, resumo.getCell(3).getNumericCellValue());
            assertEquals(5.0, resumo.getCell(7).getNumericCellValue());
            assertEquals(5.0, resumo.getCell(4).getNumericCellValue());
            assertEquals(5.0, resumo.getCell(5).getNumericCellValue());
            assertEquals(5.0, resumo.getCell(6).getNumericCellValue());
            var historico = workbook.getSheet("Histórico Detalhado");
            assertEquals(4, historico.getLastRowNum());
            assertEquals(8.0, historico.getRow(1).getCell(7).getNumericCellValue());
            assertEquals(2.0, historico.getRow(4).getCell(7).getNumericCellValue());
        }
    }

    @ParameterizedTest
    @CsvSource({
            "true, true, false", "true, false, false", "false, true, false", "false, false, false",
            "true, true, true", "true, false, true", "false, true, true", "false, false, true"
    })
    void deveExportarNotaAjustadaComFinalPorUltimoEmExcelEPdf(
            boolean presenca, boolean detalhes, boolean porProblema) throws IOException {
        notas = notasComNotaTutor("8.00", "8.40", true);
        prepararAlunoDaTurma();
        if (porProblema) {
            prepararNotasDoProblema();
            if (presenca) prepararFrequenciaDoProblema();
        } else {
            prepararNotasDaTurma();
            if (presenca) prepararFrequenciaDaTurma();
        }
        RelatorioOptions options = new RelatorioOptions(presenca, detalhes, false);
        byte[] excel = porProblema
                ? relatorioService.gerarPlanilhaProblema(turmaId, problemaId, tutorId, options)
                : relatorioService.gerarPlanilhaTurma(turmaId, tutorId, options);
        byte[] pdf = porProblema
                ? relatorioService.gerarPdfProblema(turmaId, problemaId, tutorId, options)
                : relatorioService.gerarPdfTurma(turmaId, tutorId, options);
        int ultimaColuna = 4 + (presenca ? 2 : 0) + (detalhes ? 3 : 0);

        try (XSSFWorkbook workbook = abrirWorkbook(excel); PdfReader reader = new PdfReader(pdf)) {
            PdfTextExtractor extractor = new PdfTextExtractor(reader);
            DataFormatter formatter = new DataFormatter(Locale.forLanguageTag("pt-BR"));
            for (int aba = 0; aba < 2; aba++) {
                var sheet = workbook.getSheetAt(aba);
                var cabecalho = sheet.getRow(0);
                var linha = sheet.getRow(1);
                String tituloFinal = aba == 0 ? "Média Final" : "Nota Final";
                String tituloTutor = aba == 0 ? "Média Tutor" : "Nota Tutor";
                String textoPdf = extractor.getTextFromPage(aba + 1).replaceAll("\\s+", " ");

                assertEquals(ultimaColuna + 1, cabecalho.getLastCellNum());
                assertEquals(tituloFinal, cabecalho.getCell(ultimaColuna).getStringCellValue());
                assertEquals(8.5, linha.getCell(ultimaColuna).getNumericCellValue());
                assertTrue(textoPdf.contains(tituloFinal), textoPdf);
                if (detalhes) {
                    int colunaTutor = presenca ? 6 : 4;
                    var notaTutor = linha.getCell(colunaTutor);
                    assertEquals(tituloTutor, cabecalho.getCell(colunaTutor).getStringCellValue());
                    assertEquals(CellType.NUMERIC, notaTutor.getCellType());
                    assertEquals(8.4, notaTutor.getNumericCellValue());
                    assertEquals("8,40*", formatter.formatCellValue(notaTutor));
                    assertNotNull(notaTutor.getCellComment());
                    String comentario = notaTutor.getCellComment().getString().getString();
                    if (aba == 0) {
                        assertTrue(comentario.contains("uma ou mais sessões"));
                    } else {
                        assertTrue(comentario.contains("Nota do tutor: 8,00"));
                        assertTrue(comentario.contains("Nota ajustada pelo papel: 8,40"));
                    }
                    assertTrue(sheet.getRow(sheet.getLastRowNum()).getCell(0).getStringCellValue()
                            .contains("* Nota do tutor ajustada pelo papel"));
                    assertTrue(textoPdf.contains("8,40*"), textoPdf);
                    assertTrue(textoPdf.contains("* Nota do tutor ajustada pelo papel"), textoPdf);
                    assertTrue(textoPdf.indexOf(tituloTutor) < textoPdf.indexOf(tituloFinal), textoPdf);
                    if (presenca) {
                        String tituloPresenca = aba == 0 ? "Frequência (%)" : "Presença";
                        assertTrue(textoPdf.indexOf(tituloPresenca) < textoPdf.indexOf(tituloTutor), textoPdf);
                    }
                } else {
                    assertTrue(sheet.getCellComments().isEmpty());
                    assertFalse(textoPdf.contains(tituloTutor));
                    assertFalse(textoPdf.contains("*"));
                }
            }
        }
    }

    @ParameterizedTest
    @CsvSource({"10.00, 10.00", "8.000, 8.00", ","})
    void naoDeveMarcarNotaIgualOuAusente(String original, String ajustada) throws IOException {
        notas = notasComNotaTutor(original, ajustada, false);
        prepararAlunoDaTurma();
        prepararNotasDaTurma();

        try (XSSFWorkbook workbook = abrirWorkbook(
                relatorioService.gerarPlanilhaTurma(turmaId, tutorId, semPresenca));
             PdfReader reader = new PdfReader(relatorioService.gerarPdfTurma(turmaId, tutorId, semPresenca))) {
            PdfTextExtractor extractor = new PdfTextExtractor(reader);
            for (int aba = 0; aba < 2; aba++) {
                var sheet = workbook.getSheetAt(aba);
                var cell = sheet.getRow(1).getCell(4);
                assertNull(cell.getCellComment());
                assertTrue(sheet.getCellComments().isEmpty());
                assertFalse(extractor.getTextFromPage(aba + 1).contains("*"));
                if (ajustada == null) {
                    assertEquals("—", cell.getStringCellValue());
                } else {
                    assertEquals(CellType.NUMERIC, cell.getCellType());
                    assertEquals(new BigDecimal(ajustada).doubleValue(), cell.getNumericCellValue());
                    assertFalse(cell.getCellStyle().getDataFormatString().contains("*"));
                }
            }
        }
    }

    private NotasResponseDTO notasComNotaTutor(String original, String ajustada, boolean possuiAjuste) {
        BigDecimal notaOriginal = original == null ? null : new BigDecimal(original);
        BigDecimal notaAjustada = ajustada == null ? null : new BigDecimal(ajustada);
        var resumo = new ResumoNotasResponseDTO(1, 1, new BigDecimal("8.50"), notaOriginal,
                new BigDecimal("9.00"), new BigDecimal("8.50"), notaAjustada, possuiAjuste);
        var item = new ItemNotaResponseDTO(sessaoId, problemaId, "Problema Teste", LocalDate.of(2026, 3, 10),
                new BigDecimal("8.50"), notaOriginal, new BigDecimal("9.00"), new BigDecimal("8.50"),
                BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, notaAjustada, false, false);
        return new NotasResponseDTO(resumo, List.of(item));
    }

    private ParticipacaoSessao participacao(UUID problemaId, String valor) {
        Problema problema = new Problema();
        problema.setId(problemaId);
        Sessao sessao = new Sessao();
        sessao.setId(UUID.randomUUID());
        sessao.setProblema(problema);
        sessao.setDataPlanejada(LocalDate.now());
        sessao.setStatus(StatusSessao.CONCLUIDA);
        sessao.setHorarioChamadaRealizada(LocalDateTime.now());
        ParticipacaoSessao participacao = new ParticipacaoSessao();
        participacao.setSessao(sessao);
        BigDecimal nota = new BigDecimal(valor);
        participacao.setNotaSessaoFinal(nota);
        participacao.setNotaTutorSessao(nota);
        participacao.setNotaAutoavaliacao(nota);
        participacao.setNotaAvaliacaoPares(nota);
        return participacao;
    }

    @Test
    void planilhaPreservaNotasDeQuemSaiuDestacandoSomenteMatricula() throws IOException {
        var saiu = new AlunoTurmaDTO(UUID.randomUUID(), "Aluno que saiu", null, "2024002", false);
        when(inscricaoService.listarAlunosDaTurma(eq(turmaId), eq(tutorId), any(Pageable.class), eq(true)))
                .thenReturn(new PageImpl<>(List.of(aluno, saiu)));
        when(notaService.buscarNotasDaTurmaPorAluno(eq(turmaId), any(UUID.class), eq(tutorId))).thenReturn(notas);

        byte[] arquivo = relatorioService.gerarPlanilhaTurma(turmaId, tutorId, apenasNotas);
        try (XSSFWorkbook workbook = abrirWorkbook(arquivo)) {
            var resumo = workbook.getSheetAt(0);
            var historico = workbook.getSheetAt(1);
            assertEquals(8.5, resumo.getRow(2).getCell(4).getNumericCellValue());
            assertEquals(org.apache.poi.ss.usermodel.FillPatternType.NO_FILL,
                    resumo.getRow(1).getCell(0).getCellStyle().getFillPattern());
            assertEquals(org.apache.poi.ss.usermodel.IndexedColors.ROSE.getIndex(),
                    resumo.getRow(2).getCell(0).getCellStyle().getFillForegroundColor());
            assertEquals(org.apache.poi.ss.usermodel.FillPatternType.NO_FILL,
                    resumo.getRow(2).getCell(1).getCellStyle().getFillPattern());
            assertEquals(org.apache.poi.ss.usermodel.IndexedColors.ROSE.getIndex(),
                    historico.getRow(2).getCell(1).getCellStyle().getFillForegroundColor());
            assertNull(historico.getRow(3));
            assertTrue(resumo.getRow(4).getCell(1).getStringCellValue()
                    .contains("Esse registro é de um aluno que já saiu da turma."));
        }
    }

    @Test
    void pdfPreservaNotasDeQuemSaiuComLegendaSemAdicionarSessoes() throws IOException {
        aluno = new AlunoTurmaDTO(alunoId, "Aluno que saiu", null, "2024001", false);
        prepararAlunoDaTurma();
        prepararNotasDaTurma();

        byte[] arquivo = relatorioService.gerarPdfTurma(turmaId, tutorId, apenasNotas);
        PdfReader reader = new PdfReader(arquivo);
        try {
            PdfTextExtractor extractor = new PdfTextExtractor(reader);
            assertTrue(extractor.getTextFromPage(1).contains("Aluno que saiu"));
            assertTrue(extractor.getTextFromPage(1).contains("8,50"));
            assertTrue(extractor.getTextFromPage(1).contains("Esse registro é de um aluno que já saiu da turma."));
            assertTrue(extractor.getTextFromPage(2).contains("2024001"));
        } finally {
            reader.close();
        }
    }

    @Test
    void relatorioDeProblemaNovoOmiteQuemSaiuSemParticipacao() throws IOException {
        aluno = new AlunoTurmaDTO(alunoId, "Aluno que saiu", null, "2024001", false);
        prepararAlunoDaTurma();
        var resumoVazio = new ResumoNotasResponseDTO(0, 0, null, null, null, null, null, false);
        when(notaService.buscarNotasDoProblemaPorAluno(problemaId, alunoId, tutorId))
                .thenReturn(new NotasResponseDTO(resumoVazio, List.of()));

        byte[] arquivo = relatorioService.gerarPlanilhaProblema(turmaId, problemaId, tutorId, todasOptions);
        try (XSSFWorkbook workbook = abrirWorkbook(arquivo)) {
            assertEquals(0, workbook.getSheetAt(0).getLastRowNum());
            assertEquals(0, workbook.getSheetAt(1).getLastRowNum());
        }
        verify(frequenciaService, never()).buscarFrequenciaDoProblema(any(), any(), any());
    }

    @ParameterizedTest
    @CsvSource({
            "false, false, 8.00, false", "true, false, 7.60, false",
            "false, true, 8.40, false", "true, true, 8.00, false",
            "false, false, 8.00, true", "true, false, 7.60, true",
            "false, true, 8.40, true", "true, true, 8.00, true"
    })
    void destacaNotasDesconsideradasSemAlterarNotasEMediasHistoricas(
            boolean excluirAuto, boolean excluirPares, String notaFinal, boolean porProblema) throws IOException {
        CalculoNotaService calculo = new CalculoNotaService(mock(ParticipacaoSessaoRepository.class),
                mock(NotaFinalProblemaRepository.class), mock(AvaliacaoParRepository.class),
                mock(NotaCriterioSessaoRepository.class));
        NotaService notasReais = new NotaService(mock(ParticipacaoSessaoRepository.class), mock(TurmaRepository.class),
                mock(ProblemaRepository.class), mock(SessaoRepository.class), mock(InscricaoRepository.class),
                Mappers.getMapper(NotaMapper.class), calculo);
        ParticipacaoSessao participacao = participacao(problemaId, "8");
        participacao.getSessao().setModeloAvaliacao(ModeloAvaliacao.DIRETA);
        participacao.setNotaAutoavaliacao(new BigDecimal("10"));
        participacao.setNotaAvaliacaoPares(new BigDecimal("6"));
        participacao.setNotaSessaoFinal(new BigDecimal(notaFinal));
        participacao.setExcluirAutoavaliacao(excluirAuto);
        participacao.setExcluirAvaliacaoPares(excluirPares);
        notas = porProblema
                ? notasReais.montarNotasDoProblema(List.of(participacao))
                : notasReais.montarNotasDaTurma(List.of(participacao));
        prepararAlunoDaTurma();
        if (porProblema) prepararNotasDoProblema();
        else prepararNotasDaTurma();
        byte[] excel = porProblema
                ? relatorioService.gerarPlanilhaProblema(turmaId, problemaId, tutorId, semPresenca)
                : relatorioService.gerarPlanilhaTurma(turmaId, tutorId, semPresenca);
        byte[] pdf = porProblema
                ? relatorioService.gerarPdfProblema(turmaId, problemaId, tutorId, semPresenca)
                : relatorioService.gerarPdfTurma(turmaId, tutorId, semPresenca);

        try (XSSFWorkbook workbook = abrirWorkbook(excel); PdfReader reader = new PdfReader(pdf)) {
            PdfTextExtractor extractor = new PdfTextExtractor(reader);
            for (int aba = 0; aba < 2; aba++) {
                var sheet = workbook.getSheetAt(aba);
                var linha = sheet.getRow(1);
                assertEquals(10.0, linha.getCell(5).getNumericCellValue());
                assertEquals(6.0, linha.getCell(6).getNumericCellValue());
                assertEquals(new BigDecimal(notaFinal).doubleValue(), linha.getCell(7).getNumericCellValue());
                boolean[] excluidas = {excluirAuto, excluirPares};
                for (int coluna = 5; coluna <= 6; coluna++) {
                    var estilo = (org.apache.poi.xssf.usermodel.XSSFCellStyle) linha.getCell(coluna).getCellStyle();
                    if (excluidas[coluna - 5]) {
                        assertEquals(org.apache.poi.ss.usermodel.FillPatternType.SOLID_FOREGROUND, estilo.getFillPattern());
                        assertArrayEquals(new byte[]{(byte) 255, (byte) 247, (byte) 214}, estilo.getFillForegroundXSSFColor().getRGB());
                    } else {
                        assertEquals(org.apache.poi.ss.usermodel.FillPatternType.NO_FILL, estilo.getFillPattern());
                    }
                }
                assertEquals(org.apache.poi.ss.usermodel.FillPatternType.NO_FILL,
                        linha.getCell(7).getCellStyle().getFillPattern());
                String textoPdf = extractor.getTextFromPage(aba + 1).replaceAll("\\s+", " ");
                assertEquals(excluirAuto || excluirPares, textoPdf.contains(INDICADOR_NOTA_DESCONSIDERADA), textoPdf);
                assertTrue(textoPdf.contains("10,00"), textoPdf);
                assertTrue(textoPdf.contains("6,00"), textoPdf);
                assertFalse(textoPdf.contains("* Nota do tutor ajustada pelo papel"));
                if (excluirAuto || excluirPares) {
                    var legenda = sheet.getRow(sheet.getLastRowNum());
                    assertTrue(legenda.getCell(1).getStringCellValue().contains(INDICADOR_NOTA_DESCONSIDERADA));
                    assertEquals(org.apache.poi.ss.usermodel.FillPatternType.SOLID_FOREGROUND,
                            legenda.getCell(0).getCellStyle().getFillPattern());
                }
            }
        }
    }

    @Test
    void naoMostraLegendaDeNotasDesconsideradasQuandoDetalhesEstaoOcultos() throws IOException {
        var item = notas.historico().getFirst();
        notas = new NotasResponseDTO(notas.resumo(), List.of(new ItemNotaResponseDTO(
                item.sessaoId(), item.problemaId(), item.problemaNome(), item.sessaoData(), item.notaFinal(),
                item.notaTutor(), item.notaAuto(), item.notaPares(), item.pesoNotaTutor(),
                item.pesoNotaAutoavaliacao(), item.pesoNotaAvaliacaoPares(), item.notaTutorComPapel(), true, true)));
        prepararAlunoDaTurma();
        prepararNotasDaTurma();
        try (XSSFWorkbook workbook = abrirWorkbook(relatorioService.gerarPlanilhaTurma(turmaId, tutorId, apenasNotas));
             PdfReader reader = new PdfReader(relatorioService.gerarPdfTurma(turmaId, tutorId, apenasNotas))) {
            for (int aba = 0; aba < 2; aba++) {
                assertEquals(1, workbook.getSheetAt(aba).getLastRowNum());
                String textoPdf = new PdfTextExtractor(reader).getTextFromPage(aba + 1).replaceAll("\\s+", " ");
                assertFalse(textoPdf.contains(INDICADOR_NOTA_DESCONSIDERADA), textoPdf);
            }
        }
    }

    private void prepararAlunoDaTurma() {
        when(inscricaoService.listarAlunosDaTurma(eq(turmaId), eq(tutorId), any(Pageable.class), eq(true)))
                .thenReturn(new PageImpl<>(List.of(aluno)));
    }

    private void prepararNotasDaTurma() {
        when(notaService.buscarNotasDaTurmaPorAluno(turmaId, alunoId, tutorId))
                .thenReturn(notas);
    }

    private void prepararFrequenciaDaTurma() {
        when(frequenciaService.buscarFrequenciaDaTurma(turmaId, alunoId, tutorId))
                .thenReturn(frequencia);
    }

    private void prepararNotasDoProblema() {
        when(notaService.buscarNotasDoProblemaPorAluno(problemaId, alunoId, tutorId))
                .thenReturn(notas);
    }

    private void prepararFrequenciaDoProblema() {
        when(frequenciaService.buscarFrequenciaDoProblema(problemaId, alunoId, tutorId))
                .thenReturn(frequencia);
    }

    private XSSFWorkbook abrirWorkbook(byte[] arquivo) throws IOException {
        return new XSSFWorkbook(new ByteArrayInputStream(arquivo));
    }

    private NotasResponseDTO notas() {
        ResumoNotasResponseDTO resumo = new ResumoNotasResponseDTO(
                1, 1,
                BigDecimal.valueOf(8.5), BigDecimal.valueOf(8.0),
                BigDecimal.valueOf(9.0), BigDecimal.valueOf(8.5), BigDecimal.valueOf(8.0), false
        );

        ItemNotaResponseDTO item = new ItemNotaResponseDTO(
                sessaoId, problemaId, "Problema Teste", LocalDate.of(2026, 3, 10),
                BigDecimal.valueOf(8.5), BigDecimal.valueOf(8.0), BigDecimal.valueOf(9.0),
                BigDecimal.valueOf(8.5), BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.valueOf(8.0),
                false, false
        );

        return new NotasResponseDTO(resumo, List.of(item));
    }

    private FrequenciaResponseDTO frequencia() {
        ResumoFrequenciaResponseDTO resumo = new ResumoFrequenciaResponseDTO(1, 1, 0, 0, 100.0);

        ItemFrequenciaResponseDTO item = new ItemFrequenciaResponseDTO(
                sessaoId, problemaId, "Problema Teste",
                LocalDate.of(2026, 3, 10), LocalDateTime.of(2026, 3, 10, 10, 0),
                true, false
        );

        return new FrequenciaResponseDTO(resumo, List.of(item));
    }
}
