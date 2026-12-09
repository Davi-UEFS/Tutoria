package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.turma.ConfigurarCriterioTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.CriarTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.AtualizarTurmaDTO;
import com.Wonderwall.tutoria.entity.CriterioModelo;
import com.Wonderwall.tutoria.entity.ModeloEstrutural;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.TurmaCriterioConfig;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.repository.ModeloEstruturalRepository;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.TurmaCriterioConfigRepository;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.util.LinkAcessoBuilder;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TurmaServiceTest {

    @Mock
    private TurmaRepository turmaRepository;

    @Mock
    private TurmaCriterioConfigRepository turmaCriterioConfigRepository;

    @Mock
    private ModeloEstruturalRepository modeloEstruturalRepository;

    @Mock
    private UserRepository usuarioRepository;

    @Mock
    private LinkAcessoBuilder linkAcessoBuilder;

    @Mock
    private InscricaoRepository inscricaoRepository;

    @InjectMocks
    private TurmaService turmaService;

    @Test
    void deveListarTurmasComIdExplicitoSemContextoDeSeguranca() {
        UUID tutorId = UUID.randomUUID();
        var pagina = org.springframework.data.domain.PageRequest.of(0, 20);
        when(turmaRepository.findActiveByProfessorForList(tutorId, pagina))
                .thenReturn(org.springframework.data.domain.Page.empty(pagina));

        assertEquals(0, turmaService.listarMinhasTurmas(tutorId, false, pagina).getTotalElements());
        verify(turmaRepository).findActiveByProfessorForList(tutorId, pagina);
    }

    @Test
    void deveManterRestricaoDeDonoAoConsultarComIdExplicito() {
        Usuario tutor = new Usuario();
        tutor.setId(UUID.randomUUID());
        tutor.setTipo(Role.TUTOR);
        Usuario outroTutor = new Usuario();
        outroTutor.setId(UUID.randomUUID());
        Turma turma = new Turma();
        turma.setId(UUID.randomUUID());
        turma.setProfessor(outroTutor);
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));

        assertThrows(com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException.class,
                () -> turmaService.buscarPorId(turma.getId(), tutor.getId()));
    }

    @Test
    void deveSalvarOsPesosConfiguradosNosCriteriosDaTurma() {
        Usuario tutor = criarTutor();
        ModeloEstrutural modelo = modeloComDoisCriterios();
        prepararCriacao(tutor, modelo);
        when(linkAcessoBuilder.montar(any())).thenReturn("http://localhost/entrar/ABC123");
        when(turmaRepository.existsByCodigoConvite(any())).thenReturn(false);
        when(turmaRepository.save(any())).thenAnswer(invocacao -> {
            Turma turma = invocacao.getArgument(0);
            turma.setId(UUID.randomUUID());
            return turma;
        });

        var resposta = turmaService.criar(criarTurmaDTO(modelo, "40.00", "60.00"), tutor.getId());
        assertEquals(tutor.getId(), resposta.professorId());
        assertNotNull(resposta.codigoConvite());
        assertNotNull(resposta.linkAcesso());

        org.mockito.ArgumentCaptor<TurmaCriterioConfig> configuracaoCaptor =
                org.mockito.ArgumentCaptor.forClass(TurmaCriterioConfig.class);
        verify(turmaCriterioConfigRepository, org.mockito.Mockito.times(2)).save(configuracaoCaptor.capture());

        List<TurmaCriterioConfig> configuracoes = configuracaoCaptor.getAllValues();
        assertEquals(List.of(new BigDecimal("40.00"), new BigDecimal("60.00")),
                configuracoes.stream().map(TurmaCriterioConfig::getPeso).toList());
    }

    @Test
    void naoDeveCriarQuandoPesosDosCriteriosNaoSomamCem() {
        Usuario tutor = criarTutor();
        ModeloEstrutural modelo = modeloComDoisCriterios();
        prepararCriacao(tutor, modelo);

        RegraDeNegocioException exception = assertThrows(RegraDeNegocioException.class, () ->
                turmaService.criar(criarTurmaDTO(modelo, "30.00", "30.00"), tutor.getId())
        );

        assertEquals("A soma dos pesos dos critérios deve ser 0% ou exatamente 100%.", exception.getMessage());
        verify(turmaRepository, never()).save(any());
    }

    @Test
    void naoDeveCriarQuandoUmCriterioDoModeloNaoFoiConfigurado() {
        Usuario tutor = criarTutor();
        ModeloEstrutural modelo = modeloComDoisCriterios();
        prepararCriacao(tutor, modelo);

        CriarTurmaDTO dados = criarTurmaDTO(modelo, "100.00", null);

        RegraDeNegocioException exception = assertThrows(RegraDeNegocioException.class, () -> turmaService.criar(dados, tutor.getId()));

        assertEquals("Informe exatamente uma vez o peso de cada critério do modelo.", exception.getMessage());
        verify(turmaRepository, never()).save(any());
    }

    @Test
    void deveConsultarDetalhesDoDonoSemContextoDeSeguranca() {
        Usuario tutor = criarTutor();
        Turma turma = prepararTurma(tutor);
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(linkAcessoBuilder.montar(turma.getCodigoConvite())).thenReturn("http://localhost/entrar/ABC123");

        var resposta = turmaService.buscarPorId(turma.getId(), tutor.getId());

        assertEquals(turma.getId(), resposta.id());
        assertEquals("ABC123", resposta.codigoConvite());
        assertEquals("http://localhost/entrar/ABC123", resposta.linkAcesso());
    }

    @Test
    void deveOcultarCodigoDeConviteDoAlunoMatriculado() {
        Usuario tutor = criarTutor();
        Turma turma = prepararTurma(tutor);
        Usuario aluno = new Usuario();
        aluno.setId(UUID.randomUUID());
        aluno.setTipo(Role.ALUNO);
        when(usuarioRepository.findById(aluno.getId())).thenReturn(Optional.of(aluno));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(aluno.getId(), turma.getId())).thenReturn(true);

        var resposta = turmaService.buscarPorId(turma.getId(), aluno.getId());

        assertEquals(turma.getId(), resposta.id());
        assertNull(resposta.codigoConvite());
        assertNull(resposta.linkAcesso());
    }

    @Test
    void deveAtualizarTurmaERetornarRespostaSemContextoDeSeguranca() {
        Usuario tutor = criarTutor();
        Turma turma = prepararTurma(tutor);
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(turmaRepository.save(any())).thenAnswer(invocacao -> invocacao.getArgument(0));
        var dados = new AtualizarTurmaDTO("Turma atualizada", "Disciplina atualizada", LocalDate.of(2027, 3, 1),
                LocalDate.of(2027, 6, 30), 60, 100.0, 0.0, 0.0, BigDecimal.ONE,
                false, false, true, null, null);

        var resposta = turmaService.atualizar(turma.getId(), dados, tutor.getId());

        assertEquals("Turma atualizada", resposta.nome());
        assertEquals("Disciplina atualizada", resposta.nomeDisciplina());
        assertEquals(tutor.getId(), resposta.professorId());
        assertEquals("ABC123", resposta.codigoConvite());
    }

    private Turma prepararTurma(Usuario tutor) {
        Turma turma = new Turma();
        turma.setId(UUID.randomUUID());
        turma.setProfessor(tutor);
        turma.setCodigoConvite("ABC123");
        when(turmaRepository.findById(turma.getId())).thenReturn(Optional.of(turma));
        return turma;
    }

    private Usuario criarTutor() {
        Usuario tutor = new Usuario();
        tutor.setId(UUID.randomUUID());
        tutor.setTipo(Role.TUTOR);
        return tutor;
    }

    private void prepararCriacao(Usuario tutor, ModeloEstrutural modelo) {
        when(usuarioRepository.findById(tutor.getId())).thenReturn(Optional.of(tutor));
        when(modeloEstruturalRepository.findById(modelo.getId())).thenReturn(Optional.of(modelo));
    }

    private ModeloEstrutural modeloComDoisCriterios() {
        ModeloEstrutural modelo = new ModeloEstrutural();
        modelo.setId(UUID.randomUUID());
        modelo.setCriterios(new ArrayList<>());
        modelo.getCriterios().add(criterioModelo("Participação", 1));
        modelo.getCriterios().add(criterioModelo("Projeto", 2));
        return modelo;
    }

    private CriterioModelo criterioModelo(String nome, int ordem) {
        CriterioModelo criterioModelo = new CriterioModelo();
        criterioModelo.setId(UUID.randomUUID());
        criterioModelo.setNomeCriterio(nome);
        criterioModelo.setDescricaoBase("Descrição de " + nome);
        criterioModelo.setOrdem(ordem);
        criterioModelo.setAtivo(true);
        return criterioModelo;
    }

    private CriarTurmaDTO criarTurmaDTO(ModeloEstrutural modelo, String pesoPrimeiro, String pesoSegundo) {
        List<ConfigurarCriterioTurmaDTO> criterios = new ArrayList<>();
        criterios.add(new ConfigurarCriterioTurmaDTO(
                modelo.getCriterios().get(0).getId(), new BigDecimal(pesoPrimeiro), false, null
        ));
        if (pesoSegundo != null) {
            criterios.add(new ConfigurarCriterioTurmaDTO(
                    modelo.getCriterios().get(1).getId(), new BigDecimal(pesoSegundo), false, null
            ));
        }

        return new CriarTurmaDTO(
                "Turma A", "Algoritmos", LocalDate.of(2026, 1, 1), LocalDate.of(2026, 6, 1),
                60, null, modelo.getId(), criterios, 100.0, 0.0, 0.0,
                BigDecimal.ONE, true, true
        );
    }
}
