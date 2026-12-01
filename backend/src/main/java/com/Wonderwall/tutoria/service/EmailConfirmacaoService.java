package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.usuario.ConfirmacaoEmailDTO;
import com.Wonderwall.tutoria.entity.ConfirmacaoEmail;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.CodigoConfirmacaoInvalidoException;
import com.Wonderwall.tutoria.repository.ConfirmacaoEmailRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class EmailConfirmacaoService {

    private static final String MENSAGEM_CODIGO_INVALIDO = "Código de confirmação inválido ou expirado.";
    private static final int MAX_TENTATIVAS = 5;

    private final ConfirmacaoEmailRepository confirmacaoEmailRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final SecureRandom random = new SecureRandom();

    public void enviarCodigo(Usuario aluno) {
        int numeroAleatorio = 100000 + random.nextInt(900000);
        var confirmacao = confirmacaoEmailRepository.findByUsuario(aluno)
                .orElseGet(ConfirmacaoEmail::new);

        confirmacao.setUsuario(aluno);
        confirmacao.setCodigoHash(passwordEncoder.encode(String.valueOf(numeroAleatorio)));
        confirmacao.setExpiracao(LocalDateTime.now().plusMinutes(5));
        confirmacao.setTentativas(0);
        confirmacaoEmailRepository.save(confirmacao);

        emailService.enviarCodigoConfirmacao(aluno.getEmail(), String.valueOf(numeroAleatorio));
    }

    public void confirmar(ConfirmacaoEmailDTO dados) {
        Usuario aluno = userRepository.findByEmail(dados.email())
                .filter(usuario -> usuario.getTipo() == Role.ALUNO && !usuario.isAtivo())
                .orElseThrow(this::codigoInvalido);

        ConfirmacaoEmail confirmacao = confirmacaoEmailRepository.findByUsuario(aluno)
                .orElseThrow(this::codigoInvalido);

        if (LocalDateTime.now().isAfter(confirmacao.getExpiracao())
                || confirmacao.getTentativas() >= MAX_TENTATIVAS) {
            throw codigoInvalido();
        }

        boolean codigoCorreto = passwordEncoder.matches(
                String.valueOf(dados.codigo()),
                confirmacao.getCodigoHash()
        );

        if (!codigoCorreto) {
            confirmacao.setTentativas(confirmacao.getTentativas() + 1);
            confirmacaoEmailRepository.save(confirmacao);
            throw codigoInvalido();
        }

        aluno.setAtivo(true);
        userRepository.save(aluno);
        confirmacaoEmailRepository.delete(confirmacao);
    }

    public void reenviar(String email) {
        userRepository.findByEmail(email)
                .filter(usuario -> usuario.getTipo() == Role.ALUNO && !usuario.isAtivo())
                .flatMap(confirmacaoEmailRepository::findByUsuario)
                .ifPresent(confirmacao -> enviarCodigo(confirmacao.getUsuario()));
    }

    private CodigoConfirmacaoInvalidoException codigoInvalido() {
        return new CodigoConfirmacaoInvalidoException(MENSAGEM_CODIGO_INVALIDO);
    }
}
