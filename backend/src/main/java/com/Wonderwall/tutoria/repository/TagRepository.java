package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Tag;
import com.Wonderwall.tutoria.entity.Usuario;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface TagRepository extends JpaRepository<Tag, UUID> {

    boolean existsByTutor_IdAndNome(UUID tutorId, String nome);

    boolean existsByTutor_IdAndNomeOrTutorIsNullAndNome(UUID tutor_id, String nome, String nome2);

    Optional<Tag> findByTutor_IdAndNomeOrTutorIsNullAndNome(UUID tutorId, String nome, String nome1);

    Page<Tag> findByTutor_Id(UUID tutorId, Pageable pageable);

    Page<Tag> findByTutor_IdOrTutorIsNull(UUID tutorId, Pageable pageable);

    Page<Tag> findByTutor_IdAndAtivaTrueOrTutorIsNullAndAtivaTrue(UUID tutorId, Pageable pageable);
}
