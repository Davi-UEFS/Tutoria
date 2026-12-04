package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.relatorio.RelatorioOptions;
import com.Wonderwall.tutoria.service.RelatorioService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.UUID;

@RestController
@RequestMapping("/api/relatorios")
@RequiredArgsConstructor
public class RelatorioController {

    private static final MediaType EXCEL_MEDIA_TYPE = MediaType.parseMediaType(
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    private final RelatorioService relatorioService;

    @GetMapping("/turmas/{turmaId}/excel")
    public ResponseEntity<byte[]> gerarExcelTurma(
            @PathVariable UUID turmaId,
            @ModelAttribute RelatorioOptions options
            ) throws IOException {

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();

        byte[] arquivo = relatorioService.gerarPlanilhaTurma(
                turmaId, tutorId, options);

        return respostaArquivo(arquivo, "relatorio-turma.xlsx", EXCEL_MEDIA_TYPE);
    }

    @GetMapping("/turmas/{turmaId}/pdf")
    public ResponseEntity<byte[]> gerarPdfTurma(
            @PathVariable UUID turmaId,
            @ModelAttribute RelatorioOptions options
    ) throws IOException {

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();

        byte[] arquivo = relatorioService.gerarPdfTurma(turmaId, tutorId, options);

        return respostaArquivo(arquivo, "relatorio-turma.pdf", MediaType.APPLICATION_PDF);
    }

    @GetMapping("/turmas/{turmaId}/problemas/{problemaId}/excel")
    public ResponseEntity<byte[]> gerarExcelProblema(
            @PathVariable UUID turmaId,
            @PathVariable UUID problemaId,
            @ModelAttribute RelatorioOptions options
    ) throws IOException {

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();

        byte[] arquivo = relatorioService.gerarPlanilhaProblema(
                turmaId, problemaId, tutorId, options);

        return respostaArquivo(arquivo, "relatorio-problema.xlsx", EXCEL_MEDIA_TYPE);
    }

    @GetMapping("/turmas/{turmaId}/problemas/{problemaId}/pdf")
    public ResponseEntity<byte[]> gerarPdfProblema(
            @PathVariable UUID turmaId,
            @PathVariable UUID problemaId,
            @ModelAttribute RelatorioOptions options
    ) throws IOException {

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();

        byte[] arquivo = relatorioService.gerarPdfProblema(
                turmaId, problemaId, tutorId, options);

        return respostaArquivo(arquivo, "relatorio-problema.pdf", MediaType.APPLICATION_PDF);
    }

    @GetMapping("/turmas/{turmaId}/sessoes/{sessaoId}/excel")
    public ResponseEntity<byte[]> gerarExcelSessao(
            @PathVariable UUID turmaId,
            @PathVariable UUID sessaoId,
            @ModelAttribute RelatorioOptions options
    ) throws IOException {
        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        byte[] arquivo = relatorioService.gerarPlanilhaSessao(
                turmaId, sessaoId, tutorId, options);
        return respostaArquivo(arquivo, "relatorio-sessao.xlsx", EXCEL_MEDIA_TYPE);
    }

    @GetMapping("/turmas/{turmaId}/sessoes/{sessaoId}/pdf")
    public ResponseEntity<byte[]> gerarPdfSessao(
            @PathVariable UUID turmaId,
            @PathVariable UUID sessaoId,
            @ModelAttribute RelatorioOptions options
    ) throws IOException {
        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();
        byte[] arquivo = relatorioService.gerarPdfSessao(
                turmaId, sessaoId, tutorId, options);
        return respostaArquivo(arquivo, "relatorio-sessao.pdf", MediaType.APPLICATION_PDF);
    }

    private ResponseEntity<byte[]> respostaArquivo(
            byte[] arquivo,
            String nomeArquivo,
            MediaType tipoConteudo
    ) {
        return ResponseEntity.ok()
                .contentType(tipoConteudo)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + nomeArquivo + "\"")
                .body(arquivo);
    }
}