package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.AtualizacaoUsuarioDTO;
import com.Wonderwall.tutoria.dto.request.LoginDTO;
import com.Wonderwall.tutoria.dto.response.AlunoResponseDTO;
import com.Wonderwall.tutoria.dto.response.AuthResponseDTO;
import com.Wonderwall.tutoria.dto.response.UsuarioResponseDTO;
import com.Wonderwall.tutoria.service.AuthService;
import com.Wonderwall.tutoria.service.UsuarioService;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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
    private final AuthService authService;

    //método de login
    @PostMapping("/login")
    public ResponseEntity<AuthResponseDTO> login(@RequestBody @Valid LoginDTO dadosLogin) {

        AuthResponseDTO resposta = authService.autenticar(dadosLogin);
        return ResponseEntity
                .status(HttpStatus.OK)
                .body(resposta);
    }

    // GET /api/usuarios/{id} - Retorna os dados do usuário pelo ID, com opção de incluir inativos
    @GetMapping("/{id}")
    public ResponseEntity<UsuarioResponseDTO> buscarAlunoPorId(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "false") boolean incluirInativos) { // Nova flag

        UsuarioResponseDTO aluno = usuarioService.buscarUsuario(id, incluirInativos);
        return ResponseEntity.ok(aluno);
    }

    // GET /api/usuarios/me - Retorna os dados do usuário autenticado ALUNO ou TUTOR
    @GetMapping("/me")
    public ResponseEntity<?> getMe(){
        // Pega o e-mail do usuário que está autenticado no momento via Spring Security
        String emailAutenticado = SecurityContextHolder.getContext().getAuthentication().getName();

        UsuarioResponseDTO perfil = usuarioService.buscarUsuario(emailAutenticado);
        return ResponseEntity.ok(perfil);
    }


    // GET /api/usuarios - Lista usuários com filtros de nome e status, com paginação
    @GetMapping()
    public ResponseEntity<?> listarUsuario(
            @RequestParam(required = false) String nome,
            @RequestParam(defaultValue = "false") boolean incluirInativos,
            @PageableDefault(sort = "nome", direction = Sort.Direction.ASC)
            Pageable pageable
    ){
        Page<UsuarioResponseDTO> usuarios = usuarioService.listarUsuario(nome, null,incluirInativos, pageable);

        return ResponseEntity.ok(usuarios);
    }

    // =========================================================================
    //ATUALIZAÇÃO DO PUT
    // =========================================================================

    // PUT /api/usuarios/me - Atualiza os dados do usuário autenticado
    @PutMapping(
            value = "/me",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE // Define que a rota aceita formulários multipart (essencial para envio de arquivos)
    )
    public ResponseEntity<?> putMe(
            @Valid @ModelAttribute AtualizacaoUsuarioDTO dados, // @ModelAttribute substitui o @RequestBody para conseguir ler os campos de texto vindos do multipart form
            @RequestPart(value = "foto", required = false) MultipartFile foto // Permite receber o arquivo da foto de perfil como opcional (required = false)
    ){
        // Pega o e-mail do usuário autenticado no contexto de segurança
        String emailAutenticado = SecurityContextHolder.getContext().getAuthentication().getName();

        // Passa os dados e a foto para o service processar a atualização
        UsuarioResponseDTO usuarioAtualizado = usuarioService.atualizarUsuario(emailAutenticado, dados, foto);

        return ResponseEntity.ok(usuarioAtualizado);
    }

    // PUT /api/usuarios/{id} - Atualiza os dados do usuário pelo ID
    @PutMapping(
            value = "/{id}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE // Garante que o Spring aceite dados em formato multipart/form-data nesta rota
    )
    public ResponseEntity<?> atualizarUsuario(
            @PathVariable UUID id,
            @Valid @ModelAttribute AtualizacaoUsuarioDTO dados, // Mapeia os campos de texto do formulário para o DTO de atualização
            @RequestPart(value = "foto", required = false) MultipartFile foto // Recebe opcionalmente uma nova foto de perfil
    ) {
        // Envia o ID, os dados textuais e a foto opcional para o service atualizar o usuário correspondente
        UsuarioResponseDTO usuarioAtualizado = usuarioService.atualizarUsuario(id, dados, foto);

        return ResponseEntity.ok(usuarioAtualizado);
    }

    // =========================================================================

    // DELETE /api/usuarios/me - Deleta o usuário autenticado ALUNO ou TUTOR
    @DeleteMapping("/me")
    public ResponseEntity<?> deleteMe() {
        String emailAutenticado = SecurityContextHolder.getContext().getAuthentication().getName();
        usuarioService.deleteUsuario(emailAutenticado);
        return ResponseEntity.noContent().build();
    }


    // DELETE /api/usuarios/{id} - Deleta o usuário pelo ID (desativa)
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUsuario(@PathVariable UUID id) {
        usuarioService.deleteUsuario(id);
        return ResponseEntity.noContent().build();
    }


    // DELETE /api/usuarios/hard-delete/{id} - Deleta o usuário pelo ID (hard delete) APENAS ADMIN PODE FAZER HARD DELETE, AJUSTAR SEGURANÇA DEPOIS
    @DeleteMapping("/hard-delete/{id}")
    public ResponseEntity<Void> hardDeleteUsuario(@PathVariable UUID id) {
        usuarioService.hardDeleteUsuario(id);
        return ResponseEntity.noContent().build();

    }




}