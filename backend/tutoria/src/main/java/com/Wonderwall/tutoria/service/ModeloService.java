package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.CriterioModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.ModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.RubricaModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.response.CriterioModeloResponseDTO;
import com.Wonderwall.tutoria.dto.response.ModeloCadastroResponseDTO;
import com.Wonderwall.tutoria.dto.response.RubricaModeloResponseDTO;
import com.Wonderwall.tutoria.entity.CriterioModelo;
import com.Wonderwall.tutoria.entity.RubricaModelo;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.repository.CriterioModeloRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
public class ModeloService {

    private static final BigDecimal CEM = new BigDecimal("100.00");

    private final CriterioModeloRepository criterioModeloRepository;

    @Transactional
    public ModeloCadastroResponseDTO cadastrarModelo(ModeloCadastroDTO dados) {
        String codigoDisciplina = dados.codigoDisciplina().trim();

        if (criterioModeloRepository.existsByCodigoDisciplinaIgnoreCase(codigoDisciplina)) {
            throw new RegraDeNegocioException("Já existe um modelo cadastrado para esta disciplina");
        }

        validarSomaDosPesos(dados.criterios());

        List<CriterioModelo> criterios = IntStream.range(0, dados.criterios().size())
                .mapToObj(indice -> criarCriterio(
                        dados.criterios().get(indice),
                        codigoDisciplina,
                        indice + 1
                ))
                .toList();

        List<CriterioModelo> criteriosSalvos = criterioModeloRepository.saveAll(criterios);

        return new ModeloCadastroResponseDTO(
                codigoDisciplina,
                criteriosSalvos.stream().map(this::paraResponse).toList()
        );
    }

    private void validarSomaDosPesos(List<CriterioModeloCadastroDTO> criterios) {
        BigDecimal somaDosPesos = criterios.stream()
                .map(CriterioModeloCadastroDTO::pesoPadrao)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (somaDosPesos.compareTo(CEM) != 0) {
            throw new RegraDeNegocioException("A soma dos pesos padrão dos critérios deve ser 100%");
        }
    }

    private CriterioModelo criarCriterio(
            CriterioModeloCadastroDTO dados,
            String codigoDisciplina,
            int ordem
    ) {
        CriterioModelo criterio = new CriterioModelo();
        criterio.setCodigoDisciplina(codigoDisciplina);
        criterio.setNomeCriterio(dados.nome().trim());
        criterio.setDescricaoBase(dados.descricao().trim());
        criterio.setPesoPadrao(dados.pesoPadrao());
        criterio.setOrdem(ordem);
        criterio.setAtivo(true);

        adicionarRubricas(criterio, dados.rubrica());
        return criterio;
    }

    private void adicionarRubricas(CriterioModelo criterio, RubricaModeloCadastroDTO rubrica) {
        adicionarRubrica(criterio, 1, BigDecimal.ZERO, rubrica.p0());
        adicionarRubrica(criterio, 2, new BigDecimal("25.00"), rubrica.p25());
        adicionarRubrica(criterio, 3, new BigDecimal("50.00"), rubrica.p50());
        adicionarRubrica(criterio, 4, new BigDecimal("75.00"), rubrica.p75());
        adicionarRubrica(criterio, 5, CEM, rubrica.p100());
    }

    private void adicionarRubrica(
            CriterioModelo criterio,
            int nivelOrdem,
            BigDecimal percentual,
            String descricao
    ) {
        RubricaModelo rubrica = new RubricaModelo();
        rubrica.setNivelOrdem(nivelOrdem);
        rubrica.setPercentual(percentual);
        rubrica.setDescricaoPadrao(descricao.trim());
        criterio.adicionarRubrica(rubrica);
    }

    private CriterioModeloResponseDTO paraResponse(CriterioModelo criterio) {
        List<RubricaModeloResponseDTO> rubricas = criterio.getRubricas().stream()
                .map(rubrica -> new RubricaModeloResponseDTO(
                        rubrica.getId(),
                        rubrica.getNivelOrdem(),
                        rubrica.getDescricaoPadrao(),
                        rubrica.getPercentual()
                ))
                .toList();

        return new CriterioModeloResponseDTO(
                criterio.getId(),
                criterio.getNomeCriterio(),
                criterio.getPesoPadrao(),
                criterio.getDescricaoBase(),
                criterio.getOrdem(),
                rubricas
        );
    }
}
