package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.inscricao.AlunoTurmaDTO;
import com.Wonderwall.tutoria.dto.response.inscricao.InscricaoResponseDTO;
import com.Wonderwall.tutoria.entity.Inscricao;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.TurmaRepository;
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

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InscricaoServiceTest {

    @Mock
    private InscricaoRepository inscricaoRepository;

    @Mock
    private TurmaRepository turmaRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private InscricaoService inscricaoService;

    private UUID alunoId;
    private UUID turmaId;
    private UUID tutorId;
    private Usuario aluno;
    private Usuario tutor;
    private Turma turma;

    @BeforeEach
    void setup() {
        alunoId = UUID.randomUUID();
        turmaId = UUID.randomUUID();
        tutorId = UUID.randomUUID();

        aluno = criaAluno(alunoId, "Davi");
        tutor = criaUsuario(tutorId, "Tutor Teste", Role.TUTOR);
        turma = criaTurma("123456", turmaId, tutor);
    }

    @Test
    void deveReingressarEmTurmaQuandoInscricaoAnteriorEstaInativa() {
        Inscricao existente = criaInscricao(aluno, turma, false);
        existente.setDataRemocao(LocalDate.now().minusDays(2));

        when(turmaRepository.findByCodigoConvite("123456"))
                .thenReturn(Optional.of(turma));
        when(userRepository.findById(alunoId))
                .thenReturn(Optional.of(aluno));
        when(inscricaoRepository.findByAluno_IdAndTurma_Id(alunoId, turmaId))
                .thenReturn(Optional.of(existente));
        when(inscricaoRepository.save(any(Inscricao.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        InscricaoResponseDTO response =
                inscricaoService.ingressarEmTurma("123456", alunoId);

        assertNotNull(response);
        assertTrue(existente.getAtiva());
        assertNull(existente.getDataRemocao());
        assertEquals(LocalDate.now(), existente.getDataIngresso());
        verify(inscricaoRepository).save(existente);
    }

    @Test
    void deveFalharQuandoCodigoConviteNaoExiste() {
        when(turmaRepository.findByCodigoConvite("invalido"))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () ->
                inscricaoService.ingressarEmTurma("invalido", alunoId));

        verifyNoInteractions(userRepository, inscricaoRepository);
    }

    @Test
    void deveFalharQuandoTurmaEstaDesativada() {
        turma.setAtiva(false);

        when(turmaRepository.findByCodigoConvite("123456"))
                .thenReturn(Optional.of(turma));

        assertThrows(RegraDeNegocioException.class, () ->
                inscricaoService.ingressarEmTurma("123456", alunoId));

        verifyNoInteractions(userRepository, inscricaoRepository);
    }

    @Test
    void deveFalharQuandoAlunoNaoExiste() {
        when(turmaRepository.findByCodigoConvite("123456"))
                .thenReturn(Optional.of(turma));
        when(userRepository.findById(alunoId))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () ->
                inscricaoService.ingressarEmTurma("123456", alunoId));

        verifyNoInteractions(inscricaoRepository);
    }

    @Test
    void deveFalharQuandoUsuarioNaoEAluno() {
        Usuario tutorPenetra = criaUsuario(alunoId, "Tutor Penetra", Role.TUTOR);

        when(turmaRepository.findByCodigoConvite("123456"))
                .thenReturn(Optional.of(turma));
        when(userRepository.findById(alunoId))
                .thenReturn(Optional.of(tutorPenetra));

        assertThrows(RegraDeNegocioException.class, () ->
                inscricaoService.ingressarEmTurma("123456", alunoId));

        verifyNoInteractions(inscricaoRepository);
    }

    @Test
    void deveFalharQuandoAlunoJaEstaAtivoNaTurma() {
        Inscricao existente = criaInscricao(aluno, turma, true);

        when(turmaRepository.findByCodigoConvite("123456"))
                .thenReturn(Optional.of(turma));
        when(userRepository.findById(alunoId))
                .thenReturn(Optional.of(aluno));
        when(inscricaoRepository.findByAluno_IdAndTurma_Id(alunoId, turmaId))
                .thenReturn(Optional.of(existente));

        assertThrows(RegraDeNegocioException.class, () ->
                inscricaoService.ingressarEmTurma("123456", alunoId));

        verify(inscricaoRepository, never()).save(any());
    }

    @Test
    void deveRemoverInscricaoAtiva() {
        Inscricao inscricao = criaInscricao(aluno, turma, true);

        when(inscricaoRepository.findByAluno_IdAndTurma_Id(alunoId, turmaId))
                .thenReturn(Optional.of(inscricao));

        inscricaoService.removerInscricao(alunoId, turmaId);

        assertFalse(inscricao.getAtiva());
        assertEquals(LocalDate.now(), inscricao.getDataRemocao());
        verify(inscricaoRepository).save(inscricao);
    }

    @Test
    void deveFalharAoRemoverInscricaoInexistente() {
        when(inscricaoRepository.findByAluno_IdAndTurma_Id(alunoId, turmaId))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () ->
                inscricaoService.removerInscricao(alunoId, turmaId));

        verify(inscricaoRepository, never()).save(any());
    }

    @Test
    void deveFalharAoRemoverInscricaoJaInativa() {
        Inscricao inscricao = criaInscricao(aluno, turma, false);

        when(inscricaoRepository.findByAluno_IdAndTurma_Id(alunoId, turmaId))
                .thenReturn(Optional.of(inscricao));

        assertThrows(RegraDeNegocioException.class, () ->
                inscricaoService.removerInscricao(alunoId, turmaId));

        verify(inscricaoRepository, never()).save(any());
    }

    @Test
    void tutorDeveExpulsarAlunoDaTurma() {
        Inscricao inscricao = criaInscricao(aluno, turma, true);

        when(turmaRepository.findById(turmaId))
                .thenReturn(Optional.of(turma));
        when(inscricaoRepository.findByAluno_IdAndTurma_Id(alunoId, turmaId))
                .thenReturn(Optional.of(inscricao));

        inscricaoService.expulsarAluno(alunoId, turmaId, tutorId);

        assertFalse(inscricao.getAtiva());
        assertNotNull(inscricao.getDataRemocao());
        verify(inscricaoRepository).save(inscricao);
    }

    @Test
    void deveFalharAoExpulsarQuandoTurmaNaoExiste() {
        when(turmaRepository.findById(turmaId))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () ->
                inscricaoService.expulsarAluno(alunoId, turmaId, tutorId));

        verifyNoInteractions(inscricaoRepository);
    }

    @Test
    void deveFalharAoExpulsarQuandoUsuarioNaoETutorDaTurma() {
        UUID outroUsuarioId = UUID.randomUUID();

        when(turmaRepository.findById(turmaId))
                .thenReturn(Optional.of(turma));

        assertThrows(RegraDeNegocioException.class, () ->
                inscricaoService.expulsarAluno(alunoId, turmaId, outroUsuarioId));

        verifyNoInteractions(inscricaoRepository);
    }

    @Test
    void deveListarTodasAsTurmasQuandoFiltroAtivaForNulo() {
        Inscricao inscricao = criaInscricao(aluno, turma, true);
        Page<Inscricao> pagina = new PageImpl<>(List.of(inscricao));

        when(userRepository.findById(alunoId))
                .thenReturn(Optional.of(aluno));
        when(inscricaoRepository.findByAluno_Id(eq(alunoId), any(Pageable.class)))
                .thenReturn(pagina);

        Page<InscricaoResponseDTO> response = inscricaoService
                .listarTurmas(alunoId, null, Pageable.unpaged());

        assertEquals(1, response.getTotalElements());
        assertNotNull(response.getContent().get(0));
        verify(inscricaoRepository).findByAluno_Id(alunoId, Pageable.unpaged());
        verify(inscricaoRepository, never())
                .findByAluno_IdAndAtiva(any(), anyBoolean(), any(Pageable.class));
    }

    @Test
    void deveListarTurmasFiltrandoPorAtiva() {
        Inscricao inscricao = criaInscricao(aluno, turma, true);
        Page<Inscricao> pagina = new PageImpl<>(List.of(inscricao));

        when(userRepository.findById(alunoId))
                .thenReturn(Optional.of(aluno));
        when(inscricaoRepository.findByAluno_IdAndAtiva(
                eq(alunoId), eq(true), any(Pageable.class)))
                .thenReturn(pagina);

        Page<InscricaoResponseDTO> response = inscricaoService
                .listarTurmas(alunoId, true, Pageable.unpaged());

        assertEquals(1, response.getTotalElements());
        assertNotNull(response.getContent().get(0));
        verify(inscricaoRepository).findByAluno_IdAndAtiva(
                alunoId, true, Pageable.unpaged());
    }

    @Test
    void deveFalharAoListarTurmasQuandoUsuarioNaoExiste() {
        when(userRepository.findById(alunoId))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () ->
                inscricaoService.listarTurmas(alunoId, null, Pageable.unpaged()));

        verifyNoInteractions(inscricaoRepository);
    }

    @Test
    void deveFalharAoListarTurmasQuandoUsuarioNaoEAluno() {
        Usuario tutorPenetra = criaUsuario(alunoId, "Tutor Penetra", Role.TUTOR);

        when(userRepository.findById(alunoId))
                .thenReturn(Optional.of(tutorPenetra));

        assertThrows(RegraDeNegocioException.class, () ->
                inscricaoService.listarTurmas(alunoId, null, Pageable.unpaged()));

        verifyNoInteractions(inscricaoRepository);
    }

    @Test
    void tutorDeveListarTodosOsAlunosAtivosDaTurma() {
        Usuario alunoDaTurma = criaAluno(UUID.randomUUID(), "Outro Aluno");
        Inscricao inscricao = criaInscricao(alunoDaTurma, turma, true);
        Page<Inscricao> pagina = new PageImpl<>(List.of(inscricao));

        when(turmaRepository.findById(turmaId))
                .thenReturn(Optional.of(turma));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                tutorId, turmaId)).thenReturn(false);
        when(inscricaoRepository.findByTurma_IdAndAtivaTrue(
                eq(turmaId), any(Pageable.class))).thenReturn(pagina);

        Page<AlunoTurmaDTO> response = inscricaoService
                .listarAlunosDaTurma(turmaId, tutorId, Pageable.unpaged());

        assertEquals(1, response.getTotalElements());
        assertNotNull(response.getContent().get(0));
        verify(inscricaoRepository).findByTurma_IdAndAtivaTrue(
                turmaId, Pageable.unpaged());
        verify(inscricaoRepository, never())
                .findByTurma_IdAndAtivaTrueAndAluno_IdNot(
                        any(), any(), any(Pageable.class));
    }

    @Test
    void alunoDeveListarOsDemaisAlunosAtivosDaTurma() {
        Usuario outroAluno = criaAluno(UUID.randomUUID(), "Outro Aluno");
        Inscricao inscricao = criaInscricao(outroAluno, turma, true);
        Page<Inscricao> pagina = new PageImpl<>(List.of(inscricao));

        when(turmaRepository.findById(turmaId))
                .thenReturn(Optional.of(turma));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, turmaId)).thenReturn(true);
        when(inscricaoRepository.findByTurma_IdAndAtivaTrueAndAluno_IdNot(
                eq(turmaId), eq(alunoId), any(Pageable.class)))
                .thenReturn(pagina);

        Page<AlunoTurmaDTO> response = inscricaoService
                .listarAlunosDaTurma(turmaId, alunoId, Pageable.unpaged());

        assertEquals(1, response.getTotalElements());
        assertNotNull(response.getContent().get(0));
        verify(inscricaoRepository).findByTurma_IdAndAtivaTrueAndAluno_IdNot(
                turmaId, alunoId, Pageable.unpaged());
        verify(inscricaoRepository, never())
                .findByTurma_IdAndAtivaTrue(any(), any(Pageable.class));
    }

    @Test
    void deveFalharAoListarAlunosQuandoTurmaNaoExiste() {
        when(turmaRepository.findById(turmaId))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () ->
                inscricaoService.listarAlunosDaTurma(
                        turmaId, alunoId, Pageable.unpaged()));

        verifyNoInteractions(inscricaoRepository);
    }

    @Test
    void deveFalharAoListarAlunosQuandoUsuarioNaoPertenceATurma() {
        UUID usuarioSemAcesso = UUID.randomUUID();

        when(turmaRepository.findById(turmaId))
                .thenReturn(Optional.of(turma));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                usuarioSemAcesso, turmaId)).thenReturn(false);

        assertThrows(RegraDeNegocioException.class, () ->
                inscricaoService.listarAlunosDaTurma(
                        turmaId, usuarioSemAcesso, Pageable.unpaged()));

        verify(inscricaoRepository, never())
                .findByTurma_IdAndAtivaTrue(any(), any(Pageable.class));
        verify(inscricaoRepository, never())
                .findByTurma_IdAndAtivaTrueAndAluno_IdNot(
                        any(), any(), any(Pageable.class));
    }

    private Turma criaTurma(String codigoConvite, UUID id, Usuario professor) {
        Turma turma = new Turma();
        turma.setId(id);
        turma.setCodigoConvite(codigoConvite);
        turma.setAtiva(true);
        turma.setNome("Turma de Teste");
        turma.setNomeDisciplina("MI - Engenharia de Software");
        turma.setProfessor(professor);
        return turma;
    }

    private Usuario criaAluno(UUID id, String nome) {
        return criaUsuario(id, nome, Role.ALUNO);
    }

    private Usuario criaUsuario(UUID id, String nome, Role role) {
        Usuario usuario = new Usuario();
        usuario.setId(id);
        usuario.setNome(nome);
        usuario.setTipo(role);
        usuario.setFotoPerfilUrl("foto-teste.jpg");
        usuario.setMatricula("MAT-001");
        return usuario;
    }

    private Inscricao criaInscricao(Usuario aluno, Turma turma, boolean ativa) {
        Inscricao inscricao = new Inscricao();
        inscricao.setAluno(aluno);
        inscricao.setTurma(turma);
        inscricao.setAtiva(ativa);
        inscricao.setDataIngresso(LocalDate.now().minusDays(5));
        return inscricao;
    }
}
