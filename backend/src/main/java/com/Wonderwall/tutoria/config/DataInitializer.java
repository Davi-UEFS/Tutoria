package com.Wonderwall.tutoria.config;

import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZoneId;
import java.util.List;

@Component
@Profile({"dev", "e2e"})
public class DataInitializer implements CommandLineRunner {

    private static final ZoneId ZONA_SAO_PAULO =
            ZoneId.of("America/Sao_Paulo");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TurmaRepository turmaRepository;

    public DataInitializer(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            TurmaRepository turmaRepository
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.turmaRepository = turmaRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        String senhaHash = passwordEncoder.encode("12345678");

        criarSeNaoExistir(
                "Administrador",
                "admin@uefs.br",
                null,
                Role.ADMIN,
                senhaHash
        );

        criarSeNaoExistir(
                "PROFESSOR COM TURMA",
                "tutor1@uefs.br",
                "24000000",
                Role.TUTOR,
                senhaHash
        );

        criarSeNaoExistir(
                "PROFESSOR SEM TURMA",
                "tutor2@uefs.br",
                "24000001",
                Role.TUTOR,
                senhaHash
        );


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

        criarTurmaSeNaoExistir(
                "tutor1@uefs.br",
                "Engenharia de Software",
                "ABC123"
        );
    }

    private void criarSeNaoExistir(
            String nome,
            String email,
            String matricula,
            Role tipo,
            String senhaHash
    ) {
        if (userRepository.existsByEmail(email)) {
            return;
        }

        Usuario usuario = new Usuario();
        usuario.setNome(nome);
        usuario.setEmail(email);
        usuario.setMatricula(matricula);
        usuario.setSenhaHash(senhaHash);
        usuario.setTipo(tipo);
        usuario.setAtivo(true);

        userRepository.save(usuario);
    }

    private void criarTurmaSeNaoExistir(
            String emailProfessor,
            String nomeTurma,
            String codigoConvite
    ) {
        if (turmaRepository.existsByNome(nomeTurma)) {
            return;
        }

        Usuario professor = userRepository.findByEmail(emailProfessor)
                .orElseThrow(() -> new IllegalStateException(
                        "Professor não encontrado: " + emailProfessor
                ));

        Turma turma = new Turma();
        turma.setProfessor(professor);
        turma.setNomeDisciplina("EXA616");
        turma.setNome(nomeTurma);

        turma.setDataInicioPeriodo(
                LocalDate.now(ZONA_SAO_PAULO).minusDays(15)
        );

        turma.setDataFimPeriodo(
                LocalDate.now(ZONA_SAO_PAULO).plusDays(15)
        );

        turma.setCargaHoraria(60);
        turma.setCodigoConvite(codigoConvite);
        turma.setAtiva(true);
        turma.setBloqueada(false);
        turma.setAutoavaliacao(true);
        turma.setAvaliacaoPares(true);
        turma.setPesoTutor(0.5);
        turma.setPesoAutovaliacao(0.25);
        turma.setPesoAvaliacaoPares(0.25);

        turma.setCriacao(
                LocalDateTime.now(ZONA_SAO_PAULO)
        );

        turmaRepository.save(turma);
    }
}
