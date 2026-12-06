package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.response.test.CenarioTurmaDTO;
import com.Wonderwall.tutoria.dto.response.test.UsuarioTestDTO;
import com.Wonderwall.tutoria.dto.response.inscricao.InscricaoResponseDTO;
import com.Wonderwall.tutoria.dto.request.inscricao.InscricaoDTO;
import com.Wonderwall.tutoria.dto.request.test.AvaliarSessaoTestDTO;
import com.Wonderwall.tutoria.dto.response.sessao.SessaoResponseDTO;
import java.util.List;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.service.TestSupportService;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;


@Controller
@RequestMapping("/api/test-support")
@AllArgsConstructor
@Profile({"dev", "api", "e2e"})
public class TestSupportController {

    private final TestSupportService testSupportService;

    @PostMapping("/aluno")
    public ResponseEntity<UsuarioTestDTO> criarTutor(){

        return ResponseEntity.ok(testSupportService.criarUsuario(Role.ALUNO));

    }

    @PostMapping("/tutor")
    public ResponseEntity<UsuarioTestDTO> criarTutor2(){

        return ResponseEntity.ok(testSupportService.criarUsuario(Role.TUTOR));

    }

    @PostMapping("/admin")
    public ResponseEntity<UsuarioTestDTO> criarAdmin() {
        return ResponseEntity.ok(testSupportService.criarUsuario(Role.ADMIN));
    }

    @PostMapping("/turma2problemas2sessoes")
    public ResponseEntity<CenarioTurmaDTO> criarTurmaSemAlunos(
            @RequestParam(required = false) List<java.util.UUID> alunoIds,
            @RequestParam(required = false) java.util.UUID modeloId){

        return ResponseEntity.ok(testSupportService.criarTurma(SecurityUtil.getIdUsuarioAutenticado(), alunoIds, modeloId));
    }

    @PostMapping("/popular-turma")
    public ResponseEntity<List<InscricaoResponseDTO>> popularTurma10Alunos(
        @RequestBody InscricaoDTO dto){
        return ResponseEntity.ok(testSupportService.popularTurma(dto.codigoConvite()));
    }

    @PostMapping("/avaliar-sessao")
    public ResponseEntity<SessaoResponseDTO> avaliarSessao(
            @RequestBody @Valid AvaliarSessaoTestDTO dto) {
        return ResponseEntity.ok(testSupportService.avaliarSessao(
                dto.turmaId(),
                dto.sessaoId(),
                SecurityUtil.getIdUsuarioAutenticado()));
    }

    @PostMapping("/sessoes/{sessaoId}/abrir-historico")
    public ResponseEntity<SessaoResponseDTO> abrirSessaoHistorica(
            @org.springframework.web.bind.annotation.PathVariable java.util.UUID sessaoId) {
        return ResponseEntity.ok(testSupportService.abrirSessaoHistorica(sessaoId, SecurityUtil.getIdUsuarioAutenticado()));
    }

}
