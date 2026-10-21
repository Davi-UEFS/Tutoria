package com.Wonderwall.tutoria.util;

import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class CalculadoraNotaUtilTest {

    @ParameterizedTest(name = "Nota Rubricas: {0}, Nota Fixa: {1}, Papel: {2} -> Esperado: {3}")
    @CsvSource({
            ", 1.00, Coordenador, ",             // Nota de rubricas nula retorna nulo
            "7.50, , , 7.50",                     // Sem nota fixa, mantém a nota das rubricas
            "7.50, 1.00, Coordenador, 7.75",       // Com nota fixa aplicada na fórmula
            "10.00, 2.00, Monitor, 10.00"          // Nota máxima com nota fixa
    })
    void deveCalcularNotaComPapelCorretamente(
            String notaRubricasStr,
            String notaFixaStr,
            String nomePapel,
            String esperadoStr
    ) {
        BigDecimal notaRubricas = notaRubricasStr != null ? new BigDecimal(notaRubricasStr) : null;
        BigDecimal notaFixa = notaFixaStr != null ? new BigDecimal(notaFixaStr) : null;
        BigDecimal esperado = esperadoStr != null ? new BigDecimal(esperadoStr) : null;

        BigDecimal resultado = CalculadoraNotaUtil.calcularNotaComPapel(notaRubricas, notaFixa, nomePapel);

        if (esperado == null) {
            assertNull(resultado);
        } else {
            assertEquals(0, esperado.compareTo(resultado));
        }
    }

    @ParameterizedTest(name = "Papel '{0}' sem nota fixa deve lançar exceção")
    @CsvSource({
            "Coordenador",
            "Líder"
    })
    void deveRecusarPapelSemNotaFixa(String nomePapel) {
        BigDecimal notaRubricas = new BigDecimal("7.50");

        assertThrows(RegraDeNegocioException.class, () ->
                CalculadoraNotaUtil.calcularNotaComPapel(notaRubricas, null, nomePapel)
        );
    }
}