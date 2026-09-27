package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.CodigoDTO;
import com.Wonderwall.tutoria.dto.request.EmailDTO;
import com.Wonderwall.tutoria.dto.request.NovaSenhaDTO;
import com.Wonderwall.tutoria.entity.RecuperacaoSenha;
import com.Wonderwall.tutoria.entity.Usuario;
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
    public void verificarEmail(EmailDTO dados) {
        var usuario = userRepository.findByEmail(dados.email()).orElseThrow(() ->
                new RuntimeException("E-mail não encontrado!"));

        gerarEnviarCodigo(usuario);
    }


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
                LocalDateTime.now().plusMinutes(1)
        );


        recuperacao.setCodigoVerificado(false);

        recuperacaoSenhaRepository.save(recuperacao);

        emailService.enviarCodigo(
                usuario.getEmail(),
                String.valueOf(numeroAleatorio)
        );
    }

    public void verificarCodigo(CodigoDTO codigoDTO) {
        var usuario = userRepository.findByEmail(codigoDTO.email()).orElseThrow(() ->
                new RuntimeException("E-mail não encontrado!"));

        var recuperacao = recuperacaoSenhaRepository.findByUsuario(usuario).orElseThrow(
                () ->
                        new RuntimeException("Código não encontrado!")
        );

        if(LocalDateTime.now().isAfter(recuperacao.getExpiracao())) {
            throw new RuntimeException("Código expirado!");
        }

        boolean codigoCorreto = passwordEncoder.matches(
                String.valueOf(codigoDTO.codigo()),
                recuperacao.getCodigoHash()
        );

        if (!codigoCorreto) {
            throw new RuntimeException("Código incorreto!");
        }

        recuperacao.setCodigoVerificado(true);
        recuperacaoSenhaRepository.save(recuperacao);
    }

    public void novaSenha(NovaSenhaDTO novaSenhaDTO) {
        var usuario = userRepository.findByEmail(novaSenhaDTO.email()).orElseThrow(() ->
                new RuntimeException("E-mail não encontrado!"));

        var recuperacao = recuperacaoSenhaRepository.findByUsuario(usuario).orElseThrow(
                () ->
                        new RuntimeException("Recuperação não encontrada!")
        );


        if (!recuperacao.isCodigoVerificado()) {
            throw new RuntimeException("Código não verificado!");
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
