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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TagServiceTest {

    @Mock
    private TagRepository tagRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ParticipacaoSessaoRepository participacaoSessaoRepository;

    @Mock
    private TagMapper tagMapper;

    @Mock
    private InscricaoRepository inscricaoRepository;

    @InjectMocks
    private TagService tagService;

    private UUID tutorId;
    private UUID outroTutorId;
    private UUID alunoId;
    private UUID participacaoId;
    private UUID sessaoId;
    private UUID problemaId;
    private UUID turmaId;
    private UUID tagId;

    private Usuario tutor;
    private Usuario outroTutor;
    private Usuario aluno;

    private Turma turma;
    private Problema problema;
    private Sessao sessao;
    private ParticipacaoSessao participacao;

    private Tag tag;

    @BeforeEach
    void setUp() {
        tutorId = UUID.randomUUID();
        outroTutorId = UUID.randomUUID();
        alunoId = UUID.randomUUID();

        participacaoId = UUID.randomUUID();
        sessaoId = UUID.randomUUID();
        problemaId = UUID.randomUUID();
        turmaId = UUID.randomUUID();
        tagId = UUID.randomUUID();

        tutor = criaUsuario(tutorId, "Tutor", Role.TUTOR);
        outroTutor = criaUsuario(outroTutorId, "Outro Tutor", Role.TUTOR);
        aluno = criaUsuario(alunoId, "Aluno", Role.ALUNO);

        turma = criaTurma(turmaId, tutor);
        problema = criaProblema(problemaId, turma);
        sessao = criaSessao(sessaoId, problema);

        participacao = criaParticipacao(
                participacaoId,
                sessao,
                aluno
        );

        tag = criaTag(tagId, tutor, "participativo", true);
    }

    //----------------------------------------------------------
    //------------------------- CRIAR TAG ----------------------
    //----------------------------------------------------------
    @Test
    void deveCriarNovaTag() {
        TagRequestDTO dto = new TagRequestDTO("Participativo");

        TagResponseDTO response =
                new TagResponseDTO(tagId, "participativo");

        when(userRepository.findById(tutorId))
                .thenReturn(Optional.of(tutor));

        when(tagRepository
                .findByTutor_IdAndNomeOrTutorIsNullAndNome(
                        tutorId,
                        "participativo",
                        "participativo"))
                .thenReturn(Optional.empty());

        when(tagRepository.save(any(Tag.class)))
                .thenAnswer(invocation -> {
                    Tag salva = invocation.getArgument(0);
                    salva.setId(tagId);
                    return salva;
                });

        when(tagMapper.toResponse(any(Tag.class)))
                .thenReturn(response);

        TagResponseDTO resultado =
                tagService.criarTag(dto, tutorId);

        ArgumentCaptor<Tag> captor =
                ArgumentCaptor.forClass(Tag.class);

        verify(tagRepository).save(captor.capture());

        Tag salva = captor.getValue();

        assertSame(tutor, salva.getTutor());
        assertEquals("participativo", salva.getNome());
        assertTrue(salva.isAtiva());

        assertEquals(response, resultado);
    }

    @Test
    void deveNormalizarNomeDaTag() {
        TagRequestDTO dto =
                new TagRequestDTO("   Muito    Participativo   ");

        when(userRepository.findById(tutorId))
                .thenReturn(Optional.of(tutor));

        when(tagRepository
                .findByTutor_IdAndNomeOrTutorIsNullAndNome(
                        tutorId,
                        "muito participativo",
                        "muito participativo"))
                .thenReturn(Optional.empty());

        when(tagRepository.save(any(Tag.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        when(tagMapper.toResponse(any(Tag.class)))
                .thenReturn(new TagResponseDTO(tagId, "muito participativo"));

        tagService.criarTag(dto, tutorId);

        ArgumentCaptor<Tag> captor =
                ArgumentCaptor.forClass(Tag.class);

        verify(tagRepository).save(captor.capture());

        assertEquals(
                "muito participativo",
                captor.getValue().getNome()
        );
    }

    @Test
    void deveFalharQuandoTagJaExisteEEstaAtiva() {
        Tag existente =
                criaTag(tagId, tutor, "participativo", true);

        when(userRepository.findById(tutorId))
                .thenReturn(Optional.of(tutor));

        when(tagRepository
                .findByTutor_IdAndNomeOrTutorIsNullAndNome(
                        tutorId,
                        "participativo",
                        "participativo"))
                .thenReturn(Optional.of(existente));

        assertThrows(
                RegraDeNegocioException.class,
                () -> tagService.criarTag(
                        new TagRequestDTO("Participativo"),
                        tutorId
                )
        );

        verify(tagRepository, never()).save(any());
    }

    @Test
    void deveFalharQuandoTagGlobalJaExiste() {
        Tag global =
                criaTag(tagId, null, "participativo", true);

        when(userRepository.findById(tutorId))
                .thenReturn(Optional.of(tutor));

        when(tagRepository
                .findByTutor_IdAndNomeOrTutorIsNullAndNome(
                        tutorId,
                        "participativo",
                        "participativo"))
                .thenReturn(Optional.of(global));

        assertThrows(
                RegraDeNegocioException.class,
                () -> tagService.criarTag(
                        new TagRequestDTO("Participativo"),
                        tutorId
                )
        );

        verify(tagRepository, never()).save(any());
    }

    @Test
    void deveReativarTagPropriaQuandoEstiverInativa() {
        Tag existente =
                criaTag(tagId, tutor, "participativo", false);

        when(userRepository.findById(tutorId))
                .thenReturn(Optional.of(tutor));

        when(tagRepository
                .findByTutor_IdAndNomeOrTutorIsNullAndNome(
                        tutorId,
                        "participativo",
                        "participativo"))
                .thenReturn(Optional.of(existente));

        when(tagRepository.save(existente))
                .thenReturn(existente);

        when(tagMapper.toResponse(existente))
                .thenReturn(new TagResponseDTO(
                        tagId,
                        "participativo"
                ));

        tagService.criarTag(
                new TagRequestDTO("Participativo"),
                tutorId
        );

        assertTrue(existente.isAtiva());

        verify(tagRepository).save(existente);
        verify(tagMapper).toResponse(existente);
    }

    @Test
    void deveFalharQuandoTutorNaoForEncontrado() {

        when(userRepository.findById(tutorId))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> tagService.criarTag(
                        new TagRequestDTO("Participativo"),
                        tutorId
                )
        );

        verify(tagRepository, never())
                .findByTutor_IdAndNomeOrTutorIsNullAndNome(
                        any(),
                        any(),
                        any()
                );

        verify(tagRepository, never()).save(any());
    }

    // --------------------------- DELETAR TAG -------------------------
    @Test
    void deveDesativarTagDoProprioTutor() {

        when(tagRepository.findById(tagId))
                .thenReturn(Optional.of(tag));

        tagService.deletarTag(tagId, tutorId);

        assertFalse(tag.isAtiva());

        verify(tagRepository).save(tag);
    }

    @Test
    void deveFalharQuandoTagNaoForEncontradaDeletar() {

        when(tagRepository.findById(tagId))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> tagService.deletarTag(tagId, tutorId)
        );

        verify(tagRepository, never()).save(any());
    }

    @Test
    void deveFalharAoTentarExcluirTagGlobal() {

        Tag tagGlobal = criaTag(
                tagId,
                null,
                "participativo",
                true
        );

        when(tagRepository.findById(tagId))
                .thenReturn(Optional.of(tagGlobal));

        assertThrows(
                AutorizacaoInvalidaException.class,
                () -> tagService.deletarTag(tagId, tutorId)
        );

        assertTrue(tagGlobal.isAtiva());

        verify(tagRepository, never()).save(any());
    }

    @Test
    void deveFalharAoTentarExcluirTagDeOutroTutor() {

        Tag tagDeOutroTutor = criaTag(
                tagId,
                outroTutor,
                "participativo",
                true
        );

        when(tagRepository.findById(tagId))
                .thenReturn(Optional.of(tagDeOutroTutor));

        assertThrows(
                AutorizacaoInvalidaException.class,
                () -> tagService.deletarTag(tagId, tutorId)
        );

        assertTrue(tagDeOutroTutor.isAtiva());

        verify(tagRepository, never()).save(any());
    }

    // ------------------------- LISTAR TAGS -------------------------
    @Test
    void deveListarTagsDoTutor() {
        Tag tagGlobal = criaTag(
                UUID.randomUUID(),
                null,
                "participativo",
                true
        );

        TagResponseDTO responseTag =
                new TagResponseDTO(tag.getId(), tag.getNome());

        TagResponseDTO responseGlobal =
                new TagResponseDTO(tagGlobal.getId(), tagGlobal.getNome());

        Page<Tag> tagPage = new PageImpl<>(
                List.of(tag, tagGlobal)
        );

        Pageable pageable = Pageable.unpaged();

        when(tagRepository.findByTutor_IdAndAtivaTrueOrTutorIsNullAndAtivaTrue(
                tutorId,
                pageable
        )).thenReturn(tagPage);

        when(tagMapper.toResponse(tag))
                .thenReturn(responseTag);

        when(tagMapper.toResponse(tagGlobal))
                .thenReturn(responseGlobal);

        Page<TagResponseDTO> resultado =
                tagService.listarTags(tutorId, pageable);

        assertEquals(2, resultado.getTotalElements());

        assertEquals(
                List.of(responseTag, responseGlobal),
                resultado.getContent()
        );

        verify(tagRepository).findByTutor_IdAndAtivaTrueOrTutorIsNullAndAtivaTrue(
                tutorId,
                pageable
        );

        verify(tagMapper).toResponse(tag);
        verify(tagMapper).toResponse(tagGlobal);
    }

    @Test
    void deveRetornarPaginaVaziaQuandoNaoHouverTags() {

        Page<Tag> paginaVazia = new PageImpl<>(List.of());

        Pageable pageable = Pageable.unpaged();

        when(tagRepository.findByTutor_IdAndAtivaTrueOrTutorIsNullAndAtivaTrue(
                tutorId,
                pageable
        )).thenReturn(paginaVazia);

        Page<TagResponseDTO> resultado =
                tagService.listarTags(tutorId, pageable);

        assertNotNull(resultado);
        assertTrue(resultado.isEmpty());

        verify(tagRepository).findByTutor_IdAndAtivaTrueOrTutorIsNullAndAtivaTrue(
                tutorId,
                pageable
        );

        verifyNoInteractions(tagMapper);
    }

// ------------------------- ADICIONAR TAG -------------------------

    @Test
    void deveAdicionarTagNaParticipacao() {

        TagResponseDTO response =
                new TagResponseDTO(tagId, "participativo");

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.of(participacao));

        when(tagRepository.findById(tagId))
                .thenReturn(Optional.of(tag));

        when(tagMapper.toResponse(tag))
                .thenReturn(response);

        TagResponseDTO resultado =
                tagService.adicionarTag(
                        participacaoId,
                        tagId,
                        tutorId
                );

        assertTrue(participacao.getTags().contains(tag));

        assertEquals(response, resultado);

        verify(participacaoSessaoRepository)
                .save(participacao);

        verify(tagMapper)
                .toResponse(tag);

        verify(tagRepository).findById(tagId);
    }


    @Test
    void deveFalharQuandoParticipacaoNaoForEncontrada() {

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> tagService.adicionarTag(
                        participacaoId,
                        tagId,
                        tutorId
                )
        );

        verify(tagRepository, never()).findById(any());
        verify(participacaoSessaoRepository, never()).save(any());
    }


    @Test
    void deveFalharQuandoTutorNaoForDaSessao() {

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.of(participacao));

        assertThrows(
                AutorizacaoInvalidaException.class,
                () -> tagService.adicionarTag(
                        participacaoId,
                        tagId,
                        outroTutorId
                )
        );

        verify(tagRepository, never()).findById(any());
        verify(participacaoSessaoRepository, never()).save(any());
    }


    @Test
    void deveFalharQuandoTagNaoForEncontrada() {

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.of(participacao));

        when(tagRepository.findById(tagId))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> tagService.adicionarTag(
                        participacaoId,
                        tagId,
                        tutorId
                )
        );

        verify(participacaoSessaoRepository, never()).save(any());
    }


    @Test
    void deveFalharQuandoTagForDeOutroTutor() {

        Tag tagDeOutroTutor = criaTag(
                tagId,
                outroTutor,
                "participativo",
                true
        );

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.of(participacao));

        when(tagRepository.findById(tagId))
                .thenReturn(Optional.of(tagDeOutroTutor));

        assertThrows(
                AutorizacaoInvalidaException.class,
                () -> tagService.adicionarTag(
                        participacaoId,
                        tagId,
                        tutorId
                )
        );

        assertTrue(participacao.getTags().isEmpty());

        verify(participacaoSessaoRepository, never()).save(any());
    }


    @Test
    void deveFalharQuandoTagEstiverInativa() {

        Tag tagInativa = criaTag(
                tagId,
                tutor,
                "participativo",
                false
        );

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.of(participacao));

        when(tagRepository.findById(tagId))
                .thenReturn(Optional.of(tagInativa));

        assertThrows(
                RegraDeNegocioException.class,
                () -> tagService.adicionarTag(
                        participacaoId,
                        tagId,
                        tutorId
                )
        );

        assertTrue(participacao.getTags().isEmpty());

        verify(participacaoSessaoRepository, never()).save(any());
    }


    @Test
    void deveFalharQuandoTagJaEstiverAssociada() {

        participacao.getTags().add(tag);

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.of(participacao));

        when(tagRepository.findById(tagId))
                .thenReturn(Optional.of(tag));

        assertThrows(
                RegraDeNegocioException.class,
                () -> tagService.adicionarTag(
                        participacaoId,
                        tagId,
                        tutorId
                )
        );

        assertEquals(1, participacao.getTags().size());

        verify(participacaoSessaoRepository, never()).save(any());
    }


