package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.AlunoDTO;
import com.Wonderwall.tutoria.dto.request.LoginDTO;
import com.Wonderwall.tutoria.dto.request.ProfessorDTO;
import com.Wonderwall.tutoria.dto.response.AuthResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor //adiciona todos os atributos private final no construtor (injeção de dependências)
public class AuthService {

    private final UsuarioMapper usuarioMapper;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final TokenService tokenService;

    // recebe os dados de um aluno e cadastra ele no app
    public void cadastroAluno(AlunoDTO dadosAluno) {

        if (userRepository.existsByEmail(dadosAluno.email())) {
            throw new RuntimeException("E-mail já cadastrado");
        }

        var novoAluno = usuarioMapper.toEntity(dadosAluno);

        novoAluno.setSenhaHash(
                passwordEncoder.encode(dadosAluno.senha())
        );

        // ROLE é setada aqui! APENAS ALUNO
        novoAluno.setTipo(Role.ALUNO);
        // Verifica se email da existe

        userRepository.save(novoAluno);
    }

    public void cadastroProfessor(ProfessorDTO dadosProfessor) {

        if (userRepository.existsByEmail(dadosProfessor.email())) {
            throw new RuntimeException("E-mail já cadastrado");
        }
        var novoProfessor = usuarioMapper.toEntity(dadosProfessor);

        novoProfessor.setSenhaHash(
                passwordEncoder.encode(dadosProfessor.senha())
        );

        novoProfessor.setTipo(Role.TUTOR);

        userRepository.save(novoProfessor);
    }

    public AuthResponseDTO autenticar(LoginDTO loginDTO){

        //Spring Security verifica automaticamente se o email e a senha batem com o banco
        var usernamePassword = new UsernamePasswordAuthenticationToken(loginDTO.email(), loginDTO.senha());
        var auth = this.authenticationManager.authenticate(usernamePassword);

        //Se a senha estiver correta, recuperamos o objeto Usuario que foi validado
        Usuario usuarioValidado = (Usuario) auth.getPrincipal();

        String tokenJwt = tokenService.gerarToken(usuarioValidado);

        return new AuthResponseDTO(tokenJwt,
                usuarioValidado.getNome(),
                usuarioValidado.getTipo().name(),
                usuarioValidado.getFotoPerfilUrl());
    }



}
