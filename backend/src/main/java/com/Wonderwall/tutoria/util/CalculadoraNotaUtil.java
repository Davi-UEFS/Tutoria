package com.Wonderwall.tutoria.util;

import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import java.math.BigDecimal;
import java.math.RoundingMode;

public class CalculadoraNotaUtil {

    private CalculadoraNotaUtil() {
        // Construtor privado para evitar instanciação
    }

    public static BigDecimal calcularNotaComPapel(BigDecimal notaRubricas, BigDecimal notaFixa, String nomePapel) {
        if (notaRubricas == null) {
            return null; // ainda não avaliado
        }

        if (notaFixa == null) {
            if (nomePapel != null) {
                throw new RegraDeNegocioException("O papel '" + nomePapel + "' não tem nota fixa configurada.");
            }
            return notaRubricas;
        }

        BigDecimal pesoDasRubricas = BigDecimal.TEN.subtract(notaFixa);

        // nota = F + R x (10 - F) / 10
        return notaFixa.add(
                notaRubricas.multiply(pesoDasRubricas).divide(BigDecimal.TEN, 2, RoundingMode.HALF_UP));
    }
}