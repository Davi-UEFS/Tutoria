package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.response.turma.MetricasTurmaResponseDTO;
import com.Wonderwall.tutoria.service.MetricasTurmaService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/turmas")
@RequiredArgsConstructor
public class MetricasTurmaController {

    private final MetricasTurmaService metricasTurmaService;

    @GetMapping("/{turmaId}/metricas")
    @PreAuthorize("hasRole('TUTOR')")
    public MetricasTurmaResponseDTO buscarMetricas(@PathVariable UUID turmaId) {
        return metricasTurmaService.buscarMetricas(turmaId, SecurityUtil.getIdUsuarioAutenticado());
    }
}
