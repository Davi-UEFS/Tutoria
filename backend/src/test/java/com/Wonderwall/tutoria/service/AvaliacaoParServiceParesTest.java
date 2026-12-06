package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.avaliacaopar.AvaliacaoParesLoteRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.NotaColegaRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AvaliacaoParResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Testes de {@link AvaliacaoParService#submeterAvaliacoesPares}.
 * Ajuste a ordem dos argumentos de {@link NotaColegaRequestDTO} se o seu record
 * for diferente.
 */
@ExtendWith(MockitoExtension.class)
class AvaliacaoParServiceParesTest {

    @Mock
    private AvaliacaoParRepository avaliacaoParRepository;
    @Mock
    private ParticipacaoSessaoRepository participacaoSessaoRepository;
    @Mock
    private SessaoRepository sessaoRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private InscricaoRepository inscricaoRepository;
    @Mock
    private CalculoNotaService calculoNotaService;

    @Mock
    private FotoService fotoService;

    @InjectMocks
    private AvaliacaoParService avaliacaoParService;

    private Usuario tutor;
    private Usuario aluno;
    private Usuario colega1;
    private Usuario colega2;
    private Sessao sessao;

    @BeforeEach
    void setUp() {
        tutor = criarUsuario(Role.TUTOR);
        aluno = criarUsuario(Role.ALUNO);
        colega1 = criarUsuario(Role.ALUNO);
        colega2 = criarUsuario(Role.ALUNO);
        sessao = criarSessao(StatusSessao.EM_ANDAMENTO);
        org.mockito.Mockito.lenient().when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                aluno.getId(), sessao.getProblema().getTurma().getId())).thenReturn(true);
    }

    // ------------------------------------------------------------------ sucesso

    @Test
    @DisplayName("Deve criar avaliações de pares e recalcular a média dos avaliados")
    void avaliadorAtivoPodeAvaliarColegasPresentesMesmoQueTenhamSaido() {
        ParticipacaoSessao p1 = criarParticipacao(colega1, true);
        ParticipacaoSessao p2 = criarParticipacao(colega2, true);
        AvaliacaoParesLoteRequestDTO dto = lote(
                item(colega1, "8.00", "Ótimo"),
                item(colega2, "6.00", null));

        prepararSessao();
        prepararPresentes(aluno, colega1, colega2);
        prepararAvaliador();
        when(avaliacaoParRepository.findBySessao_IdAndAvaliador_Id(sessao.getId(), aluno.getId()))
                .thenReturn(List.of());
        when(userRepository.getReferenceById(colega1.getId())).thenReturn(colega1);
        when(userRepository.getReferenceById(colega2.getId())).thenReturn(colega2);
        when(avaliacaoParRepository.saveAll(anyList())).thenAnswer(i -> i.getArgument(0));
        prepararParticipacao(colega1, p1);
        prepararParticipacao(colega2, p2);

        List<AvaliacaoParResponseDTO> resultado = avaliacaoParService.submeterAvaliacoesPares(sessao.getId(),
                aluno.getId(), dto);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<AvaliacaoPar>> captor = ArgumentCaptor.forClass(List.class);
        verify(avaliacaoParRepository).saveAll(captor.capture());
        List<AvaliacaoPar> gravadas = captor.getValue();

        assertThat(gravadas).hasSize(2);
        assertThat(gravadas).allSatisfy(a -> {
            assertThat(a.getAvaliador()).isSameAs(aluno);
            assertThat(a.isAutoavaliacao()).isFalse();
            assertThat(a.getDataSubmissao()).isNotNull();
            assertThat(a.getDataAtualizacao()).isNull();
            assertThat(a.getStatus()).isEqualTo(StatusAvaliacao.SUBMETIDA);
        });
        assertThat(gravadas.get(0).getJustificativaAluno()).isEqualTo("Ótimo");

        assertThat(resultado).hasSize(2);
        verify(calculoNotaService).recalcularNotaSessao(p1);
        verify(calculoNotaService).recalcularNotaSessao(p2);
    }

    @Test
    @DisplayName("Deve atualizar avaliação existente em vez de duplicar")
    void deveAtualizar_quandoJaAvaliouOColega() {
        AvaliacaoPar existente = criarAvaliacao(aluno, colega1, "7.00", "Antes");
        ParticipacaoSessao p1 = criarParticipacao(colega1, true);
        AvaliacaoParesLoteRequestDTO dto = lote(item(colega1, "9.00", "Depois"));

        prepararSessao();
        prepararPresentes(aluno, colega1);
        prepararAvaliador();
        when(avaliacaoParRepository.findBySessao_IdAndAvaliador_Id(sessao.getId(), aluno.getId()))
                .thenReturn(List.of(existente));
        when(userRepository.getReferenceById(colega1.getId())).thenReturn(colega1);
        when(avaliacaoParRepository.saveAll(anyList())).thenAnswer(i -> i.getArgument(0));
        prepararParticipacao(colega1, p1);

        avaliacaoParService.submeterAvaliacoesPares(sessao.getId(), aluno.getId(), dto);

        assertThat(existente.getNota()).isEqualByComparingTo("9.00");
        assertThat(existente.getJustificativaAluno()).isEqualTo("Depois");
        assertThat(existente.getDataAtualizacao()).isNotNull();
        assertThat(existente.getDataSubmissao()).isEqualTo(LocalDateTime.of(2026, 10, 1, 14, 0));
        verify(calculoNotaService).recalcularNotaSessao(p1);
    }

    @Test
    @DisplayName("Não deve alterar dataAtualizacao quando nota e justificativa são as mesmas")
    void deveManterDataAtualizacao_quandoNadaMudou() {
        AvaliacaoPar existente = criarAvaliacao(aluno, colega1, "8.00", "Igual");
        ParticipacaoSessao p1 = criarParticipacao(colega1, true);
        AvaliacaoParesLoteRequestDTO dto = lote(item(colega1, "8.0", "Igual")); // escala diferente

        prepararSessao();
        prepararPresentes(aluno, colega1);
        prepararAvaliador();
        when(avaliacaoParRepository.findBySessao_IdAndAvaliador_Id(sessao.getId(), aluno.getId()))
                .thenReturn(List.of(existente));
        when(userRepository.getReferenceById(colega1.getId())).thenReturn(colega1);
        when(avaliacaoParRepository.saveAll(anyList())).thenAnswer(i -> i.getArgument(0));
        prepararParticipacao(colega1, p1);

        avaliacaoParService.submeterAvaliacoesPares(sessao.getId(), aluno.getId(), dto);

        assertThat(existente.getDataAtualizacao()).isNull();
    }

    // ------------------------------------------------------------------ erros

    @Test
    @DisplayName("Deve lançar 404 quando a sessão não existe")
    void deveLancarExcecao_quandoSessaoInexistente() {
        UUID inexistente = UUID.randomUUID();
        when(sessaoRepository.findById(inexistente)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(
                inexistente, aluno.getId(), lote(item(colega1, "8.00", null))))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Sessão não encontrada");

        verify(avaliacaoParRepository, never()).saveAll(any());
    }

    @Test
    @DisplayName("Deve lançar exceção quando a sessão não está em andamento")
    void deveLancarExcecao_quandoSessaoNaoEstaEmAndamento() {
        sessao.setStatus(StatusSessao.CONCLUIDA);
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(
                sessao.getId(), aluno.getId(), lote(item(colega1, "8.00", null))))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("A sessão não está em andamento");

        verify(avaliacaoParRepository, never()).saveAll(any());
    }

    @Test
    @DisplayName("Deve lançar exceção quando a avaliação por pares está desabilitada")
    void deveLancarExcecao_quandoParesDesabilitado() {
        sessao.setHabilitaAvaliacaoPares(false);
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(
                sessao.getId(), aluno.getId(), lote(item(colega1, "8.00", null))))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Avaliação por pares desabilitada nesta sessão");
    }

    @Test
    @DisplayName("Não deve aceitar avaliação por pares antes da liberação do tutor")
    void deveBloquearAvaliacaoParesEnquantoNaoLiberada() {
        sessao.setAvaliacaoParesAberta(false);
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(
                sessao.getId(), aluno.getId(), lote(item(colega1, "8.00", null))))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("O tutor ainda não liberou a avaliação por pares nesta sessão");

        verify(avaliacaoParRepository, never()).saveAll(any());
    }

    @Test
    @DisplayName("Deve lançar exceção quando o avaliador não esteve presente")
    void deveLancarExcecao_quandoAvaliadorAusente() {
        prepararSessao();
        prepararPresentes(colega1); // aluno fora

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(
                sessao.getId(), aluno.getId(), lote(item(colega1, "8.00", null))))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Aluno não esteve presente nesta sessão");

        verify(avaliacaoParRepository, never()).saveAll(any());
    }

    @Test
    @DisplayName("Deve lançar exceção quando o colega avaliado não esteve presente")
    void deveLancarExcecao_quandoColegaAusente() {
        prepararSessao();
        prepararPresentes(aluno); // colega1 fora

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(
                sessao.getId(), aluno.getId(), lote(item(colega1, "8.00", null))))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("O colega avaliado não esteve presente nesta sessão");

        verify(avaliacaoParRepository, never()).saveAll(any());
    }

    @Test
    @DisplayName("Deve lançar exceção quando o lote contém o próprio avaliador")
    void deveLancarExcecao_quandoLoteTemOProprioAvaliador() {
        prepararSessao();
        prepararPresentes(aluno, colega1);

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(
                sessao.getId(), aluno.getId(), lote(item(aluno, "8.00", null))))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Para avaliar a si mesmo, use a autoavaliação");

        verify(avaliacaoParRepository, never()).saveAll(any());
    }

    @Test
    @DisplayName("Deve lançar exceção quando o lote repete o mesmo colega")
    void deveLancarExcecao_quandoColegaRepetidoNoLote() {
        prepararSessao();
        prepararPresentes(aluno, colega1);

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(
                sessao.getId(), aluno.getId(),
                lote(item(colega1, "8.00", null), item(colega1, "9.00", null))))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Colega repetido no envio");

        verify(avaliacaoParRepository, never()).saveAll(any());
    }

    // ------------------------------------------------------------------ helpers

    @Test
    void avaliadorQueSaiuNaoPodeEnviarParesMesmoTendoEstadoPresente() {
        prepararSessao();
        prepararPresentes(aluno, colega1);
        prepararAvaliador();
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                aluno.getId(), sessao.getProblema().getTurma().getId())).thenReturn(false);

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(sessao.getId(), aluno.getId(),
                lote(item(colega1, "8.00", null))))
                .isInstanceOf(com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException.class);
        verify(avaliacaoParRepository, never()).saveAll(anyList());
        verify(calculoNotaService, never()).recalcularNotaSessao(any());
    }

    private void prepararSessao() {
        when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
    }

    private void prepararPresentes(Usuario... presentes) {
        Set<UUID> ids = new java.util.HashSet<>();
        for (Usuario u : presentes) {
            ids.add(u.getId());
        }
        when(participacaoSessaoRepository.findAlunoIdsPresentes(sessao.getId())).thenReturn(ids);
    }

    private void prepararAvaliador() {
        when(userRepository.findById(aluno.getId())).thenReturn(Optional.of(aluno));
    }

    private void prepararParticipacao(Usuario usuario, ParticipacaoSessao participacao) {
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), usuario.getId()))
                .thenReturn(Optional.of(participacao));
    }

    private NotaColegaRequestDTO item(Usuario avaliado, String nota, String justificativa) {
        return new NotaColegaRequestDTO(avaliado.getId(), new BigDecimal(nota), justificativa);
    }

    private AvaliacaoParesLoteRequestDTO lote(NotaColegaRequestDTO... itens) {
        return new AvaliacaoParesLoteRequestDTO(List.of(itens));
    }

    private Usuario criarUsuario(Role tipo) {
        Usuario usuario = new Usuario();
        usuario.setId(UUID.randomUUID());
        usuario.setTipo(tipo);
        return usuario;
    }

    private Sessao criarSessao(StatusSessao status) {
        Turma turma = new Turma();
        turma.setId(UUID.randomUUID());
        turma.setProfessor(tutor);

        Problema problema = new Problema();
        problema.setId(UUID.randomUUID());
        problema.setTurma(turma);

        Sessao s = new Sessao();
        s.setId(UUID.randomUUID());
        s.setProblema(problema);
        s.setStatus(status);
        s.setHabilitaAutoavaliacao(true);
        s.setHabilitaAvaliacaoPares(true);
        s.setAutoavaliacaoAberta(true);
        s.setAvaliacaoParesAberta(true);
        return s;
    }

    private ParticipacaoSessao criarParticipacao(Usuario participante, boolean presente) {
        ParticipacaoSessao p = new ParticipacaoSessao();
        p.setId(UUID.randomUUID());
        p.setSessao(sessao);
        p.setAluno(participante);
        p.setPresente(presente);
        return p;
    }

    private AvaliacaoPar criarAvaliacao(Usuario avaliador, Usuario avaliado, String nota, String justificativa) {
        AvaliacaoPar a = new AvaliacaoPar();
        a.setSessao(sessao);
        a.setAvaliador(avaliador);
        a.setAvaliado(avaliado);
        a.setNota(new BigDecimal(nota));
        a.setJustificativaAluno(justificativa);
        a.setDataSubmissao(LocalDateTime.of(2026, 10, 1, 14, 0));
        return a;
    }
}
