package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.CriterioModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.ModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.RubricaModeloCadastroDTO;
import com.Wonderwall.tutoria.entity.CriterioModelo;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.repository.CriterioModeloRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;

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
    CriterioModeloRepository criterioModeloRepository;

    @InjectMocks
    ModeloService modeloService;

    @Test
    void deveCadastrarModeloComCriteriosERubricas() {
        ModeloCadastroDTO dados = modeloValido();

        when(criterioModeloRepository.saveAll(any())).thenAnswer(invocacao -> invocacao.getArgument(0));

        var resposta = modeloService.cadastrarModelo(dados);

        ArgumentCaptor<List<CriterioModelo>> criteriosCaptor = ArgumentCaptor.forClass(List.class);
        verify(criterioModeloRepository).saveAll(criteriosCaptor.capture());

        List<CriterioModelo> criterios = criteriosCaptor.getValue();
        assertEquals(2, criterios.size());
        assertEquals(DISCIPLINA, criterios.get(0).getCodigoDisciplina());
        assertEquals("Participação", criterios.get(0).getNomeCriterio());
        assertEquals(1, criterios.get(0).getOrdem());
        assertTrue(criterios.get(0).isAtivo());
        assertEquals(5, criterios.get(0).getRubricas().size());
        assertEquals(new BigDecimal("0"), criterios.get(0).getRubricas().get(0).getPercentual());
        assertEquals(new BigDecimal("100.00"), criterios.get(0).getRubricas().get(4).getPercentual());
        assertEquals(criterios.get(0), criterios.get(0).getRubricas().get(0).getCriterioModelo());
        assertEquals(DISCIPLINA, resposta.codigoDisciplina());
        assertEquals(2, resposta.criterios().size());
    }

    @Test
    void naoDeveCadastrarSegundoModeloParaMesmaDisciplina() {
        when(criterioModeloRepository.existsByCodigoDisciplinaIgnoreCase(DISCIPLINA)).thenReturn(true);

        RegraDeNegocioException exception = assertThrows(
                RegraDeNegocioException.class,
                () -> modeloService.cadastrarModelo(modeloValido())
        );

        assertEquals("Já existe um modelo cadastrado para esta disciplina", exception.getMessage());
        verify(criterioModeloRepository, never()).saveAll(any());
    }

    @Test
    void naoDeveCadastrarQuandoPesosNaoSomamCem() {
        ModeloCadastroDTO dados = new ModeloCadastroDTO(
                "Modelo ignorado",
                DISCIPLINA,
                List.of(
                        criterio("Participação", "40.00"),
                        criterio("Metas", "40.00")
                )
        );

        RegraDeNegocioException exception = assertThrows(
                RegraDeNegocioException.class,
                () -> modeloService.cadastrarModelo(dados)
        );

        assertEquals("A soma dos pesos padrão dos critérios deve ser 100%", exception.getMessage());
        verify(criterioModeloRepository, never()).saveAll(any());
    }

    private ModeloCadastroDTO modeloValido() {
        return new ModeloCadastroDTO(
                "Modelo ignorado",
                DISCIPLINA,
                List.of(
                        criterio("Participação", "40.00"),
                        criterio("Metas", "60.00")
                )
        );
    }

    private CriterioModeloCadastroDTO criterio(String nome, String peso) {
        return new CriterioModeloCadastroDTO(
                "id-do-front",
                nome,
                new BigDecimal(peso),
                "Descrição de " + nome,
                new RubricaModeloCadastroDTO(
                        "Não atende",
                        "Atende pouco",
                        "Atende parcialmente",
                        "Atende bem",
                        "Atende completamente"
                )
        );
    }
}
