package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

import com.Wonderwall.tutoria.entity.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

@Repository
public interface UserRepository extends JpaRepository<Usuario, UUID> { //Mudei para o tipo Long, pois estava dando erro no bloco AlunoService. Pode ser mudado posteriormente é apenas para testes
    // Verifica se existe usuário com o email informado
    boolean existsByEmail(String email);

    //
    boolean existsByMatricula(String matricula);

    //Busca usuário pelo email
    Optional<Usuario> findByEmail(String email);
    Optional<Usuario> findByEmailAndAtivoTrue(String email);

    // Busca usuário pelo id e tipo
    Optional<Usuario> findByIdAndTipo(UUID id, Role tipo);
    Optional<Usuario> findByEmailAndTipo(String email, Role tipo);


    //Esses 2 métodos trazem todos os registros ativos e inativos, será utilizado pelo ADM para controle
    //Busca paginada filtrando por nome e também pelo Tipo (Para garantir que só liste Alunos)
    Page<Usuario> findByNomeContainingIgnoreCaseAndTipo(String nome, Role tipo, Pageable pageable);
    //Busca paginada apenas de alunos - para quando não passar nome na busca
    Page<Usuario> findByTipo(Role tipo, Pageable pageable);

    // Busca paginada para nome
    Page<Usuario> findByNomeContainingIgnoreCase(String nome, Pageable pageable);
    Page<Usuario> findByNomeContainingIgnoreCaseAndAtivoTrue(String nome, Pageable pageable);
    Page<Usuario> findByAtivoTrue(Pageable pageable);

    //Usuário comum não visualiza inativos: Filtram automaticamente apenas os alunos com ativo = true
    Optional<Usuario> findByIdAndAtivoTrue(UUID id);
    Page<Usuario> findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(String nome, Role Tipo, Pageable pageable);
    Page<Usuario> findByTipoAndAtivoTrue(Role tipo, Pageable pageable);
}
