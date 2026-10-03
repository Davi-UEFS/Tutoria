package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.AtualizacaoUsuarioDTO;
import com.Wonderwall.tutoria.dto.response.UsuarioResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;


@Service
@AllArgsConstructor
public class UsuarioService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final UsuarioMapper usuarioMapper;
    private final FotoService fotoService;

    public UsuarioResponseDTO buscarUsuario(String emailLogado) {
        Usuario usuario = userRepository.findByEmail(emailLogado).
                orElseThrow(() -> new RuntimeException("Usuário não encontrado"));
        return usuarioMapper.toResponseUser(usuario, fotoService);
    }

    public UsuarioResponseDTO buscarUsuario(UUID id, boolean incluirInativos) {
        Usuario usuario;

        if (incluirInativos) {
            usuario = userRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Usuario não encontrado com o ID: " + id));
        } else {
            usuario = userRepository.findByIdAndAtivoTrue(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Usuario não encontrado ou inativo"));
        }

        return usuarioMapper.toResponseUser(usuario, fotoService);
    }


    @Transactional
    public UsuarioResponseDTO atualizarUsuario(String email, AtualizacaoUsuarioDTO dados, MultipartFile foto) {
        //  Busca apenas usuarios ativos no banco
        Usuario usuario = userRepository.findByEmailAndAtivoTrue(email)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario não encontrado ou inativo"));

        return atualizarDadosUsuario(usuario, dados, foto);
    }

    @Transactional
    public UsuarioResponseDTO atualizarUsuario(UUID id, AtualizacaoUsuarioDTO dados, MultipartFile foto) {
        //  Busca apenas usuarios ativos no banco
        Usuario usuario = userRepository.findByIdAndAtivoTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario não encontrado ou inativo"));

        return atualizarDadosUsuario(usuario, dados, foto);
    }


    // Lógica de atualização de dados do usuário
    private UsuarioResponseDTO atualizarDadosUsuario(Usuario usuario, AtualizacaoUsuarioDTO dados, MultipartFile foto) {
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

        // Valida a senha se foi enviada
        if (dados.senha() != null && !dados.senha().isBlank() && dados.senha().length() < 6) {
            throw new RegraDeNegocioException("A senha deve ter no mínimo 6 caracteres");
        }

        // Atualiza a foto se foi enviada
        if (foto != null && !foto.isEmpty()) {
            // Deleta a foto antiga do R2
            fotoService.deletarFoto(usuario.getFotoPerfilUrl());

            // Faz o upload da nova foto e atualiza a URL no banco
            String novaChaveArquivoR2 = fotoService.uploadFoto(foto);
            usuario.setFotoPerfilUrl(novaChaveArquivoR2);
        }

        //  Atualiza a senha (com criptografia) se foi enviada
        if (dados.senha() != null && !dados.senha().isBlank()) {
            usuario.setSenhaHash(passwordEncoder.encode(dados.senha()));
        }

        //  Salva e retorna a resposta
        Usuario usuarioAtualizado = userRepository.save(usuario);
        return usuarioMapper.toResponseUser(usuarioAtualizado, fotoService);
    }

    @Transactional
    public void deleteUsuario(UUID id){

        // verifica se existe usuario com o email
        Usuario usuario = userRepository.findByIdAndAtivoTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Usuário não encontrado com ID: " + id
                ));

        usuario.setAtivo(false); // marca usuario como inativo
        userRepository.save(usuario);
    }

    @Transactional
    public void deleteUsuario(String email){

        // verifica se existe usuario com o email
        Usuario usuario = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Usuário não encontrado com Email: " + email
                ));

        usuario.setAtivo(false); // marca usuario como inativo
        userRepository.save(usuario);
    }

    @Transactional
    public void hardDeleteUsuario(UUID id) {
        Usuario usuario = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado com o ID: " + id));

        // Remove o usuário do banco de dados
        userRepository.delete(usuario);
    }

    public Page<UsuarioResponseDTO> listarUsuario(
            String nome,
            Role tipo,
            boolean incluirInativos,
            Pageable pageable
    ) {

        Page<Usuario> paginaUsuarios;

        // Tem filtro por nome
        if (nome != null && !nome.isBlank()) {

            // Tem filtro por tipo
            if (tipo != null) {

                if (incluirInativos) {
                    paginaUsuarios = userRepository
                            .findByNomeContainingIgnoreCaseAndTipo(
                                    nome, tipo, pageable
                            );
                } else {
                    paginaUsuarios = userRepository
                            .findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(
                                    nome, tipo, pageable
                            );
                }

                // Tem nome, mas não tem tipo
            } else {

                if (incluirInativos) {
                    paginaUsuarios = userRepository
                            .findByNomeContainingIgnoreCase(nome, pageable);
                } else {
                    paginaUsuarios = userRepository
                            .findByNomeContainingIgnoreCaseAndAtivoTrue(
                                    nome, pageable
                            );
                }
            }

            // Não tem filtro por nome
        } else {

            // Tem filtro por tipo
            if (tipo != null) {

                if (incluirInativos) {
                    paginaUsuarios = userRepository
                            .findByTipo(tipo, pageable);
                } else {
                    paginaUsuarios = userRepository
                            .findByTipoAndAtivoTrue(tipo, pageable);
                }

                // Não tem nome nem tipo
            } else {

                if (incluirInativos) {
                    paginaUsuarios = userRepository.findAll(pageable);
                } else {
                    paginaUsuarios = userRepository.findByAtivoTrue(pageable);
                }
            }
        }

        return paginaUsuarios.map(
                usuario -> usuarioMapper.toResponseUser(usuario, fotoService)
        );
    }

}
