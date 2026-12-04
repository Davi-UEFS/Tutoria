package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.CriterioModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.ModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.RubricaModeloCadastroDTO;
import com.Wonderwall.tutoria.entity.ModeloEstrutural;
import com.Wonderwall.tutoria.entity.CriterioModelo;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.TurmaCriterioConfig;
import com.Wonderwall.tutoria.entity.RubricaModelo;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.ModeloEstruturalRepository;
import com.Wonderwall.tutoria.repository.TurmaCriterioConfigRepository;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import com.Wonderwall.tutoria.mapper.ModeloMapper;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ModeloServiceTest {

    private static final String DISCIPLINA = "EXA616 - EMPREENDEDORISMO";

    @Mock
    ModeloEstruturalRepository modeloEstruturalRepository;

    @Mock
    TurmaCriterioConfigRepository turmaCriterioConfigRepository;

    @Mock
    TurmaRepository turmaRepository;

    @Mock
    ModeloMapper modeloMapper;

    @InjectMocks
    ModeloService modeloService;

    @Test
    void deveCadastrarModeloComCriteriosERubricas() {
        when(modeloEstruturalRepository.save(any())).thenAnswer(invocacao -> invocacao.getArgument(0));

        var resposta = modeloService.cadastrarModelo(modeloValido());

        ArgumentCaptor<ModeloEstrutural> modeloCaptor = ArgumentCaptor.forClass(ModeloEstrutural.class);
        verify(modeloEstruturalRepository).save(modeloCaptor.capture());

        ModeloEstrutural modelo = modeloCaptor.getValue();
        assertEquals("Modelo padrão", modelo.getNome());
        assertEquals(DISCIPLINA, modelo.getCodigoDisciplina());
        assertEquals(2, modelo.getCriterios().size());
        assertEquals("Participação", modelo.getCriterios().getFirst().getNomeCriterio());
        assertEquals(1, modelo.getCriterios().getFirst().getOrdem());
        assertTrue(modelo.getCriterios().getFirst().isAtivo());
        assertEquals(5, modelo.getCriterios().getFirst().getRubricas().size());
        assertEquals(new BigDecimal("0"), modelo.getCriterios().getFirst().getRubricas().getFirst().getPercentual());
        assertEquals(new BigDecimal("100.00"), modelo.getCriterios().getFirst().getRubricas().getLast().getPercentual());
        assertEquals(modelo, modelo.getCriterios().getFirst().getModeloEstrutural());
        assertEquals(DISCIPLINA, resposta.codigoDisciplina());
        assertEquals(2, resposta.quantidadeCriterios());
        assertEquals("Não atende", resposta.criterios().getFirst().rubrica().p0());
    }

    @Test
    void naoDeveCadastrarSegundoModeloParaMesmaDisciplina() {
        when(modeloEstruturalRepository.existsByCodigoDisciplinaIgnoreCaseAndAtivoTrue(DISCIPLINA)).thenReturn(true);

        RegraDeNegocioException exception = assertThrows(
                RegraDeNegocioException.class,
                () -> modeloService.cadastrarModelo(modeloValido())
        );

        assertEquals("Já existe um modelo cadastrado para esta disciplina", exception.getMessage());
        verify(modeloEstruturalRepository, never()).save(any());
    }

    @Test
    void deveAtualizarModeloExistente() {
        UUID id = UUID.randomUUID();

        ModeloEstrutural existente = new ModeloEstrutural();
        existente.setId(id);
        existente.setNome("Modelo antigo");
        existente.setCodigoDisciplina(DISCIPLINA);

        when(modeloEstruturalRepository.findById(id))
                .thenReturn(Optional.of(existente));

        when(turmaCriterioConfigRepository
                .existsByCriterioModeloModeloEstruturalId(id))
                .thenReturn(false);

        when(modeloEstruturalRepository.save(existente))
                .thenReturn(existente);

        var resposta = modeloService.atualizarModelo(
                id,
                modeloValido()
        );

        assertEquals("Modelo padrão", existente.getNome());
        assertEquals(2, existente.getCriterios().size());
        assertEquals(id, resposta.id());

        verify(modeloEstruturalRepository).save(existente);
    }

    @Test
    void deveRetornar404AoBuscarModeloInexistente() {
        UUID id = UUID.randomUUID();
        when(modeloEstruturalRepository.findById(id)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> modeloService.buscarModeloPorId(id));
    }

    @Test
    void naoDeveCadastrarQuandoPesosNaoSomamCem() {
        ModeloCadastroDTO dados = new ModeloCadastroDTO(
                "Modelo padrão",
                DISCIPLINA,
                List.of(criterio("Participação", "40.00"), criterio("Metas", "40.00"))
        );

        RegraDeNegocioException exception = assertThrows(
                RegraDeNegocioException.class,
                () -> modeloService.cadastrarModelo(dados)
        );

        assertEquals("A soma dos pesos padrão dos critérios deve ser 100%", exception.getMessage());
        verify(modeloEstruturalRepository, never()).save(any());
    }

    @Test
    void deveListarSomenteModelosAtivosSemFiltro() {
        ModeloEstrutural modelo = modeloCompleto();
        PageRequest pagina = PageRequest.of(0, 10);
        when(modeloEstruturalRepository.findByAtivoTrue(pagina))
                .thenReturn(new PageImpl<>(List.of(modelo)));

        var resposta = modeloService.listarModelos("  ", pagina);

        assertEquals(1, resposta.getTotalElements());
        assertEquals(DISCIPLINA, resposta.getContent().getFirst().codigoDisciplina());
        verify(modeloEstruturalRepository).findByAtivoTrue(pagina);
    }

    @Test
    void deveListarModelosFiltrandoTermoNormalizado() {
        PageRequest pagina = PageRequest.of(0, 10);
        when(modeloEstruturalRepository
                .findByAtivoTrueAndNomeContainingIgnoreCaseOrAtivoTrueAndCodigoDisciplinaContainingIgnoreCase(
                        "EXA616", "EXA616", pagina))
                .thenReturn(new PageImpl<>(List.of(modeloCompleto())));

        var resposta = modeloService.listarModelos("  EXA616  ", pagina);

        assertEquals(1, resposta.getTotalElements());
    }

    @Test
    void naoDeveBuscarConfiguracaoDeTurmaInexistente() {
        UUID turmaId = UUID.randomUUID();
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.empty());

        assertThrows(EntityNotFoundException.class,
                () -> modeloService.buscarModeloConfiguradoDaTurma(turmaId));
    }

    @Test
    void naoDeveBuscarTurmaSemConfiguracaoDeAvaliacao() {
        UUID turmaId = UUID.randomUUID();
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(new Turma()));
        when(turmaCriterioConfigRepository.findByTurmaId(turmaId)).thenReturn(List.of());

        assertThrows(RegraDeNegocioException.class,
                () -> modeloService.buscarModeloConfiguradoDaTurma(turmaId));
    }

    @Test
    void deveBuscarConfiguracaoCompletaOrdenadaDaTurma() {
        UUID turmaId = UUID.randomUUID();
        ModeloEstrutural modelo = modeloCompleto();
        CriterioModelo primeiro = modelo.getCriterios().getFirst();
        CriterioModelo segundo = modelo.getCriterios().getLast();
        TurmaCriterioConfig configSegundo = config(segundo);
        TurmaCriterioConfig configPrimeiro = config(primeiro);

        var dtoPrimeiro = new com.Wonderwall.tutoria.dto.response.CriterioModeloResponseDTO(
                primeiro.getId(), primeiro.getNomeCriterio(), primeiro.getPesoPadrao(), primeiro.getDescricaoBase(), null);
        var dtoSegundo = new com.Wonderwall.tutoria.dto.response.CriterioModeloResponseDTO(
                segundo.getId(), segundo.getNomeCriterio(), segundo.getPesoPadrao(), segundo.getDescricaoBase(), null);

        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(new Turma()));
        when(turmaCriterioConfigRepository.findByTurmaId(turmaId))
                .thenReturn(List.of(configSegundo, configPrimeiro));
        when(modeloMapper.toResponse(configPrimeiro)).thenReturn(dtoPrimeiro);
        when(modeloMapper.toResponse(configSegundo)).thenReturn(dtoSegundo);

        var resposta = modeloService.buscarModeloConfiguradoDaTurma(turmaId);

        assertEquals(modelo.getId(), resposta.id());
        assertEquals(List.of(dtoPrimeiro, dtoSegundo), resposta.criterios());
    }

    @Test
    void naoDeveAtualizarModeloJaUtilizadoPorTurma() {
        ModeloEstrutural modelo = modeloCompleto();
        when(modeloEstruturalRepository.findById(modelo.getId())).thenReturn(Optional.of(modelo));
        when(turmaCriterioConfigRepository.existsByCriterioModeloModeloEstruturalId(modelo.getId()))
                .thenReturn(true);

        assertThrows(RegraDeNegocioException.class,
                () -> modeloService.atualizarModelo(modelo.getId(), modeloValido()));
        verify(modeloEstruturalRepository, never()).save(any());
    }

    @Test
    void deveInativarModeloAoExcluir() {
        ModeloEstrutural modelo = modeloCompleto();
        when(modeloEstruturalRepository.findById(modelo.getId())).thenReturn(Optional.of(modelo));

        modeloService.excluirModelo(modelo.getId());

        assertEquals(false, modelo.getAtivo());
    }

    @Test
    void deveBuscarModeloExistenteComCriteriosCompletos() {
        ModeloEstrutural modelo = modeloCompleto();
        when(modeloEstruturalRepository.findById(modelo.getId())).thenReturn(Optional.of(modelo));

        var resposta = modeloService.buscarModeloPorId(modelo.getId());

        assertEquals(modelo.getId(), resposta.id());
        assertEquals(2, resposta.quantidadeCriterios());
        assertEquals("Nível 1", resposta.criterios().getFirst().rubrica().p0());
        assertEquals("Nível 5", resposta.criterios().getFirst().rubrica().p100());
    }

    @Test
    void naoDeveAtualizarModeloComCodigoDeOutraDisciplinaAtiva() {
        ModeloEstrutural modelo = modeloCompleto();
        when(modeloEstruturalRepository.findById(modelo.getId())).thenReturn(Optional.of(modelo));
        when(turmaCriterioConfigRepository.existsByCriterioModeloModeloEstruturalId(modelo.getId()))
                .thenReturn(false);
        when(modeloEstruturalRepository
                .existsByCodigoDisciplinaIgnoreCaseAndAtivoTrueAndIdNot(DISCIPLINA, modelo.getId()))
                .thenReturn(true);

        assertThrows(RegraDeNegocioException.class,
                () -> modeloService.atualizarModelo(modelo.getId(), modeloValido()));
        verify(modeloEstruturalRepository, never()).save(any());
    }

    @Test
    void naoDeveExcluirModeloInexistente() {
        UUID id = UUID.randomUUID();
        when(modeloEstruturalRepository.findById(id)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> modeloService.excluirModelo(id));
    }

    @Test
    void deveRemoverEspacosDosDadosAoCadastrarModelo() {
        ModeloCadastroDTO dados = new ModeloCadastroDTO(
                "  Modelo padrão  ",
                "  " + DISCIPLINA + "  ",
                List.of(criterio("  Participação  ", "40.00"), criterio("  Metas  ", "60.00"))
        );
        when(modeloEstruturalRepository.save(any())).thenAnswer(invocacao -> invocacao.getArgument(0));

        var resposta = modeloService.cadastrarModelo(dados);

        assertEquals("Modelo padrão", resposta.nome());
        assertEquals(DISCIPLINA, resposta.codigoDisciplina());
        assertEquals("Participação", resposta.criterios().getFirst().nome());
        assertEquals("Descrição de   Participação", resposta.criterios().getFirst().descricao());
    }

    private ModeloEstrutural modeloCompleto() {
        ModeloEstrutural modelo = new ModeloEstrutural();
        modelo.setId(UUID.randomUUID());
        modelo.setNome("Modelo padrão");
        modelo.setCodigoDisciplina(DISCIPLINA);
        modelo.adicionarCriterio(criterioEntidade("Participação", 1, "40.00"));
        modelo.adicionarCriterio(criterioEntidade("Metas", 2, "60.00"));
        return modelo;
    }

    private CriterioModelo criterioEntidade(String nome, int ordem, String peso) {
        CriterioModelo criterio = new CriterioModelo();
        criterio.setId(UUID.randomUUID());
        criterio.setNomeCriterio(nome);
        criterio.setDescricaoBase("Descrição de " + nome);
        criterio.setPesoPadrao(new BigDecimal(peso));
        criterio.setOrdem(ordem);
        for (int nivel = 1; nivel <= 5; nivel++) {
            RubricaModelo rubrica = new RubricaModelo();
            rubrica.setNivelOrdem(nivel);
            rubrica.setDescricaoPadrao("Nível " + nivel);
            criterio.adicionarRubrica(rubrica);
        }
        return criterio;
    }

    private TurmaCriterioConfig config(CriterioModelo criterio) {
        TurmaCriterioConfig config = new TurmaCriterioConfig();
        config.setCriterioModelo(criterio);
        config.setPeso(criterio.getPesoPadrao());
        return config;
    }

    private ModeloCadastroDTO modeloValido() {
        return new ModeloCadastroDTO(
                "Modelo padrão",
                DISCIPLINA,
                List.of(criterio("Participação", "40.00"), criterio("Metas", "60.00"))
        );
    }

    private CriterioModeloCadastroDTO criterio(String nome, String peso) {
        return new CriterioModeloCadastroDTO(
                "id-do-front",
                nome,
                new BigDecimal(peso),
                "Descrição de " + nome,
                new RubricaModeloCadastroDTO(
                        "Não atende", "Atende pouco", "Atende parcialmente", "Atende bem", "Atende completamente"
                )
        );
    }
}
