package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.avaliacaopar.AutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.AvaliacaoParesLoteRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.LiberacaoAvaliacoesRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.RetificacaoAutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AutoavaliacoesSessaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AvaliacaoParResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.ProgressoAvaliacaoSessaoResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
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
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AvaliacaoParServiceTest {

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

    // =====================================================================
    // submeterAutoavaliacao
    // =====================================================================

    @Test
    void deveBloquearEnviosDeAvaliacoesQuandoTurmaEstaEncerrada() {
        sessao.getProblema().getTurma().setAtiva(false);
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(
                sessao.getId(), aluno.getId(), new AutoavaliacaoRequestDTO(BigDecimal.ONE, null)))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("A turma está desativada.");
        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(
                sessao.getId(), aluno.getId(), new AvaliacaoParesLoteRequestDTO(List.of())))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("A turma está desativada.");
        verifyNoInteractions(avaliacaoParRepository, participacaoSessaoRepository, calculoNotaService);
    }

    @Test
    void deveConsultarAvaliacoesSemPermitirEdicaoQuandoTurmaEstaEncerrada() {
        sessao.getProblema().getTurma().setAtiva(false);
        prepararSessao();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.of(criarParticipacao(aluno, true)));

        var resultado = avaliacaoParService.consultarMinhasAvaliacoes(sessao.getId(), aluno.getId());

        assertThat(resultado.autoavaliacaoEditavel()).isFalse();
        assertThat(resultado.paresEditavel()).isFalse();
        assertThat(resultado.autoavaliacaoLiberada()).isFalse();
        assertThat(resultado.avaliacaoParesLiberada()).isFalse();
        verify(avaliacaoParRepository, never()).findColegasPendentes(any(), any());
    }

    @Test
    @DisplayName("Deve registrar autoavaliação com sucesso quando ainda não existe")
    void deveCriarAutoavaliacao_quandoAindaNaoExiste() {
        ParticipacaoSessao participacao = criarParticipacao(aluno, true);
        AutoavaliacaoRequestDTO dto = new AutoavaliacaoRequestDTO(new BigDecimal("8.50"), "Participei bem");

        prepararSessao();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.of(participacao));
        when(userRepository.findById(aluno.getId())).thenReturn(Optional.of(aluno));
        when(avaliacaoParRepository.findBySessao_IdAndAvaliador_IdAndAvaliado_Id(
                sessao.getId(), aluno.getId(), aluno.getId())).thenReturn(Optional.empty());
        when(avaliacaoParRepository.save(any(AvaliacaoPar.class))).thenAnswer(i -> i.getArgument(0));

        AvaliacaoParResponseDTO resultado = avaliacaoParService.submeterAutoavaliacao(
                sessao.getId(), aluno.getId(), dto);

        ArgumentCaptor<AvaliacaoPar> captor = ArgumentCaptor.forClass(AvaliacaoPar.class);
        verify(avaliacaoParRepository).save(captor.capture());
        AvaliacaoPar gravada = captor.getValue();

        assertThat(gravada.getNota()).isEqualByComparingTo("8.50");
        assertThat(gravada.getJustificativaAluno()).isEqualTo("Participei bem");
        assertThat(gravada.getDataSubmissao()).isNotNull();
        assertThat(gravada.getDataAtualizacao()).isNull();
        assertThat(gravada.getStatus()).isEqualTo(StatusAvaliacao.SUBMETIDA);
        assertThat(gravada.isAutoavaliacao()).isTrue();

        verify(calculoNotaService).recalcularNotaSessao(participacao);

        assertThat(resultado.nota()).isEqualByComparingTo("8.50");
        assertThat(resultado.autoavaliacao()).isTrue();
    }

    @Test
    @DisplayName("Não deve aceitar autoavaliação antes da liberação do tutor")
    void deveBloquearAutoavaliacaoEnquantoNaoLiberada() {
        sessao.setAutoavaliacaoAberta(false);
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(
                sessao.getId(), aluno.getId(), new AutoavaliacaoRequestDTO(BigDecimal.ONE, null)))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("O tutor ainda não liberou a autoavaliação nesta sessão");
    }

    @Test
    @DisplayName("Deve atualizar autoavaliação existente alterando nota e preenchendo dataAtualizacao")
    void deveAtualizarAutoavaliacao_quandoJaExiste() {
        ParticipacaoSessao participacao = criarParticipacao(aluno, true);
        AvaliacaoPar existente = criarAvaliacao(aluno, aluno, "7.00", "Nota inicial");
        AutoavaliacaoRequestDTO dto = new AutoavaliacaoRequestDTO(new BigDecimal("9.00"), "Melhorei");

        prepararAutoavaliacaoValida(participacao, existente);

        AvaliacaoParResponseDTO resultado = avaliacaoParService.submeterAutoavaliacao(
                sessao.getId(), aluno.getId(), dto);

        assertThat(existente.getNota()).isEqualByComparingTo("9.00");
        assertThat(existente.getJustificativaAluno()).isEqualTo("Melhorei");
        assertThat(existente.getDataAtualizacao()).isNotNull();
        assertThat(existente.getDataSubmissao()).isEqualTo(LocalDateTime.of(2026, 10, 1, 14, 0));
        verify(calculoNotaService).recalcularNotaSessao(participacao);
        assertThat(resultado.nota()).isEqualByComparingTo("9.00");
    }

    @Test
    @DisplayName("Deve manter dataAtualizacao inalterada se nota e justificativa não mudaram")
    void deveIgnorarAtualizacao_quandoDadosNaoMudaram() {
        ParticipacaoSessao participacao = criarParticipacao(aluno, true);
        AvaliacaoPar existente = criarAvaliacao(aluno, aluno, "8.00", "Mesma justificativa");
        AutoavaliacaoRequestDTO dto = new AutoavaliacaoRequestDTO(new BigDecimal("8.00"), "Mesma justificativa");

        prepararAutoavaliacaoValida(participacao, existente);

        avaliacaoParService.submeterAutoavaliacao(sessao.getId(), aluno.getId(), dto);

        assertThat(existente.getDataAtualizacao()).isNull();
    }

    @Test
    @DisplayName("Deve lançar exceção quando a sessão não existe")
    void deveLancarExcecao_quandoSessaoInexistente() {
        UUID idInexistente = UUID.randomUUID();
        when(sessaoRepository.findById(idInexistente)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(
                idInexistente, aluno.getId(), new AutoavaliacaoRequestDTO(BigDecimal.ONE, null)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Sessão não encontrada");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
    @DisplayName("Deve lançar exceção quando a sessão está arquivada")
    void deveLancarExcecao_quandoSessaoArquivada() {
        sessao.setStatus(StatusSessao.ARQUIVADA);
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(
                sessao.getId(), aluno.getId(), new AutoavaliacaoRequestDTO(BigDecimal.ONE, null)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Sessão não encontrada");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
    @DisplayName("Deve lançar exceção quando a sessão não está em andamento")
    void deveLancarExcecao_quandoSessaoNaoEstaEmAndamento() {
        sessao.setStatus(StatusSessao.CONCLUIDA);
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(
                sessao.getId(), aluno.getId(), new AutoavaliacaoRequestDTO(BigDecimal.ONE, null)))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("A sessão não está em andamento");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
    @DisplayName("Deve lançar exceção quando autoavaliação está desabilitada na sessão")
    void deveLancarExcecao_quandoAutoavaliacaoDesabilitada() {
        sessao.setHabilitaAutoavaliacao(false);
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(
                sessao.getId(), aluno.getId(), new AutoavaliacaoRequestDTO(BigDecimal.ONE, null)))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Autoavaliação desabilitada nesta sessão");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
    @DisplayName("Deve lançar exceção quando o aluno não pertence à sessão nem está matriculado")
    void deveLancarExcecao_quandoAlunoNaoPertenceASessao() {
        AutoavaliacaoRequestDTO dto = new AutoavaliacaoRequestDTO(BigDecimal.TEN, null);
        prepararSessao();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(sessao.getId(), aluno.getId(), dto))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("O aluno não participou da sessão");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
    @DisplayName("Deve lançar exceção quando o aluno presente é falso")
    void deveLancarExcecao_quandoAlunoAusenteSubmeteAutoavaliacao() {
        AutoavaliacaoRequestDTO dto = new AutoavaliacaoRequestDTO(BigDecimal.TEN, null);
        prepararSessao();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.of(criarParticipacao(aluno, false)));

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(sessao.getId(), aluno.getId(), dto))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Aluno não esteve presente nesta sessão");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
    @DisplayName("Deve lançar exceção quando o usuário não possui perfil de aluno")
    void deveLancarExcecao_quandoUsuarioDaParticipacaoNaoEAluno() {
        AutoavaliacaoRequestDTO dto = new AutoavaliacaoRequestDTO(BigDecimal.TEN, null);
        prepararSessao();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), tutor.getId()))
                .thenReturn(Optional.of(criarParticipacao(tutor, true)));
        when(userRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(sessao.getId(), tutor.getId(), dto))
                .isInstanceOf(AutorizacaoInvalidaException.class)
                .hasMessage("Usuário não é um aluno");

        verify(avaliacaoParRepository, never()).save(any());
    }

    // =====================================================================
    // consultarAutoavaliacao
    // =====================================================================

    @Test
    @DisplayName("Deve consultar a autoavaliação existente do aluno")
    void deveConsultarAutoavaliacao_quandoExiste() {
        prepararSessao();
        ParticipacaoSessao participacao = criarParticipacao(aluno, true);
        AvaliacaoPar existente = criarAvaliacao(aluno, aluno, "9.50", "Participei muito");

        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.of(participacao));
        when(avaliacaoParRepository.findBySessao_IdAndAvaliador_IdAndAvaliado_Id(
                sessao.getId(), aluno.getId(), aluno.getId())).thenReturn(Optional.of(existente));

        AvaliacaoParResponseDTO resultado = avaliacaoParService.consultarAutoavaliacao(sessao.getId(), aluno.getId());

        assertThat(resultado).isNotNull();
        assertThat(resultado.nota()).isEqualByComparingTo("9.50");
        assertThat(resultado.justificativaAluno()).isEqualTo("Participei muito");
    }

    @Test
    @DisplayName("Deve lançar 404 quando aluno consulta autoavaliação que ainda não realizou")
    void deveLancarExcecao_quandoConsultarAutoavaliacaoInexistente() {
        prepararSessao();
        ParticipacaoSessao participacao = criarParticipacao(aluno, true);

        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.of(participacao));
        when(avaliacaoParRepository.findBySessao_IdAndAvaliador_IdAndAvaliado_Id(
                sessao.getId(), aluno.getId(), aluno.getId())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> avaliacaoParService.consultarAutoavaliacao(sessao.getId(), aluno.getId()))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Autoavaliação não encontrada para esta sessão");
    }

    // =====================================================================
    // consultarAutoavaliacoesDaSessao (Tutor)
    // =====================================================================

    @Test
    @DisplayName("Deve retornar autoavaliações e pendências para o tutor da sessão")
    void deveConsultarAutoavaliacoesDaSessao_quandoETutor() {
        prepararSessao();
        AvaliacaoPar auto = criarAvaliacao(aluno, aluno, "8.00", null);

        when(avaliacaoParRepository.findAutoavaliacoesDaSessao(sessao.getId())).thenReturn(List.of(auto));
        when(avaliacaoParRepository.findAlunosSemAutoavaliacao(sessao.getId())).thenReturn(List.of(colega1.getId()));

        AutoavaliacoesSessaoResponseDTO resultado = avaliacaoParService.consultarAutoavaliacoesDaSessao(
                sessao.getId(), tutor.getId());

        assertThat(resultado.retificavel()).isFalse(); // Sessão em andamento, não concluída
        assertThat(resultado.autoavaliacoes()).hasSize(1);
        assertThat(resultado.IdsAlunosSemAutoavaliacao()).containsExactly(colega1.getId());
    }

    @Test
    @DisplayName("Tutor libera avaliações e consulta o progresso dos alunos presentes")
    void deveLiberarAvaliacoesEConsultarProgresso() {
        prepararSessao();
        ParticipacaoSessao participacaoAluno = criarParticipacao(aluno, true);
        ParticipacaoSessao participacaoColega = criarParticipacao(colega1, true);
        when(participacaoSessaoRepository.findBySessao_Id(sessao.getId()))
                .thenReturn(List.of(participacaoAluno, participacaoColega));

        AvaliacaoParRepository.AvaliacaoParIds auto = mock(AvaliacaoParRepository.AvaliacaoParIds.class);
        when(auto.getAvaliadorId()).thenReturn(aluno.getId());
        when(auto.getAvaliadoId()).thenReturn(aluno.getId());
        AvaliacaoParRepository.AvaliacaoParIds avaliacaoDePar = mock(AvaliacaoParRepository.AvaliacaoParIds.class);
        when(avaliacaoDePar.getAvaliadorId()).thenReturn(aluno.getId());
        when(avaliacaoDePar.getAvaliadoId()).thenReturn(colega1.getId());
        when(avaliacaoParRepository.findIdsBySessao_Id(sessao.getId()))
                .thenReturn(List.of(auto, avaliacaoDePar));

        ProgressoAvaliacaoSessaoResponseDTO resultado = avaliacaoParService.atualizarLiberacaoAvaliacoes(
                sessao.getId(), tutor.getId(), new LiberacaoAvaliacoesRequestDTO(true, true));

        assertThat(resultado.autoavaliacaoAberta()).isTrue();
        assertThat(resultado.avaliacaoParesAberta()).isTrue();
        assertThat(resultado.alunos()).hasSize(2);
        assertThat(resultado.alunos())
                .anySatisfy(item -> {
                    assertThat(item.alunoId()).isEqualTo(aluno.getId());
                    assertThat(item.autoavaliacaoEnviada()).isTrue();
                    assertThat(item.avaliacoesParesEnviadas()).isEqualTo(1);
                    assertThat(item.totalAvaliacoesPares()).isEqualTo(1);
                });
    }

    @Test
    @DisplayName("Deve lançar exceção quando usuário que consulta autoavaliações não é o tutor da turma")
    void deveLancarExcecao_quandoConsultarAutoavaliacoesENaoETutor() {
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.consultarAutoavaliacoesDaSessao(
                sessao.getId(), UUID.randomUUID()))
                .isInstanceOf(AutorizacaoInvalidaException.class)
                .hasMessage("O usuário não é tutor desta sessão");
    }

    // =====================================================================
    // retificarAutoavaliacao (Tutor)
    // =====================================================================

    @Test
    @DisplayName("Deve retificar autoavaliação com sucesso em sessão concluída")
    void deveRetificarAutoavaliacao_quandoDadosValidos() {
        sessao.setStatus(StatusSessao.CONCLUIDA);
        UUID avaliacaoId = UUID.randomUUID();
        AvaliacaoPar autoavaliacao = criarAvaliacao(aluno, aluno, "10.00", "Mereço 10");
        ParticipacaoSessao participacao = criarParticipacao(aluno, true);
        RetificacaoAutoavaliacaoRequestDTO dto = new RetificacaoAutoavaliacaoRequestDTO(
                new BigDecimal("7.00"), "Pouca participação");

        when(avaliacaoParRepository.findById(avaliacaoId)).thenReturn(Optional.of(autoavaliacao));
        prepararSessao();
        when(avaliacaoParRepository.save(autoavaliacao)).thenReturn(autoavaliacao);
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.of(participacao));

        AvaliacaoParResponseDTO resultado = avaliacaoParService.retificarAutoavaliacao(
                avaliacaoId, tutor.getId(), dto);

        assertThat(resultado.status()).isEqualTo(StatusAvaliacao.RETIFICADA);
        assertThat(resultado.nota()).isEqualByComparingTo("10.00");
        assertThat(resultado.notaRetificada()).isEqualByComparingTo("7.00");
        assertThat(resultado.notaEfetiva()).isEqualByComparingTo("7.00");
        assertThat(resultado.justificativaAluno()).isEqualTo("Mereço 10");
        assertThat(resultado.justificativaTutor()).isEqualTo("Pouca participação");
        assertThat(resultado.dataRetificacao()).isNotNull();
        verify(calculoNotaService).recalcularNotaSessao(participacao);
    }

    @Test
    @DisplayName("Deve lançar exceção ao tentar retificar em sessão que não está concluída")
    void deveLancarExcecao_quandoRetificarEmSessaoNaoConcluida() {
        sessao.setStatus(StatusSessao.EM_ANDAMENTO);
        UUID avaliacaoId = UUID.randomUUID();
        when(avaliacaoParRepository.findById(avaliacaoId))
                .thenReturn(Optional.of(criarAvaliacao(aluno, aluno, "9.00", null)));
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.retificarAutoavaliacao(
                avaliacaoId, tutor.getId(), retificacao()))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("A retificação só é permitida em sessões concluídas");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
    @DisplayName("Deve lançar exceção ao tentar retificar avaliação inexistente")
    void deveLancarExcecao_quandoRetificarAvaliacaoInexistente() {
        UUID avaliacaoId = UUID.randomUUID();
        when(avaliacaoParRepository.findById(avaliacaoId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> avaliacaoParService.retificarAutoavaliacao(
                avaliacaoId, tutor.getId(), retificacao()))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Avaliação não encontrada");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
    @DisplayName("Deve lançar exceção ao tentar retificar autoavaliação que já foi retificada")
    void deveLancarExcecao_quandoAutoavaliacaoJaFoiRetificada() {
        sessao.setStatus(StatusSessao.CONCLUIDA);
        UUID avaliacaoId = UUID.randomUUID();
        AvaliacaoPar autoavaliacao = criarAvaliacao(aluno, aluno, "9.00", null);
        autoavaliacao.retificar(new BigDecimal("6.00"), "Primeira retificação", LocalDateTime.now());
        when(avaliacaoParRepository.findById(avaliacaoId)).thenReturn(Optional.of(autoavaliacao));
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.retificarAutoavaliacao(
                avaliacaoId, tutor.getId(), retificacao()))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("O tutor já decidiu sobre esta avaliação");

        verify(avaliacaoParRepository, never()).save(any());
    }

    // =====================================================================
    // Helpers
    // =====================================================================

    @Test
    void alunoQueSaiuNaoPodeAlterarAutoavaliacaoMesmoTendoParticipado() {
        prepararSessao();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.of(criarParticipacao(aluno, true)));
        when(userRepository.findById(aluno.getId())).thenReturn(Optional.of(aluno));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                aluno.getId(), sessao.getProblema().getTurma().getId())).thenReturn(false);

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(sessao.getId(), aluno.getId(),
                new AutoavaliacaoRequestDTO(BigDecimal.TEN, null))).isInstanceOf(AutorizacaoInvalidaException.class);
        verifyNoInteractions(avaliacaoParRepository, calculoNotaService);
    }

    @Test
    void alunoQueSaiuNaoPodeConsultarAutoavaliacaoOuAvaliacoesDaSessao() {
        prepararSessao();
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                aluno.getId(), sessao.getProblema().getTurma().getId())).thenReturn(false);

        assertThatThrownBy(() -> avaliacaoParService.consultarAutoavaliacao(sessao.getId(), aluno.getId()))
                .isInstanceOf(AutorizacaoInvalidaException.class);
        assertThatThrownBy(() -> avaliacaoParService.consultarMinhasAvaliacoes(sessao.getId(), aluno.getId()))
                .isInstanceOf(AutorizacaoInvalidaException.class);
        verifyNoInteractions(avaliacaoParRepository);
    }

    @Test
    void consultaDeParesIncluiColegaQueSaiuQuandoEleParticipouDaSessao() {
        prepararSessao();
        colega1.setNome("Colega que saiu");
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.of(criarParticipacao(aluno, true)));
        when(participacaoSessaoRepository.findBySessao_Id(sessao.getId()))
                .thenReturn(List.of(criarParticipacao(aluno, true), criarParticipacao(colega1, true),
                        criarParticipacao(colega2, false)));
        when(avaliacaoParRepository.findColegasPendentes(sessao.getId(), aluno.getId()))
                .thenReturn(List.of(colega1.getId()));

        var resposta = avaliacaoParService.consultarMinhasAvaliacoes(sessao.getId(), aluno.getId());

        assertThat(resposta.colegas()).hasSize(1);
        assertThat(resposta.colegas().getFirst().id()).isEqualTo(colega1.getId());
        assertThat(resposta.colegas().getFirst().inscricaoAtiva()).isFalse();
        assertThat(resposta.colegas().getFirst().matricula()).isNull();
        assertThat(resposta.colegasPendentes()).containsExactly(colega1.getId());
        assertThat(resposta.paresEditavel()).isTrue();
    }

    private void prepararSessao() {
        when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
    }

    private void prepararAutoavaliacaoValida(ParticipacaoSessao participacao, AvaliacaoPar existente) {
        prepararSessao();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.of(participacao));
        when(userRepository.findById(aluno.getId())).thenReturn(Optional.of(aluno));
        when(avaliacaoParRepository.findBySessao_IdAndAvaliador_IdAndAvaliado_Id(
                sessao.getId(), aluno.getId(), aluno.getId())).thenReturn(Optional.of(existente));
        when(avaliacaoParRepository.save(existente)).thenReturn(existente);
    }

    private RetificacaoAutoavaliacaoRequestDTO retificacao() {
        return new RetificacaoAutoavaliacaoRequestDTO(new BigDecimal("5.00"), "Justificativa do tutor");
    }

    private Usuario criarUsuario(Role tipo) {
        Usuario usuario = new Usuario();
        usuario.setId(UUID.randomUUID());
        usuario.setTipo(tipo);
        return usuario;
    }

    private Sessao criarSessao(StatusSessao status) {
        Turma turma = new Turma();
        turma.setAtiva(true);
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
