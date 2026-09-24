package com.Wonderwall.tutoria.service;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;

import com.Wonderwall.tutoria.dto.request.AlunoDTO;
import com.Wonderwall.tutoria.dto.request.CodigoRecuperacao;
import com.Wonderwall.tutoria.dto.request.EmailDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.UserRespository;
import lombok.AllArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@AllArgsConstructor
public class AuthService {


    private final EmailService emailService;
    private final UsuarioMapper usuarioMapper;
    private final UserRespository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final Random random = new Random();

    private final Map<String, CodigoRecuperacao> codigoRecuperacao =
            new ConcurrentHashMap<>();

    public void cadastroAluno(AlunoDTO dadosAluno) {

        var novoAluno = usuarioMapper.toEntity(dadosAluno);

        novoAluno.setSenhaHash(
                passwordEncoder.encode(dadosAluno.senha())
        );

        novoAluno.setTipo(Role.ALUNO);

        if (userRepository.existsByEmail(dadosAluno.email())) {
            throw new RuntimeException("E-mail já cadastrado");
        }

        userRepository.save(novoAluno);
    }

    public void verificarEmail(EmailDTO dados) {

        boolean existe = userRepository.existsByEmail(dados.email());

        if (!existe) {
            throw new RuntimeException("E-mail não encontrado!");
        }

        int numeroAleatorio =
                100000 + random.nextInt(900000);

        CodigoRecuperacao recuperacao =
                new CodigoRecuperacao(
                        numeroAleatorio,
                        LocalDateTime.now().plusMinutes(1)
                );

        codigoRecuperacao.put(
                dados.email(),
                recuperacao
        );


        emailService.enviarCodigo(
                dados.email(),
                String.valueOf(numeroAleatorio)
        );
    }
}