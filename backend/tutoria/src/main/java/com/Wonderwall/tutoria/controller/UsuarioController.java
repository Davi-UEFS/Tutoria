package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.UsuarioRequestDTO;
import com.Wonderwall.tutoria.dto.response.UsuarioResponseDTO;
import com.Wonderwall.tutoria.service.UsuarioService;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/api/user")
@AllArgsConstructor
class UsuarioController {

    private final UsuarioService usuarioService;

    @GetMapping("/me")
    public ResponseEntity<?> getMe(){
        // Pega o e-mail do usuário que está autenticado no momento via Spring Security
        String emailAutenticado = SecurityContextHolder.getContext().getAuthentication().getName();

        UsuarioResponseDTO perfil = usuarioService.buscarMeuPerfil(emailAutenticado);
        return ResponseEntity.ok(perfil);
    }

    @DeleteMapping("/me")
    public ResponseEntity<?> deleteMe() {
        String emailAutenticado = SecurityContextHolder.getContext().getAuthentication().getName();
        usuarioService.deleteUsuario(emailAutenticado);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/me")
    public ResponseEntity<?> putMe(
            @RequestBody UsuarioRequestDTO dados,
            @RequestPart("foto") MultipartFile foto
    ){
        String emailAutenticado = SecurityContextHolder.getContext().getAuthentication().getName();

        UsuarioResponseDTO usuarioAtualizado = usuarioService.
                atualizarUsuario(emailAutenticado, dados, foto);

        return ResponseEntity.ok(usuarioAtualizado);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> atualizarUsuario(
            @PathVariable UUID id,
            @RequestBody UsuarioRequestDTO dados,
            @RequestPart("foto") MultipartFile foto) {

        UsuarioResponseDTO usuarioAtualizado = usuarioService.atualizarUsuario(id, dados, foto);
        return ResponseEntity.ok(usuarioAtualizado);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUsuario(@PathVariable UUID id) {
        usuarioService.deleteUsuario(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/hard-delete/{id}")
    public ResponseEntity<Void> hardDeleteUsuario(@PathVariable UUID id) {
        usuarioService.hardDeleteUsuario(id);
        return ResponseEntity.noContent().build();

    }

    @GetMapping()
    public ResponseEntity<?> listarUsuario(
            @RequestParam(required = false) String nome,
            @RequestParam(defaultValue = "false") boolean incluirInativos,
            @PageableDefault(sort = "nome", direction = Sort.Direction.ASC)
            Pageable pageable
    ){
        Page<UsuarioResponseDTO> usuarios = usuarioService.listarUsuario(nome, incluirInativos, pageable);

        return ResponseEntity.ok(usuarios);
    }

}
