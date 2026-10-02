    package com.Wonderwall.tutoria.controller;

    import com.Wonderwall.tutoria.dto.request.TutorCadastroDTO;
    import com.Wonderwall.tutoria.dto.response.TutorResponseDTO;
    import com.Wonderwall.tutoria.service.TutorService;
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
    // Controller do admin para operações com tutores
    public class TutorController {

        private final TutorService tutorService;

        // POST /api/usuarios/tutores - Cadastro de tutor
        @PostMapping
        public ResponseEntity<TutorResponseDTO> cadastrarTutor(
                @Valid @RequestBody TutorCadastroDTO dto
        ) {

            TutorResponseDTO response = tutorService.cadastroTutor(dto);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(response);
        }

        // GET /api/usuarios/tutores - Listagem de tutores
        @GetMapping
        public ResponseEntity<Page<TutorResponseDTO>> listarTutor(
                @RequestParam(required = false) String nome,
                @RequestParam(defaultValue = "false") boolean incluirInativos,
                @PageableDefault(sort = "nome", direction = Sort.Direction.ASC)
                Pageable pageable
        ) {

            Page<TutorResponseDTO> tutores =
                    tutorService.listarTutor(nome, incluirInativos, pageable);

            return ResponseEntity.ok(tutores);
        }

        // GET /api/usuarios/tutores/{id} - Busca tutor pelo ID
        @GetMapping("/{id}")
        public ResponseEntity<TutorResponseDTO> buscarTutor(
                @PathVariable UUID id
        ) {

            TutorResponseDTO response = tutorService.buscarTutor(id);

            return ResponseEntity.ok(response);
        }

        // DELETE /api/usuarios/tutores/{id} - Desativa tutor pelo ID
        @DeleteMapping("/{id}")
        public ResponseEntity<Void> deletarTutor(@PathVariable UUID id) {

            tutorService.removerTutor(id);

            return ResponseEntity.noContent().build();
        }

        // DELETE /api/usuarios/tutores?email=... - Desativa tutor pelo email
        @DeleteMapping
        public ResponseEntity<Void> deletarTutor(
                @RequestParam String email
        ) {

            tutorService.removerTutor(email);

            return ResponseEntity.noContent().build();
        }
    }