// -------------------- LISTAR TAGS DA PARTICIPAÇÃO --------------------

    @Test
    void deveListarTagsDaParticipacaoParaTutor() {

        Tag tagGlobal = criaTag(
                UUID.randomUUID(),
                null,
                "participativo",
                true
        );

        participacao.getTags().add(tag);
        participacao.getTags().add(tagGlobal);

        TagResponseDTO responseTag =
                new TagResponseDTO(tag.getId(), tag.getNome());

        TagResponseDTO responseGlobal =
                new TagResponseDTO(tagGlobal.getId(), tagGlobal.getNome());

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.of(participacao));

        when(tagMapper.toResponse(tag))
                .thenReturn(responseTag);

        when(tagMapper.toResponse(tagGlobal))
                .thenReturn(responseGlobal);

        Set<TagResponseDTO> resultado =
                tagService.listarTagsDaParticipacao(
                        participacaoId,
                        tutorId
                );

        assertEquals(2, resultado.size());

        assertTrue(resultado.contains(responseTag));
        assertTrue(resultado.contains(responseGlobal));

        verify(tagMapper).toResponse(tag);
        verify(tagMapper).toResponse(tagGlobal);
    }


    @Test
    void deveListarTagsDaParticipacaoParaAlunoMatriculado() {

        participacao.getTags().add(tag);

        TagResponseDTO response =
                new TagResponseDTO(tag.getId(), tag.getNome());

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.of(participacao));

        when(inscricaoRepository
                .existsByAluno_IdAndTurma_IdAndAtivaTrue(
                        alunoId,
                        turmaId
                ))
                .thenReturn(true);

        when(tagMapper.toResponse(tag))
                .thenReturn(response);

        Set<TagResponseDTO> resultado =
                tagService.listarTagsDaParticipacao(
                        participacaoId,
                        alunoId
                );

        assertEquals(1, resultado.size());
        assertTrue(resultado.contains(response));

        verify(inscricaoRepository)
                .existsByAluno_IdAndTurma_IdAndAtivaTrue(
                        alunoId,
                        turmaId
                );

        verify(tagMapper).toResponse(tag);
    }


    @Test
    void deveFalharQuandoUsuarioNaoPertencerATurma() {

        participacao.getTags().add(tag);

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.of(participacao));

        when(inscricaoRepository
                .existsByAluno_IdAndTurma_IdAndAtivaTrue(
                        alunoId,
                        turmaId
                ))
                .thenReturn(false);

        assertThrows(
                AutorizacaoInvalidaException.class,
                () -> tagService.listarTagsDaParticipacao(
                        participacaoId,
                        alunoId
                )
        );

        verifyNoInteractions(tagMapper);
    }

    @Test
    void deveFalharAoListarTagsQuandoParticipacaoNaoForEncontrada() {
        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> tagService.listarTagsDaParticipacao(
                        participacaoId,
                        tutorId
                )
        );

        verifyNoInteractions(tagMapper);
        verifyNoInteractions(inscricaoRepository);
    }


