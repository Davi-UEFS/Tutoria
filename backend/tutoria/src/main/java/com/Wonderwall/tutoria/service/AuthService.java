package com.Wonderwall.tutoria.service;

import java.time.LocalDateTime;
import java.util.Objects;
import java.security.SecureRandom;

import com.Wonderwall.tutoria.dto.request.AlunoDTO;
import com.Wonderwall.tutoria.dto.request.CodigoDTO;
import com.Wonderwall.tutoria.dto.request.CodigoRecuperacao;
import com.Wonderwall.tutoria.dto.request.EmailDTO;
import com.Wonderwall.tutoria.entity.RecuperacaoSenha;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.RecuperacaoSenhaRepository;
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
    private final RecuperacaoSenhaRepository recuperacaoSenhaRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom random = new SecureRandom();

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
        var usuario = userRepository.findByEmail(dados.email()).orElseThrow(() ->
                new RuntimeException("E-mail não encontrado!"));

        gerarEnviarCodigo(usuario);
    }
    private void gerarEnviarCodigo(Usuario usuario) {

        int numeroAleatorio =
                100000 + random.nextInt(900000);

        RecuperacaoSenha recuperacao = new RecuperacaoSenha();

        recuperacao.setUsuario(usuario);

        recuperacao.setCodigoHash(
                passwordEncoder.encode(
                        String.valueOf(numeroAleatorio)
                )
        );

        recuperacao.setExpiracao(
                LocalDateTime.now().plusMinutes(1)
        );

        recuperacao.setTentativas(0);

        recuperacaoSenhaRepository.save(recuperacao);

        emailService.enviarCodigo(
                usuario.getEmail(),
                String.valueOf(numeroAleatorio)
        );
    }

    public void verificarCodigo(CodigoDTO  codigoDTO) {
        var usuario = userRepository.findByEmail(codigoDTO.email()).orElseThrow(() ->
                new RuntimeException("E-mail não encontrado!"));

        var recuperacao = recuperacaoSenhaRepository.findByUsuario(usuario).orElseThrow(
                () ->
                        new RuntimeException("E-mail não encontrado!")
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

    }
}