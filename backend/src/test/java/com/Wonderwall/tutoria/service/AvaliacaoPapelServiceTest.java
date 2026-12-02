package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AvaliacaoPapelServiceTest {

    private final AvaliacaoPapelService service = new AvaliacaoPapelService();

    @Test
    void calculaBonusProporcionalAoNivelSelecionado() {
        assertThat(service.calcularBonus(new BigDecimal("1.50"), 4))
                .isEqualByComparingTo("1.13");
    }

    @Test
    void deveCalcularBonusZero_quandoBonusMaximoForNuloOuZero() {
        assertThat(service.calcularBonus(null, 3)).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(service.calcularBonus(BigDecimal.ZERO, 3)).isEqualByComparingTo(BigDecimal.ZERO);
    }

    @Test
    void deveLancarExcecao_quandoNivelOrdemForInvalidoOuNulo() {
        assertThatThrownBy(() -> service.calcularBonus(BigDecimal.ONE, null))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Selecione uma rubrica válida para o desempenho no papel.");

        assertThatThrownBy(() -> service.calcularBonus(BigDecimal.ONE, 0))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Selecione uma rubrica válida para o desempenho no papel.");
    }

    @Test
    void retornaRubricasEspecificasParaCadaPapel() {
        assertThat(service.obterRubricas("Coordenador(a)"))
                .hasSize(5)
                .extracting(rubrica -> rubrica.percentual().intValue())
                .containsExactly(0, 25, 50, 75, 100);
        assertThat(service.obterRubricas("Secretário(a) de Mesa").get(4).descricao())
                .contains("decisões", "objetivos", "conclusões");
        assertThat(service.obterRubricas("Secretário(a) de Quadro").get(4).descricao())
                .contains("hipóteses", "objetivos", "conclusões");
    }

    @Test
    void deveObterRubricaPorNomeENivel() {
        var rubrica = service.obterRubrica("Coordenador", 5);
        assertThat(rubrica).isNotNull();
        assertThat(rubrica.nivelOrdem()).isEqualTo(5);
        assertThat(rubrica.percentual()).isEqualByComparingTo(new BigDecimal("100"));
        assertThat(rubrica.descricao()).contains("organização");
    }

    @Test
    void rejeitaNivelForaDaRubrica() {
        assertThatThrownBy(() -> service.calcularBonus(BigDecimal.ONE, 6))
                .isInstanceOf(RegraDeNegocioException.class);
    }
}
