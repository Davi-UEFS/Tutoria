package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.AtualizacaoAlunoDTO;
import com.Wonderwall.tutoria.dto.request.UsuarioRequestDTO;
import com.Wonderwall.tutoria.dto.response.AlunoResponseDTO;
import com.Wonderwall.tutoria.dto.response.UsuarioResponseDTO;
import com.Wonderwall.tutoria.service.UsuarioService;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/user/me")
@AllArgsConstructor
class UsuarioController {

    private final UsuarioService usuarioService;

    @GetMapping
    public ResponseEntity<?> getMe(){
        // Pega o e-mail do usuário que está autenticado no momento via Spring Security
        String emailAutenticado = SecurityContextHolder.getContext().getAuthentication().getName();

        UsuarioResponseDTO perfil = usuarioService.buscarMeuPerfil(emailAutenticado);
        return ResponseEntity.ok(perfil);
    }

    @DeleteMapping
    public ResponseEntity<?> deleteMe() {
        String emailAutenticado = SecurityContextHolder.getContext().getAuthentication().getName();
        usuarioService.removerUsuario(emailAutenticado);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> atualizarAluno(
            @PathVariable Long id,
            @RequestBody UsuarioRequestDTO dados) {

        UsuarioResponseDTO usuarioAtualizado = usuarioService.atualizarUsuario(id, dados);
        return ResponseEntity.ok(usuarioAtualizado);
    }


}
