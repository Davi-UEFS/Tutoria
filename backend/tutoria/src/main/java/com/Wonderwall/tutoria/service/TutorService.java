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

// Responsavel pela gesta gestao de tutores pelo admin
@Service
@AllArgsConstructor
public class TutorService {

    private final UserRepository userRepository;
    private final UsuarioMapper usuarioMapper;
    private final PasswordEncoder passwordEncoder;

    // Recebe dados de um tutor e o cadastra
    @Transactional
    public TutorResponseDTO cadastroTutor(TutorCadastroDTO dadosTutor){

        // validação de duplicidade de email
        if(userRepository.existsByEmail(dadosTutor.email())){
            throw new RegraDeNegocioException("Email já cadastrado");

        }

        if (userRepository.existsByMatricula(dadosTutor.matricula())) {
            throw new RegraDeNegocioException("Matrícula já cadastrada");
        }

        Usuario novoTutor = usuarioMapper.toEntity(dadosTutor); // mapeia o DTO para entidade do bc

        // gera senha aleatória
        String senhaTemporaria = SenhaGerador.gerarSenhaTemporaria(8);

        // seta senha criptografada, tipo tutor para o usuario
        novoTutor.setSenhaHash(passwordEncoder.encode(senhaTemporaria));
        novoTutor.setTipo(Role.TUTOR);
        novoTutor.setAtivo(true);

        Usuario tutorSalvo = userRepository.save(novoTutor);// salva no bc


        return new TutorResponseDTO(
                tutorSalvo.getId(),
                tutorSalvo.getNome(),
                tutorSalvo.getMatricula(),
                tutorSalvo.getEmail(),
                senhaTemporaria,
                tutorSalvo.isAtivo()
        ); // retornando senha enquanto nao ha servico de email
    }

    /**
    // busca tutor pelo id
    public TutorResponseDTO buscarTutor(UUID id){

        Usuario tutor = userRepository.findByIdAndTipo(id, Role.TUTOR)
                .orElseThrow(() -> new ResourceNotFoundException(
                                "Tutor não encontrado com ID: " + id
                        )); // busca um tutor com o id

        return usuarioMapper.toResponse(tutor);
    }

    // Lista tutores
    // Filtra com base em ativo e nome
    public Page<TutorResponseDTO> listarTutor(String nome, boolean incluirInativos, Pageable pageable){

        Page<Usuario> paginaTutores; // paginação

        if(nome != null && !nome.isBlank()){ // verifica se nome não é vazio ou branco
            if(incluirInativos) { // verifica se precisa incluir os inativos
                paginaTutores = userRepository.
                        findByNomeContainingIgnoreCaseAndTipo(nome, Role.TUTOR, pageable);
            }
            else { // busca sem inativos
                paginaTutores = userRepository.
                        findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(nome, Role.TUTOR, pageable);
            }
        }
        else { // busca sem filtro de nome
            if(incluirInativos) {
                paginaTutores = userRepository.findByTipo(Role.TUTOR, pageable);
            }
            else {
                paginaTutores = userRepository.findByTipoAndAtivoTrue(Role.TUTOR, pageable);
            }
        }

        return paginaTutores.map(usuarioMapper::toResponse);
    }

    // remove tutor pelo id
    @Transactional
    public void removerTutor(UUID id){

        // verifica se existe tutor com o id
        Usuario tutor = userRepository.findByIdAndTipo(id, Role.TUTOR)
                .orElseThrow(() -> new ResourceNotFoundException(
                                "Tutor não encontrado com ID: " + id
                        ));

        tutor.setAtivo(false); // marca tutor como inativo
        userRepository.save(tutor);

    }

    @Transactional
    public void removerTutor(String email){

        // verifica se existe tutor com o email
        Usuario tutor = userRepository.findByEmailAndTipo(email, Role.TUTOR)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Tutor não encontrado com Email: " + email
                ));

        tutor.setAtivo(false); // marca tutor como inativo
        userRepository.save(tutor);
    }
    **/

}
