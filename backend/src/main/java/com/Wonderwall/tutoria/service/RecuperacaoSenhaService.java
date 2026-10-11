package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.auth.EmailDTO;
import com.Wonderwall.tutoria.dto.request.auth.NovaSenhaDTO;
import com.Wonderwall.tutoria.entity.RecuperacaoSenha;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.CodigoRecuperacaoInvalidoException;
import com.Wonderwall.tutoria.repository.RecuperacaoSenhaRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;


@Service
@AllArgsConstructor
public class RecuperacaoSenhaService {


    private final EmailService emailService;
    private final UserRepository userRepository;
    private final RecuperacaoSenhaRepository recuperacaoSenhaRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom random = new SecureRandom();

    /*
    Verifica se o email existe na base de dados pelo método do usuario repository
     */
    public void verificarEmail(EmailDTO dados) {
        userRepository.findByEmail(dados.email())
                .ifPresent(this::gerarEnviarCodigo);
    }

    /*
    Responsável por gerar código de 6 números aleatoriamente e chamar a classe responsável por enviar o código por email
     */
    private void gerarEnviarCodigo(Usuario usuario) {

        int numeroAleatorio =
                100000 + random.nextInt(900000);

        var recuperacao = recuperacaoSenhaRepository
                .findByUsuario(usuario)
                .orElse(new RecuperacaoSenha());

        recuperacao.setUsuario(usuario);

        recuperacao.setCodigoHash(
                passwordEncoder.encode(
                        String.valueOf(numeroAleatorio)
                )
        );

        recuperacao.setExpiracao(
                LocalDateTime.now().plusMinutes(5)
        );


        recuperacao.setTentativas(0);

        recuperacaoSenhaRepository.save(recuperacao);

        emailService.enviarCodigo(
                usuario.getEmail(),
                String.valueOf(numeroAleatorio)
        );
    }

    /*
     * Valida o código de recuperação e, caso esteja correto,
     * redefine a senha do usuário.
     */
    public void novaSenha(NovaSenhaDTO novaSenhaDTO) {

        var usuario = userRepository.findByEmail(novaSenhaDTO.email())
                .orElseThrow(() ->
                        new CodigoRecuperacaoInvalidoException(
                                "Código inválido ou expirado."
                        ));

        var recuperacao = recuperacaoSenhaRepository
                .findByUsuario(usuario)
                .orElseThrow(() ->
                        new CodigoRecuperacaoInvalidoException(
                                "Código inválido ou expirado."
                        ));
        if(LocalDateTime.now().isAfter(recuperacao.getExpiracao())) {
            throw new CodigoRecuperacaoInvalidoException(
                    "Código inválido ou expirado."
            );
        }

        if(recuperacao.getTentativas() >= 5){
            throw new CodigoRecuperacaoInvalidoException(
                    "Código inválido ou expirado."
            );
        }

        boolean codigoCorreto = passwordEncoder.matches(
                String.valueOf(novaSenhaDTO.codigo()),
                recuperacao.getCodigoHash()
        );

        if (!codigoCorreto) {
            recuperacao.setTentativas(recuperacao.getTentativas() + 1);
            recuperacaoSenhaRepository.save(recuperacao);
            throw new CodigoRecuperacaoInvalidoException(
                    "Código inválido ou expirado."
            );
        }


        if(novaSenhaDTO.novaSenha().length() < 6) {
            throw new RuntimeException("Senha deve conter no minimo 6 caracteres!");
        }
        usuario.setSenhaHash(
                passwordEncoder.encode(novaSenhaDTO.novaSenha())
        );

        userRepository.save(usuario);

        recuperacaoSenhaRepository.delete(recuperacao);

    }
}
