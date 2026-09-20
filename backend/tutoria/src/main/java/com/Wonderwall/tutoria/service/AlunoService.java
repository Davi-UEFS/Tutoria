package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.AlunoRequestDTO;
import com.Wonderwall.tutoria.dto.request.AtualizacaoAlunoDTO;
import com.Wonderwall.tutoria.dto.response.AlunoResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.UserRespository;
import jakarta.transaction.Transactional;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@AllArgsConstructor
public class AlunoService {
    private final UserRespository userRespository;
    private final UsuarioMapper usuarioMapper;
    private final UserRespository userRepository;
    private final PasswordEncoder passwordEncoder;


    // Recebe os dados de um aluno e cadastra ele no app
    @Transactional
    public AlunoResponseDTO cadastroAluno(AlunoRequestDTO dadosAluno) {

        // 1. Validações de duplicidade em primeiro lugar (evita processamento desnecessário)
        if (userRepository.existsByEmail(dadosAluno.email())) {
            throw new RegraDeNegocioException("E-mail já cadastrado");
        }

        if (userRepository.existsByMatricula(dadosAluno.matricula())) {
            throw new RegraDeNegocioException("Matrícula já cadastrada");
        }

        // 2. Mapeamento para Entidade
        var novoAluno = usuarioMapper.toEntity(dadosAluno);

        // 3. Criptografia de senha e definição de Role
        novoAluno.setSenhaHash(passwordEncoder.encode(dadosAluno.senha()));
        novoAluno.setTipo(Role.ALUNO);

        // 4. Persistência no banco
        var alunoSalvo = userRepository.save(novoAluno);

        // 5. Retorno do DTO de resposta (usando o objeto persistido com o ID gerado)
        return usuarioMapper.toResponse(alunoSalvo);
    }

    //Lógica do GET /api/alunos/me
    public AlunoResponseDTO buscarMeuPerfil(String emailLogado) {
        Usuario usuario = userRespository.findByEmail(emailLogado);
        if (usuario == null) {
            throw new RuntimeException("Usuário não encontrado");
        }
        return usuarioMapper.toResponse(usuario);
    }

    // Lógica do GET /api/alunos (Paginado e com filtro opcional)
    public Page<AlunoResponseDTO> listarAlunos(String nome, boolean incluirInativos, Pageable pageable) {
        Page<Usuario> paginaUsuarios;

        if (nome != null && !nome.isEmpty()) {
            if (incluirInativos) {
                paginaUsuarios = userRepository.findByNomeContainingIgnoreCaseAndTipo(nome, Role.ALUNO, pageable);
            } else {
                paginaUsuarios = userRepository.findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(nome, Role.ALUNO, pageable);
            }
        } else {
            if (incluirInativos) {
                paginaUsuarios = userRepository.findByTipo(Role.ALUNO, pageable);
            } else {
                paginaUsuarios = userRepository.findByTipoAndAtivoTrue(Role.ALUNO, pageable);
            }
        }

        return paginaUsuarios.map(usuarioMapper::toResponse);
    }

    // Lógica do GET /api/alunos/{id}
    public AlunoResponseDTO buscarPorId(Long id, boolean incluirInativos) {
        Usuario usuario;

        if (incluirInativos) {
            usuario = userRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado com o ID: " + id));
        } else {
            usuario = userRepository.findByIdAndAtivoTrue(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado ou inativo"));
        }

        return usuarioMapper.toResponse(usuario);
    }

    // Lógica do DELETE /api/alunos/{id} - desativa o aluno em vez de deletar
    @Transactional
    public void deleteAluno(Long id) {
        Usuario aluno = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado com o ID: " + id));

        // Em vez de remover do banco, desativa o usuário
        aluno.setAtivo(false);
        userRepository.save(aluno);
    }

    public void hardDeleteAluno(Long id) {
        Usuario aluno = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado com o ID: " + id));

        // Remove o usuário do banco de dados
        userRepository.delete(aluno);
    }


    public void deleteAlunoPorEmail(String emailAutenticado) {
        Usuario aluno = userRepository.findByEmail(emailAutenticado);
        if (aluno == null) {
            throw new ResourceNotFoundException("Usuário não encontrado com o email: " + emailAutenticado);
        }
        // Em vez de remover do banco, desativa o usuário
        aluno.setAtivo(false);
        userRepository.save(aluno);
    }

    //UPDATE dos dados dos alunos
    @Transactional
    public AlunoResponseDTO atualizarAluno(Long id, AtualizacaoAlunoDTO dados) {
        //  Busca apenas alunos ativos no banco
        Usuario aluno = userRepository.findByIdAndAtivoTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado ou inativo"));

        //  Atualiza o nome se foi enviado
        if (dados.nome() != null && !dados.nome().isBlank()) {
            aluno.setNome(dados.nome());
        }

        //  Atualiza e valida o e-mail
        if (dados.email() != null && !dados.email().isBlank()) {
            if (!aluno.getEmail().equalsIgnoreCase(dados.email()) && userRepository.existsByEmail(dados.email())) {
                throw new RegraDeNegocioException("O e-mail informado já está em uso por outra conta");
            }
            aluno.setEmail(dados.email());
        }

        //  Atualiza e valida a matrícula
        if (dados.matricula() != null && !dados.matricula().isBlank()) {
            if (!aluno.getMatricula().equalsIgnoreCase(dados.matricula()) && userRepository.existsByMatricula(dados.matricula())) {
                throw new RegraDeNegocioException("A matrícula informada já está em uso por outra conta");
            }
            aluno.setMatricula(dados.matricula());
        }

        //  Atualiza a foto se foi enviada
        if (dados.fotoPerfilUrl() != null && !dados.fotoPerfilUrl().isBlank()) {
            aluno.setFotoPerfilUrl(dados.fotoPerfilUrl());
        }

        //  Atualiza a senha (com criptografia) se foi enviada
        if (dados.senha() != null && !dados.senha().isBlank()) {
            aluno.setSenhaHash(passwordEncoder.encode(dados.senha()));
        }

        //  Salva e retorna a resposta
        Usuario alunoAtualizado = userRepository.save(aluno);
        return usuarioMapper.toResponse(alunoAtualizado);
    }
}