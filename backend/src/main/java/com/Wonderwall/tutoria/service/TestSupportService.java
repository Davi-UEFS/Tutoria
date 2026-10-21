package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.test.UsuarioTestDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.repository.UserRepository;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@Service
@Profile({"dev", "e2e"})
public class TestSupportService {

    private static final String SENHA_PADRAO = "12345678";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;

    public TestSupportService(UserRepository userRepository, PasswordEncoder passwordEncoder, TokenService tokenService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
    }

    @Transactional
    public UsuarioTestDTO criarUsuario(Role tipo) {
        String sufixo = UUID.randomUUID().toString().substring(0, 8);

        Usuario aluno = new Usuario();
        aluno.setNome(tipo.name() + " " + sufixo);
        aluno.setEmail(tipo.name().toLowerCase() + "-" + sufixo + "@uefs.br");
        aluno.setMatricula(tipo == Role.ADMIN ? null : gerarMatriculaUnica());
        aluno.setSenhaHash(passwordEncoder.encode(SENHA_PADRAO));
        aluno.setTipo(tipo);
        aluno.setAtivo(true);
        // fotoPerfilUrl fica null mesmo.

        Usuario salvo = userRepository.save(aluno);

        String token = tokenService.gerarToken(salvo);

        return new UsuarioTestDTO(
                salvo.getId(), salvo.getNome(), salvo.getEmail(),
                salvo.getMatricula(), SENHA_PADRAO, tipo, token
        );
    }

    private String gerarMatriculaUnica() {
        String matricula;
        do {
            matricula = String.valueOf(
                    ThreadLocalRandom.current().nextLong(10_000_000L, 99_999_999L));
        } while (userRepository.existsByMatricula(matricula));
        return matricula;
    }

}