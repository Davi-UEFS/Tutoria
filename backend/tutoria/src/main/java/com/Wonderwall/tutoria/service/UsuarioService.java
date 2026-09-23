package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.AtualizacaoAlunoDTO;
import com.Wonderwall.tutoria.dto.request.UsuarioRequestDTO;
import com.Wonderwall.tutoria.dto.response.AlunoResponseDTO;
import com.Wonderwall.tutoria.dto.response.TutorResponseDTO;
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

    public UsuarioResponseDTO buscarMeuPerfil(String emailLogado) {
        Usuario usuario = userRepository.findByEmail(emailLogado).
                orElseThrow(() -> new RuntimeException("Usuário não encontrado"));
        return usuarioMapper.toResponseUser(usuario, fotoService);
    }

    @Transactional
    public UsuarioResponseDTO atualizarUsuario(String email, UsuarioRequestDTO dados, MultipartFile foto) {
        //  Busca apenas alunos ativos no banco
        Usuario usuario = userRepository.findByEmail(email)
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
    public UsuarioResponseDTO atualizarUsuario(UUID id, UsuarioRequestDTO dados, MultipartFile foto) {
        //  Busca apenas alunos ativos no banco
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
                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado com o ID: " + id));

        // Remove o usuário do banco de dados
        userRepository.delete(usuario);
    }

    public Page<UsuarioResponseDTO> listarUsuario(String nome, boolean incluirInativos, Pageable pageable){

        Page<Usuario> paginaUsuarios; // paginação

        if(nome != null && !nome.isBlank()){ // verifica se nome não é vazio ou branco
            if(incluirInativos) { // verifica se precisa incluir os inativos
                paginaUsuarios = userRepository.
                        findByNomeContainingIgnoreCase(nome, pageable);
            }
            else { // busca sem inativos
                paginaUsuarios = userRepository.
                        findByNomeContainingIgnoreCaseAndAtivoTrue(nome, pageable);
            }
        }
        else { // busca sem filtro de nome
            if(incluirInativos) {
                paginaUsuarios = userRepository.findAll(pageable);
            }
            else {
                paginaUsuarios = userRepository.findByAtivoTrue(pageable);
            }
        }

        return paginaUsuarios.map( usuario -> usuarioMapper.toResponseUser(usuario, fotoService));
    }
}
