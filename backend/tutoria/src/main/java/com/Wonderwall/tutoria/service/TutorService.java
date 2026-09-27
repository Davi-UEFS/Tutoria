package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.TutorCadastroDTO;
import com.Wonderwall.tutoria.dto.response.TutorResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.util.SenhaGerador;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

// Responsável pela gestão de tutores pelo admin
@Service
@AllArgsConstructor
public class TutorService {

    private final UserRepository userRepository;
    private final UsuarioMapper usuarioMapper;
    private final PasswordEncoder passwordEncoder;

    // Recebe dados de um tutor e o cadastra
    @Transactional
    public TutorResponseDTO cadastroTutor(TutorCadastroDTO dadosTutor) {

        // Validação de duplicidade de email
        if (userRepository.existsByEmail(dadosTutor.email())) {
            throw new RegraDeNegocioException("Email já cadastrado");
        }

        //tutor não tem matrícula
        if (dadosTutor.matricula() != null && !dadosTutor.matricula().isBlank()) {
            if (userRepository.existsByMatricula(dadosTutor.matricula())) {
                throw new RegraDeNegocioException("Matrícula já cadastrada");
            }
        }

        Usuario novoTutor = usuarioMapper.toEntity(dadosTutor);

        // Gera senha aleatória
        String senhaTemporaria = SenhaGerador.gerarSenhaTemporaria(8);

        // Define senha criptografada, tipo tutor e status
        novoTutor.setSenhaHash(passwordEncoder.encode(senhaTemporaria));
        novoTutor.setTipo(Role.TUTOR);
        novoTutor.setAtivo(true);

        Usuario tutorSalvo = userRepository.save(novoTutor);

        // Retorna a senha enquanto o serviço de email não existe
        return usuarioMapper.toResponse(tutorSalvo);
    }

    // Busca tutor pelo ID
    public TutorResponseDTO buscarTutor(UUID id) {

        Usuario tutor = userRepository.findByIdAndTipo(id, Role.TUTOR)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Tutor não encontrado com ID: " + id
                ));

        return usuarioMapper.toResponse(tutor);
    }

    // Lista tutores com filtro por nome, status e paginação
    public Page<TutorResponseDTO> listarTutor(
            String nome,
            boolean incluirInativos,
            Pageable pageable
    ) {

        Page<Usuario> paginaTutores;

        if (nome != null && !nome.isBlank()) {

            if (incluirInativos) {
                paginaTutores = userRepository
                        .findByNomeContainingIgnoreCaseAndTipo(
                                nome,
                                Role.TUTOR,
                                pageable
                        );
            } else {
                paginaTutores = userRepository
                        .findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(
                                nome,
                                Role.TUTOR,
                                pageable
                        );
            }

        } else {

            if (incluirInativos) {
                paginaTutores = userRepository
                        .findByTipo(Role.TUTOR, pageable);
            } else {
                paginaTutores = userRepository
                        .findByTipoAndAtivoTrue(Role.TUTOR, pageable);
            }
        }

        return paginaTutores.map(usuarioMapper::toResponse);
    }

    // Desativa tutor pelo ID
    @Transactional
    public void removerTutor(UUID id) {

        Usuario tutor = userRepository.findByIdAndTipo(id, Role.TUTOR)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Tutor não encontrado com ID: " + id
                ));

        tutor.setAtivo(false);
        userRepository.save(tutor);
    }

    // Desativa tutor pelo email
    @Transactional
    public void removerTutor(String email) {

        Usuario tutor = userRepository.findByEmailAndTipo(email, Role.TUTOR)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Tutor não encontrado com Email: " + email
                ));

        tutor.setAtivo(false);
        userRepository.save(tutor);
    }
}