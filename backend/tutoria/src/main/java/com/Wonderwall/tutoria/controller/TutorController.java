package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.TutorCadastroDTO;
import com.Wonderwall.tutoria.dto.response.TutorResponseDTO;
import com.Wonderwall.tutoria.dto.response.UsuarioResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.service.TutorService;
import com.Wonderwall.tutoria.service.UsuarioService;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/usuarios/tutores")
@AllArgsConstructor
// controler do admin para operacoes com tutores
public class TutorController {

    private final TutorService tutorService;
    private final UsuarioService usuarioService;

    // POST cadastro de tutor
    @PostMapping
    public ResponseEntity<?> cadastrarTutor(
            @Valid @RequestBody TutorCadastroDTO dto
    ){

        TutorResponseDTO response = tutorService.cadastroTutor(dto); // chama service para cadastro

        return ResponseEntity.status(HttpStatus.CREATED).
                body(response);

    }

    // GET listagem de tutores com filtros de nome e ativos e paginação
    @GetMapping
    public ResponseEntity<?> listarTutor(
            @RequestParam(required = false) String nome,
            @RequestParam(defaultValue = "false") boolean incluirInativos,
            @PageableDefault(sort = "nome", direction = Sort.Direction.ASC)
            Pageable pageable
    ){

        Page<UsuarioResponseDTO> tutores = usuarioService.listarUsuario(nome, Role.TUTOR,incluirInativos,pageable);

        return ResponseEntity.ok(tutores);
    }

    /**
    // Get /id busca tutor pelo id
    @GetMapping("/{id}")
    public ResponseEntity<?> buscarTutor(
            @PathVariable UUID id
    ){

        TutorResponseDTO response = tutorService.
                buscarTutor(id);

        return ResponseEntity.ok(response);
    }

    // DELETE marca tutor como inativo por id
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deletarTutor(@PathVariable UUID id){

        tutorService.removerTutor(id);

        return ResponseEntity.noContent().build();
    }

    // DELETE marca tutor como inativo por email
    @DeleteMapping()
    public ResponseEntity<?> deletarTutor(@RequestParam String email){

        tutorService.removerTutor(email);

        return ResponseEntity.noContent().build();
    }
    **/

}
