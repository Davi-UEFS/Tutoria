package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.NotificacaoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.StreamSupport;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificacaoServiceTest {

    @Mock
    private InscricaoRepository inscricaoRepository;
    @Mock
    private NotificacaoRepository notificacaoRepository;

    @InjectMocks
    private NotificacaoService notificacaoService;

    private Sessao sessao;
    private Turma turma;

    @BeforeEach
    void setUp() {
        turma = new Turma();
        turma.setId(UUID.randomUUID());

        Problema problema = new Problema();
        problema.setId(UUID.randomUUID());
        problema.setTitulo("Problema de teste");
        problema.setTurma(turma);

        sessao = new Sessao();
        sessao.setId(UUID.randomUUID());
        sessao.setProblema(problema);
    }

    @Test
    void deveCriarNotificacaoParaCadaInscricaoAtiva() {
        Usuario aluno = new Usuario();
        aluno.setId(UUID.randomUUID());
        Inscricao inscricao = new Inscricao();
        inscricao.setAluno(aluno);
        when(inscricaoRepository.findByTurma_IdAndAtivaTrue(turma.getId()))
                .thenReturn(List.of(inscricao));

        doAnswer(invocation -> {
            Iterable<Notificacao> notificacoes = invocation.getArgument(0);
            List<Notificacao> salvas = StreamSupport.stream(notificacoes.spliterator(), false).toList();
            assertThat(salvas).hasSize(1);
            assertThat(salvas.getFirst().getDestinatario()).isSameAs(aluno);
            assertThat(salvas.getFirst().getSessao()).isSameAs(sessao);
            assertThat(salvas.getFirst().getTipo()).isEqualTo(TipoNotificacao.AVALIACAO_ABERTA);
            assertThat(salvas.getFirst().getTitulo()).isEqualTo("Avaliação aberta");
            return notificacoes;
        }).when(notificacaoRepository).saveAll(anyList());

        notificacaoService.registrarEvento(sessao, TipoNotificacao.AVALIACAO_ABERTA);

        verify(notificacaoRepository).saveAll(anyList());
    }

    @Test
    void naoDeveSalvarNotificacoesQuandoTurmaNaoTemAlunosAtivos() {
        when(inscricaoRepository.findByTurma_IdAndAtivaTrue(turma.getId())).thenReturn(List.of());

        notificacaoService.registrarEvento(sessao, TipoNotificacao.SESSAO_DISPONIVEL);

        verify(notificacaoRepository, never()).saveAll(anyList());
    }

    @Test
    void deveMarcarNotificacaoDoAlunoComoVisualizada() {
        UUID alunoId = UUID.randomUUID();
        UUID notificacaoId = UUID.randomUUID();
        Usuario aluno = new Usuario();
        aluno.setId(alunoId);
        Notificacao notificacao = new Notificacao();
        notificacao.setDestinatario(aluno);
        when(notificacaoRepository.findByIdAndDestinatario_Id(notificacaoId, alunoId))
                .thenReturn(Optional.of(notificacao));

        notificacaoService.marcarComoVisualizada(notificacaoId, alunoId);

        assertThat(notificacao.getVisualizadaEm()).isNotNull();
        verify(notificacaoRepository).save(notificacao);
    }

    @Test
    void naoDeveMarcarNotificacaoDeOutroAlunoComoVisualizada() {
        UUID alunoId = UUID.randomUUID();
        UUID notificacaoId = UUID.randomUUID();
        when(notificacaoRepository.findByIdAndDestinatario_Id(notificacaoId, alunoId))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> notificacaoService.marcarComoVisualizada(notificacaoId, alunoId))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Notificação não encontrada");

        verify(notificacaoRepository, never()).save(any());
    }

    @Test
    void deveMarcarTodasAsNotificacoesNaoVisualizadasDoAluno() {
        UUID alunoId = UUID.randomUUID();

        notificacaoService.marcarTodasComoVisualizadas(alunoId);

        verify(notificacaoRepository).marcarNaoVisualizadasComoVisualizadas(
                eq(alunoId),
                any(LocalDateTime.class)
        );
    }

    @Test
    void deveContarNotificacoesNaoVisualizadasDoAluno() {
        UUID alunoId = UUID.randomUUID();
        when(notificacaoRepository.countByDestinatario_IdAndVisualizadaEmIsNull(alunoId))
                .thenReturn(3L);

        assertThat(notificacaoService.contarNaoVisualizadas(alunoId)).isEqualTo(3L);
    }

    @Test
    void deveRetornarHorarioDaNotificacaoComFusoDoServidor() {
        UUID alunoId = UUID.randomUUID();
        LocalDateTime criadaEm = LocalDateTime.of(2026, 12, 1, 18, 30);
        Notificacao notificacao = new Notificacao();
        notificacao.setSessao(sessao);
        notificacao.setTipo(TipoNotificacao.SESSAO_DISPONIVEL);
        notificacao.setTitulo("Nova sessão");
        notificacao.setDescricao("Sessão disponível");
        notificacao.setCriadaEm(criadaEm);
        when(notificacaoRepository.findTop50ByDestinatario_IdOrderByCriadaEmDesc(alunoId))
                .thenReturn(List.of(notificacao));

        var resposta = notificacaoService.listarDoAluno(alunoId).getFirst();

        assertThat(resposta.criadaEm().getOffset())
                .isEqualTo(criadaEm.atZone(ZoneId.systemDefault()).getOffset());
        assertThat(resposta.criadaEm().toInstant())
                .isEqualTo(criadaEm
                        .atZone(ZoneId.systemDefault())
                        .toInstant());
    }
}
