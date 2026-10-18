package com.Wonderwall.tutoria.repository;   // ajuste ao pacote do projeto

import com.Wonderwall.tutoria.entity.AvaliacaoPar;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AvaliacaoParRepository extends JpaRepository<AvaliacaoPar, UUID> {

    // ---------- buscar uma avaliação ----------
    Optional<AvaliacaoPar> findBySessao_IdAndAvaliador_IdAndAvaliado_Id(
            UUID sessaoId, UUID avaliadorId, UUID avaliadoId);

    List<AvaliacaoPar> findBySessao_IdAndAvaliador_Id(UUID sessaoId, UUID avaliadorId);

    // ---------- busca todas as avaliações por pares para o ID do aluno ----------
    // ---------- pode ser usado quando queremos calcular a média por pares ----------
    @Query("""
        select a.nota
        from AvaliacaoPar a
        where a.sessao.id = :sessaoId
          and a.avaliado.id = :avaliadoId
          and a.avaliador.id <> a.avaliado.id
        """)
    List<BigDecimal> findNotasRecebidasDePares(
            @Param("sessaoId") UUID sessaoId, @Param("avaliadoId") UUID avaliadoId);

    // ---------- busca todas as autoavaliacoes de uma sessao ----------
    // ---------- para tutores saberem quem falta fazer autoavaliacao ----------
    @Query("""
        select a
        from AvaliacaoPar a
        join fetch a.avaliado
        where a.sessao.id = :sessaoId
          and a.avaliador.id = a.avaliado.id
        """)
    List<AvaliacaoPar> findAutoavaliacoesDaSessao(@Param("sessaoId") UUID sessaoId);

    // ---------- busca os IDs dos alunos presentes na sessao que nao foram avaliados pelo avaliadorId fornecido  ----------
    @Query("""
        select p.aluno.id
        from ParticipacaoSessao p
        where p.sessao.id = :sessaoId
          and p.presente = true
          and p.aluno.id <> :avaliadorId
          and not exists (
              select 1 from AvaliacaoPar a
              where a.sessao.id = p.sessao.id
                and a.avaliador.id = :avaliadorId
                and a.avaliado.id = p.aluno.id)
        """)
    List<UUID> findColegasPendentes(
            @Param("sessaoId") UUID sessaoId, @Param("avaliadorId") UUID avaliadorId);


    // ---------- busca os IDs dos alunos presentes na sessao que nao fizeram autoavaliacao  ----------
    @Query("""
        select p.aluno.id
        from ParticipacaoSessao p
        where p.sessao.id = :sessaoId
          and p.presente = true
          and not exists (
              select 1 from AvaliacaoPar a
              where a.sessao.id = p.sessao.id
                and a.avaliador.id = p.aluno.id
                and a.avaliado.id = p.aluno.id)
        """)
    List<UUID> findAlunosSemAutoavaliacao(@Param("sessaoId") UUID sessaoId);
}