package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.inscricao.AlunoTurmaDTO;
import com.Wonderwall.tutoria.dto.response.inscricao.InscricaoResponseDTO;
import com.Wonderwall.tutoria.entity.Inscricao;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.ProblemaRepository;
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
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InscricaoServiceTest {

    private static final String FOTO = "foto-teste.jpg";
    private static final String MATRICULA = "MAT-001";
    private static final String NOME_TUTOR = "Tutor Teste";
    private static final String NOME_TURMA = "Turma de Teste";
    private static final String NOME_DISCIPLINA = "MI - Engenharia de Software";

    @Mock
    private InscricaoRepository inscricaoRepository;

    @Mock
    private ProblemaRepository problemaRepository;

    @Mock
    private TurmaRepository turmaRepository;

    @Mock
    private UserRepository userRepository;

    @Mock FotoService fotoService;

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
        tutor = criaUsuario(tutorId, NOME_TUTOR, Role.TUTOR);
        turma = criaTurma("123456", turmaId, tutor);
    }

    // =====================================================================
    // ingressarEmTurma
    // =====================================================================

    @Test
    void deveCriarNovaInscricaoQuandoNaoHaInscricaoAnterior() {
        when(turmaRepository.findByCodigoConvite("123456"))
                .thenReturn(Optional.of(turma));
        when(userRepository.findById(alunoId))
                .thenReturn(Optional.of(aluno));
        when(inscricaoRepository.findByAluno_IdAndTurma_Id(alunoId, turmaId))
                .thenReturn(Optional.empty());
        when(inscricaoRepository.save(any(Inscricao.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        InscricaoResponseDTO response =
                inscricaoService.ingressarEmTurma("123456", alunoId);

        var captor = ArgumentCaptor.forClass(Inscricao.class);
        verify(inscricaoRepository).save(captor.capture());

        Inscricao salva = captor.getValue();
        assertSame(aluno, salva.getAluno());
        assertSame(turma, salva.getTurma());
        assertTrue(salva.getAtiva());
        assertMapeamento(salva, response);
        assertTrue(response.ativa());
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

        assertMapeamento(existente, response);
        assertTrue(response.ativa());
        assertEquals(LocalDate.now(), response.dataIngresso());
        assertTrue(existente.getAtiva());
        assertNull(existente.getDataRemocao());
        // criaInscricao() põe dataIngresso = hoje - 5 dias, então passar aqui prova que foi atualizada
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
        Usuario outroTutor = criaUsuario(alunoId, "Outro Tutor", Role.TUTOR);

        when(turmaRepository.findByCodigoConvite("123456"))
                .thenReturn(Optional.of(turma));
        when(userRepository.findById(alunoId))
                .thenReturn(Optional.of(outroTutor));

        assertThrows(AutorizacaoInvalidaException.class, () ->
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

    // =====================================================================
    // removerInscricao
    // =====================================================================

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

    // =====================================================================
    // expulsarAluno
    // =====================================================================

    @Test
    void tutorDeveExpulsarAlunoDaTurma() {
        Inscricao inscricao = criaInscricao(aluno, turma, true);

        when(turmaRepository.findById(turmaId))
                .thenReturn(Optional.of(turma));
        when(inscricaoRepository.findByAluno_IdAndTurma_Id(alunoId, turmaId))
                .thenReturn(Optional.of(inscricao));

        inscricaoService.expulsarAluno(alunoId, turmaId, tutorId);

        assertFalse(inscricao.getAtiva());
        assertNotNull(inscricao.getDataExpulsao());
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

        assertThrows(AutorizacaoInvalidaException.class, () ->
                inscricaoService.expulsarAluno(alunoId, turmaId, outroUsuarioId));

        verifyNoInteractions(inscricaoRepository);
    }

    // =====================================================================
    // listarTurmas
    // =====================================================================

    @Test
    void deveListarApenasTurmasAtivasQuandoAtivaForTrue() {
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
        assertMapeamento(inscricao, response.getContent().get(0));
        verify(inscricaoRepository).findByAluno_IdAndAtiva(
                alunoId, true, Pageable.unpaged());
        verify(inscricaoRepository, never())
                .findByAluno_Id(any(), any(Pageable.class));
    }

    @Test
    void deveIncluirProblemaEmAndamentoNaRespostaDasTurmasDoAluno() {
        Inscricao inscricao = criaInscricao(aluno, turma, true);
        Problema problema = new Problema();
        problema.setTitulo("Problema Atual");
        Page<Inscricao> pagina = new PageImpl<>(List.of(inscricao));

        when(userRepository.findById(alunoId)).thenReturn(Optional.of(aluno));
        when(inscricaoRepository.findByAluno_IdAndAtiva(
                eq(alunoId), eq(true), any(Pageable.class))).thenReturn(pagina);
        LocalDate hoje = LocalDate.now();
        when(problemaRepository.findFirstByTurmaIdAndAtivoTrueAndDataInicioLessThanEqualAndDataFimGreaterThanEqualOrderByDataInicioDesc(
                turmaId, hoje, hoje))
                .thenReturn(Optional.of(problema));

        Page<InscricaoResponseDTO> response = inscricaoService
                .listarTurmas(alunoId, true, Pageable.unpaged());

        assertEquals("Problema Atual", response.getContent().getFirst().problemaAtual());
    }

    @Test
    void deveListarTodasAsTurmasQuandoAtivaForFalse() {
        Inscricao ativa = criaInscricao(aluno, turma, true);
        Inscricao inativa = criaInscricao(aluno, turma, false);
        Page<Inscricao> pagina = new PageImpl<>(List.of(ativa, inativa));

        when(userRepository.findById(alunoId))
                .thenReturn(Optional.of(aluno));
        when(inscricaoRepository.findByAluno_Id(eq(alunoId), any(Pageable.class)))
                .thenReturn(pagina);

        Page<InscricaoResponseDTO> response = inscricaoService
                .listarTurmas(alunoId, false, Pageable.unpaged());

        assertEquals(2, response.getTotalElements());
        assertMapeamento(ativa, response.getContent().get(0));
        assertMapeamento(inativa, response.getContent().get(1));
        assertTrue(response.getContent().get(0).ativa());
        assertFalse(response.getContent().get(1).ativa());
        verify(inscricaoRepository).findByAluno_Id(alunoId, Pageable.unpaged());
        verify(inscricaoRepository, never())
                .findByAluno_IdAndAtiva(any(), anyBoolean(), any(Pageable.class));
    }

    @Test
    void deveDistinguirTurmaEncerradaDeInscricaoInativa() {
        turma.setAtiva(false);
        Inscricao inscricao = criaInscricao(aluno, turma, true);
        when(userRepository.findById(alunoId)).thenReturn(Optional.of(aluno));
        when(inscricaoRepository.findByAluno_IdAndAtiva(alunoId, true, Pageable.unpaged()))
                .thenReturn(new PageImpl<>(List.of(inscricao)));

        InscricaoResponseDTO response = inscricaoService
                .listarTurmas(alunoId, true, Pageable.unpaged()).getContent().getFirst();

        assertTrue(response.ativa());
        assertFalse(response.turmaAtiva());
        assertNull(response.dataExpulsao());
        assertNull(response.dataRemocao());
    }

    @Test
    void deveIdentificarExpulsaoESaidaVoluntariaNaListagemDoAluno() {
        LocalDate hoje = LocalDate.now();
        Inscricao expulsa = criaInscricao(aluno, turma, false);
        expulsa.setDataExpulsao(hoje);
        Inscricao removida = criaInscricao(aluno, turma, false);
        removida.setDataRemocao(hoje);
        when(userRepository.findById(alunoId)).thenReturn(Optional.of(aluno));
        when(inscricaoRepository.findByAluno_Id(alunoId, Pageable.unpaged()))
                .thenReturn(new PageImpl<>(List.of(expulsa, removida)));

        List<InscricaoResponseDTO> response = inscricaoService
                .listarTurmas(alunoId, false, Pageable.unpaged()).getContent();

        assertMapeamento(expulsa, response.get(0));
        assertEquals(hoje, response.get(0).dataExpulsao());
        assertNull(response.get(0).dataRemocao());
        assertMapeamento(removida, response.get(1));
        assertEquals(hoje, response.get(1).dataRemocao());
        assertNull(response.get(1).dataExpulsao());
    }

    @Test
    void deveFalharAoListarTurmasQuandoUsuarioNaoExiste() {
        when(userRepository.findById(alunoId))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () ->
                inscricaoService.listarTurmas(alunoId, false, Pageable.unpaged()));

        verifyNoInteractions(inscricaoRepository);
    }

    @Test
    void deveFalharAoListarTurmasQuandoUsuarioNaoEAluno() {
        Usuario outroTutor = criaUsuario(alunoId, "Outro Tutor", Role.TUTOR);

        when(userRepository.findById(alunoId))
                .thenReturn(Optional.of(outroTutor));

        assertThrows(AutorizacaoInvalidaException.class, () ->
                inscricaoService.listarTurmas(alunoId, false, Pageable.unpaged()));

        verifyNoInteractions(inscricaoRepository);
    }

    // =====================================================================
    // listarAlunosDaTurma
    // =====================================================================

    @Test
    void tutorDeveListarTodosOsAlunosAtivosDaTurma() {
        Usuario alunoDaTurma = criaAluno(UUID.randomUUID(), "Outro Aluno");
        Page<Inscricao> pagina = new PageImpl<>(
                List.of(criaInscricao(alunoDaTurma, turma, true)));

        when(turmaRepository.findById(turmaId))
                .thenReturn(Optional.of(turma));
        when(inscricaoRepository.findByTurma_IdAndAtivaTrue(
                eq(turmaId), any(Pageable.class))).thenReturn(pagina);

        when(fotoService.gerarUrlAssinada(eq(FOTO), anyInt())).thenReturn(FOTO);

        Page<AlunoTurmaDTO> response = inscricaoService
                .listarAlunosDaTurma(turmaId, tutorId, Pageable.unpaged());

        assertEquals(1, response.getTotalElements());

        assertEquals(
                new AlunoTurmaDTO(alunoDaTurma.getId(), "Outro Aluno", FOTO, MATRICULA, true),
                response.getContent().get(0));
        verify(inscricaoRepository).findByTurma_IdAndAtivaTrue(
                turmaId, Pageable.unpaged());

        verify(fotoService).gerarUrlAssinada(eq(FOTO), anyInt());
        verify(inscricaoRepository, never())
                .findByTurma_IdAndAtivaTrueAndAluno_IdNot(
                        any(), any(), any(Pageable.class));
    }

    @Test
    void tutorPodeConsultarParticipanteQueSaiuSemMudarAListagemOperacional() {
        Inscricao anterior = criaInscricao(aluno, turma, false);
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        when(inscricaoRepository.findAtivasOuComParticipacaoByTurmaId(turmaId, Pageable.unpaged()))
                .thenReturn(new PageImpl<>(List.of(anterior)));

        var resposta = inscricaoService.listarAlunosDaTurma(turmaId, tutorId, Pageable.unpaged(), true);

        assertEquals(alunoId, resposta.getContent().getFirst().id());
        assertFalse(resposta.getContent().getFirst().inscricaoAtiva());
        verify(inscricaoRepository, never()).findByTurma_IdAndAtivaTrue(any(), any(Pageable.class));
    }

    @Test
    void alunoAtivoNaoPodeSolicitarListaHistoricaDosColegas() {
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId)).thenReturn(true);

        assertThrows(AutorizacaoInvalidaException.class, () ->
                inscricaoService.listarAlunosDaTurma(turmaId, alunoId, Pageable.unpaged(), true));
        verify(inscricaoRepository, never()).findAtivasOuComParticipacaoByTurmaId(any(), any());
    }

    @Test
    void alunoDeveListarOsDemaisAlunosAtivosDaTurmaSemMatricula() {
        Usuario outroAluno = criaAluno(UUID.randomUUID(), "Outro Aluno");
        Page<Inscricao> pagina = new PageImpl<>(
                List.of(criaInscricao(outroAluno, turma, true)));

        when(turmaRepository.findById(turmaId))
                .thenReturn(Optional.of(turma));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, turmaId)).thenReturn(true);
        when(inscricaoRepository.findByTurma_IdAndAtivaTrueAndAluno_IdNot(
                eq(turmaId), eq(alunoId), any(Pageable.class)))
                .thenReturn(pagina);

        when(fotoService.gerarUrlAssinada(eq(FOTO), anyInt())).thenReturn(FOTO);

        Page<AlunoTurmaDTO> response = inscricaoService
                .listarAlunosDaTurma(turmaId, alunoId, Pageable.unpaged());

        assertEquals(1, response.getTotalElements());
        assertEquals(
                new AlunoTurmaDTO(outroAluno.getId(), "Outro Aluno", FOTO, null, true), // Aluno nao deve ver matricula dos colegas
                response.getContent().get(0));
        verify(inscricaoRepository).findByTurma_IdAndAtivaTrueAndAluno_IdNot(
                turmaId, alunoId, Pageable.unpaged());

        verify(fotoService).gerarUrlAssinada(eq(FOTO), anyInt());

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

        assertThrows(AutorizacaoInvalidaException.class, () ->
                inscricaoService.listarAlunosDaTurma(
                        turmaId, usuarioSemAcesso, Pageable.unpaged()));

        verify(inscricaoRepository, never())
                .findByTurma_IdAndAtivaTrue(any(), any(Pageable.class));
        verify(inscricaoRepository, never())
                .findByTurma_IdAndAtivaTrueAndAluno_IdNot(
                        any(), any(), any(Pageable.class));
    }

    // =====================================================================
    // helpers
    // =====================================================================

    private Turma criaTurma(String codigoConvite, UUID id, Usuario professor) {
        Turma turma = new Turma();
        turma.setId(id);
        turma.setCodigoConvite(codigoConvite);
        turma.setAtiva(true);
        turma.setNome(NOME_TURMA);
        turma.setNomeDisciplina(NOME_DISCIPLINA);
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
        usuario.setFotoPerfilUrl(FOTO);
        usuario.setMatricula(MATRICULA);
        return usuario;
    }

    // Confere campo a campo o que InscricaoResponseDTO.toDTO deveria copiar da inscrição.
    private void assertMapeamento(Inscricao origem, InscricaoResponseDTO dto) {
        assertNotNull(dto);
        assertEquals(origem.getAluno().getId(), dto.aluno_id());
        assertEquals(origem.getTurma().getId(), dto.turma_id());
        assertEquals(NOME_TUTOR, dto.tutorNome());
        assertEquals(NOME_TURMA, dto.nomeTurma());
        assertEquals(NOME_DISCIPLINA, dto.nomeDisciplina());
        assertNull(dto.problemaAtual());
        assertEquals(origem.getDataIngresso(), dto.dataIngresso());
        assertEquals(origem.getAtiva(), dto.ativa());
        assertEquals(origem.getTurma().getAtiva(), dto.turmaAtiva());
        assertEquals(origem.getDataRemocao(), dto.dataRemocao());
        assertEquals(origem.getDataExpulsao(), dto.dataExpulsao());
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
