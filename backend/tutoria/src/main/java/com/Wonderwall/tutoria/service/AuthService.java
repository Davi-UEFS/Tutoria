package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.AlunoRequestDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.UserRespository;
import lombok.AllArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service // Mostra pro spring que a classe é um service
@AllArgsConstructor  // cria o construtor automaticamente
public class AuthService {

    private final UsuarioMapper usuarioMapper;
    private final UserRespository  userRepository;
    private final PasswordEncoder passwordEncoder;

    // recebe os dados de um aluno e cadastra ele no app
    public void cadastroAluno(AlunoRequestDTO dadosAluno) {

        var novoAluno = usuarioMapper.toEntity(dadosAluno);

        novoAluno.setSenhaHash(
                passwordEncoder.encode(dadosAluno.senha())
        );

        // ROLE é setada aqui! APENAS ALUNO
        novoAluno.setTipo(Role.ALUNO);
        // Verifica se email da existe
        if (userRepository.existsByEmail(dadosAluno.email())) {
            throw new RuntimeException("E-mail já cadastrado");
        }

        userRepository.save(novoAluno);
    }

}
