package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.notas.HistoricoDesempenhoTurmaResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.NotasResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.ResumoNotasResponseDTO;
import com.Wonderwall.tutoria.entity.Inscricao;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.ProblemaRepository;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import com.Wonderwall.tutoria.repository.NotaFinalProblemaRepository;
import com.Wonderwall.tutoria.repository.AvaliacaoParRepository;
import com.Wonderwall.tutoria.repository.NotaCriterioSessaoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HistoricoDesempenhoServiceTest {

    @Mock
    private TurmaRepository turmaRepository;
    @Mock
    private InscricaoRepository inscricaoRepository;
    @Mock
    private ProblemaRepository problemaRepository;
    @Mock
    private NotaService notaService;
    @Spy
    private CalculoNotaService calculoNotaService = new CalculoNotaService(
            mock(ParticipacaoSessaoRepository.class), mock(NotaFinalProblemaRepository.class),
            mock(AvaliacaoParRepository.class), mock(NotaCriterioSessaoRepository.class));

    @InjectMocks
    private HistoricoDesempenhoService service;

    private UUID turmaId;
    private UUID tutorId;
    private UUID alunoUmId;
    private UUID alunoDoisId;
    private Problema problema;

    @BeforeEach
    void setUp() {
        turmaId = UUID.randomUUID();
        tutorId = UUID.randomUUID();
        alunoUmId = UUID.randomUUID();
        alunoDoisId = UUID.randomUUID();

        Usuario tutor = usuario(tutorId, "Tutor", null);
        Turma turma = new Turma();
        turma.setId(turmaId);
        turma.setProfessor(tutor);

        problema = new Problema();
        problema.setId(UUID.randomUUID());
        problema.setTitulo("Problema 1");
        problema.setTurma(turma);

        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
    }

    @Test
    void deveConsolidarNotasDaTurmaPorAlunoEProblema() {
        when(inscricaoRepository.findByTurma_IdAndAtivaTrue(turmaId)).thenReturn(List.of(
                inscricao(usuario(alunoUmId, "Ana", "2024001"), problema.getTurma()),
                inscricao(usuario(alunoDoisId, "Bruno", "2024002"), problema.getTurma())
        ));
        when(problemaRepository.findByTurmaId(turmaId)).thenReturn(List.of(problema));
        when(notaService.buscarNotasDaTurmaPorAluno(turmaId, alunoUmId, tutorId))
                .thenReturn(notasComMedia("8.00"));
        when(notaService.buscarNotasDaTurmaPorAluno(turmaId, alunoDoisId, tutorId))
                .thenReturn(notasComMedia("6.00"));
        when(notaService.buscarNotasDoProblemaPorAluno(problema.getId(), alunoUmId, tutorId))
                .thenReturn(notasComMedia("9.00"));
        when(notaService.buscarNotasDoProblemaPorAluno(problema.getId(), alunoDoisId, tutorId))
                .thenReturn(notasComMedia("7.00"));

        HistoricoDesempenhoTurmaResponseDTO resposta = service.buscarHistoricoDaTurma(turmaId, tutorId);

        assertEquals(turmaId, resposta.turmaId());
        assertEquals(new BigDecimal("7.00"), resposta.mediaFinalTurma());
        assertEquals(2, resposta.alunos().size());
        assertEquals("Ana", resposta.alunos().getFirst().nome());
        assertEquals(new BigDecimal("8.00"), resposta.alunos().getFirst().notasDaTurma().resumo().mediaFinal());
        assertEquals("Problema 1", resposta.alunos().getFirst().problemas().getFirst().tituloProblema());
        assertEquals(new BigDecimal("9.00"), resposta.alunos().getFirst().problemas().getFirst().notas().resumo().mediaFinal());
        verify(notaService).buscarNotasDoProblemaPorAluno(problema.getId(), alunoDoisId, tutorId);
    }

    @Test
    void deveRecusarTutorQueNaoPertenceATurma() {
        assertThrows(AutorizacaoInvalidaException.class,
                () -> service.buscarHistoricoDaTurma(turmaId, UUID.randomUUID()));
    }

    @Test
    void mediaDaTurma_ignoraAlunoSemMediaEIncluiZero() {
        prepararMediasIndividuais("0.00", null);
        assertEquals(new BigDecimal("0.00"), service.buscarHistoricoDaTurma(turmaId, tutorId).mediaFinalTurma());
    }

    @Test
    void mediaDaTurma_todosSemNotaRetornaNull() {
        prepararMediasIndividuais(null, null);
        assertNull(service.buscarHistoricoDaTurma(turmaId, tutorId).mediaFinalTurma());
    }

    @Test
    void mediaDaTurma_semAlunosRetornaNull() {
        when(inscricaoRepository.findByTurma_IdAndAtivaTrue(turmaId)).thenReturn(List.of());
        when(problemaRepository.findByTurmaId(turmaId)).thenReturn(List.of());
        assertNull(service.buscarHistoricoDaTurma(turmaId, tutorId).mediaFinalTurma());
    }

    private void prepararMediasIndividuais(String primeira, String segunda) {
        when(inscricaoRepository.findByTurma_IdAndAtivaTrue(turmaId)).thenReturn(List.of(
                inscricao(usuario(alunoUmId, "Ana", "1"), problema.getTurma()),
                inscricao(usuario(alunoDoisId, "Bruno", "2"), problema.getTurma())));
        when(problemaRepository.findByTurmaId(turmaId)).thenReturn(List.of());
        when(notaService.buscarNotasDaTurmaPorAluno(turmaId, alunoUmId, tutorId)).thenReturn(notasComMedia(primeira));
        when(notaService.buscarNotasDaTurmaPorAluno(turmaId, alunoDoisId, tutorId)).thenReturn(notasComMedia(segunda));
    }

    private NotasResponseDTO notasComMedia(String mediaFinal) {
        return new NotasResponseDTO(
                new ResumoNotasResponseDTO(1, mediaFinal == null ? 0 : 1,
                        mediaFinal == null ? null : new BigDecimal(mediaFinal), null, null, null),
                List.of()
        );
    }

    private Usuario usuario(UUID id, String nome, String matricula) {
        Usuario usuario = new Usuario();
        usuario.setId(id);
        usuario.setNome(nome);
        usuario.setMatricula(matricula);
        usuario.setTipo(Role.ALUNO);
        return usuario;
    }

    private Inscricao inscricao(Usuario aluno, Turma turma) {
        Inscricao inscricao = new Inscricao();
        inscricao.setAluno(aluno);
        inscricao.setTurma(turma);
        inscricao.setAtiva(true);
        return inscricao;
    }
}
