package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.TutorRequestDTO;
import com.Wonderwall.tutoria.dto.response.TutorResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.TutorMapper;
import com.Wonderwall.tutoria.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

// Responsavel pela gesta gestao de tutores pelo admin
@Service
@AllArgsConstructor
public class AdminTutorService {

    private final UserRepository userRepository;
    private final TutorMapper tutorMapper;
    private final PasswordEncoder passwordEncoder;

    // Recebo dados de um tutor e o cadastra
    public TutorResponseDTO cadastroTutor(TutorRequestDTO dadosTutor){

        // validação de duplicidade de email
        if(userRepository.existsByEmail(dadosTutor.email())){
            throw new RegraDeNegocioException("Email já cadastrado");

        }

        Usuario novoTutor = tutorMapper.toEntity(dadosTutor); // mapeia o DTO para entidade do bc

        // seta senha criptografada, tipo tutor para o usuario
        novoTutor.setSenhaHash(passwordEncoder.encode(dadosTutor.senha()));
        novoTutor.setTipo(Role.TUTOR);
        novoTutor.setAtivo(true);

        Usuario tutorSalvo = userRepository.save(novoTutor); // salva no bc

        return tutorMapper.toResponse(tutorSalvo); // retorno do DTO de resposta
    }

    public TutorResponseDTO buscarTutor(long id){

        Usuario tutor = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor não encontrado com ID: " + id));

        return tutorMapper.toResponse(tutor);
    }

    // remove tutor pelo id
    public void removerTutor(Long id){

        // verifica se existe tutor com o id
        Usuario tutor = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor não encontrado com ID: " + id));

        tutor.setAtivo(false); // marca tutor como inativo

    }

    public void removerTutor(String email){

        // verifica se existe tutor com o email
        if(!userRepository.existsByEmail(email)){
            throw new ResourceNotFoundException("Tutor não encontrado com email: " + email);
        }

        Usuario tutor = userRepository.findByEmail(email);
        tutor.setAtivo(false); // marca tutor como inativo
    }

}
