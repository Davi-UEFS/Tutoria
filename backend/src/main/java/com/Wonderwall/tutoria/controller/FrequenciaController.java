package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.response.frequencia.FrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.frequencia.ItemFrequenciaResponseDTO;
import com.Wonderwall.tutoria.service.FrequenciaService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;

import java.util.UUID;

@RestController
@RequestMapping("/api")
@AllArgsConstructor
class FrequenciaController {

    private final FrequenciaService frequenciaService;

    @GetMapping("/sessao/{sessaoId}/frequencia")
    @PreAuthorize("hasAnyRole('ALUNO')")
    public ResponseEntity<ItemFrequenciaResponseDTO> buscarFrequenciaDaSessao(
            @PathVariable UUID sessaoId
    ){
        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();
        ItemFrequenciaResponseDTO frequencia = frequenciaService.buscarFrequenciaDaSessao(
                sessaoId, usuarioId);

        return ResponseEntity.ok(frequencia);
    }

    @GetMapping("/problema/{problemaId}/frequencia")
    @PreAuthorize("hasAnyRole('ALUNO')")
    public ResponseEntity<FrequenciaResponseDTO> buscarFrequenciaDoProblema(
            @PathVariable UUID problemaId
    ){
        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();
        FrequenciaResponseDTO frequencia = frequenciaService.buscarFrequenciaDoProblema(
                problemaId, usuarioId
        );

        return ResponseEntity.ok(frequencia);
    }

    @GetMapping("/turma/{turmaId}/frequencia")
    @PreAuthorize("hasAnyRole('ALUNO')")
    public ResponseEntity<FrequenciaResponseDTO> buscarFrequenciaDaTurma(
            @PathVariable UUID turmaId
    ){
        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();
        FrequenciaResponseDTO frequencia = frequenciaService.buscarFrequenciaDaTurma(
                turmaId, usuarioId
        );

        return ResponseEntity.ok(frequencia);
    }

    @GetMapping("/me/frequencia")
    @PreAuthorize("hasAnyRole('ALUNO')")
    public ResponseEntity<FrequenciaResponseDTO> buscarFrequencia(){

        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();
        FrequenciaResponseDTO frequencia = frequenciaService.buscarFrequenciaGeral(
                usuarioId
        );

        return ResponseEntity.ok(frequencia);

    }


}
