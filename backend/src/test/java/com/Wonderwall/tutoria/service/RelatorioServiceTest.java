package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.frequencia.FrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.frequencia.ItemFrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.frequencia.ResumoFrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.inscricao.AlunoTurmaDTO;
import com.Wonderwall.tutoria.dto.response.notas.ItemNotaResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.NotasResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.ResumoNotasResponseDTO;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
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
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RelatorioServiceTest {

    @Mock
    private NotaService notaService;

    @Mock
    private FrequenciaService frequenciaService;

    @Mock
    private InscricaoService inscricaoService;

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

    @BeforeEach
    void setUp() {
        turmaId = UUID.randomUUID();
        problemaId = UUID.randomUUID();
        tutorId = UUID.randomUUID();
        alunoId = UUID.randomUUID();
        sessaoId = UUID.randomUUID();

        aluno = new AlunoTurmaDTO(
                alunoId,
                "Aluno Teste",
                null,
                "2024001"
        );

        notas = notas();
        frequencia = frequencia();
    }

    @Test
    void deveGerarPlanilhaDaTurmaComResumoEHistorico() throws IOException {
        when(inscricaoService.listarAlunosDaTurma(
                eq(turmaId),
                eq(tutorId),
                any(Pageable.class))
        ).thenReturn(new PageImpl<>(List.of(aluno)));

        when(notaService.buscarNotasDaTurmaPorAluno(
                turmaId,
                alunoId,
                tutorId)
        ).thenReturn(notas);

        when(frequenciaService.buscarFrequenciaDaTurma(
                turmaId,
                alunoId)
        ).thenReturn(frequencia);

        byte[] arquivo = relatorioService.gerarPlanilhaTurma(
                turmaId,
                tutorId
        );

        assertNotNull(arquivo);
        assertTrue(arquivo.length > 0);

        try (XSSFWorkbook workbook = new XSSFWorkbook(new ByteArrayInputStream(arquivo))) {
            assertEquals(2, workbook.getNumberOfSheets());
            assertEquals("Resumo da Turma", workbook.getSheetName(0));
            assertEquals("Histórico Detalhado", workbook.getSheetName(1));

            var resumo = workbook.getSheet("Resumo da Turma");
            assertEquals("Matrícula", resumo.getRow(0).getCell(0).getStringCellValue());
            assertEquals("Nome", resumo.getRow(0).getCell(1).getStringCellValue());
            assertEquals("2024001", resumo.getRow(1).getCell(0).getStringCellValue());
            assertEquals("Aluno Teste", resumo.getRow(1).getCell(1).getStringCellValue());
            assertEquals(1, resumo.getRow(1).getCell(2).getNumericCellValue());
            assertEquals(8.5, resumo.getRow(1).getCell(4).getNumericCellValue());
            assertEquals(100.0, resumo.getRow(1).getCell(8).getNumericCellValue());

            var historico = workbook.getSheet("Histórico Detalhado");
            assertEquals("Aluno", historico.getRow(0).getCell(0).getStringCellValue());
            assertEquals("Data da Sessão", historico.getRow(0).getCell(2).getStringCellValue());
            assertEquals("Aluno Teste", historico.getRow(1).getCell(0).getStringCellValue());
            assertEquals("2024001", historico.getRow(1).getCell(1).getStringCellValue());
            assertEquals("Problema Teste", historico.getRow(1).getCell(3).getStringCellValue());
            assertEquals(8.5, historico.getRow(1).getCell(4).getNumericCellValue());
            assertEquals("Sim", historico.getRow(1).getCell(8).getStringCellValue());
        }

        verify(notaService).buscarNotasDaTurmaPorAluno(
                turmaId,
                alunoId,
                tutorId
        );

        verify(frequenciaService).buscarFrequenciaDaTurma(
                turmaId,
                alunoId
        );
    }

    @Test
    void deveGerarPlanilhaDoProblemaBuscandoDadosDoProblema() throws IOException {
        when(inscricaoService.listarAlunosDaTurma(
                eq(turmaId),
                eq(tutorId),
                any(Pageable.class))
        ).thenReturn(new PageImpl<>(List.of(aluno)));

        when(notaService.buscarNotasDoProblemaPorAluno(
                problemaId,
                alunoId,
                tutorId)
        ).thenReturn(notas);

        when(frequenciaService.buscarFrequenciaDoProblema(
                problemaId,
                alunoId)
        ).thenReturn(frequencia);

        byte[] arquivo = relatorioService.gerarPlanilhaProblema(
                turmaId,
                problemaId,
                tutorId
        );

        assertNotNull(arquivo);
        assertTrue(arquivo.length > 0);

        try (XSSFWorkbook workbook = new XSSFWorkbook(new ByteArrayInputStream(arquivo))) {
            assertEquals(2, workbook.getNumberOfSheets());
            assertEquals("Resumo do Problema", workbook.getSheetName(0));
            assertEquals("Histórico Detalhado", workbook.getSheetName(1));
        }

        verify(notaService).buscarNotasDoProblemaPorAluno(
                problemaId,
                alunoId,
                tutorId
        );

        verify(frequenciaService).buscarFrequenciaDoProblema(
                problemaId,
                alunoId
        );
    }

    @Test
    void deveBuscarDadosDeTodasAsPaginasAoGerarRelatorio() throws IOException {
        UUID outroAlunoId = UUID.randomUUID();
        AlunoTurmaDTO outroAluno = new AlunoTurmaDTO(
                outroAlunoId,
                "Outro Aluno",
                null,
                "2024002"
        );

        when(inscricaoService.listarAlunosDaTurma(
                eq(turmaId),
                eq(tutorId),
                any(Pageable.class))
        ).thenReturn(
                new PageImpl<>(List.of(aluno), Pageable.ofSize(10), 11),
                new PageImpl<>(List.of(outroAluno), Pageable.ofSize(10).withPage(1), 11)
        );

        when(notaService.buscarNotasDaTurmaPorAluno(
                eq(turmaId),
                any(UUID.class),
                eq(tutorId))
        ).thenReturn(notas);

        when(frequenciaService.buscarFrequenciaDaTurma(
                eq(turmaId),
                any(UUID.class))
        ).thenReturn(frequencia);

        byte[] arquivo = relatorioService.gerarPlanilhaTurma(
                turmaId,
                tutorId
        );

        assertNotNull(arquivo);
        assertTrue(arquivo.length > 0);

        try (XSSFWorkbook workbook = new XSSFWorkbook(new ByteArrayInputStream(arquivo))) {
            var resumo = workbook.getSheet("Resumo da Turma");

            assertEquals(2, resumo.getLastRowNum());
            assertEquals("Aluno Teste", resumo.getRow(1).getCell(1).getStringCellValue());
            assertEquals("Outro Aluno", resumo.getRow(2).getCell(1).getStringCellValue());
        }

        verify(notaService).buscarNotasDaTurmaPorAluno(
                turmaId,
                alunoId,
                tutorId
        );

        verify(notaService).buscarNotasDaTurmaPorAluno(
                turmaId,
                outroAlunoId,
                tutorId
        );

        verify(frequenciaService).buscarFrequenciaDaTurma(
                turmaId,
                alunoId
        );

        verify(frequenciaService).buscarFrequenciaDaTurma(
                turmaId,
                outroAlunoId
        );
    }

    @Test
    void deveGerarPdfDoProblemaComDadosDosAlunos() throws IOException {
        when(inscricaoService.listarAlunosDaTurma(
                eq(turmaId),
                eq(tutorId),
                any(Pageable.class))
        ).thenReturn(new PageImpl<>(List.of(aluno)));

        when(notaService.buscarNotasDoProblemaPorAluno(
                problemaId,
                alunoId,
                tutorId)
        ).thenReturn(notas);

        when(frequenciaService.buscarFrequenciaDoProblema(
                problemaId,
                alunoId)
        ).thenReturn(frequencia);

        byte[] arquivo = relatorioService.gerarPdfProblema(
                turmaId,
                problemaId,
                tutorId
        );

        assertNotNull(arquivo);
        assertTrue(arquivo.length > 0);

        verify(notaService).buscarNotasDoProblemaPorAluno(
                problemaId,
                alunoId,
                tutorId
        );

        verify(frequenciaService).buscarFrequenciaDoProblema(
                problemaId,
                alunoId
        );
    }

    private NotasResponseDTO notas() {
        ResumoNotasResponseDTO resumo = new ResumoNotasResponseDTO(
                1,
                1,
                BigDecimal.valueOf(8.5),
                BigDecimal.valueOf(8.0),
                BigDecimal.valueOf(9.0),
                BigDecimal.valueOf(8.5)
        );

        ItemNotaResponseDTO item = new ItemNotaResponseDTO(
                sessaoId,
                problemaId,
                LocalDate.of(2026, 3, 10),
                BigDecimal.valueOf(8.5),
                BigDecimal.valueOf(8.0),
                BigDecimal.valueOf(9.0),
                BigDecimal.valueOf(8.5),
                BigDecimal.ONE,
                BigDecimal.ONE,
                BigDecimal.ONE
        );

        return new NotasResponseDTO(resumo, List.of(item));
    }

    private FrequenciaResponseDTO frequencia() {
        ResumoFrequenciaResponseDTO resumo = new ResumoFrequenciaResponseDTO(
                1,
                1,
                0,
                0,
                100.0
        );

        ItemFrequenciaResponseDTO item = new ItemFrequenciaResponseDTO(
                sessaoId,
                problemaId,
                "Problema Teste",
                LocalDate.of(2026, 3, 10),
                LocalDateTime.of(2026, 3, 10, 10, 0),
                true,
                false
        );

        return new FrequenciaResponseDTO(resumo, List.of(item));
    }
}