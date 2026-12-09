package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.turma.AtualizarTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.CriarTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.VincularModeloEstruturalDTO;
import com.Wonderwall.tutoria.dto.response.turma.TurmaResponseDTO;
import com.Wonderwall.tutoria.dto.response.turma.CriterioTurmaConfiguradoResponseDTO;
import com.Wonderwall.tutoria.service.TurmaService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;
import java.util.List;

@RestController
@RequestMapping("/api/turmas")
public class TurmaController {

    private final TurmaService turmaService;

    public TurmaController(TurmaService turmaService) {
        this.turmaService = turmaService;
    }


    // Criacao de turmas
    @PreAuthorize("hasAnyRole('ADMIN', 'TUTOR')") // So tutores e Admins podem criar turmas
    @PostMapping
    public ResponseEntity<TurmaResponseDTO> criar(@Valid @RequestBody CriarTurmaDTO dto) {
        TurmaResponseDTO resposta = turmaService.criar(dto, SecurityUtil.getIdUsuarioAutenticado());
        return ResponseEntity.status(HttpStatus.CREATED).body(resposta);
    }



    // Listagem de turmas
    @PreAuthorize("hasAnyRole('ADMIN')") // Lista todas as turmas  SO ADMIN
    @GetMapping
    public ResponseEntity<Page<TurmaResponseDTO>> listarTodas(
            @RequestParam(name = "incluirInativas", defaultValue = "false") boolean incluirInativas,
            @PageableDefault(page = 0, size = 10, sort = "criacao", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Page<TurmaResponseDTO> pagina = turmaService.listarTodas(SecurityUtil.getIdUsuarioAutenticado(), incluirInativas, pageable);
        return ResponseEntity.ok(pagina);
    }

    // Cadastro de modelos
    @PreAuthorize("hasAnyRole('ADMIN', 'TUTOR')") // So tutores e Admins podem mudar o modelo de turma
    @PostMapping("/{id}/modelo-estrutural")
    public ResponseEntity<Void> aplicarModeloEstrutural(
            @PathVariable UUID id,
            @Valid @RequestBody VincularModeloEstruturalDTO dto
    ) {
        turmaService.aplicarModeloEstruturalEmTurma(id, dto.modeloEstruturalId(), SecurityUtil.getIdUsuarioAutenticado());
        return ResponseEntity.ok().build();
    }

    // Lista as turmas do professor logado
    @PreAuthorize("hasAnyRole('TUTOR')") // So tutores podem ver suas turmas
    @GetMapping("/minhas-turmas")
    public ResponseEntity<Page<TurmaResponseDTO>> listarMinhasTurmas(
            @RequestParam(name = "incluirInativas", defaultValue = "false") boolean incluirInativas,
            @PageableDefault(page = 0, size = 10, sort = "criacao", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Page<TurmaResponseDTO> pagina = turmaService.listarMinhasTurmas(SecurityUtil.getIdUsuarioAutenticado(), incluirInativas, pageable);
        return ResponseEntity.ok(pagina);
    }


    // Busca de turma por ID
    @PreAuthorize("hasAnyRole('ADMIN', 'TUTOR', 'ALUNO')") // todo mundo pode ver detalhes da turma caso esteja com o id
    @GetMapping("/{id}")
    public ResponseEntity<TurmaResponseDTO> buscarPorId(@PathVariable UUID id) {
        return ResponseEntity.ok(turmaService.buscarPorId(id, SecurityUtil.getIdUsuarioAutenticado()));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TUTOR')")
    @GetMapping("/{id}/configuracao-avaliacao")
    public ResponseEntity<List<CriterioTurmaConfiguradoResponseDTO>> buscarConfiguracaoAvaliacao(
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(turmaService.buscarConfiguracaoAvaliacao(id, SecurityUtil.getIdUsuarioAutenticado()));
    }



    // Atualizacao de turmas
    @PreAuthorize("hasAnyRole('TUTOR')") // So tutores podem editar turmas
    @PutMapping("/{id}")
    public ResponseEntity<TurmaResponseDTO> atualizar(
            @PathVariable UUID id,
            @Valid @RequestBody AtualizarTurmaDTO dto
    ) {
        return ResponseEntity.ok(turmaService.atualizar(id, dto, SecurityUtil.getIdUsuarioAutenticado()));
    }



    // Inativacao de turmas
    @PreAuthorize("hasAnyRole('ADMIN', 'TUTOR')") // So tutores e Admins podem inativar turmas
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> inativar(@PathVariable UUID id) {
        turmaService.inativar(id, SecurityUtil.getIdUsuarioAutenticado());
        return ResponseEntity.noContent().build();
    }



    // Exclusao definitiva de turmas
    @PreAuthorize("hasAnyRole('ADMIN')") // So Admins podem deletar turmas
    @DeleteMapping("/hard-delete/{id}")
    public ResponseEntity<Void> deletar(@PathVariable UUID id) {
        turmaService.deletar(id);
        return ResponseEntity.noContent().build();
    }
}
