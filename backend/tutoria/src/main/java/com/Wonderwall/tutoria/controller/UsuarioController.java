package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.AtualizacaoUsuarioDTO;
import com.Wonderwall.tutoria.dto.response.AlunoResponseDTO;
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
@RequestMapping("/api/usuarios")
@AllArgsConstructor
class UsuarioController {

    private final UsuarioService usuarioService;


    // GET /api/user/{id} - Retorna os dados do usuário pelo ID, com opção de incluir inativos
    @GetMapping("/{id}")
    public ResponseEntity<UsuarioResponseDTO> buscarAlunoPorId(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "false") boolean incluirInativos) { // Nova flag

        UsuarioResponseDTO aluno = usuarioService.buscarMeuPerfil(id, incluirInativos);
        return ResponseEntity.ok(aluno);
    }

    // GET /api/user/me - Retorna os dados do usuário autenticado ALUNO ou TUTOR
    @GetMapping("/me")
    public ResponseEntity<?> getMe(){
        // Pega o e-mail do usuário que está autenticado no momento via Spring Security
        String emailAutenticado = SecurityContextHolder.getContext().getAuthentication().getName();

        UsuarioResponseDTO perfil = usuarioService.buscarMeuPerfil(emailAutenticado);
        return ResponseEntity.ok(perfil);
    }


    // GET /api/user - Lista usuários com filtros de nome e status, com paginação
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

    // PUT /api/user/me - Atualiza os dados do usuário autenticado ALUNO ou TUTOR
    @PutMapping("/me")
    public ResponseEntity<?> putMe(
            @RequestBody AtualizacaoUsuarioDTO dados,
            @RequestPart("foto") MultipartFile foto
    ){
        String emailAutenticado = SecurityContextHolder.getContext().getAuthentication().getName();

        UsuarioResponseDTO usuarioAtualizado = usuarioService.
                atualizarUsuario(emailAutenticado, dados, foto);

        return ResponseEntity.ok(usuarioAtualizado);
    }

    // PUT /api/user/{id} - Atualiza os dados do usuário autenticado ALUNO ou TUTOR
    @PutMapping("/{id}")
    public ResponseEntity<?> atualizarUsuario(
            @PathVariable UUID id,
            @RequestBody AtualizacaoUsuarioDTO dados,
            @RequestPart("foto") MultipartFile foto) {

        UsuarioResponseDTO usuarioAtualizado = usuarioService.atualizarUsuario(id, dados, foto);
        return ResponseEntity.ok(usuarioAtualizado);
    }


    // DELETE /api/user/me - Deleta o usuário autenticado ALUNO ou TUTOR
    @DeleteMapping("/me")
    public ResponseEntity<?> deleteMe() {
        String emailAutenticado = SecurityContextHolder.getContext().getAuthentication().getName();
        usuarioService.deleteUsuario(emailAutenticado);
        return ResponseEntity.noContent().build();
    }


    // DELETE /api/user/{id} - Deleta o usuário pelo ID (desativa)
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUsuario(@PathVariable UUID id) {
        usuarioService.deleteUsuario(id);
        return ResponseEntity.noContent().build();
    }


    // DELETE /api/user/hard-delete/{id} - Deleta o usuário pelo ID (hard delete) APENAS ADMIN PODE FAZER HARD DELETE, AJUSTAR SEGURANÇA DEPOIS
    @DeleteMapping("/hard-delete/{id}")
    public ResponseEntity<Void> hardDeleteUsuario(@PathVariable UUID id) {
        usuarioService.hardDeleteUsuario(id);
        return ResponseEntity.noContent().build();

    }




}
