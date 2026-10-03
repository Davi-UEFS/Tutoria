package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.AlunoRequestDTO;
import com.Wonderwall.tutoria.dto.request.AtualizacaoAlunoDTO;
import com.Wonderwall.tutoria.dto.response.AlunoResponseDTO;
import com.Wonderwall.tutoria.service.AlunoService;
import com.Wonderwall.tutoria.service.AuthService;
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
@RequestMapping("/api/usuarios/alunos")
@AllArgsConstructor
public class AlunoController {

    private final AlunoService alunoService;

//    // GET /api/alunos/me
//    @GetMapping("/me")
//    public ResponseEntity<AlunoResponseDTO> getMe(){
//        // Pega o e-mail do usuário que está autenticado no momento via Spring Security
//        String emailAutenticado = SecurityContextHolder.getContext().getAuthentication().getName();
//
//        AlunoResponseDTO perfil = alunoService.buscarMeuPerfil(emailAutenticado);
//        return ResponseEntity.ok(perfil);
//    }


    // GET /api/alunos (Com paginação)
    @GetMapping
    public ResponseEntity<Page<AlunoResponseDTO>> listarAlunos(
            @RequestParam(required = false) String nome,
            @RequestParam(defaultValue = "false") boolean incluirInativos, // Nova flag
            @PageableDefault(sort = "nome", direction = Sort.Direction.ASC)
            Pageable pageable) {

        Page<AlunoResponseDTO> alunos = alunoService.listarAlunos(nome, incluirInativos, pageable);
        return ResponseEntity.ok(alunos);
    }


//    @GetMapping("/{id}")
//    public ResponseEntity<AlunoResponseDTO> buscarAlunoPorId(
//            @PathVariable UUID id,
//            @RequestParam(defaultValue = "false") boolean incluirInativos) { // Nova flag
//
//        AlunoResponseDTO aluno = alunoService.buscarPorId(id, incluirInativos);
//        return ResponseEntity.ok(aluno);
//    }

    // POST /api/alunos (consumindo multipart/form-data para upload de foto)
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AlunoResponseDTO> createUser(
            @Valid @ModelAttribute AlunoRequestDTO dadosAluno,
            @RequestPart("foto") MultipartFile foto) {

        // Manda pro service cadastrar (mantendo regras de negocio isoladas no Service)
        AlunoResponseDTO alunoCriado = alunoService.cadastroAluno(dadosAluno, foto);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(alunoCriado);
    }


//    // DELETE /api/alunos/{id}
//    @DeleteMapping("/{id}")
//    public ResponseEntity<Void> deleteAluno(@PathVariable UUID id) {
//        alunoService.deleteAluno(id);
//        return ResponseEntity.noContent().build();
//    }

    // SO ADMIN PODE FAZER HARD DELETE, AJUSTAR SEGURANÇA DEPOIS
//    @DeleteMapping("/hard-delete/{id}")
//    public ResponseEntity<Void> hardDeleteAluno(@PathVariable UUID id) {
//        alunoService.hardDeleteAluno(id);
//        return ResponseEntity.noContent().build();
//    }


//    // DELETE /api/alunos/me - Desativa o próprio usuário autenticado
//    @DeleteMapping("/me")
//    public ResponseEntity<Void> deleteMe() {
//        String emailAutenticado = SecurityContextHolder.getContext().getAuthentication().getName();
//        alunoService.deleteAlunoPorEmail(emailAutenticado);
//        return ResponseEntity.noContent().build();
//    }

    // PUT /api/usuarios/alunos/{id}
//    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
//    public ResponseEntity<AlunoResponseDTO> atualizarAluno(
//            @PathVariable UUID id,
//            @Valid @ModelAttribute AtualizacaoAlunoDTO dados,
//            @RequestPart(value = "foto", required = false) MultipartFile foto) {
//
//        AlunoResponseDTO alunoAtualizado = alunoService.atualizarAluno(id, dados, foto);
//        return ResponseEntity.ok(alunoAtualizado);
//    }
}