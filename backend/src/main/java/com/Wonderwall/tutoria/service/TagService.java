package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.tag.TagRequestDTO;
import com.Wonderwall.tutoria.entity.Tag;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.TagRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@AllArgsConstructor
public class TagService {

    private final TagRepository tagRepository;
    private final UserRepository userRepository;

    @Transactional
    public Tag criarTag(TagRequestDTO dto, UUID tutorId){

        Usuario tutor = userRepository.findById(tutorId).
                orElseThrow(() -> new ResourceNotFoundException("Tutor não encontrado"));

        if(tagRepository.existsByTutor_IdAndNomeOrTutorIsNullAndNome(tutorId, dto.nome(), dto.nome())){
            throw new RegraDeNegocioException("Tag já existente");
        }

        Tag tag = new Tag();
        tag.setTutor(tutor);
        tag.setNome(dto.nome());

        return tagRepository.save(tag);
    }

    @Transactional
    public void deletarTag(UUID tagId, UUID tutorId){

        Tag tag = tagRepository.findById(tagId)
                .orElseThrow(() -> new ResourceNotFoundException("Tag não encontrada"));

        if (tag.getTutor() == null) {
            throw new AutorizacaoInvalidaException(
                    "Tags globais não podem ser excluídas pelo tutor"
            );
        }

        if (!tag.getTutor().getId().equals(tutorId)) {
            throw new AutorizacaoInvalidaException(
                    "Usuário não é o tutor desta tag"
            );
        }

        tagRepository.delete(tag);
    }

    @Transactional(readOnly = true)
    public Page<Tag> listarTags(UUID tutorId, Pageable pageable){

        return tagRepository.findByTutor_IdOrTutorIsNull(tutorId, pageable);
    }

}
