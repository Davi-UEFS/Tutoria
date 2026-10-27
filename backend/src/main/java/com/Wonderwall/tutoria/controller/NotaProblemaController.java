package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.response.avaliacao.NotasProblemaResponseDTO;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.ProblemaRepository;
import com.Wonderwall.tutoria.service.CalculoNotaService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.UUID;

@RestController
@RequestMapping("/api/problemas")
@AllArgsConstructor
public class NotaProblemaController {
    private final CalculoNotaService calculoNotaService;
    private final ProblemaRepository problemaRepository;
    private final InscricaoRepository inscricaoRepository;

    @GetMapping("/{problemaId}/alunos/{alunoId}/notas")
    @PreAuthorize("hasAnyRole('TUTOR', 'ALUNO')")
    public ResponseEntity<NotasProblemaResponseDTO> obterNotasDoProblema(
            @PathVariable UUID problemaId, @PathVariable UUID alunoId) {
        Usuario usuario = SecurityUtil.getUsuarioAutenticado();
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado"));

        if (usuario.getTipo() == Role.ALUNO) {
            if (!usuario.getId().equals(alunoId)) {
                throw new AutorizacaoInvalidaException("O aluno só pode consultar as próprias notas.");
            }
            validarInscricaoAtiva(alunoId, problema);
        } else if (usuario.getTipo() == Role.TUTOR) {
            if (problema.getTurma().getProfessor() == null ||
                    !problema.getTurma().getProfessor().getId().equals(usuario.getId())) {
                throw new AutorizacaoInvalidaException("O tutor não é responsável por esta turma.");
            }
            validarInscricaoAtiva(alunoId, problema);
        } else {
            throw new AutorizacaoInvalidaException("Perfil não autorizado a consultar estas notas.");
        }

        return ResponseEntity.ok(calculoNotaService.obterNotasDoProblema(problemaId, alunoId));
    }

    private void validarInscricaoAtiva(UUID alunoId, Problema problema) {
        boolean ativa = inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, problema.getTurma().getId());
        if (!ativa) {
            throw new AutorizacaoInvalidaException("O aluno não possui inscrição ativa nesta turma.");
        }
    }
}
