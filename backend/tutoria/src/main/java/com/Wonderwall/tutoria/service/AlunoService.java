package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.AlunoRequestDTO;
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
    private final UserRespository  userRepository;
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
    public AlunoResponseDTO buscarMeuPerfil(String emailLogado){
        Usuario usuario = userRespository.findByEmail(emailLogado);
        if (usuario == null){
            throw new RuntimeException("Usuário não encontrado");
        }
        return usuarioMapper.toResponse(usuario);
    }

    //Lógica do GET /api/alunos (Paginado e com filtro opcional)
    public Page<AlunoResponseDTO> listarAlunos(String nome, Pageable pageable){
        Page<Usuario> paginaUsuarios;

        if (nome != null && !nome.isEmpty()){
            paginaUsuarios = userRespository.findByNomeContainingIgnoreCaseAndTipo(nome, Role.ALUNO, pageable);
        } else{
            paginaUsuarios = userRespository.findByTipo(Role.ALUNO, pageable);
        }

        return paginaUsuarios.map(usuarioMapper::toResponse);
    }

    //Lógica do GET /api/alunos/{id}
    public AlunoResponseDTO buscarPorId(Long id){
        Usuario usuario = userRespository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado com o ID: " + id));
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
}
