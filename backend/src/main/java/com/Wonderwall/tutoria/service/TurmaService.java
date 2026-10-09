package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.turma.CriarTurmaDTO;
import com.Wonderwall.tutoria.dto.response.turma.TurmaResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.persistence.EntityNotFoundException;
import com.Wonderwall.tutoria.util.CodigoGenerator;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@AllArgsConstructor
public class TurmaService {
    private final TurmaRepository turmaRepository;
    private final UserRepository usuarioRepository;

    @Transactional
    public TurmaResponseDTO criar(@Valid CriarTurmaDTO dto) {
        // 1. Obter usuário autenticado a partir do Spring Security
        UUID idUsuarioLogado = SecurityUtil.getIdUsuarioAutenticado();

        Usuario usuarioAutenticado = usuarioRepository.findById(idUsuarioLogado)
                .orElseThrow(() -> new EntityNotFoundException("Usuário autenticado não encontrado."));

        Usuario professorAtribuido;

        // 2. Regra de autorização
        if (Role.ADMIN.equals(usuarioAutenticado.getTipo())) {
            // ADMIN pode criar para qualquer professor informado no DTO
            if (dto.professorId() == null) {
                throw new IllegalArgumentException("Administradores devem informar o ID do professor.");
            }
            professorAtribuido = usuarioRepository.findById(dto.professorId())
                    .orElseThrow(() -> new EntityNotFoundException("Professor informado não encontrado."));

            if (!Role.TUTOR.equals(professorAtribuido.getTipo())) {
                throw new IllegalArgumentException("O usuário informado não possui o perfil de professor.");
            }
        } else if (Role.TUTOR.equals(usuarioAutenticado.getTipo())) {
            // PROFESSOR só pode criar turmas para si mesmo
            professorAtribuido = usuarioAutenticado;
        } else {
            throw new AccessDeniedException("Alunos e outros perfis não têm permissão para criar turmas.");
        }

        // 3. Validação dos pesos (usando BigDecimal/tolerância)
        validarSomaPesos(dto.pesoTutor(), dto.pesoAutovaliacao(), dto.pesoAvaliacaoPares());

        // Validação das datas do período
        if (dto.dataFimPeriodo().isBefore(dto.dataInicioPeriodo())) {
            throw new IllegalArgumentException("A data final do período não pode ser anterior à data de início.");
        }


        String codigo;
        do {
            codigo = CodigoGenerator.gerarCodigoAlfanumerico(6);
        } while (turmaRepository.existsByCodigoConvite(codigo)); // Se existir, gera um novo

        Turma turma = new Turma();
        turma.setNome(dto.nome());
        turma.setNomeDisciplina(dto.nomeDisciplina());
        turma.setProfessor(professorAtribuido);
        turma.setDataInicioPeriodo(dto.dataInicioPeriodo());
        turma.setDataFimPeriodo(dto.dataFimPeriodo());
        turma.setCargaHoraria(dto.cargaHoraria());
        turma.setPesoTutor(dto.pesoTutor());
        turma.setPesoAutovaliacao(dto.pesoAutovaliacao());
        turma.setPesoAvaliacaoPares(dto.pesoAvaliacaoPares());
        turma.setAutoavaliacao(dto.autoavaliacao());
        turma.setAvaliacaoPares(dto.avaliacaoPares());
        turma.setAtiva(true);
        turma.setBloqueada(false);
        turma.setCriacao(LocalDateTime.now());
        turma.setCodigoConvite(codigo);

        Turma salva = turmaRepository.save(turma);

        return TurmaResponseDTO.daEntidade(salva);
    }


    
    @Transactional(readOnly = true)
    public Page<TurmaResponseDTO> listarTodas(boolean incluirInativas, Pageable pageable) {
        Page<Turma> turmas;

        if (incluirInativas) {
            turmas = turmaRepository.findAll(pageable);
        } else {
            turmas = turmaRepository.findByAtivaTrue(pageable);
        }

        return turmas.map(TurmaResponseDTO::daEntidade);
    }

    @Transactional(readOnly = true)
    public TurmaResponseDTO buscarPorId(UUID id) {
        Turma turma = turmaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada."));
        return TurmaResponseDTO.daEntidade(turma);
    }

    @Transactional(readOnly = true)
    public Page<TurmaResponseDTO> listarMinhasTurmas(boolean incluirInativas, Pageable pageable) {
        UUID idProfessorLogado = SecurityUtil.getIdUsuarioAutenticado();

        Page<Turma> turmas;
        if (incluirInativas) {
            turmas = turmaRepository.findByProfessorId(idProfessorLogado, pageable);
        } else {
            turmas = turmaRepository.findByProfessorIdAndAtivaTrue(idProfessorLogado, pageable);
        }

        return turmas.map(TurmaResponseDTO::daEntidade);
    }

    // Metodos privados

    private void validarSomaPesos(Double pesoTutor, Double pesoAuto, Double pesoPares) {
        BigDecimal bTutor = BigDecimal.valueOf(pesoTutor != null ? pesoTutor : 0.0);
        BigDecimal bAuto = BigDecimal.valueOf(pesoAuto != null ? pesoAuto : 0.0);
        BigDecimal bPares = BigDecimal.valueOf(pesoPares != null ? pesoPares : 0.0);

        BigDecimal soma = bTutor.add(bAuto).add(bPares);

        // Compara se a soma é igual a 100.00 com margem para 2 casas decimais
        if (soma.compareTo(new BigDecimal("100.00")) != 0) {
            throw new IllegalArgumentException("A soma dos pesos (Tutor, Autoavaliação e Pares) deve ser exatamente 100%. Soma atual: " + soma);
        }
    }

}
