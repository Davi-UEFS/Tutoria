package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.inscricao.InscricaoDTO;
import com.Wonderwall.tutoria.dto.response.inscricao.AlunoTurmaDTO;
import com.Wonderwall.tutoria.dto.response.inscricao.InscricaoResponseDTO;
import com.Wonderwall.tutoria.service.InscricaoService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

import static org.springframework.data.domain.Sort.Direction.ASC;

@RestController
@RequestMapping("/api")
@AllArgsConstructor
class InscricaoController {

    private final InscricaoService inscricaoService;

    @PreAuthorize("hasAnyRole('ALUNO')")
    @PostMapping("/turmas/inscricao")
    public ResponseEntity<InscricaoResponseDTO> ingressarEmTurma(
            @Valid @RequestBody InscricaoDTO inscricao
            ){

        UUID id = SecurityUtil.getIdUsuarioAutenticado();
        InscricaoResponseDTO inscricaoDTO = inscricaoService
                .ingressarEmTurma(inscricao.codigoConvite(), id);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(inscricaoDTO);

    }

    @PreAuthorize("hasAnyRole('ALUNO')")
    @GetMapping("/me/turmas")
    public ResponseEntity<Page<InscricaoResponseDTO>> minhasTurmas(

            @RequestParam(defaultValue = "true") boolean ativa, // Nova flag
            @PageableDefault(sort = "dataIngresso", direction = ASC) Pageable pageable //!!!
    ){

        UUID id = SecurityUtil.getIdUsuarioAutenticado();

        Page<InscricaoResponseDTO> inscricoes = inscricaoService
                .listarTurmas(id, ativa,pageable);

        return ResponseEntity.ok(inscricoes);
    }

    @PreAuthorize("hasAnyRole('TUTOR', 'ALUNO')")
    @GetMapping("/turmas/{turmaId}/alunos")
    public ResponseEntity<Page<AlunoTurmaDTO>> listarAlunosDaTurma(
            @PathVariable UUID turmaId,
            @RequestParam(defaultValue = "false") boolean incluirHistorico,
            @PageableDefault(sort = "dataIngresso", direction = ASC) Pageable pageable
    ){

        UUID id = SecurityUtil.getIdUsuarioAutenticado();

        Page<AlunoTurmaDTO> alunos = incluirHistorico
                ? inscricaoService.listarAlunosDaTurma(turmaId, id, pageable, true)
                : inscricaoService.listarAlunosDaTurma(turmaId, id, pageable);

        return ResponseEntity.ok(alunos);

    }

    @PreAuthorize("hasAnyRole('TUTOR')")
    @DeleteMapping("/turmas/{turmaId}/alunos/{alunoId}")
    public ResponseEntity<Void> expulsarDaTurma(
            @PathVariable UUID turmaId,
            @PathVariable UUID alunoId
    ){
        UUID tutorId = SecurityUtil.getIdUsuarioAutenticado();

        inscricaoService.expulsarAluno(alunoId, turmaId, tutorId);

        return ResponseEntity.noContent().build();
    }

    @PreAuthorize("hasAnyRole('ALUNO')")
    @DeleteMapping("/turmas/{turmaId}/inscricao")
    public ResponseEntity<Void> sairDaTurma(
            @PathVariable UUID turmaId
    ){
        UUID id = SecurityUtil.getIdUsuarioAutenticado();
        inscricaoService.removerInscricao(id, turmaId);

        return ResponseEntity.noContent().build();
    }

}
