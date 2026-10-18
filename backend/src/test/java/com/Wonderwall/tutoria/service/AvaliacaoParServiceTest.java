package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.avaliacaopar.AutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.AvaliacaoParesLoteRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.NotaColegaRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.RetificacaoAutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AutoavaliacoesSessaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AvaliacaoParResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.MinhasAvaliacoesResponseDTO;
import com.Wonderwall.tutoria.entity.AvaliacaoPar;
import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Sessao;
import com.Wonderwall.tutoria.entity.StatusAvaliacao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.AvaliacaoParRepository;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import com.Wonderwall.tutoria.repository.SessaoRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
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
    }

    // =====================================================================
    // submeterAutoavaliacao
    // =====================================================================

    @Test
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
        AvaliacaoPar salva = captor.getValue();

        assertThat(salva.getSessao()).isSameAs(sessao);
        assertThat(salva.getAvaliador()).isSameAs(aluno);
        assertThat(salva.getAvaliado()).isSameAs(aluno);
        assertThat(salva.getNota()).isEqualByComparingTo("8.50");
        assertThat(salva.getJustificativaAluno()).isEqualTo("Participei bem");
        assertThat(salva.getDataSubmissao()).isNotNull();
        assertThat(salva.getDataAtualizacao()).isNull();
        assertThat(salva.getStatus()).isEqualTo(StatusAvaliacao.SUBMETIDA);
        assertThat(resultado.autoavaliacao()).isTrue();
        verify(participacaoSessaoRepository).save(participacao);
    }

    @Test
    void deveAtualizarAutoavaliacaoERecalcularNota_quandoNotaMuda() {
        ParticipacaoSessao participacao = criarParticipacao(aluno, true);
        AvaliacaoPar existente = criarAvaliacao(aluno, aluno, "6.00", "Antes");
        LocalDateTime dataSubmissaoOriginal = existente.getDataSubmissao();
        AutoavaliacaoRequestDTO dto = new AutoavaliacaoRequestDTO(new BigDecimal("8.00"), "Depois");

        prepararAutoavaliacaoValida(participacao, existente);

        AvaliacaoParResponseDTO resultado = avaliacaoParService.submeterAutoavaliacao(
                sessao.getId(), aluno.getId(), dto);

        assertThat(resultado.nota()).isEqualByComparingTo("8.00");
        assertThat(existente.getJustificativaAluno()).isEqualTo("Depois");
        assertThat(existente.getDataAtualizacao()).isNotNull();
        assertThat(existente.getDataSubmissao()).isEqualTo(dataSubmissaoOriginal);
        // a nota derivada na participação acompanha a nota efetiva da autoavaliação
        assertThat(participacao.getNotaAutoavaliacao()).isEqualByComparingTo("8.00");
    }

    @Test
    void naoDeveAlterarDataAtualizacao_quandoNotaEJustificativaSaoIguais() {
        ParticipacaoSessao participacao = criarParticipacao(aluno, true);
        AvaliacaoPar existente = criarAvaliacao(aluno, aluno, "7.0", "Igual");
        // 7.00 e 7.0 têm escalas diferentes, mas são a mesma nota
        AutoavaliacaoRequestDTO dto = new AutoavaliacaoRequestDTO(new BigDecimal("7.00"), "Igual");

        prepararAutoavaliacaoValida(participacao, existente);

        avaliacaoParService.submeterAutoavaliacao(sessao.getId(), aluno.getId(), dto);

        assertThat(existente.getDataAtualizacao()).isNull();
    }

    @Test
    void deveLancarExcecao_quandoSubmeterAutoavaliacaoEmSessaoInexistente() {
        AutoavaliacaoRequestDTO dto = new AutoavaliacaoRequestDTO(BigDecimal.TEN, null);
        when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(sessao.getId(), aluno.getId(), dto))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Sessão não encontrada");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
    void deveLancarExcecao_quandoSubmeterAutoavaliacaoEmSessaoArquivada() {
        sessao.setStatus(StatusSessao.ARQUIVADA);
        AutoavaliacaoRequestDTO dto = new AutoavaliacaoRequestDTO(BigDecimal.TEN, null);
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(sessao.getId(), aluno.getId(), dto))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Sessão não encontrada");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
    void deveLancarExcecao_quandoSubmeterAutoavaliacaoEmSessaoConcluida() {
        sessao.setStatus(StatusSessao.CONCLUIDA);
        AutoavaliacaoRequestDTO dto = new AutoavaliacaoRequestDTO(BigDecimal.TEN, null);
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(sessao.getId(), aluno.getId(), dto))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("A sessão não está em andamento");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
    void deveLancarExcecao_quandoAutoavaliacaoDesabilitada() {
        sessao.setHabilitaAutoavaliacao(false);
        AutoavaliacaoRequestDTO dto = new AutoavaliacaoRequestDTO(BigDecimal.TEN, null);
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(sessao.getId(), aluno.getId(), dto))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Autoavaliação desabilitada nesta sessão");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
    void deveLancarExcecao_quandoAlunoNaoPertenceASessao() {
        AutoavaliacaoRequestDTO dto = new AutoavaliacaoRequestDTO(BigDecimal.TEN, null);
        prepararSessao();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> avaliacaoParService.submeterAutoavaliacao(sessao.getId(), aluno.getId(), dto))
                .isInstanceOf(AutorizacaoInvalidaException.class)
                .hasMessage("O aluno não pertence a esta sessão");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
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
    // submeterAvaliacoesPares
    // =====================================================================

    @Test
    void deveCriarEAtualizarAvaliacoesDoLote_eRecalcularMediaDosAvaliados() {
        ParticipacaoSessao participacaoColega1 = criarParticipacao(colega1, true);
        ParticipacaoSessao participacaoColega2 = criarParticipacao(colega2, true);
        AvaliacaoPar existenteColega1 = criarAvaliacao(aluno, colega1, "5.00", null);
        AvaliacaoParesLoteRequestDTO dto = new AvaliacaoParesLoteRequestDTO(List.of(
                new NotaColegaRequestDTO(colega1.getId(), new BigDecimal("9.00"), "Ajudou muito"),
                new NotaColegaRequestDTO(colega2.getId(), new BigDecimal("7.00"), null)));

        prepararSessao();
        prepararPresentes(aluno, colega1, colega2);
        when(userRepository.findById(aluno.getId())).thenReturn(Optional.of(aluno));
        when(avaliacaoParRepository.findBySessao_IdAndAvaliador_Id(sessao.getId(), aluno.getId()))
                .thenReturn(List.of(existenteColega1));
        when(userRepository.getReferenceById(colega1.getId())).thenReturn(colega1);
        when(userRepository.getReferenceById(colega2.getId())).thenReturn(colega2);
        when(avaliacaoParRepository.saveAll(anyList())).thenAnswer(i -> i.getArgument(0));
        when(avaliacaoParRepository.findNotasRecebidasDePares(sessao.getId(), colega1.getId()))
                .thenReturn(List.of(new BigDecimal("9.00"), new BigDecimal("8.00"), new BigDecimal("6.00")));
        when(avaliacaoParRepository.findNotasRecebidasDePares(sessao.getId(), colega2.getId()))
                .thenReturn(List.of(new BigDecimal("7.00")));
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), colega1.getId()))
                .thenReturn(Optional.of(participacaoColega1));
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), colega2.getId()))
                .thenReturn(Optional.of(participacaoColega2));

        List<AvaliacaoParResponseDTO> resultado = avaliacaoParService.submeterAvaliacoesPares(
                sessao.getId(), aluno.getId(), dto);

        assertThat(resultado).hasSize(2);
        assertThat(resultado).extracting(AvaliacaoParResponseDTO::avaliadoId)
                .containsExactly(colega1.getId(), colega2.getId());
        assertThat(resultado).noneMatch(AvaliacaoParResponseDTO::autoavaliacao);

        // a avaliação existente é reaproveitada, não duplicada
        assertThat(existenteColega1.getNota()).isEqualByComparingTo("9.00");
        assertThat(existenteColega1.getDataAtualizacao()).isNotNull();

        // média de todas as notas recebidas, com 2 casas e HALF_UP: (9 + 8 + 6) / 3 = 7.67
        assertThat(participacaoColega1.getNotaAvaliacaoPares()).isEqualByComparingTo("7.67");
        assertThat(participacaoColega2.getNotaAvaliacaoPares()).isEqualByComparingTo("7.00");
        verify(participacaoSessaoRepository).save(participacaoColega1);
        verify(participacaoSessaoRepository).save(participacaoColega2);
    }

    @Test
    void deveLancarExcecao_quandoAvaliacaoParesDesabilitada() {
        sessao.setHabilitaAvaliacaoPares(false);
        AvaliacaoParesLoteRequestDTO dto = loteComUmColega(colega1);
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(sessao.getId(), aluno.getId(), dto))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Avaliação por pares desabilitada nesta sessão");

        verify(avaliacaoParRepository, never()).saveAll(anyList());
    }

    @Test
    void deveLancarExcecao_quandoSubmeterParesEmSessaoNaoIniciada() {
        sessao.setStatus(StatusSessao.PLANEJADA);
        AvaliacaoParesLoteRequestDTO dto = loteComUmColega(colega1);
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(sessao.getId(), aluno.getId(), dto))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("A sessão não está em andamento");

        verify(avaliacaoParRepository, never()).saveAll(anyList());
    }

    @Test
    void deveLancarExcecao_quandoAvaliadorAusente() {
        AvaliacaoParesLoteRequestDTO dto = loteComUmColega(colega1);
        prepararSessao();
        prepararPresentes(colega1);

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(sessao.getId(), aluno.getId(), dto))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Aluno não esteve presente nesta sessão");

        verify(avaliacaoParRepository, never()).saveAll(anyList());
    }

    @Test
    void deveLancarExcecao_quandoAlunoAvaliaASiMesmoNoLote() {
        AvaliacaoParesLoteRequestDTO dto = loteComUmColega(aluno);
        prepararSessao();
        prepararPresentes(aluno);

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(sessao.getId(), aluno.getId(), dto))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Para avaliar a si mesmo, use a autoavaliação");

        verify(avaliacaoParRepository, never()).saveAll(anyList());
    }

    @Test
    void deveLancarExcecao_quandoColegaAvaliadoAusente() {
        AvaliacaoParesLoteRequestDTO dto = loteComUmColega(colega1);
        prepararSessao();
        prepararPresentes(aluno);

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(sessao.getId(), aluno.getId(), dto))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("O colega avaliado não esteve presente nesta sessão");

        verify(avaliacaoParRepository, never()).saveAll(anyList());
    }

    @Test
    void deveLancarExcecao_quandoColegaRepetidoNoLote() {
        AvaliacaoParesLoteRequestDTO dto = new AvaliacaoParesLoteRequestDTO(List.of(
                new NotaColegaRequestDTO(colega1.getId(), BigDecimal.TEN, null),
                new NotaColegaRequestDTO(colega1.getId(), BigDecimal.ONE, null)));
        prepararSessao();
        prepararPresentes(aluno, colega1);

        assertThatThrownBy(() -> avaliacaoParService.submeterAvaliacoesPares(sessao.getId(), aluno.getId(), dto))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Colega repetido no envio");

        verify(avaliacaoParRepository, never()).saveAll(anyList());
    }

    // =====================================================================
    // consultarMinhasAvaliacoes
    // =====================================================================

    @Test
    void deveSepararAutoavaliacaoEAvaliacoesDeColegas_quandoSessaoEmAndamento() {
        AvaliacaoPar autoavaliacao = criarAvaliacao(aluno, aluno, "8.00", null);
        AvaliacaoPar avaliacaoColega = criarAvaliacao(aluno, colega1, "7.00", null);

        prepararSessao();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.of(criarParticipacao(aluno, true)));
        when(avaliacaoParRepository.findBySessao_IdAndAvaliador_Id(sessao.getId(), aluno.getId()))
                .thenReturn(List.of(autoavaliacao, avaliacaoColega));
        when(avaliacaoParRepository.findColegasPendentes(sessao.getId(), aluno.getId()))
                .thenReturn(List.of(colega2.getId()));

        MinhasAvaliacoesResponseDTO resultado = avaliacaoParService.consultarMinhasAvaliacoes(
                sessao.getId(), aluno.getId());

        assertThat(resultado.autoavaliacaoEditavel()).isTrue();
        assertThat(resultado.paresEditavel()).isTrue();
        assertThat(resultado.autoavaliacao().avaliadoId()).isEqualTo(aluno.getId());
        assertThat(resultado.avaliacoesColegas()).extracting(AvaliacaoParResponseDTO::avaliadoId)
                .containsExactly(colega1.getId());
        assertThat(resultado.colegasPendentes()).containsExactly(colega2.getId());
    }

    @Test
    void deveRetornarSomenteLeitura_quandoSessaoConcluida() {
        sessao.setStatus(StatusSessao.CONCLUIDA);

        prepararSessao();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.of(criarParticipacao(aluno, true)));
        when(avaliacaoParRepository.findBySessao_IdAndAvaliador_Id(sessao.getId(), aluno.getId()))
                .thenReturn(List.of());

        MinhasAvaliacoesResponseDTO resultado = avaliacaoParService.consultarMinhasAvaliacoes(
                sessao.getId(), aluno.getId());

        assertThat(resultado.autoavaliacaoEditavel()).isFalse();
        assertThat(resultado.paresEditavel()).isFalse();
        assertThat(resultado.autoavaliacao()).isNull();
        assertThat(resultado.colegasPendentes()).isEmpty();
        verify(avaliacaoParRepository, never()).findColegasPendentes(any(), any());
    }

    @Test
    void deveRetornarSomenteLeitura_quandoAlunoAusente() {
        prepararSessao();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.of(criarParticipacao(aluno, false)));
        when(avaliacaoParRepository.findBySessao_IdAndAvaliador_Id(sessao.getId(), aluno.getId()))
                .thenReturn(List.of());

        MinhasAvaliacoesResponseDTO resultado = avaliacaoParService.consultarMinhasAvaliacoes(
                sessao.getId(), aluno.getId());

        assertThat(resultado.autoavaliacaoEditavel()).isFalse();
        assertThat(resultado.paresEditavel()).isFalse();
        verify(avaliacaoParRepository, never()).findColegasPendentes(any(), any());
    }

    @Test
    void deveLancarExcecao_quandoConsultarMinhasAvaliacoesSemParticipacao() {
        prepararSessao();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> avaliacaoParService.consultarMinhasAvaliacoes(sessao.getId(), aluno.getId()))
                .isInstanceOf(AutorizacaoInvalidaException.class)
                .hasMessage("O aluno não pertence a esta sessão");
    }

    // =====================================================================
    // consultarAutoavaliacoesDaSessao
    // =====================================================================

    @Test
    void deveListarAutoavaliacoesEPendentes_quandoTutorDaSessao() {
        AvaliacaoPar autoavaliacao = criarAvaliacao(aluno, aluno, "8.00", null);

        prepararSessao();
        when(avaliacaoParRepository.findAutoavaliacoesDaSessao(sessao.getId()))
                .thenReturn(List.of(autoavaliacao));
        when(avaliacaoParRepository.findAlunosSemAutoavaliacao(sessao.getId()))
                .thenReturn(List.of(colega1.getId()));

        AutoavaliacoesSessaoResponseDTO resultado = avaliacaoParService.consultarAutoavaliacoesDaSessao(
                sessao.getId(), tutor.getId());

        assertThat(resultado.retificavel()).isFalse();
        assertThat(resultado.autoavaliacoes()).extracting(AvaliacaoParResponseDTO::avaliadoId)
                .containsExactly(aluno.getId());
        assertThat(resultado.IdsAlunosSemAutoavaliacao()).containsExactly(colega1.getId());
    }

    @Test
    void deveIndicarRetificavel_quandoSessaoConcluida() {
        sessao.setStatus(StatusSessao.CONCLUIDA);

        prepararSessao();
        when(avaliacaoParRepository.findAutoavaliacoesDaSessao(sessao.getId())).thenReturn(List.of());
        when(avaliacaoParRepository.findAlunosSemAutoavaliacao(sessao.getId())).thenReturn(List.of());

        AutoavaliacoesSessaoResponseDTO resultado = avaliacaoParService.consultarAutoavaliacoesDaSessao(
                sessao.getId(), tutor.getId());

        assertThat(resultado.retificavel()).isTrue();
    }

    @Test
    void naoDeveListarPendentes_quandoAutoavaliacaoDesabilitada() {
        sessao.setHabilitaAutoavaliacao(false);

        prepararSessao();
        when(avaliacaoParRepository.findAutoavaliacoesDaSessao(sessao.getId())).thenReturn(List.of());

        AutoavaliacoesSessaoResponseDTO resultado = avaliacaoParService.consultarAutoavaliacoesDaSessao(
                sessao.getId(), tutor.getId());

        assertThat(resultado.IdsAlunosSemAutoavaliacao()).isEmpty();
        verify(avaliacaoParRepository, never()).findAlunosSemAutoavaliacao(any());
    }

    @Test
    void deveLancarExcecao_quandoConsultarAutoavaliacoesENaoETutorDaSessao() {
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.consultarAutoavaliacoesDaSessao(
                sessao.getId(), UUID.randomUUID()))
                .isInstanceOf(AutorizacaoInvalidaException.class)
                .hasMessage("O usuário não é tutor desta sessão");

        verify(avaliacaoParRepository, never()).findAutoavaliacoesDaSessao(any());
    }

    // =====================================================================
    // retificarAutoavaliacao
    // =====================================================================

    @Test
    void deveRetificarAutoavaliacaoERecalcularNota_quandoSessaoConcluida() {
        sessao.setStatus(StatusSessao.CONCLUIDA);
        UUID avaliacaoId = UUID.randomUUID();
        AvaliacaoPar autoavaliacao = criarAvaliacao(aluno, aluno, "10.00", "Mereço 10");
        ParticipacaoSessao participacao = criarParticipacao(aluno, true);
        RetificacaoAutoavaliacaoRequestDTO dto = new RetificacaoAutoavaliacaoRequestDTO(
                new BigDecimal("7.00"), "Pouca participação");

        when(avaliacaoParRepository.findById(avaliacaoId)).thenReturn(Optional.of(autoavaliacao));
        prepararSessao();
        when(avaliacaoParRepository.save(autoavaliacao)).thenReturn(autoavaliacao);
        when(avaliacaoParRepository.findBySessao_IdAndAvaliador_IdAndAvaliado_Id(
                sessao.getId(), aluno.getId(), aluno.getId())).thenReturn(Optional.of(autoavaliacao));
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
        assertThat(participacao.getNotaAutoavaliacao()).isEqualByComparingTo("7.00");
        verify(participacaoSessaoRepository).save(participacao);
    }

    @Test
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
    void deveLancarExcecao_quandoRetificarENaoETutorDaSessao() {
        sessao.setStatus(StatusSessao.CONCLUIDA);
        UUID avaliacaoId = UUID.randomUUID();
        when(avaliacaoParRepository.findById(avaliacaoId))
                .thenReturn(Optional.of(criarAvaliacao(aluno, aluno, "9.00", null)));
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.retificarAutoavaliacao(
                avaliacaoId, UUID.randomUUID(), retificacao()))
                .isInstanceOf(AutorizacaoInvalidaException.class)
                .hasMessage("O usuário não é tutor desta sessão");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
    void deveLancarExcecao_quandoRetificarEmSessaoNaoConcluida() {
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
    void deveLancarExcecao_quandoRetificarAvaliacaoDeColega() {
        sessao.setStatus(StatusSessao.CONCLUIDA);
        UUID avaliacaoId = UUID.randomUUID();
        when(avaliacaoParRepository.findById(avaliacaoId))
                .thenReturn(Optional.of(criarAvaliacao(aluno, colega1, "9.00", null)));
        prepararSessao();

        assertThatThrownBy(() -> avaliacaoParService.retificarAutoavaliacao(
                avaliacaoId, tutor.getId(), retificacao()))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Só autoavaliações podem ser retificadas");

        verify(avaliacaoParRepository, never()).save(any());
    }

    @Test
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

    private void prepararSessao() {
        when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
    }

    private void prepararPresentes(Usuario... presentes) {
        Set<UUID> ids = new HashSet<>();
        for (Usuario u : presentes) {
            ids.add(u.getId());
        }
        when(participacaoSessaoRepository.findAlunoIdsPresentes(sessao.getId())).thenReturn(ids);
    }

    // Stubs comuns a uma autoavaliação válida que já existe no banco
    private void prepararAutoavaliacaoValida(ParticipacaoSessao participacao, AvaliacaoPar existente) {
        prepararSessao();
        when(participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessao.getId(), aluno.getId()))
                .thenReturn(Optional.of(participacao));
        when(userRepository.findById(aluno.getId())).thenReturn(Optional.of(aluno));
        when(avaliacaoParRepository.findBySessao_IdAndAvaliador_IdAndAvaliado_Id(
                sessao.getId(), aluno.getId(), aluno.getId())).thenReturn(Optional.of(existente));
        when(avaliacaoParRepository.save(existente)).thenReturn(existente);
    }

    private AvaliacaoParesLoteRequestDTO loteComUmColega(Usuario avaliado) {
        return new AvaliacaoParesLoteRequestDTO(List.of(
                new NotaColegaRequestDTO(avaliado.getId(), new BigDecimal("8.00"), null)));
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
