package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.turma.ConfigurarCriterioTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.CriarTurmaDTO;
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
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.List;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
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

    @AfterEach
    void limparAutenticacao() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void deveSalvarOsPesosConfiguradosNosCriteriosDaTurma() {
        Usuario tutor = autenticarTutor();
        ModeloEstrutural modelo = modeloComDoisCriterios();
        prepararCriacao(tutor, modelo);
        when(linkAcessoBuilder.montar(any())).thenReturn("http://localhost/entrar/ABC123");
        when(turmaRepository.existsByCodigoConvite(any())).thenReturn(false);
        when(turmaRepository.save(any())).thenAnswer(invocacao -> {
            Turma turma = invocacao.getArgument(0);
            turma.setId(UUID.randomUUID());
            return turma;
        });

        turmaService.criar(criarTurmaDTO(modelo, "40.00", "60.00"));

        org.mockito.ArgumentCaptor<TurmaCriterioConfig> configuracaoCaptor =
                org.mockito.ArgumentCaptor.forClass(TurmaCriterioConfig.class);
        verify(turmaCriterioConfigRepository, org.mockito.Mockito.times(2)).save(configuracaoCaptor.capture());

        List<TurmaCriterioConfig> configuracoes = configuracaoCaptor.getAllValues();
        assertEquals(List.of(new BigDecimal("40.00"), new BigDecimal("60.00")),
                configuracoes.stream().map(TurmaCriterioConfig::getPeso).toList());
    }

    @Test
    void naoDeveCriarQuandoPesosDosCriteriosNaoSomamCem() {
        Usuario tutor = autenticarTutor();
        ModeloEstrutural modelo = modeloComDoisCriterios();
        prepararCriacao(tutor, modelo);

        RegraDeNegocioException exception = assertThrows(RegraDeNegocioException.class, () ->
                turmaService.criar(criarTurmaDTO(modelo, "30.00", "30.00"))
        );

        assertEquals("A soma dos pesos dos critérios deve ser 0% ou exatamente 100%.", exception.getMessage());
        verify(turmaRepository, never()).save(any());
    }

    @Test
    void naoDeveCriarQuandoUmCriterioDoModeloNaoFoiConfigurado() {
        Usuario tutor = autenticarTutor();
        ModeloEstrutural modelo = modeloComDoisCriterios();
        prepararCriacao(tutor, modelo);

        CriarTurmaDTO dados = criarTurmaDTO(modelo, "100.00", null);

        RegraDeNegocioException exception = assertThrows(RegraDeNegocioException.class, () -> turmaService.criar(dados));

        assertEquals("Informe exatamente uma vez o peso de cada critério do modelo.", exception.getMessage());
        verify(turmaRepository, never()).save(any());
    }

    private Usuario autenticarTutor() {
        Usuario tutor = new Usuario();
        tutor.setId(UUID.randomUUID());
        tutor.setTipo(Role.TUTOR);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(tutor, null, tutor.getAuthorities())
        );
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
