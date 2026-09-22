package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.TutorRequestDTO;
import com.Wonderwall.tutoria.dto.response.TutorResponseDTO;
import com.Wonderwall.tutoria.service.AdminTutorService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

@Controller
@RequestMapping("/api/admin/tutores")
@AllArgsConstructor
// controler do admin para operacoes com tutores
public class AdminTutorController {

    private final AdminTutorService adminTutorService;

    // POST /api/admin/tutores
    @PostMapping
    public ResponseEntity<?> cadastrarTutor(
            @RequestBody TutorRequestDTO dto
    ){

        TutorResponseDTO response = adminTutorService.cadastroTutor(dto); // chama service para cadastro

        return ResponseEntity.status(HttpStatus.CREATED).body(response);

    }

    @GetMapping("/{id}")
    public ResponseEntity<?> buscarTutor(
            @PathVariable Long id
    ){

        TutorResponseDTO response = adminTutorService.buscarTutor(id);

        return ResponseEntity.status(HttpStatus.OK).body(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deletarTutor(@PathVariable Long id){

        adminTutorService.removerTutor(id);

        return ResponseEntity.noContent().build();
    }

    @DeleteMapping()
    public ResponseEntity<?> deletarTutor(@RequestParam String email){

        adminTutorService.removerTutor(email);

        return ResponseEntity.noContent().build();
    }


}
