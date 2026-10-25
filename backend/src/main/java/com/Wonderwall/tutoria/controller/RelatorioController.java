package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.service.RelatorioService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.UUID;

@RestController
@RequestMapping("/api/relatorios")
@RequiredArgsConstructor
public class RelatorioController {

    private final RelatorioService relatorioService;

    @GetMapping("/turmas/{turmaId}")
    public ResponseEntity<byte[]> gerarRelatorioDaTurma(
            @PathVariable UUID turmaId
    ) throws IOException {

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();

        byte[] arquivo = relatorioService.gerarPlanilhaTurma(
                turmaId,
                tutorId
        );

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                ))
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"relatorio-turma.xlsx\""
                )
                .body(arquivo);
    }

    @GetMapping("/turmas/{turmaId}/problemas/{problemaId}")
    public ResponseEntity<byte[]> gerarRelatorioDaTurma(
            @PathVariable UUID turmaId,
            @PathVariable UUID problemaId
    ) throws IOException {

        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();

        byte[] arquivo = relatorioService.gerarPlanilhaProblema(
                turmaId,
                problemaId,
                tutorId
        );

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                ))
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"relatorio-problema.xlsx\""
                )
                .body(arquivo);
    }

}
