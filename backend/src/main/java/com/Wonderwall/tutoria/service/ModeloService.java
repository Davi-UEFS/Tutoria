package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.CriterioModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.ModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.RubricaModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.response.CriterioModeloResponseDTO;
import com.Wonderwall.tutoria.dto.response.ModeloCadastroResponseDTO;
import com.Wonderwall.tutoria.dto.response.RubricaModeloResponseDTO;
import com.Wonderwall.tutoria.dto.response.turma.CriterioTurmaConfiguradoResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.ModeloMapper;
import com.Wonderwall.tutoria.repository.ModeloEstruturalRepository;
import com.Wonderwall.tutoria.repository.TurmaCriterioConfigRepository;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
public class ModeloService {

    private static final BigDecimal CEM = new BigDecimal("100.00");

    private final ModeloEstruturalRepository modeloEstruturalRepository;
    private final TurmaCriterioConfigRepository turmaCriterioConfigRepository;
    private final TurmaRepository turmaRepository;
    private final ModeloMapper modeloMapper;

    @Transactional
    public ModeloCadastroResponseDTO cadastrarModelo(ModeloCadastroDTO dados) {
        String codigoDisciplina = dados.codigoDisciplina().trim();

        if (modeloEstruturalRepository.existsByCodigoDisciplinaIgnoreCaseAndAtivoTrue(codigoDisciplina)) {
            throw new RegraDeNegocioException("Já existe um modelo cadastrado para esta disciplina");
        }

        validarSomaDosPesos(dados.criterios());

        ModeloEstrutural modelo = new ModeloEstrutural();
        modelo.setAtivo(true);

        preencherModelo(modelo, dados, codigoDisciplina);

        return paraResponse(modeloEstruturalRepository.save(modelo));
    }

    @Transactional(readOnly = true)
    public Page<ModeloCadastroResponseDTO> listarModelos(String termo, Pageable pageable) {
        Page<ModeloEstrutural> modelos;

        if (termo == null || termo.isBlank()) {
            modelos = modeloEstruturalRepository.findByAtivoTrue(pageable);
        } else {
            String termoNormalizado = termo.trim();
            modelos = modeloEstruturalRepository
                    .findByAtivoTrueAndNomeContainingIgnoreCaseOrAtivoTrueAndCodigoDisciplinaContainingIgnoreCase(
                            termoNormalizado,
                            termoNormalizado,
                            pageable
                    );
        }

        return modelos.map(this::paraResponse);
    }

    @Transactional(readOnly = true)
    public ModeloCadastroResponseDTO buscarModeloConfiguradoDaTurma(UUID turmaId) {


        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() ->
                        new EntityNotFoundException("Turma não encontrada."));


        List<TurmaCriterioConfig> configuracoes =
                turmaCriterioConfigRepository.findByTurmaId(turmaId);

        if (configuracoes.isEmpty()) {
            throw new RegraDeNegocioException(
                    "A turma não possui configuração de avaliação."
            );
        }

        ModeloEstrutural modelo =
                configuracoes.get(0)
                        .getCriterioModelo()
                        .getModeloEstrutural();

        List<CriterioModeloResponseDTO> criterios = configuracoes.stream()
                .sorted(Comparator.comparing(
                        config -> config.getCriterioModelo().getOrdem()
                ))
                .map(modeloMapper::toResponse)
                .toList();

        return new ModeloCadastroResponseDTO(
                modelo.getId(),
                modelo.getNome(),
                modelo.getCodigoDisciplina(),
                criterios,
                criterios.size()
        );
    }


    @Transactional(readOnly = true)
    public ModeloCadastroResponseDTO buscarModeloPorId(UUID id) {
        return paraResponse(buscarEntidadePorId(id));
    }

    @Transactional
    public ModeloCadastroResponseDTO atualizarModelo(UUID id, ModeloCadastroDTO dados) {
        ModeloEstrutural modelo = buscarEntidadePorId(id);

        if (turmaCriterioConfigRepository
                .existsByCriterioModeloModeloEstruturalId(id)) {

            throw new RegraDeNegocioException(
                    "Não é possível alterar o modelo estrutural porque ele já está sendo utilizado por uma turma."
            );
        }

        String codigoDisciplina = dados.codigoDisciplina().trim();

        if (modeloEstruturalRepository.existsByCodigoDisciplinaIgnoreCaseAndAtivoTrueAndIdNot(codigoDisciplina, id)) {
            throw new RegraDeNegocioException("Já existe um modelo cadastrado para esta disciplina");
        }

        validarSomaDosPesos(dados.criterios());
        preencherModelo(modelo, dados, codigoDisciplina);

        return paraResponse(modeloEstruturalRepository.save(modelo));
    }

    @Transactional
    public void excluirModelo(UUID id) {
        ModeloEstrutural modelo = buscarEntidadePorId(id);
        modelo.setAtivo(false);
    }

    private ModeloEstrutural buscarEntidadePorId(UUID id) {
        return modeloEstruturalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Modelo estrutural não encontrado"));
    }

    private void preencherModelo(
            ModeloEstrutural modelo,
            ModeloCadastroDTO dados,
            String codigoDisciplina
    ) {
        modelo.setNome(dados.nome().trim());
        modelo.setCodigoDisciplina(codigoDisciplina);
        modelo.getCriterios().clear();

        // Força o DELETE do repositorio antes de atualizar.
        modeloEstruturalRepository.flush();

        IntStream.range(0, dados.criterios().size())
                .mapToObj(indice -> criarCriterio(dados.criterios().get(indice), indice + 1))
                .forEach(modelo::adicionarCriterio);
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
            int ordem
    ) {
        CriterioModelo criterio = new CriterioModelo();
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

    private ModeloCadastroResponseDTO paraResponse(ModeloEstrutural modelo) {
        List<CriterioModeloResponseDTO> criterios = modelo.getCriterios().stream()
                .map(this::paraCriterioResponse)
                .toList();

        return new ModeloCadastroResponseDTO(
                modelo.getId(),
                modelo.getNome(),
                modelo.getCodigoDisciplina(),
                criterios,
                criterios.size()
        );
    }

    private CriterioModeloResponseDTO paraCriterioResponse(CriterioModelo criterio) {
        return new CriterioModeloResponseDTO(
                criterio.getId(),
                criterio.getNomeCriterio(),
                criterio.getPesoPadrao(),
                criterio.getDescricaoBase(),
                paraRubricaResponse(criterio.getRubricas())
        );
    }

    private RubricaModeloResponseDTO paraRubricaResponse(List<RubricaModelo> rubricas) {
        return new RubricaModeloResponseDTO(
                descricaoDaRubrica(rubricas, 1),
                descricaoDaRubrica(rubricas, 2),
                descricaoDaRubrica(rubricas, 3),
                descricaoDaRubrica(rubricas, 4),
                descricaoDaRubrica(rubricas, 5)
        );
    }

    private String descricaoDaRubrica(List<RubricaModelo> rubricas, int nivelOrdem) {
        return rubricas.stream()
                .filter(rubrica -> rubrica.getNivelOrdem().equals(nivelOrdem))
                .findFirst()
                .map(RubricaModelo::getDescricaoPadrao)
                .orElseThrow(() -> new IllegalStateException("Rubrica obrigatória não encontrada"));
    }
}
