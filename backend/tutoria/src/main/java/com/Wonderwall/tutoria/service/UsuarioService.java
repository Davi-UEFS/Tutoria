package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.AtualizacaoAlunoDTO;
import com.Wonderwall.tutoria.dto.request.UsuarioRequestDTO;
import com.Wonderwall.tutoria.dto.response.UsuarioResponseDTO;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.UsuarioMapper2;
import com.Wonderwall.tutoria.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


@Service
@AllArgsConstructor
public class UsuarioService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final UsuarioMapper2 usuarioMapper2;
    private final FotoService fotoService;

    public UsuarioResponseDTO buscarMeuPerfil(String emailLogado) {
        Usuario usuario = userRepository.findByEmail(emailLogado).
                orElseThrow(() -> new RuntimeException("Usuário não encontrado"));
        return usuarioMapper2.toResponse(usuario, fotoService);
    }

    @Transactional
    public UsuarioResponseDTO atualizarUsuario(Long id, UsuarioRequestDTO dados) {
        //  Busca apenas usuarios ativos no banco
        Usuario usuario = userRepository.findByIdAndAtivoTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado ou inativo"));

        //  Atualiza o nome se foi enviado
        if (dados.nome() != null && !dados.nome().isBlank()) {
            usuario.setNome(dados.nome());
        }

        //  Atualiza e valida o e-mail
        if (dados.email() != null && !dados.email().isBlank()) {
            if (!usuario.getEmail().equalsIgnoreCase(dados.email()) && userRepository.existsByEmail(dados.email())) {
                throw new RegraDeNegocioException("O e-mail informado já está em uso por outra conta");
            }
            usuario.setEmail(dados.email());
        }

        //  Atualiza e valida a matrícula
        if (dados.matricula() != null && !dados.matricula().isBlank()) {
            if (!usuario.getMatricula().equalsIgnoreCase(dados.matricula()) && userRepository.existsByMatricula(dados.matricula())) {
                throw new RegraDeNegocioException("A matrícula informada já está em uso por outra conta");
            }
            usuario.setMatricula(dados.matricula());
        }

        //  Atualiza a foto se foi enviada
        if (dados.fotoPerfilUrl() != null && !dados.fotoPerfilUrl().isBlank()) {
            usuario.setFotoPerfilUrl(dados.fotoPerfilUrl());
        }

        //  Atualiza a senha (com criptografia) se foi enviada
        if (dados.senha() != null && !dados.senha().isBlank()) {
            usuario.setSenhaHash(passwordEncoder.encode(dados.senha()));
        }

        //  Salva e retorna a resposta
        Usuario usuarioAtualizado = userRepository.save(usuario);
        return usuarioMapper2.toResponse(usuarioAtualizado, fotoService);
    }

    @Transactional
    public void removerUsuario(Long id){

        // verifica se existe usuario com o email
        Usuario usuario = userRepository.findByIdAndAtivoTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Usuário não encontrado com ID: " + id
                ));

        usuario.setAtivo(false); // marca usuario como inativo
        userRepository.save(usuario);
    }

    @Transactional
    public void removerUsuario(String email){

        // verifica se existe usuario com o email
        Usuario usuario = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Usuário não encontrado com Email: " + email
                ));

        usuario.setAtivo(false); // marca usuario como inativo
        userRepository.save(usuario);
    }

}
