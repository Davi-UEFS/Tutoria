package com.Wonderwall.tutoria.mapper;

import com.Wonderwall.tutoria.entity.CriterioModelo;
import com.Wonderwall.tutoria.entity.ModeloEstrutural;
import com.Wonderwall.tutoria.entity.TurmaCriterioConfig;
import com.Wonderwall.tutoria.entity.TurmaRubricaConfig;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class ModeloMapperTest {

    private final ModeloMapper mapper = Mappers.getMapper(ModeloMapper.class);

    @Test
    void deveMapearDadosBasicosDoModelo() {
        ModeloEstrutural modelo = new ModeloEstrutural();
        modelo.setId(UUID.randomUUID());
        modelo.setNome("Modelo de Engenharia");
        modelo.setCodigoDisciplina("EXA123");

        var resposta = mapper.toResponse(modelo);

        assertEquals(modelo.getId(), resposta.id());
        assertEquals("Modelo de Engenharia", resposta.nome());
        assertEquals("EXA123", resposta.codigoDisciplina());
        assertNull(resposta.criterios());
        assertNull(resposta.quantidadeCriterios());
    }

    @Test
    void deveMapearCriterioConfiguradoComPesoCustomizado() {
        CriterioModelo criterio = criterio();
        TurmaCriterioConfig config = new TurmaCriterioConfig();
        config.setCriterioModelo(criterio);
        config.setPeso(new BigDecimal("75.00"));
        config.setRubricas(List.of(rubrica(1, "Insuficiente"), rubrica(5, "Excelente")));

        var resposta = mapper.toResponse(config);

        assertEquals(criterio.getId(), resposta.id());
        assertEquals("Participação", resposta.nome());
        assertEquals(new BigDecimal("75.00"), resposta.pesoPadrao());
        assertEquals("Descrição base", resposta.descricao());
        assertEquals("Insuficiente", resposta.rubrica().p0());
        assertEquals("Excelente", resposta.rubrica().p100());
    }

    @Test
    void deveOrganizarRubricasPeloNivelMesmoForaDeOrdem() {
        var resposta = mapper.toRubricaResponse(List.of(
                rubrica(5, "100"), rubrica(3, "50"), rubrica(1, "0"),
                rubrica(4, "75"), rubrica(2, "25")));

        assertEquals("0", resposta.p0());
        assertEquals("25", resposta.p25());
        assertEquals("50", resposta.p50());
        assertEquals("75", resposta.p75());
        assertEquals("100", resposta.p100());
    }

    @Test
    void deveManterNulosParaNiveisAusentesEIgnorarNivelDesconhecido() {
        var resposta = mapper.toRubricaResponse(List.of(rubrica(2, "25"), rubrica(9, "ignorar")));

        assertNull(resposta.p0());
        assertEquals("25", resposta.p25());
        assertNull(resposta.p50());
        assertNull(resposta.p75());
        assertNull(resposta.p100());
    }

    private CriterioModelo criterio() {
        CriterioModelo criterio = new CriterioModelo();
        criterio.setId(UUID.randomUUID());
        criterio.setNomeCriterio("Participação");
        criterio.setDescricaoBase("Descrição base");
        return criterio;
    }

    private TurmaRubricaConfig rubrica(int nivel, String descricao) {
        TurmaRubricaConfig rubrica = new TurmaRubricaConfig();
        rubrica.setNivelOrdem(nivel);
        rubrica.setDescricaoCustomizada(descricao);
        return rubrica;
    }
}
