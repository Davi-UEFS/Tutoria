package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.AlunoResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.UserRespository;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

@Service
@AllArgsConstructor
public class AlunoService {
    private final UserRespository userRespository;
    private final UsuarioMapper usuarioMapper;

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
                .orElseThrow(() -> new RuntimeException("Aluno não encontrado"));
        return usuarioMapper.toResponse(usuario);
    }
}
