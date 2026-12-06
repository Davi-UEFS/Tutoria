package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.sessao.SessaoAtualizarDTO;
import com.Wonderwall.tutoria.dto.request.sessao.SessaoRequestDTO;
import com.Wonderwall.tutoria.dto.response.sessao.SessaoResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.SessaoMapper;
import com.Wonderwall.tutoria.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SessaoServiceTest {

        private static final LocalDate DATA = LocalDate.of(2026, 11, 10);

        @Mock
        private SessaoRepository sessaoRepository;
        @Mock
        private ProblemaRepository problemaRepository;
        @Mock
        private TurmaRepository turmaRepository;
        @Mock
        private SessaoMapper sessaoMapper;
        @Mock
        private InscricaoRepository inscricaoRepository;
        @Mock
        private ParticipacaoSessaoRepository participacaoSessaoRepository;
        @Mock
        private CalculoNotaService calculoNotaService;
        @Mock
        private TurmaCriterioConfigRepository turmaCriterioConfigRepository;
        @Mock
        private SessaoCriterioConfigRepository sessaoCriterioConfigRepository;
        @Mock
        private NotificacaoService notificacaoService;

        @InjectMocks
        private SessaoService sessaoService;

        private UUID tutorId;
        private Usuario tutor;
        private Turma turma;
        private Problema problema;

        @BeforeEach
        void setUp() {
                tutorId = UUID.randomUUID();
                tutor = criarUsuario(tutorId);
                turma = criarTurma(tutor, true);
                problema = criarProblema(turma);
                lenient().when(turmaRepository.findByIdForUpdate(turma.getId())).thenReturn(Optional.of(turma));
        }

        // =====================================================================
        // criarSessao
        // =====================================================================

        @Test
        void deveCriarSessao_quandoDadosValidos() {
                SessaoRequestDTO dto = new SessaoRequestDTO(problema.getId(), DATA, StatusSessao.PLANEJADA, true,
                                false);
                Sessao entidade = new Sessao();
                Sessao salva = criarSessao(StatusSessao.PLANEJADA);
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);

                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.existsByProblema_Turma_IdAndDataPlanejadaAndStatusNot(
                                turma.getId(), DATA, StatusSessao.ARQUIVADA)).thenReturn(false);
                when(sessaoMapper.toEntity(dto)).thenReturn(entidade);
                when(sessaoRepository.save(entidade)).thenReturn(salva);
                when(sessaoMapper.toResponse(salva)).thenReturn(resposta);

                SessaoResponseDTO resultado = sessaoService.criarSessao(dto, tutorId);

                assertThat(resultado).isSameAs(resposta);
                assertThat(entidade.getStatus()).isEqualTo(StatusSessao.PLANEJADA);
                assertThat(entidade.getProblema()).isSameAs(problema);
                assertThat(entidade.getPesoNotaTutor()).isEqualTo(turma.getPesoTutor());
                assertThat(entidade.getPesoAutoavaliacao()).isEqualTo(turma.getPesoAutovaliacao());
                assertThat(entidade.getPesoAvaliacaoPares()).isEqualTo(turma.getPesoAvaliacaoPares());
                verify(notificacaoService).registrarEvento(salva, TipoNotificacao.SESSAO_DISPONIVEL);
        }

        @Test
        void deveCriarSessaoEmAndamento_quandoNaoHaOutraEmAndamento() {
                LocalDate hoje = LocalDate.now();
                SessaoRequestDTO dto = new SessaoRequestDTO(problema.getId(), hoje, StatusSessao.EM_ANDAMENTO, true,
                                true);
                Sessao entidade = new Sessao();
                Sessao salva = criarSessao(StatusSessao.EM_ANDAMENTO);
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);

                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.existsByProblema_Turma_IdAndStatus(turma.getId(), StatusSessao.EM_ANDAMENTO))
                                .thenReturn(false);
                when(sessaoRepository.existsByProblema_Turma_IdAndDataPlanejadaAndStatusNot(
                                turma.getId(), hoje, StatusSessao.ARQUIVADA)).thenReturn(false);
                when(sessaoMapper.toEntity(dto)).thenReturn(entidade);
                when(sessaoRepository.save(entidade)).thenReturn(salva);
                when(sessaoMapper.toResponse(salva)).thenReturn(resposta);

                SessaoResponseDTO resultado = sessaoService.criarSessao(dto, tutorId);

                assertThat(resultado).isSameAs(resposta);
                assertThat(entidade.getStatus()).isEqualTo(StatusSessao.EM_ANDAMENTO);
                verify(notificacaoService).registrarEvento(salva, TipoNotificacao.SESSAO_DISPONIVEL);
                verify(notificacaoService).registrarEvento(salva, TipoNotificacao.AVALIACAO_ABERTA);
        }

        @Test
        void deveCriarSessaoComModeloRubricasExplicitamente() {
                SessaoRequestDTO dto = new SessaoRequestDTO(problema.getId(), DATA, StatusSessao.PLANEJADA, true, false,
                                ModeloAvaliacao.RUBRICAS);
                Sessao entidade = new Sessao();
                Sessao salva = criarSessao(StatusSessao.PLANEJADA);
                salva.setModeloAvaliacao(ModeloAvaliacao.RUBRICAS);
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);

                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.existsByProblema_Turma_IdAndDataPlanejadaAndStatusNot(
                                turma.getId(), DATA, StatusSessao.ARQUIVADA)).thenReturn(false);
                when(sessaoMapper.toEntity(dto)).thenReturn(entidade);
                when(sessaoRepository.save(entidade)).thenReturn(salva);
                when(sessaoMapper.toResponse(salva)).thenReturn(resposta);

                SessaoResponseDTO resultado = sessaoService.criarSessao(dto, tutorId);

                assertThat(resultado).isSameAs(resposta);
                assertThat(entidade.getModeloAvaliacao()).isEqualTo(ModeloAvaliacao.RUBRICAS);
        }

        @Test
        void deveCriarSessaoComModeloDiretaExplicitamente() {
                SessaoRequestDTO dto = new SessaoRequestDTO(problema.getId(), DATA, StatusSessao.PLANEJADA, true, false,
                                ModeloAvaliacao.DIRETA);
                Sessao entidade = new Sessao();
                Sessao salva = criarSessao(StatusSessao.PLANEJADA);
                salva.setModeloAvaliacao(ModeloAvaliacao.DIRETA);
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);

                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.existsByProblema_Turma_IdAndDataPlanejadaAndStatusNot(
                                turma.getId(), DATA, StatusSessao.ARQUIVADA)).thenReturn(false);
                when(sessaoMapper.toEntity(dto)).thenReturn(entidade);
                when(sessaoRepository.save(entidade)).thenReturn(salva);
                when(sessaoMapper.toResponse(salva)).thenReturn(resposta);

                SessaoResponseDTO resultado = sessaoService.criarSessao(dto, tutorId);

                assertThat(resultado).isSameAs(resposta);
                assertThat(entidade.getModeloAvaliacao()).isEqualTo(ModeloAvaliacao.DIRETA);
        }

        @Test
        void deveManterModeloRubricasComoPadrao_quandoModeloAvaliacaoForNulo() {
                SessaoRequestDTO dto = new SessaoRequestDTO(problema.getId(), DATA, StatusSessao.PLANEJADA, true, false,
                                null);
                Sessao entidade = new Sessao();
                Sessao salva = criarSessao(StatusSessao.PLANEJADA);
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);

                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.existsByProblema_Turma_IdAndDataPlanejadaAndStatusNot(
                                turma.getId(), DATA, StatusSessao.ARQUIVADA)).thenReturn(false);
                when(sessaoMapper.toEntity(dto)).thenReturn(entidade);
                when(sessaoRepository.save(entidade)).thenReturn(salva);
                when(sessaoMapper.toResponse(salva)).thenReturn(resposta);

                sessaoService.criarSessao(dto, tutorId);

                assertThat(entidade.getModeloAvaliacao()).isEqualTo(ModeloAvaliacao.RUBRICAS);
        }

        @Test
        void devePermitirSessoesNaMesmaDataParaTurmasDiferentes() {
                Turma outraTurma = criarTurma(criarUsuario(UUID.randomUUID()), true);
                Problema outroProblema = criarProblema(outraTurma);
                SessaoRequestDTO dto = new SessaoRequestDTO(outroProblema.getId(), DATA, StatusSessao.PLANEJADA, true,
                                true);
                Sessao entidade = new Sessao();
                Sessao salva = new Sessao();
                salva.setId(UUID.randomUUID());
                salva.setProblema(outroProblema);
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);

                lenient().when(turmaRepository.findByIdForUpdate(outraTurma.getId()))
                                .thenReturn(Optional.of(outraTurma));
                when(problemaRepository.findById(outroProblema.getId())).thenReturn(Optional.of(outroProblema));
                when(sessaoRepository.existsByProblema_Turma_IdAndDataPlanejadaAndStatusNot(
                                outraTurma.getId(), DATA, StatusSessao.ARQUIVADA)).thenReturn(false);
                when(sessaoMapper.toEntity(dto)).thenReturn(entidade);
                when(sessaoRepository.save(entidade)).thenReturn(salva);
                when(sessaoMapper.toResponse(salva)).thenReturn(resposta);

                SessaoResponseDTO resultado = sessaoService.criarSessao(dto, outraTurma.getProfessor().getId());

                assertThat(resultado).isSameAs(resposta);
                verify(sessaoRepository).save(entidade);
        }

        @Test
        void deveLancarExcecao_quandoCriarSessaoComProblemaInexistente() {
                SessaoRequestDTO dto = new SessaoRequestDTO(problema.getId(), DATA, StatusSessao.PLANEJADA, true, true);
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.empty());

                assertThatThrownBy(() -> sessaoService.criarSessao(dto, tutorId))
                                .isInstanceOf(ResourceNotFoundException.class)
                                .hasMessage("problema não encontrado");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoCriarSessaoEUsuarioNaoETutorDaTurma() {
                SessaoRequestDTO dto = new SessaoRequestDTO(problema.getId(), DATA, StatusSessao.PLANEJADA, true, true);
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));

                assertThatThrownBy(() -> sessaoService.criarSessao(dto, UUID.randomUUID()))
                                .isInstanceOf(AutorizacaoInvalidaException.class)
                                .hasMessage("O usuário não é tutor desta turma");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoCriarSessaoEmTurmaDesativada() {
                turma.setAtiva(false);
                SessaoRequestDTO dto = new SessaoRequestDTO(problema.getId(), DATA, StatusSessao.PLANEJADA, true, true);
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));

                assertThatThrownBy(() -> sessaoService.criarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("A turma do problema está desativada");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoCriarSessaoEmAndamentoEJaExisteOutraEmAndamento() {
                SessaoRequestDTO dto = new SessaoRequestDTO(problema.getId(), LocalDate.now(), StatusSessao.EM_ANDAMENTO, true,
                                true);
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.existsByProblema_Turma_IdAndStatus(turma.getId(), StatusSessao.EM_ANDAMENTO))
                                .thenReturn(true);

                assertThatThrownBy(() -> sessaoService.criarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("Já há uma sessão em andamento nesta turma");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoCriarSessaoJaArquivada() {
                SessaoRequestDTO dto = new SessaoRequestDTO(problema.getId(), DATA, StatusSessao.ARQUIVADA, true, true);
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));

                assertThatThrownBy(() -> sessaoService.criarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("Sessão não pode ser criada arquivada");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoCriarSessaoEmDataJaOcupadaPeloProblema() {
                SessaoRequestDTO dto = new SessaoRequestDTO(problema.getId(), DATA, StatusSessao.PLANEJADA, true, true);
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.existsByProblema_Turma_IdAndDataPlanejadaAndStatusNot(
                                turma.getId(), DATA, StatusSessao.ARQUIVADA)).thenReturn(true);

                assertThatThrownBy(() -> sessaoService.criarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("Já existe uma sessão desta turma nesta data");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void naoDeveAbrirNovaSessaoEmAndamentoForaDaDataAtual() {
                SessaoRequestDTO dto = new SessaoRequestDTO(problema.getId(), LocalDate.now().plusDays(1),
                                StatusSessao.EM_ANDAMENTO, true, true);
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));

                assertThatThrownBy(() -> sessaoService.criarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("Uma nova sessão em andamento só pode ser aberta na data atual");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void naoDeveCriarSessaoForaDoPeriodoDoProblema() {
                problema.setDataInicio(LocalDate.now().plusDays(1));
                SessaoRequestDTO dto = new SessaoRequestDTO(problema.getId(), LocalDate.now(),
                                StatusSessao.PLANEJADA, true, true);
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));

                assertThatThrownBy(() -> sessaoService.criarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("A data planejada deve estar dentro do período do problema");

                verify(sessaoRepository, never()).save(any());
        }

        // =====================================================================
        // listarSessaoPorTurma
        // =====================================================================

        @Test
        void deveListarSessoesDaTurmaSemArquivadas_quandoTutorENaoInformaStatus() {
                Pageable pageable = PageRequest.of(0, 10);
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);

                when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));
                when(sessaoRepository.findByProblema_Turma_IdAndStatusNot(turma.getId(), StatusSessao.ARQUIVADA,
                                pageable))
                                .thenReturn(new PageImpl<>(List.of(sessao)));
                when(sessaoMapper.toResponse(sessao)).thenReturn(resposta);

                Page<SessaoResponseDTO> resultado = sessaoService.listarSessaoPorTurma(turma.getId(), tutorId, null,
                                pageable);

                assertThat(resultado.getContent()).containsExactly(resposta);
                verify(sessaoRepository, never()).findByProblema_Turma_IdAndStatus(any(), any(), any());
        }

        @Test
        void deveListarSessoesDaTurmaPorStatus_quandoAlunoInscritoEInformaStatus() {
                UUID alunoId = UUID.randomUUID();
                Pageable pageable = PageRequest.of(0, 10);
                Sessao sessao = criarSessao(StatusSessao.CONCLUIDA);
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);

                when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));
                when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turma.getId()))
                                .thenReturn(true);
                when(sessaoRepository.findByProblema_Turma_IdAndStatus(turma.getId(), StatusSessao.CONCLUIDA, pageable))
                                .thenReturn(new PageImpl<>(List.of(sessao)));
                when(sessaoMapper.toResponse(sessao)).thenReturn(resposta);

                Page<SessaoResponseDTO> resultado = sessaoService.listarSessaoPorTurma(turma.getId(), alunoId,
                                StatusSessao.CONCLUIDA, pageable);

                assertThat(resultado.getContent()).containsExactly(resposta);
                verify(sessaoRepository, never()).findByProblema_Turma_IdAndStatusNot(any(), any(), any());
        }

        @Test
        void deveLancarExcecao_quandoListarSessoesDeTurmaInexistente() {
                when(turmaRepository.findById(turma.getId())).thenReturn(Optional.empty());

                assertThatThrownBy(() -> sessaoService.listarSessaoPorTurma(turma.getId(), tutorId, null,
                                PageRequest.of(0, 10)))
                                .isInstanceOf(ResourceNotFoundException.class)
                                .hasMessage("Turma da sessão não encontrada");
        }

        @Test
        void deveLancarExcecao_quandoListarSessoesDaTurmaESemPertencimento() {
                UUID estranhoId = UUID.randomUUID();
                when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));
                when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(estranhoId, turma.getId()))
                                .thenReturn(false);

                assertThatThrownBy(() -> sessaoService.listarSessaoPorTurma(turma.getId(), estranhoId, null,
                                PageRequest.of(0, 10)))
                                .isInstanceOf(AutorizacaoInvalidaException.class)
                                .hasMessage("O usuário não pertence à esta turma");
        }

        // =====================================================================
        // listarSessaoPorProblema
        // =====================================================================

        @Test
        void deveListarSessoesDoProblemaSemArquivadas_quandoTutorENaoInformaStatus() {
                Pageable pageable = PageRequest.of(0, 10);
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);

                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.findByProblema_IdAndStatusNot(problema.getId(), StatusSessao.ARQUIVADA, pageable))
                                .thenReturn(new PageImpl<>(List.of(sessao)));
                when(sessaoMapper.toResponse(sessao)).thenReturn(resposta);

                Page<SessaoResponseDTO> resultado = sessaoService.listarSessaoPorProblema(problema.getId(), tutorId,
                                null, pageable);

                assertThat(resultado.getContent()).containsExactly(resposta);
                verify(sessaoRepository, never()).findByProblema_IdAndStatus(any(), any(), any());
        }

        @Test
        void deveListarSessoesDoProblemaPorStatus_quandoAlunoInscritoEInformaStatus() {
                UUID alunoId = UUID.randomUUID();
                Pageable pageable = PageRequest.of(0, 10);
                Sessao sessao = criarSessao(StatusSessao.EM_ANDAMENTO);
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);

                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turma.getId()))
                                .thenReturn(true);
                when(sessaoRepository.findByProblema_IdAndStatus(problema.getId(), StatusSessao.EM_ANDAMENTO, pageable))
                                .thenReturn(new PageImpl<>(List.of(sessao)));
                when(sessaoMapper.toResponse(sessao)).thenReturn(resposta);

                Page<SessaoResponseDTO> resultado = sessaoService.listarSessaoPorProblema(problema.getId(), alunoId,
                                StatusSessao.EM_ANDAMENTO, pageable);

                assertThat(resultado.getContent()).containsExactly(resposta);
                verify(sessaoRepository, never()).findByProblema_IdAndStatusNot(any(), any(), any());
        }

        @Test
        void deveLancarExcecao_quandoListarSessoesDeProblemaInexistente() {
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.empty());

                assertThatThrownBy(() -> sessaoService.listarSessaoPorProblema(problema.getId(), tutorId, null,
                                PageRequest.of(0, 10)))
                                .isInstanceOf(ResourceNotFoundException.class)
                                .hasMessage("problema não encontrado");
        }

        @Test
        void deveLancarExcecao_quandoListarSessoesDoProblemaESemPertencimento() {
                UUID estranhoId = UUID.randomUUID();
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(estranhoId, turma.getId()))
                                .thenReturn(false);

                assertThatThrownBy(() -> sessaoService.listarSessaoPorProblema(problema.getId(), estranhoId, null,
                                PageRequest.of(0, 10)))
                                .isInstanceOf(AutorizacaoInvalidaException.class)
                                .hasMessage("O usuário não pertence à esta turma");
        }

        // =====================================================================
        // arquivarSessao
        // =====================================================================

        @Test
        void deveArquivarSessao_quandoTutorEStatusPermite() {
                Sessao sessao = criarSessao(StatusSessao.CONCLUIDA);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));

                sessaoService.arquivarSessao(sessao.getId(), tutorId);

                assertThat(sessao.getStatus()).isEqualTo(StatusSessao.ARQUIVADA);
                verify(sessaoRepository).save(sessao);
        }

        @Test
        void deveLancarExcecao_quandoArquivarSessaoInexistente() {
                UUID sessaoId = UUID.randomUUID();
                when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.empty());

                assertThatThrownBy(() -> sessaoService.arquivarSessao(sessaoId, tutorId))
                                .isInstanceOf(ResourceNotFoundException.class)
                                .hasMessage("Sessão não encontrada");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoArquivarSessaoEUsuarioNaoETutor() {
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));

                assertThatThrownBy(() -> sessaoService.arquivarSessao(sessao.getId(), UUID.randomUUID()))
                                .isInstanceOf(AutorizacaoInvalidaException.class)
                                .hasMessage("O usuário não é tutor desta turma");

                assertThat(sessao.getStatus()).isEqualTo(StatusSessao.PLANEJADA);
                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoArquivarSessaoDeTurmaDesativada() {
                turma.setAtiva(false);
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));

                assertThatThrownBy(() -> sessaoService.arquivarSessao(sessao.getId(), tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("A turma do problema está desativada");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoArquivarSessaoJaArquivada() {
                Sessao sessao = criarSessao(StatusSessao.ARQUIVADA);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));

                assertThatThrownBy(() -> sessaoService.arquivarSessao(sessao.getId(), tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("A sessão já está arquivada");

                verify(sessaoRepository, never()).save(any());
        }

        // =====================================================================
        // buscarSessao
        // =====================================================================

        @Test
        void deveBuscarSessao_quandoTutorDaTurma() {
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(sessaoMapper.toResponse(sessao)).thenReturn(resposta);

                SessaoResponseDTO resultado = sessaoService.buscarSessao(sessao.getId(), tutorId);

                assertThat(resultado).isSameAs(resposta);
        }

        @Test
        void naoDeveCriarSessaoJaConcluida() {
                SessaoRequestDTO dto = new SessaoRequestDTO(
                                problema.getId(), DATA, StatusSessao.CONCLUIDA, true, true);
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));

                assertThatThrownBy(() -> sessaoService.criarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("Uma sessão não pode ser criada como concluída");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveBuscarSessao_quandoAlunoInscritoNaTurma() {
                UUID alunoId = UUID.randomUUID();
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turma.getId()))
                                .thenReturn(true);
                when(sessaoMapper.toResponse(sessao)).thenReturn(resposta);

                SessaoResponseDTO resultado = sessaoService.buscarSessao(sessao.getId(), alunoId);

                assertThat(resultado).isSameAs(resposta);
        }

        @Test
        void deveLancarExcecao_quandoBuscarSessaoInexistente() {
                UUID sessaoId = UUID.randomUUID();
                when(sessaoRepository.findById(sessaoId)).thenReturn(Optional.empty());

                assertThatThrownBy(() -> sessaoService.buscarSessao(sessaoId, tutorId))
                                .isInstanceOf(ResourceNotFoundException.class)
                                .hasMessage("Sessão não encontrada");
        }

        @Test
        void deveLancarExcecao_quandoBuscarSessaoESemPertencimentoATurma() {
                UUID estranhoId = UUID.randomUUID();
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(estranhoId, turma.getId()))
                                .thenReturn(false);

                assertThatThrownBy(() -> sessaoService.buscarSessao(sessao.getId(), estranhoId))
                                .isInstanceOf(AutorizacaoInvalidaException.class)
                                .hasMessage("O usuário não pertence à esta turma");
        }

        // =====================================================================
        // atualizarSessao
        // =====================================================================

        @Test
        void deveAtualizarSessao_quandoDadosValidosEMudandoParaOutroProblemaDaMesmaTurma() {
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                Problema novoProblema = criarProblema(turma);
                LocalDate novaData = LocalDate.now();
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), novoProblema.getId(), novaData, StatusSessao.EM_ANDAMENTO, true, false,
                                "obs");
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);

                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(problemaRepository.findById(novoProblema.getId())).thenReturn(Optional.of(novoProblema));
                when(sessaoRepository.existsByProblema_Turma_IdAndStatusAndIdNot(
                                turma.getId(), StatusSessao.EM_ANDAMENTO, sessao.getId())).thenReturn(false);
                when(sessaoRepository.existsByProblema_Turma_IdAndDataPlanejadaAndStatusNotAndIdNot(
                                turma.getId(), novaData, StatusSessao.ARQUIVADA, sessao.getId())).thenReturn(false);
                when(sessaoRepository.save(sessao)).thenReturn(sessao);
                when(sessaoMapper.toResponse(sessao)).thenReturn(resposta);

                SessaoResponseDTO resultado = sessaoService.atualizarSessao(dto, tutorId);

                assertThat(resultado).isSameAs(resposta);
                assertThat(sessao.getStatus()).isEqualTo(StatusSessao.EM_ANDAMENTO);
                assertThat(sessao.getDataPlanejada()).isEqualTo(novaData);
                assertThat(sessao.isHabilitaAutoavaliacao()).isTrue();
                assertThat(sessao.isHabilitaAvaliacaoPares()).isFalse();
                assertThat(sessao.getProblema()).isSameAs(novoProblema);
                verify(notificacaoService).registrarEvento(sessao, TipoNotificacao.AVALIACAO_ABERTA);
        }

        @Test
        void devePermitirAlterarModeloAvaliacao_quandoSessaoEstiverPlanejada() {
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                sessao.setModeloAvaliacao(ModeloAvaliacao.RUBRICAS);
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problema.getId(), DATA, StatusSessao.PLANEJADA, true, true, null,
                                ModeloAvaliacao.DIRETA);
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);

                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.save(sessao)).thenReturn(sessao);
                when(sessaoMapper.toResponse(sessao)).thenReturn(resposta);

                SessaoResponseDTO resultado = sessaoService.atualizarSessao(dto, tutorId);

                assertThat(resultado).isSameAs(resposta);
                assertThat(sessao.getModeloAvaliacao()).isEqualTo(ModeloAvaliacao.DIRETA);
        }

        @Test
        void deveLancarExcecao_quandoAlterarModeloAvaliacaoComSessaoEmAndamento() {
                Sessao sessao = criarSessao(StatusSessao.EM_ANDAMENTO);
                sessao.setModeloAvaliacao(ModeloAvaliacao.RUBRICAS);
                LocalDate hoje = LocalDate.now();
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problema.getId(), hoje, StatusSessao.EM_ANDAMENTO, true, true, null,
                                ModeloAvaliacao.DIRETA);

                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.existsByProblema_Turma_IdAndStatusAndIdNot(
                                turma.getId(), StatusSessao.EM_ANDAMENTO, sessao.getId())).thenReturn(false);
                when(sessaoRepository.existsByProblema_Turma_IdAndDataPlanejadaAndStatusNotAndIdNot(
                                turma.getId(), hoje, StatusSessao.ARQUIVADA, sessao.getId())).thenReturn(false);

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("O modelo de avaliação não pode ser alterado após a abertura da sessão.");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoAlterarModeloAvaliacaoComSessaoConcluida() {
                Sessao sessao = criarSessao(StatusSessao.CONCLUIDA);
                sessao.setModeloAvaliacao(ModeloAvaliacao.RUBRICAS);

                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problema.getId(), DATA, StatusSessao.PLANEJADA, true, true, null,
                                ModeloAvaliacao.DIRETA);

                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("O modelo de avaliação não pode ser alterado após a abertura da sessão.");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveIgnorarAlunosAusentesNaValidacaoDeNotasAoConcluirSessao() {
                Sessao sessao = criarSessao(StatusSessao.EM_ANDAMENTO);
                sessao.setModeloAvaliacao(ModeloAvaliacao.RUBRICAS);
                ParticipacaoSessao presente = new ParticipacaoSessao();
                presente.setPresente(true);
                presente.setNotaTutorSessao(new BigDecimal("9.00"));
                presente.setAluno(criarUsuario(UUID.randomUUID()));

                ParticipacaoSessao ausente = new ParticipacaoSessao();
                ausente.setPresente(false);
                ausente.setNotaTutorSessao(null);
                ausente.setAluno(criarUsuario(UUID.randomUUID()));

                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(participacaoSessaoRepository.findBySessao_Id(sessao.getId()))
                                .thenReturn(List.of(presente, ausente));
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.save(sessao)).thenReturn(sessao);

                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(sessao.getId(), problema.getId(), DATA,
                                StatusSessao.CONCLUIDA, true, true, null);
                sessaoService.atualizarSessao(dto, tutorId);

                assertThat(sessao.getStatus()).isEqualTo(StatusSessao.CONCLUIDA);
                verify(sessaoRepository).save(sessao);
        }

        @Test
        void deveAtualizarSessaoConcluida_quandoNovoStatusEPlanejada() {
                Sessao sessao = criarSessao(StatusSessao.CONCLUIDA);
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problema.getId(), DATA, StatusSessao.PLANEJADA, true, true, null);
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);

                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.save(sessao)).thenReturn(sessao);
                when(sessaoMapper.toResponse(sessao)).thenReturn(resposta);

                SessaoResponseDTO resultado = sessaoService.atualizarSessao(dto, tutorId);

                assertThat(resultado).isSameAs(resposta);
                assertThat(sessao.getStatus()).isEqualTo(StatusSessao.PLANEJADA);
        }

        @Test
        void naoDeveConcluirSessaoEnquantoPapelPresenteNaoFoiAvaliado() {
                Sessao sessao = criarSessao(StatusSessao.EM_ANDAMENTO);
                sessao.setBonusPapelMaximo(BigDecimal.ONE);
                ParticipacaoSessao participacao = new ParticipacaoSessao();
                participacao.setPresente(true);
                participacao.setPapel(new Papel());
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(participacaoSessaoRepository.findBySessao_Id(sessao.getId())).thenReturn(List.of(participacao));
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problema.getId(), DATA, StatusSessao.CONCLUIDA, true, true, null);

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("Não é possível concluir a sessão enquanto houver aluno com papel sem avaliação do desempenho.");

                verify(sessaoRepository, never()).save(any());
                verify(problemaRepository, never()).findById(any());
        }

        @Test
        void deveConcluirSessaoQuandoTodosOsPapeisPresentesForamAvaliados() {
                Sessao sessao = criarSessao(StatusSessao.EM_ANDAMENTO);
                sessao.setHorarioChamadaRealizada(LocalDateTime.now());
                sessao.setBonusPapelMaximo(BigDecimal.ONE);
                ParticipacaoSessao participacao = new ParticipacaoSessao();
                participacao.setPresente(true);
                participacao.setPapel(new Papel());
                participacao.setAluno(criarUsuario(UUID.randomUUID()));
                participacao.setNivelAvaliacaoPapel(5);
                participacao.setBonusPapel(BigDecimal.ONE);
                participacao.setNotaTutorSessao(new BigDecimal("8.00"));
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(participacaoSessaoRepository.findBySessao_Id(sessao.getId())).thenReturn(List.of(participacao));
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.save(sessao)).thenReturn(sessao);
                when(sessaoMapper.toResponse(sessao)).thenReturn(resposta);
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problema.getId(), DATA, StatusSessao.CONCLUIDA, true, true, null);

                SessaoResponseDTO resultado = sessaoService.atualizarSessao(dto, tutorId);

                assertThat(resultado).isSameAs(resposta);
                assertThat(sessao.getStatus()).isEqualTo(StatusSessao.CONCLUIDA);
                verify(sessaoRepository).save(sessao);
                verify(notificacaoService).registrarEvento(sessao, TipoNotificacao.NOTAS_LANCADAS);
        }

        @Test
        void deveConcluirSessaoSemRubricaDePapelQuandoBonusDesativado() {
                Sessao sessao = criarSessao(StatusSessao.EM_ANDAMENTO);
                sessao.setBonusPapelMaximo(BigDecimal.ZERO);
                ParticipacaoSessao participacao = new ParticipacaoSessao();
                participacao.setPresente(true);
                participacao.setPapel(new Papel());
                SessaoResponseDTO resposta = mock(SessaoResponseDTO.class);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.save(sessao)).thenReturn(sessao);
                when(sessaoMapper.toResponse(sessao)).thenReturn(resposta);
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problema.getId(), DATA, StatusSessao.CONCLUIDA, true, true, null);

                SessaoResponseDTO resultado = sessaoService.atualizarSessao(dto, tutorId);

                assertThat(resultado).isSameAs(resposta);
                assertThat(sessao.getStatus()).isEqualTo(StatusSessao.CONCLUIDA);
        }

        @Test
        void naoDeveConcluirAvaliacaoDiretaComAlunoPresenteSemNota() {
                Sessao sessao = criarSessao(StatusSessao.EM_ANDAMENTO);
                sessao.setModeloAvaliacao(ModeloAvaliacao.DIRETA);
                ParticipacaoSessao presente = new ParticipacaoSessao();
                presente.setPresente(true);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(participacaoSessaoRepository.findBySessao_Id(sessao.getId())).thenReturn(List.of(presente));
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(sessao.getId(), problema.getId(), DATA,
                                StatusSessao.CONCLUIDA, false, false, null);
                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("Não é possível concluir a sessão enquanto houver aluno presente sem nota do tutor.");
                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void naoDeveConcluirRubricasComAlunoPresenteSemNota() {
                Sessao sessao = criarSessao(StatusSessao.EM_ANDAMENTO);
                sessao.setModeloAvaliacao(ModeloAvaliacao.RUBRICAS);
                ParticipacaoSessao presente = new ParticipacaoSessao();
                presente.setPresente(true);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(participacaoSessaoRepository.findBySessao_Id(sessao.getId())).thenReturn(List.of(presente));
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(sessao.getId(), problema.getId(), DATA,
                                StatusSessao.CONCLUIDA, false, false, null);
                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("Não é possível concluir a sessão enquanto houver aluno presente sem nota do tutor.");
        }

        @Test
        void deveAceitarNotaZeroEAlunoAusenteSemNotaNaAvaliacaoDireta() {
                Sessao sessao = criarSessao(StatusSessao.EM_ANDAMENTO);
                sessao.setModeloAvaliacao(ModeloAvaliacao.DIRETA);
                ParticipacaoSessao presente = new ParticipacaoSessao();
                presente.setPresente(true);
                presente.setNotaTutorSessao(BigDecimal.ZERO);
                presente.setAluno(criarUsuario(UUID.randomUUID()));
                ParticipacaoSessao ausente = new ParticipacaoSessao();
                ausente.setPresente(false);
                ausente.setAluno(criarUsuario(UUID.randomUUID()));
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(participacaoSessaoRepository.findBySessao_Id(sessao.getId()))
                                .thenReturn(List.of(presente, ausente));
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.save(sessao)).thenReturn(sessao);
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(sessao.getId(), problema.getId(), DATA,
                                StatusSessao.CONCLUIDA, false, false, null);
                sessaoService.atualizarSessao(dto, tutorId);
                assertThat(sessao.getStatus()).isEqualTo(StatusSessao.CONCLUIDA);
        }

        @Test
        void deveLancarExcecao_quandoAtualizarSessaoParaArquivada() {
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                UUID.randomUUID(), problema.getId(), DATA, StatusSessao.ARQUIVADA, true, true, null);

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("Uma sessão não pode ser editada para Arquivada");

                verify(sessaoRepository, never()).findById(any());
                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoAtualizarSessaoInexistente() {
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                UUID.randomUUID(), problema.getId(), DATA, StatusSessao.PLANEJADA, true, true, null);
                when(sessaoRepository.findById(dto.sessao())).thenReturn(Optional.empty());

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(ResourceNotFoundException.class)
                                .hasMessage("Sessão não encontrada");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoAtualizarSessaoEUsuarioNaoETutor() {
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problema.getId(), DATA, StatusSessao.PLANEJADA, true, true, null);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, UUID.randomUUID()))
                                .isInstanceOf(AutorizacaoInvalidaException.class)
                                .hasMessage("O usuário não é tutor desta turma");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoAtualizarSessaoConcluidaParaConcluida() {
                Sessao sessao = criarSessao(StatusSessao.CONCLUIDA);
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problema.getId(), DATA, StatusSessao.CONCLUIDA, true, true, null);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("Uma sessão já concluída deve ser alterada para planejada ou em andamento");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoAtualizarSessaoArquivada() {
                Sessao sessao = criarSessao(StatusSessao.ARQUIVADA);
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problema.getId(), DATA, StatusSessao.PLANEJADA, true, true, null);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("Uma sessão arquivada não pode ser alterada");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoAtualizarSessaoComNovoProblemaInexistente() {
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                UUID problemaInexistente = UUID.randomUUID();
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problemaInexistente, DATA, StatusSessao.PLANEJADA, true, true, null);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(problemaRepository.findById(problemaInexistente)).thenReturn(Optional.empty());

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(ResourceNotFoundException.class)
                                .hasMessage("Problema da atualização não encontrado");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoAtualizarSessaoParaProblemaDeOutroTutor() {
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                Turma turmaDeOutroTutor = criarTurma(criarUsuario(UUID.randomUUID()), true);
                Problema problemaDeOutroTutor = criarProblema(turmaDeOutroTutor);
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problemaDeOutroTutor.getId(), DATA, StatusSessao.PLANEJADA, true, true,
                                null);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(problemaRepository.findById(problemaDeOutroTutor.getId()))
                                .thenReturn(Optional.of(problemaDeOutroTutor));

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(AutorizacaoInvalidaException.class)
                                .hasMessage("O usuário não é tutor desta turma");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoAtualizarSessaoParaProblemaDeOutraTurmaDoMesmoTutor() {
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                Turma outraTurma = criarTurma(tutor, true);
                Problema problemaDeOutraTurma = criarProblema(outraTurma);
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problemaDeOutraTurma.getId(), DATA, StatusSessao.PLANEJADA, true, true,
                                null);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(problemaRepository.findById(problemaDeOutraTurma.getId()))
                                .thenReturn(Optional.of(problemaDeOutraTurma));

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("A sessão não pode ser movida para um problema de outra turma");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoAtualizarParaEmAndamentoEJaExisteOutraEmAndamento() {
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problema.getId(), LocalDate.now(), StatusSessao.EM_ANDAMENTO, true, true, null);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.existsByProblema_Turma_IdAndStatusAndIdNot(
                                turma.getId(), StatusSessao.EM_ANDAMENTO, sessao.getId())).thenReturn(true);

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("Já há outra sessão em andamento nesta turma");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoAbrirSessaoEmDataDiferenteDaAtual() {
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                LocalDate amanha = LocalDate.now().plusDays(1);
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problema.getId(), amanha, StatusSessao.EM_ANDAMENTO, true, true, null);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("Uma sessão em andamento só pode ser aberta na data atual");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoAtualizarSessaoParaDataJaOcupadaPorOutraSessao() {
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problema.getId(), DATA, StatusSessao.PLANEJADA, true, true, null);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));
                when(sessaoRepository.existsByProblema_Turma_IdAndDataPlanejadaAndStatusNotAndIdNot(
                                turma.getId(), DATA, StatusSessao.ARQUIVADA, sessao.getId())).thenReturn(true);

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("Já existe outra sessão desta turma nesta data");

                verify(sessaoRepository, never()).save(any());
        }

        @Test
        void deveLancarExcecao_quandoAtualizarSessaoDeTurmaDesativada() {
                turma.setAtiva(false);
                Sessao sessao = criarSessao(StatusSessao.PLANEJADA);
                SessaoAtualizarDTO dto = new SessaoAtualizarDTO(
                                sessao.getId(), problema.getId(), DATA, StatusSessao.PLANEJADA, true, true, null);
                when(sessaoRepository.findById(sessao.getId())).thenReturn(Optional.of(sessao));
                when(problemaRepository.findById(problema.getId())).thenReturn(Optional.of(problema));

                assertThatThrownBy(() -> sessaoService.atualizarSessao(dto, tutorId))
                                .isInstanceOf(RegraDeNegocioException.class)
                                .hasMessage("A turma do problema está desativada");

                verify(sessaoRepository, never()).save(any());
        }

        // =====================================================================
        // Helpers
        // =====================================================================

        private Usuario criarUsuario(UUID id) {
                Usuario usuario = new Usuario();
                usuario.setId(id);
                return usuario;
        }

        private Turma criarTurma(Usuario professor, boolean ativa) {
                Turma t = new Turma();
                t.setId(UUID.randomUUID());
                t.setProfessor(professor);
                t.setAtiva(ativa);
                t.setPesoTutor(0.5);
                t.setPesoAutovaliacao(0.2);
                t.setPesoAvaliacaoPares(0.3);
                return t;
        }

        private Problema criarProblema(Turma turma) {
                Problema p = new Problema();
                p.setId(UUID.randomUUID());
                p.setTurma(turma);
                p.setTitulo("Problema de teste");
                p.setDataInicio(LocalDate.of(2020, 1, 1));
                p.setDataFim(LocalDate.of(2030, 12, 31));
                return p;
        }

        private Sessao criarSessao(StatusSessao status) {
                Sessao s = new Sessao();
                s.setId(UUID.randomUUID());
                s.setProblema(problema);
                s.setStatus(status);
                s.setDataPlanejada(DATA);
                return s;
        }
}