// ------------------------- REMOVER TAG -------------------------

    @Test
    void deveRemoverTagDaParticipacao() {

        participacao.getTags().add(tag);

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.of(participacao));

        when(tagRepository.findById(tagId))
                .thenReturn(Optional.of(tag));

        tagService.removerTag(
                participacaoId,
                tagId,
                tutorId
        );

        assertTrue(participacao.getTags().isEmpty());

        verify(participacaoSessaoRepository)
                .save(participacao);

        verify(tagRepository).findById(tagId);
    }


    @Test
    void deveFalharAoRemoverQuandoParticipacaoNaoForEncontrada() {

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> tagService.removerTag(
                        participacaoId,
                        tagId,
                        tutorId
                )
        );

        verify(tagRepository, never()).findById(any());
        verify(participacaoSessaoRepository, never()).save(any());
    }


    @Test
    void deveFalharAoRemoverQuandoTutorNaoForDaSessao() {

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.of(participacao));

        assertThrows(
                AutorizacaoInvalidaException.class,
                () -> tagService.removerTag(
                        participacaoId,
                        tagId,
                        outroTutorId
                )
        );

        verify(tagRepository, never()).findById(any());
        verify(participacaoSessaoRepository, never()).save(any());
    }


    @Test
    void deveFalharAoRemoverQuandoTagNaoForEncontrada() {

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.of(participacao));

        when(tagRepository.findById(tagId))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> tagService.removerTag(
                        participacaoId,
                        tagId,
                        tutorId
                )
        );

        verify(participacaoSessaoRepository, never()).save(any());
    }


    @Test
    void deveFalharAoRemoverTagDeOutroTutor() {

        Tag tagDeOutroTutor = criaTag(
                tagId,
                outroTutor,
                "participativo",
                true
        );

        participacao.getTags().add(tagDeOutroTutor);

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.of(participacao));

        when(tagRepository.findById(tagId))
                .thenReturn(Optional.of(tagDeOutroTutor));

        assertThrows(
                AutorizacaoInvalidaException.class,
                () -> tagService.removerTag(
                        participacaoId,
                        tagId,
                        tutorId
                )
        );

        assertTrue(participacao.getTags().contains(tagDeOutroTutor));

        verify(participacaoSessaoRepository, never()).save(any());
    }


    @Test
    void deveFalharAoRemoverQuandoTagNaoEstiverAssociada() {

        when(participacaoSessaoRepository.findById(participacaoId))
                .thenReturn(Optional.of(participacao));

        when(tagRepository.findById(tagId))
                .thenReturn(Optional.of(tag));

        assertThrows(
                RegraDeNegocioException.class,
                () -> tagService.removerTag(
                        participacaoId,
                        tagId,
                        tutorId
                )
        );

        verify(participacaoSessaoRepository, never()).save(any());
    }

    // -------------------------- HELPERS ------------------------------
    private Tag criaTag(
            UUID id,
            Usuario tutor,
            String nome,
            boolean ativa
    ) {
        Tag tag = new Tag();

        tag.setId(id);
        tag.setTutor(tutor);
        tag.setNome(nome);
        tag.setAtiva(ativa);

        return tag;
    }

    private Usuario criaUsuario(
            UUID id,
            String nome,
            Role role
    ) {
        Usuario usuario = new Usuario();

        usuario.setId(id);
        usuario.setNome(nome);
        usuario.setTipo(role);

        return usuario;
    }

    private Turma criaTurma(UUID id, Usuario professor) {
        Turma turma = new Turma();
        turma.setId(id);
        turma.setProfessor(professor);
        return turma;
    }

    private Problema criaProblema(UUID id, Turma turma) {
        Problema problema = new Problema();
        problema.setId(id);
        problema.setTurma(turma);
        return problema;
    }

    private Sessao criaSessao(UUID id, Problema problema) {
        Sessao sessao = new Sessao();
        sessao.setId(id);
        sessao.setProblema(problema);
        return sessao;
    }

    private ParticipacaoSessao criaParticipacao(
            UUID id,
            Sessao sessao,
            Usuario aluno
    ) {
        ParticipacaoSessao participacao = new ParticipacaoSessao();

        participacao.setId(id);
        participacao.setSessao(sessao);
        participacao.setAluno(aluno);

        return participacao;
    }
}