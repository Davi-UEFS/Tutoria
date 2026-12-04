package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.turma.AtualizarTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.ConfigurarCriterioTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.ConfigurarRubricaTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.CriarTurmaDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.repository.*;
import com.Wonderwall.tutoria.util.LinkAcessoBuilder;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TurmaServiceComplementarTest {

    @Mock TurmaRepository turmaRepository;
    @Mock TurmaCriterioConfigRepository turmaCriterioConfigRepository;
    @Mock ModeloEstruturalRepository modeloEstruturalRepository;
    @Mock UserRepository usuarioRepository;
    @Mock LinkAcessoBuilder linkAcessoBuilder;
    @Mock InscricaoRepository inscricaoRepository;
    @InjectMocks TurmaService turmaService;

    private Usuario tutor;

    @BeforeEach
    void configurar() {
        tutor = usuario(Role.TUTOR);
        autenticar(tutor);
    }

    @AfterEach
    void limparContexto() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void deveCriarTurmaSemModeloEstruturalEComBonusPadrao() {
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(turmaRepository.existsByCodigoConvite(any())).thenReturn(false);
        when(turmaRepository.save(any())).thenAnswer(i -> { Turma t = i.getArgument(0); t.setId(UUID.randomUUID()); return t; });
        when(linkAcessoBuilder.montar(any())).thenReturn("http://localhost/entrar/codigo");

        var resposta = turmaService.criar(criarDTO(null, null, null));

        ArgumentCaptor<Turma> captor = ArgumentCaptor.forClass(Turma.class);
        verify(turmaRepository).save(captor.capture());
        assertSame(tutor, captor.getValue().getProfessor());
        assertEquals(BigDecimal.ONE, captor.getValue().getBonusPapelMaximo());
        assertTrue(captor.getValue().getAtiva());
        assertNull(resposta.modeloId());
        verifyNoInteractions(modeloEstruturalRepository);
    }

    @Test
    void adminDeveInformarProfessorAoCriarTurma() {
        Usuario admin = usuario(Role.ADMIN);
        autenticar(admin);
        when(usuarioRepository.findById(admin.getId())).thenReturn(Optional.of(admin));

        var erro = assertThrows(RegraDeNegocioException.class,
                () -> turmaService.criar(criarDTO(null, null, null)));

        assertEquals("Administradores devem informar o ID do professor.", erro.getMessage());
        verify(turmaRepository, never()).save(any());
    }

    @Test
    void adminNaoDeveAtribuirTurmaAAluno() {
        Usuario admin = usuario(Role.ADMIN);
        Usuario aluno = usuario(Role.ALUNO);
        autenticar(admin);
        when(usuarioRepository.findById(admin.getId())).thenReturn(Optional.of(admin));
        when(usuarioRepository.findById(aluno.getId())).thenReturn(Optional.of(aluno));

        var erro = assertThrows(RegraDeNegocioException.class,
                () -> turmaService.criar(criarDTO(null, null, aluno.getId())));

        assertEquals("O usuário informado não possui o perfil de professor.", erro.getMessage());
    }

    @Test
    void alunoNaoDeveCriarTurma() {
        Usuario aluno = usuario(Role.ALUNO);
        autenticar(aluno);
        when(usuarioRepository.findById(aluno.getId())).thenReturn(Optional.of(aluno));

        assertThrows(AccessDeniedException.class, () -> turmaService.criar(criarDTO(null, null, null)));
    }

    @Test
    void naoDeveCriarTurmaComPeriodoInvertido() {
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        CriarTurmaDTO dto = new CriarTurmaDTO("Turma", "Disciplina", LocalDate.of(2026, 7, 1),
                LocalDate.of(2026, 1, 1), 60, null, null, null, 100d, 0d, 0d,
                BigDecimal.ONE, true, true);

        assertThrows(RegraDeNegocioException.class, () -> turmaService.criar(dto));
        verify(turmaRepository, never()).save(any());
    }

    @Test
    void naoDeveCriarComCriterioDuplicado() {
        ModeloEstrutural modelo = modeloComUmCriterio();
        UUID criterioId = modelo.getCriterios().getFirst().getId();
        List<ConfigurarCriterioTurmaDTO> duplicados = List.of(
                criterioDTO(criterioId, "50.00", null), criterioDTO(criterioId, "50.00", null));
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(modeloEstruturalRepository.findById(modelo.getId())).thenReturn(Optional.of(modelo));

        assertThrows(RegraDeNegocioException.class,
                () -> turmaService.criar(criarDTO(modelo, duplicados, null)));
    }

    @Test
    void deveAplicarModeloECopiarRubricasPadrao() {
        Turma turma = turma(tutor);
        ModeloEstrutural modelo = modeloComUmCriterio();
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));
        when(modeloEstruturalRepository.findById(modelo.getId())).thenReturn(Optional.of(modelo));

        turmaService.aplicarModeloEstruturalEmTurma(turma.getId(), modelo.getId());

        verify(turmaCriterioConfigRepository).deleteByTurmaId(turma.getId());
        ArgumentCaptor<TurmaCriterioConfig> captor = ArgumentCaptor.forClass(TurmaCriterioConfig.class);
        verify(turmaCriterioConfigRepository).save(captor.capture());
        assertEquals(new BigDecimal("100.00"), captor.getValue().getPeso());
        assertEquals(5, captor.getValue().getRubricas().size());
        assertEquals("Nível 1", captor.getValue().getRubricas().getFirst().getDescricaoCustomizada());
    }

    @Test
    void naoDeveAplicarModeloQuandoConfiguracaoEstaBloqueada() {
        Turma turma = turma(tutor);
        turma.setBloqueada(true);
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));

        assertThrows(RegraDeNegocioException.class,
                () -> turmaService.aplicarModeloEstruturalEmTurma(turma.getId(), UUID.randomUUID()));
        verify(turmaCriterioConfigRepository, never()).deleteByTurmaId(any());
    }

    @Test
    void outroTutorNaoDeveAplicarModelo() {
        Turma turma = turma(usuario(Role.TUTOR));
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));

        assertThrows(AutorizacaoInvalidaException.class,
                () -> turmaService.aplicarModeloEstruturalEmTurma(turma.getId(), UUID.randomUUID()));
    }

    @Test
    void deveBuscarConfiguracaoOrdenada() {
        Turma turma = turma(tutor);
        ModeloEstrutural modelo = modeloComUmCriterio();
        CriterioModelo primeiro = modelo.getCriterios().getFirst();
        CriterioModelo segundo = criterio("Segundo", 2, modelo);
        TurmaCriterioConfig c2 = config(turma, segundo, new BigDecimal("40"));
        TurmaCriterioConfig c1 = config(turma, primeiro, new BigDecimal("60"));
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));
        when(turmaCriterioConfigRepository.findByTurmaId(turma.getId())).thenReturn(List.of(c2, c1));

        var resposta = turmaService.buscarConfiguracaoAvaliacao(turma.getId());

        assertEquals(List.of(primeiro.getId(), segundo.getId()),
                resposta.stream().map(r -> r.criterioModeloId()).toList());
    }

    @Test
    void deveListarSomenteMinhasTurmasAtivas() {
        TurmaListProjection projecao = mock(TurmaListProjection.class);
        when(projecao.getId()).thenReturn(UUID.randomUUID());
        when(projecao.getProfessorId()).thenReturn(tutor.getId());
        when(projecao.getAtiva()).thenReturn(true);
        when(projecao.getBloqueada()).thenReturn(false);
        when(turmaRepository.findActiveByProfessorForList(eq(tutor.getId()), any()))
                .thenReturn(new PageImpl<>(List.of(projecao)));

        var pagina = turmaService.listarMinhasTurmas(false, PageRequest.of(0, 10));

        assertEquals(1, pagina.getTotalElements());
        verify(turmaRepository, never()).findByProfessorForList(any(), any());
    }

    @Test
    void tutorDeveBuscarTurmaPropria() {
        Turma turma = turma(tutor);
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));

        assertEquals(turma.getId(), turmaService.buscarPorId(turma.getId()).id());
    }

    @Test
    void tutorNaoDeveBuscarTurmaDeOutroTutor() {
        Turma turma = turma(usuario(Role.TUTOR));
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));

        assertThrows(AutorizacaoInvalidaException.class, () -> turmaService.buscarPorId(turma.getId()));
    }

    @Test
    void alunoInscritoDeveBuscarTurma() {
        Usuario aluno = usuario(Role.ALUNO);
        Turma turma = turma(tutor);
        autenticar(aluno);
        when(usuarioRepository.findById(aluno.getId())).thenReturn(Optional.of(aluno));
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(aluno.getId(), turma.getId())).thenReturn(true);

        assertEquals(turma.getId(), turmaService.buscarPorId(turma.getId()).id());
    }

    @Test
    void alunoNaoInscritoNaoDeveBuscarTurma() {
        Usuario aluno = usuario(Role.ALUNO);
        Turma turma = turma(tutor);
        autenticar(aluno);
        when(usuarioRepository.findById(aluno.getId())).thenReturn(Optional.of(aluno));
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));

        assertThrows(AutorizacaoInvalidaException.class, () -> turmaService.buscarPorId(turma.getId()));
    }

    @Test
    void deveAtualizarDadosBasicosDaTurma() {
        Turma turma = turma(tutor);
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(turmaRepository.save(turma)).thenReturn(turma);

        var resposta = turmaService.atualizar(turma.getId(), atualizarDTO(null, null));

        assertEquals("Turma atualizada", turma.getNome());
        assertEquals(new BigDecimal("1.50"), turma.getBonusPapelMaximo());
        assertEquals(turma.getId(), resposta.id());
    }

    @Test
    void naoDeveTrocarModeloQuandoTurmaEstaBloqueada() {
        Turma turma = turma(tutor);
        turma.setBloqueada(true);
        ModeloEstrutural atual = modeloComUmCriterio();
        ModeloEstrutural novo = modeloComUmCriterio();
        TurmaCriterioConfig configAtual = config(turma, atual.getCriterios().getFirst(), BigDecimal.valueOf(100));
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(turmaCriterioConfigRepository.findByTurmaId(turma.getId())).thenReturn(List.of(configAtual));

        assertThrows(RegraDeNegocioException.class,
                () -> turmaService.atualizar(turma.getId(), atualizarDTO(List.of(
                        criterioDTO(novo.getCriterios().getFirst().getId(), "100", null)), novo.getId())));
    }

    @Test
    void deveInativarTurmaAtiva() {
        Turma turma = turma(tutor);
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));

        turmaService.inativar(turma.getId());

        assertFalse(turma.getAtiva());
        verify(turmaRepository).save(turma);
    }

    @Test
    void naoDeveInativarTurmaJaInativa() {
        Turma turma = turma(tutor);
        turma.setAtiva(false);
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));

        assertThrows(RegraDeNegocioException.class, () -> turmaService.inativar(turma.getId()));
    }

    @Test
    void deveExcluirTurmaInativaESeusVinculos() {
        Turma turma = turma(tutor);
        turma.setAtiva(false);
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));

        turmaService.deletar(turma.getId());

        verify(turmaCriterioConfigRepository).deleteByTurmaId(turma.getId());
        verify(inscricaoRepository).deleteByTurma_Id(turma.getId());
        verify(turmaRepository).delete(turma);
    }

    @Test
    void naoDeveExcluirTurmaAtiva() {
        Turma turma = turma(tutor);
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));

        assertThrows(RegraDeNegocioException.class, () -> turmaService.deletar(turma.getId()));
        verify(turmaRepository, never()).delete(any());
    }

    private Usuario usuario(Role role) {
        Usuario usuario = new Usuario();
        usuario.setId(UUID.randomUUID());
        usuario.setTipo(role);
        usuario.setNome(role.name());
        return usuario;
    }

    private void autenticar(Usuario usuario) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(usuario, null, usuario.getAuthorities()));
    }

    private Turma turma(Usuario professor) {
        Turma turma = new Turma();
        turma.setId(UUID.randomUUID());
        turma.setNome("Turma original");
        turma.setNomeDisciplina("Disciplina");
        turma.setProfessor(professor);
        turma.setAtiva(true);
        turma.setBloqueada(false);
        turma.setCodigoConvite("ABC123");
        turma.setDataInicioPeriodo(LocalDate.of(2026, 1, 1));
        turma.setDataFimPeriodo(LocalDate.of(2026, 6, 1));
        turma.setCargaHoraria(60);
        turma.setPesoTutor(100d);
        turma.setPesoAutovaliacao(0d);
        turma.setPesoAvaliacaoPares(0d);
        turma.setBonusPapelMaximo(BigDecimal.ONE);
        turma.setAutoavaliacao(true);
        turma.setAvaliacaoPares(true);
        return turma;
    }

    private CriarTurmaDTO criarDTO(ModeloEstrutural modelo, List<ConfigurarCriterioTurmaDTO> criterios, UUID professorId) {
        return new CriarTurmaDTO("Turma", "Disciplina", LocalDate.of(2026, 1, 1),
                LocalDate.of(2026, 6, 1), 60, professorId, modelo == null ? null : modelo.getId(),
                criterios, 100d, 0d, 0d, null, true, true);
    }

    private AtualizarTurmaDTO atualizarDTO(List<ConfigurarCriterioTurmaDTO> criterios, UUID modeloId) {
        return new AtualizarTurmaDTO("Turma atualizada", LocalDate.of(2026, 1, 1),
                LocalDate.of(2026, 7, 1), 80, 80d, 10d, 10d, new BigDecimal("1.50"),
                true, false, true, criterios, modeloId);
    }

    private ModeloEstrutural modeloComUmCriterio() {
        ModeloEstrutural modelo = new ModeloEstrutural();
        modelo.setId(UUID.randomUUID());
        modelo.setNome("Modelo");
        modelo.setCriterios(new ArrayList<>());
        modelo.getCriterios().add(criterio("Participação", 1, modelo));
        return modelo;
    }

    private CriterioModelo criterio(String nome, int ordem, ModeloEstrutural modelo) {
        CriterioModelo criterio = new CriterioModelo();
        criterio.setId(UUID.randomUUID());
        criterio.setNomeCriterio(nome);
        criterio.setDescricaoBase(nome);
        criterio.setPesoPadrao(new BigDecimal("100.00"));
        criterio.setOrdem(ordem);
        criterio.setAtivo(true);
        criterio.setModeloEstrutural(modelo);
        criterio.setRubricas(new ArrayList<>());
        for (int nivel = 1; nivel <= 5; nivel++) {
            RubricaModelo rubrica = new RubricaModelo();
            rubrica.setId(UUID.randomUUID());
            rubrica.setNivelOrdem(nivel);
            rubrica.setPercentual(BigDecimal.valueOf((nivel - 1) * 25L));
            rubrica.setDescricaoPadrao("Nível " + nivel);
            rubrica.setCriterioModelo(criterio);
            criterio.getRubricas().add(rubrica);
        }
        return criterio;
    }

    private TurmaCriterioConfig config(Turma turma, CriterioModelo criterio, BigDecimal peso) {
        TurmaCriterioConfig config = new TurmaCriterioConfig();
        config.setId(UUID.randomUUID());
        config.setTurma(turma);
        config.setCriterioModelo(criterio);
        config.setPeso(peso);
        config.setRubricas(new ArrayList<>());
        return config;
    }

    private ConfigurarCriterioTurmaDTO criterioDTO(UUID id, String peso,
                                                    List<ConfigurarRubricaTurmaDTO> rubricas) {
        return new ConfigurarCriterioTurmaDTO(id, new BigDecimal(peso), false, rubricas);
    }
}
