package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Usuario;
import jakarta.transaction.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

import com.Wonderwall.tutoria.entity.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

@Repository
public interface UserRespository extends JpaRepository<Usuario, Long> { //Mudei para o tipo Long, pois estava dando erro no bloco AlunoService. Pode ser mudado posteriormente é apenas para testes
    // Verifica se existe usuário com o email informado
    boolean existsByEmail(String email);

    //
    boolean existsByMatricula(String matricula);

    //Busca usuário pelo email
    Usuario findByEmail(String email);

    //Busca paginada filtrando por nome e também pelo Tipo (Para garantir que só liste Alunos)
    Page<Usuario> findByNomeContainingIgnoreCaseAndTipo(String nome, Role tipo, Pageable pageable);

    //Busca paginada apenas de alunos - para quando não passar nome na busca
    Page<Usuario> findByTipo(Role tipo, Pageable pageable);

}
