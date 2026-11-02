package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.CriterioModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.ModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.RubricaModeloCadastroDTO;
import com.Wonderwall.tutoria.entity.ModeloEstrutural;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.ModeloEstruturalRepository;
import com.Wonderwall.tutoria.repository.TurmaCriterioConfigRepository;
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
