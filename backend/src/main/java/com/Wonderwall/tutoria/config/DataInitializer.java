package com.Wonderwall.tutoria.config;

import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.repository.UserRepository; // ajuste o pacote/nome se for diferente
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
@Profile({"dev", "e2e"})
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        String senhaHash = passwordEncoder.encode("12345678");

        criarSeNaoExistir("Administrador", "admin@uefs.br", null, Role.ADMIN, senhaHash);

        // Nomes dos integrantes: minúsculos e sem acento, pois viram o e-mail
        List<String> integrantes = List.of(
                "Alisson", "Allany", "Antonio", "Davi", "Guilherme", "Ikhlas",
                "Julia", "Kauan", "Lucas", "Nicolas", "Nycolas"
        );

        int mat = 24111000;
        for (String nome : integrantes) {

            criarSeNaoExistir(
                    nome.toUpperCase(),
                    nome.toLowerCase() + "@uefs.br",
                    String.valueOf(mat++),
                    Role.ALUNO,
                    senhaHash
            );
        }
    }

    private void criarSeNaoExistir(String nome, String email, String matricula,
                                   Role tipo, String senhaHash) {
        if (userRepository.existsByEmail(email)) return;

        Usuario u = new Usuario();
        u.setNome(nome);
        u.setEmail(email);
        u.setMatricula(matricula);
        u.setSenhaHash(senhaHash);
        u.setTipo(tipo);
        u.setAtivo(true);
        userRepository.save(u);
    }
}