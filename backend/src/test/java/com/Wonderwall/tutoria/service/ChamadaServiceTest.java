package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.chamada.ItemChamadaRequestDTO;
import com.Wonderwall.tutoria.dto.request.chamada.RegistrarChamadaRequestDTO;
import com.Wonderwall.tutoria.dto.response.chamada.ChamadaResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class ChamadaServiceTest {

    @Mock
    private SessaoRepository sessaoRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private InscricaoRepository inscricaoRepository;
    @Mock
    private PapelRepository papelRepository;
    @Mock
    private ParticipacaoSessaoRepository participacaoRepository;
    @Mock
    private FotoService fotoService;
    @Mock
    private CalculoNotaService calculoNotaService;

    @InjectMocks
    private ChamadaService chamadaService;

    private UUID sessaoId;
    private UUID tutorId;
    private UUID turmaId;
    private UUID alunoId;
    private Sessao sessao;
    private Turma turma;
    private Usuario tutor;

    @BeforeEach
    void setup() {
        sessaoId = UUID.randomUUID();
        tutorId = UUID.randomUUID();
        turmaId = UUID.randomUUID();
        alunoId = UUID.randomUUID();

        tutor = usuario(tutorId, "Tutor", Role.TUTOR);
        turma = new Turma();
        turma.setId(turmaId);
        turma.setNome("Turma A");
        turma.setProfessor(tutor);

        Problema problema = new Problema();
        problema.setTurma(turma);

        sessao = new Sessao();
        sessao.setId(sessaoId);
        sessao.setProblema(problema);
        sessao.setDataPlanejada(LocalDate.of(2026, 10, 20));
    }

    @Test
    void deveRegistrarChamadaCriandoParticipacao() {
        UUID papelId = UUID.randomUUID();
        Papel papel = papel(papelId, "Coordenador");
        Usuario aluno = usuario(alunoId, "Aluno", Role.ALUNO);
        ItemChamadaRequestDTO item = new ItemChamadaRequestDTO(alunoId, true, false, papelId, "Participou");

        preparaSessao();
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId))
                .thenReturn(true);
        when(papelRepository.findById(papelId)).thenReturn(Optional.of(papel));
        when(participacaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.empty());
        when(userRepository.findById(alunoId)).thenReturn(Optional.of(aluno));

        sessao.setStatus(StatusSessao.CONCLUIDA);
        doAnswer(invocacao -> {
            assertNotNull(sessao.getHorarioChamadaRealizada());
            return null;
        }).when(calculoNotaService).recalcularNotaProblema(sessao.getProblema().getId(), alunoId);

        chamadaService.realizarChamada(sessaoId, tutorId,
                new RegistrarChamadaRequestDTO(sessaoId, null, null, List.of(item)));

        ArgumentCaptor<ParticipacaoSessao> captor =
                ArgumentCaptor.forClass(ParticipacaoSessao.class);
        verify(participacaoRepository).save(captor.capture());
        ParticipacaoSessao salva = captor.getValue();
        assertSame(sessao, salva.getSessao());
        assertSame(aluno, salva.getAluno());
        assertSame(papel, salva.getPapel());
        assertTrue(salva.isPresente());
        assertEquals("Participou", salva.getObservacaoIndividual());
        assertNotNull(sessao.getHorarioChamadaRealizada());
        verify(sessaoRepository).save(sessao);
    }

    @Test
    void deveAtualizarParticipacaoExistente() {
        ParticipacaoSessao existente = new ParticipacaoSessao();
        existente.setSessao(sessao);
        existente.setAluno(usuario(alunoId, "Aluno", Role.ALUNO));
        ItemChamadaRequestDTO item = new ItemChamadaRequestDTO(alunoId, false, true, null, null);

        preparaSessao();
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId))
                .thenReturn(true);
        when(participacaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(existente));

        chamadaService.realizarChamada(sessaoId, tutorId,
                new RegistrarChamadaRequestDTO(sessaoId, null, null, List.of(item)));

        verify(participacaoRepository).save(existente);
        assertFalse(existente.isPresente());
        assertTrue(existente.isFaltaJustificada());
        assertNull(existente.getPapel());
        verify(userRepository, never()).findById(any());
    }

    @Test
    void naoDeveRegistrarQuandoSessaoNaoExiste() {
        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () ->
                chamadaService.realizarChamada(sessaoId, tutorId, chamadaComItens()));

        verifyNoInteractions(inscricaoRepository, participacaoRepository);
    }

    @Test
    void naoDeveRegistrarQuandoTutorNaoEResponsavel() {
        preparaSessao();
        UUID outroTutor = UUID.randomUUID();

        assertThrows(AutorizacaoInvalidaException.class, () ->
                chamadaService.realizarChamada(sessaoId, outroTutor, chamadaComItens()));

        verifyNoInteractions(inscricaoRepository, participacaoRepository);
    }

    @Test
    void naoDeveRegistrarChamadaEmTurmaDesativada() {
        turma.setAtiva(false);
        preparaSessao();

        RegraDeNegocioException exception = assertThrows(RegraDeNegocioException.class, () ->
                chamadaService.realizarChamada(sessaoId, tutorId, chamadaComItens()));

        assertEquals("A turma está desativada.", exception.getMessage());
        verifyNoInteractions(inscricaoRepository, participacaoRepository);
    }

    @Test
    void naoDevePermitirPapelDuplicadoNaMesmaSessao() {
        UUID papelId = UUID.randomUUID();
        ItemChamadaRequestDTO primeiro = new ItemChamadaRequestDTO(alunoId, true, false, papelId, null);
        ItemChamadaRequestDTO segundo = new ItemChamadaRequestDTO(UUID.randomUUID(), true, false, papelId, null);
        preparaSessao();

        RegraDeNegocioException exception = assertThrows(RegraDeNegocioException.class, () ->
                chamadaService.realizarChamada(sessaoId, tutorId,
                        chamadaComItens(primeiro, segundo)));

        assertEquals("Não é permitido atribuir o mesmo papel para múltiplos alunos na sessão",
                exception.getMessage());
        verifyNoInteractions(inscricaoRepository, participacaoRepository);
    }

    @Test
    void naoDeveRegistrarAlunoNaoMatriculado() {
        preparaSessao();
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId))
                .thenReturn(false);

        assertThrows(RegraDeNegocioException.class, () ->
                chamadaService.realizarChamada(sessaoId, tutorId, chamadaComItens()));

        verify(participacaoRepository, never()).save(any());
        verify(sessaoRepository, never()).save(any());
    }

    @Test
    void naoDeveAtribuirPapelParaAlunoAusente() {
        UUID papelId = UUID.randomUUID();
        preparaSessao();
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId))
                .thenReturn(true);

        assertThrows(RegraDeNegocioException.class, () ->
                chamadaService.realizarChamada(sessaoId, tutorId,
                        chamadaComItens(new ItemChamadaRequestDTO(alunoId, false, true, papelId, null))));

        verifyNoInteractions(papelRepository, participacaoRepository);
    }

    @Test
    void deveObterChamadaOrdenandoAlunosPorNome() {
        Usuario bruno = usuario(UUID.randomUUID(), "Bruno", Role.ALUNO);
        Usuario ana = usuario(UUID.randomUUID(), "Ana", Role.ALUNO);
        Papel papel = papel(UUID.randomUUID(), "Relator");
        Inscricao inscricaoBruno = inscricao(bruno);
        Inscricao inscricaoAna = inscricao(ana);
        ParticipacaoSessao participacao = new ParticipacaoSessao();
        participacao.setAluno(bruno);
        participacao.setPresente(true);
        participacao.setFaltaJustificada(false);
        participacao.setPapel(papel);
        participacao.setObservacaoIndividual("Boa participação");

        preparaSessao();
        sessao.setHorarioChamadaRealizada(LocalDateTime.of(2026, 10, 20, 13, 45));
        when(inscricaoRepository.findByTurma_Id(turmaId))
                .thenReturn(List.of(inscricaoBruno, inscricaoAna));
        when(participacaoRepository.findBySessao_Id(sessaoId))
                .thenReturn(List.of(participacao));
        when(fotoService.gerarUrlAssinada("foto-Bruno", 3600))
                .thenReturn("https://assinada/bruno");
        when(fotoService.gerarUrlAssinada("foto-Ana", 3600))
                .thenReturn("https://assinada/ana");

        ChamadaResponseDTO response = chamadaService.obterChamada(sessaoId, tutorId);

        assertEquals(List.of("Ana", "Bruno"),
                response.participacoes().stream().map(item -> item.nome()).toList());
        var itemBruno = response.participacoes().get(1);
        assertTrue(itemBruno.presente());
        assertFalse(itemBruno.faltaJustificada());
        assertEquals("https://assinada/bruno", itemBruno.fotoPerfilUrl());
        assertEquals(papel.getId(), itemBruno.papelId());
        assertEquals("Relator", itemBruno.papelNome());
        assertEquals("Boa participação", itemBruno.observacaoIndividual());
        assertEquals(sessaoId, response.sessaoId());
        assertEquals(turmaId, response.turmaId());
        assertEquals(
                sessao.getHorarioChamadaRealizada().atOffset(ZoneOffset.UTC),
                response.horarioChamadaRealizada());
    }

    @Test
    void naoDeveObterChamadaQuandoTutorNaoEResponsavel() {
        preparaSessao();

        assertThrows(AutorizacaoInvalidaException.class, () ->
                chamadaService.obterChamada(sessaoId, UUID.randomUUID()));

        verifyNoInteractions(inscricaoRepository, participacaoRepository);
    }

    @Test
    void naoDevePermitirMarcarComoAusenteAlunoComNota() {
        ParticipacaoSessao existente = new ParticipacaoSessao();
        existente.setSessao(sessao);
        existente.setAluno(usuario(alunoId, "Aluno", Role.ALUNO));
        existente.setNotaTutorSessao(BigDecimal.valueOf(8.5)); // Aluno já possui nota atribuída

        preparaSessao();
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId))
                .thenReturn(true);
        when(participacaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId))
                .thenReturn(Optional.of(existente));

        ItemChamadaRequestDTO item = new ItemChamadaRequestDTO(alunoId, false, true, null, null);

        RegraDeNegocioException exception = assertThrows(RegraDeNegocioException.class, () ->
                chamadaService.realizarChamada(sessaoId, tutorId,
                        new RegistrarChamadaRequestDTO(sessaoId, null, null, List.of(item))));

        assertEquals("Não é permitido marcar como ausente um aluno que já possui nota de avaliação",
                exception.getMessage());
        verify(participacaoRepository, never()).save(any());
    }

    private void preparaSessao() {
        when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.of(sessao));
    }

    @Test
    void chamadaPreservaParticipanteQueSaiuMasNaoOAdicionaEmSessaoNova() {
        Usuario aluno = usuario(alunoId, "Aluno", Role.ALUNO);
        Inscricao saiu = inscricao(aluno);
        saiu.setAtiva(false);
        ParticipacaoSessao anterior = new ParticipacaoSessao();
        anterior.setId(UUID.randomUUID());
        anterior.setAluno(aluno);
        anterior.setPresente(true);
        preparaSessao();
        when(inscricaoRepository.findByTurma_Id(turmaId)).thenReturn(List.of(saiu));
        when(participacaoRepository.findBySessao_Id(sessaoId)).thenReturn(List.of(anterior), List.of());

        var historica = chamadaService.obterChamada(sessaoId, tutorId);
        assertEquals(1, historica.participacoes().size());
        assertTrue(historica.participacoes().getFirst().presente());
        assertFalse(historica.participacoes().getFirst().inscricaoAtiva());
        assertEquals(anterior.getId(), historica.participacoes().getFirst().participacaoId());
        assertTrue(chamadaService.obterChamada(sessaoId, tutorId).participacoes().isEmpty());
    }

    @Test
    void sessaoConcluidaNaoGeraAusenciaParaAtivoSemParticipacao() {
        preparaSessao();
        sessao.setStatus(StatusSessao.CONCLUIDA);
        when(inscricaoRepository.findByTurma_Id(turmaId))
                .thenReturn(List.of(inscricao(usuario(alunoId, "Aluno", Role.ALUNO))));

        assertTrue(chamadaService.obterChamada(sessaoId, tutorId).participacoes().isEmpty());
    }

    private RegistrarChamadaRequestDTO chamadaComItens(ItemChamadaRequestDTO... itens) {
        List<ItemChamadaRequestDTO> participacoes = itens.length == 0
                ? List.of(new ItemChamadaRequestDTO(alunoId, true, false, null, null))
                : List.of(itens);
        return new RegistrarChamadaRequestDTO(sessaoId, null, null, participacoes);
    }

    private Usuario usuario(UUID id, String nome, Role role) {
        Usuario usuario = new Usuario();
        usuario.setId(id);
        usuario.setNome(nome);
        usuario.setMatricula("MAT-" + nome);
        usuario.setFotoPerfilUrl("foto-" + nome);
        usuario.setTipo(role);
        return usuario;
    }

    private Papel papel(UUID id, String nome) {
        Papel papel = new Papel();
        papel.setId(id);
        papel.setNome(nome);
        papel.setNotaFixa(BigDecimal.ONE);
        return papel;
    }

    private Inscricao inscricao(Usuario aluno) {
        Inscricao inscricao = new Inscricao();
        inscricao.setAluno(aluno);
        inscricao.setTurma(turma);
        inscricao.setAtiva(true);
        return inscricao;
    }
}
