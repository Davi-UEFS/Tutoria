package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.avaliacao.RubricaPapelResponseDTO;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

@Service
public class AvaliacaoPapelService {

    private static final List<BigDecimal> PERCENTUAIS = List.of(
            BigDecimal.ZERO,
            new BigDecimal("25"),
            new BigDecimal("50"),
            new BigDecimal("75"),
            new BigDecimal("100")
    );

    public List<RubricaPapelResponseDTO> obterRubricas(String nomePapel) {
        List<String> descricoes = descricoesDoPapel(nomePapel);
        return java.util.stream.IntStream.range(0, PERCENTUAIS.size())
                .mapToObj(indice -> new RubricaPapelResponseDTO(
                        indice + 1,
                        PERCENTUAIS.get(indice),
                        descricoes.get(indice)))
                .toList();
    }

    public BigDecimal calcularBonus(BigDecimal bonusMaximo, Integer nivelOrdem) {
        if (bonusMaximo == null || bonusMaximo.signum() == 0) {
            return BigDecimal.ZERO.setScale(2);
        }
        if (nivelOrdem == null || nivelOrdem < 1 || nivelOrdem > PERCENTUAIS.size()) {
            throw new RegraDeNegocioException("Selecione uma rubrica válida para o desempenho no papel.");
        }
        return bonusMaximo.multiply(PERCENTUAIS.get(nivelOrdem - 1))
                .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
    }

    public RubricaPapelResponseDTO obterRubrica(String nomePapel, Integer nivelOrdem) {
        if (nivelOrdem == null) {
            return null;
        }
        return obterRubricas(nomePapel).stream()
                .filter(rubrica -> rubrica.nivelOrdem().equals(nivelOrdem))
                .findFirst()
                .orElseThrow(() -> new RegraDeNegocioException(
                        "A rubrica selecionada para o papel não existe."));
    }

    private List<String> descricoesDoPapel(String nomePapel) {
        String nomeNormalizado = normalizar(nomePapel);
        if (nomeNormalizado.contains("coordenador")) {
            return List.of(
                    "Não desempenhou as responsabilidades da função.",
                    "Teve dificuldade para organizar e conduzir a discussão.",
                    "Conduziu parcialmente a sessão, com intervenções frequentes do tutor.",
                    "Conduziu bem a discussão, com pequenas dificuldades.",
                    "Conduziu a sessão com organização, equilíbrio, liderança e controle do tempo."
            );
        }
        if (nomeNormalizado.contains("mesa")) {
            return List.of(
                    "Não realizou os registros necessários.",
                    "Produziu registros incompletos ou pouco claros.",
                    "Registrou os principais pontos, com algumas omissões.",
                    "Produziu registros claros e organizados, com poucas omissões.",
                    "Registrou decisões, objetivos e conclusões com clareza, organização e fidelidade."
            );
        }
        if (nomeNormalizado.contains("quadro")) {
            return List.of(
                    "Não organizou as informações no quadro.",
                    "Registrou poucas informações ou apresentou organização insuficiente.",
                    "Registrou os pontos principais, com algumas falhas de organização.",
                    "Manteve o quadro claro e atualizado durante a maior parte da sessão.",
                    "Organizou e atualizou hipóteses, objetivos e conclusões com excelente clareza."
            );
        }
        return List.of(
                "Não desempenhou as responsabilidades da função.",
                "Desempenhou poucas responsabilidades da função.",
                "Cumpriu parcialmente as responsabilidades da função.",
                "Desempenhou bem a função, com pequenas dificuldades.",
                "Desempenhou a função com excelência durante toda a sessão."
        );
    }

    private String normalizar(String valor) {
        if (valor == null) {
            return "";
        }
        return Normalizer.normalize(valor, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT);
    }
}
