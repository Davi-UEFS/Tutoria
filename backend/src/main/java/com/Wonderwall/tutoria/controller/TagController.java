package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.tag.TagRequestDTO;
import com.Wonderwall.tutoria.dto.response.tag.TagResponseDTO;
import com.Wonderwall.tutoria.entity.Tag;
import com.Wonderwall.tutoria.service.TagService;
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

import java.util.Set;
import java.util.UUID;

import static org.springframework.data.domain.Sort.Direction.ASC;

@RestController
@RequestMapping("/api")
@AllArgsConstructor
class TagController {

    private final TagService tagService;

    // -------------------------------------------------------------
    // -------------------- CRUD TAGS ------------------------------
    // -------------------------------------------------------------

    @PostMapping("/tags")
    @PreAuthorize("hasAnyRole('TUTOR')")
    public ResponseEntity<TagResponseDTO> criarTag(
            @Valid @RequestBody TagRequestDTO dto
            ){

        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();
        TagResponseDTO tag = tagService.criarTag(dto, usuarioId);

        return ResponseEntity.status(HttpStatus.CREATED).body(tag);
    }

    @GetMapping("/tags")
    @PreAuthorize("hasAnyRole('TUTOR')")
    public ResponseEntity<Page<TagResponseDTO>> listarTags(
            @PageableDefault(sort = "nome", direction = ASC) Pageable pageable
    ){
        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();
        Page<TagResponseDTO> tagPage = tagService.listarTags(usuarioId, pageable);

        return ResponseEntity.ok(tagPage);
    }

    @DeleteMapping("/tags/{tagId}")
    @PreAuthorize("hasAnyRole('TUTOR')")
    public ResponseEntity<Void> deletarTag(
            @PathVariable UUID tagId
    ) {
        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();
        tagService.deletarTag(tagId, usuarioId);

        return ResponseEntity.noContent().build();
    }

    // --------------------------------------------------------
    // ----------------- PARTICIPACAO E TAGS ------------------
    // --------------------------------------------------------

    @PostMapping("/chamada/{chamadaId}/tags/{tagId}")
    @PreAuthorize("hasAnyRole('TUTOR')")
    public ResponseEntity<TagResponseDTO> adicionarTag(
            @PathVariable UUID chamadaId,
            @PathVariable UUID tagId
    ){
        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();
        TagResponseDTO tag = tagService.adicionarTag(chamadaId, tagId, usuarioId);

        return ResponseEntity.status(HttpStatus.CREATED).body(tag);
    }

    @GetMapping("/chamada/{chamadaId}/tags")
    @PreAuthorize("hasAnyRole('TUTOR', 'ALUNO')")
    public ResponseEntity<Set<TagResponseDTO>> listarTagsDaChamada(
            @PathVariable UUID chamadaId
    ){
        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();
        Set<TagResponseDTO> tags = tagService.listarTagsDaParticipacao(chamadaId, usuarioId);

        return ResponseEntity.ok(tags);
    }

    @DeleteMapping("/chamada/{chamadaId}/tags/{tagId}")
    @PreAuthorize("hasAnyRole('TUTOR')")
    public ResponseEntity<Void> removerTag(
            @PathVariable UUID chamadaId,
            @PathVariable UUID tagId
    ){
        UUID usuarioId = SecurityUtil.getIdUsuarioAutenticado();
        tagService.removerTag(chamadaId, tagId, usuarioId);

        return ResponseEntity.noContent().build();
    }


}
