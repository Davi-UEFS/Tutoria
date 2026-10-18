package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.tag.TagRequestDTO;
import com.Wonderwall.tutoria.dto.response.tag.TagResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.TagMapper;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import com.Wonderwall.tutoria.repository.TagRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class TagService {

    private final TagRepository tagRepository;
    private final UserRepository userRepository;
    private final ParticipacaoSessaoRepository participacaoSessaoRepository;
    private final TagMapper tagMapper;
    private final InscricaoRepository inscricaoRepository;

    // -------------------------------------------------------------
    // -------------------- CRUD TAGS ------------------------------
    // -------------------------------------------------------------


    @Transactional
    public TagResponseDTO criarTag(TagRequestDTO dto, UUID tutorId){

        Tag tag;

        Usuario tutor = userRepository.findById(tutorId).
                orElseThrow(() -> new ResourceNotFoundException("Tutor não encontrado"));

        String nomeNormalizado = normalizarNome(dto.nome());

        Optional<Tag> tagExistente = tagRepository.
                findByTutor_IdAndNomeOrTutorIsNullAndNome(tutorId, nomeNormalizado, nomeNormalizado);

        if(tagExistente.isPresent()){

            tag = tagExistente.get();

            if (tag.getTutor() == null) {
                throw new RegraDeNegocioException(
                        "Já existe uma tag global com esse nome"
                );
            }

            if(tag.isAtiva()){
                throw new RegraDeNegocioException("Tag já existente");
            }

            tag.setAtiva(true);

        }else {

            tag = new Tag();
            tag.setTutor(tutor);
            tag.setNome(nomeNormalizado);
            tag.setAtiva(true);
        }


        return tagMapper.toResponse(tagRepository.save(tag));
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

        tag.setAtiva(false);

        tagRepository.save(tag);
    }

    @Transactional(readOnly = true)
    public Page<TagResponseDTO> listarTags(UUID tutorId, Pageable pageable){

        Page<Tag> tagPage = tagRepository.
                findByTutor_IdAndAtivaTrueOrTutorIsNullAndAtivaTrue(tutorId, pageable);

        return tagPage.map(tagMapper::toResponse);
    }

    // --------------------------------------------------------
    // ----------------- PARTICIPACAO E TAGS ------------------
    // --------------------------------------------------------

    @Transactional
    public TagResponseDTO adicionarTag(UUID participacaoSessaoId, UUID tagId, UUID tutorId){

        ParticipacaoSessao participacao = participacaoSessaoRepository.findById(participacaoSessaoId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Participação não encontrada"));

        validarSeETutordaSessao(participacao.getSessao(), tutorId);

        Tag tag = tagRepository.findById(tagId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Tag não encontrada"));

        if (tag.getTutor() != null &&
                !tag.getTutor().getId().equals(tutorId)) {
            throw new AutorizacaoInvalidaException(
                    "O Usuário não é o tutor desta tag"
            );
        }

        if(!tag.isAtiva()){
            throw new RegraDeNegocioException("Esta tag está desativada");
        }

        boolean adicionada = participacao.getTags().add(tag);

        if (!adicionada) {
            throw new RegraDeNegocioException(
                    "Essa tag já está associada à participação"
            );
        }

        participacaoSessaoRepository.save(participacao);

        return tagMapper.toResponse(tag);

    }

    @Transactional(readOnly = true)
    public Set<TagResponseDTO> listarTagsDaParticipacao(UUID participacaoSessaoId, UUID usuarioId){

        ParticipacaoSessao participacao = participacaoSessaoRepository.findById(participacaoSessaoId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Participação não encontrada"));

        validarPertencimentoASessao(participacao.getSessao(), usuarioId);

        return participacao.getTags().stream().
                map(tagMapper::toResponse).collect(Collectors.toSet());

    }

    @Transactional
    public void removerTag(UUID participacaoSessaoId, UUID tagId, UUID tutorId){

        ParticipacaoSessao participacao = participacaoSessaoRepository.findById(participacaoSessaoId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Participação não encontrada"));

        validarSeETutordaSessao(participacao.getSessao(), tutorId);

        Tag tag = tagRepository.findById(tagId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Tag não encontrada"));

        if (tag.getTutor() != null &&
                !tag.getTutor().getId().equals(tutorId)) {
            throw new AutorizacaoInvalidaException(
                    "O Usuário não é o tutor desta tag"
            );
        }

        boolean removida = participacao.getTags().remove(tag);

        if (!removida) {
            throw new RegraDeNegocioException(
                    "Essa tag não está associada à participação"
            );
        }

        participacaoSessaoRepository.save(participacao);
    }

    // ------------------------------------------------
    // -------------------- UTIL ----------------------
    // ------------------------------------------------


    private String normalizarNome(String nome) {
        return nome.trim()
                .replaceAll("\\s+", " ")
                .toLowerCase(Locale.ROOT);
    }

    private void validarSeETutordaSessao(Sessao sessao, UUID tutorId){

        if(!sessao.getProblema().getTurma().getProfessor().getId().equals(tutorId)){
            throw new AutorizacaoInvalidaException("O usuário não é tutor desta turma");
        }
    }

    private void validarPertencimentoASessao(Sessao sessao, UUID usuarioAutenticadoId){
        Turma turma = sessao.getProblema().getTurma();

        boolean isTutor = turma.getProfessor().getId().equals(usuarioAutenticadoId);

        boolean isAluno = inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(usuarioAutenticadoId, turma.getId());

        if(!isTutor && !isAluno){
            throw new AutorizacaoInvalidaException("O usuário não pertence à esta turma");
        }
    }
}
