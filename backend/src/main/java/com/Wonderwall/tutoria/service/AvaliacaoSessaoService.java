package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.avaliacao.AvaliarAlunoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacao.AtualizarPesosRubricasSessaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacao.ItemAvaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacao.DecisaoNotasRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.DecisaoNotasResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.AvaliacaoAlunoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.ItemAvaliacaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.PesosRubricasSessaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.RubricaPapelResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.*;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class AvaliacaoSessaoService {

    private final SessaoRepository sessaoRepository;
    private final ParticipacaoSessaoRepository participacaoSessaoRepository;
    private final TurmaCriterioConfigRepository turmaCriterioConfigRepository;
    private final SessaoCriterioConfigRepository sessaoCriterioConfigRepository;
    private final NotaCriterioSessaoRepository notaCriterioSessaoRepository;
    private final CalculoNotaService calculoNotaService;
    private final AvaliacaoPapelService avaliacaoPapelService;
    private final AvaliacaoParRepository avaliacaoParRepository;

    @Transactional
    public PesosRubricasSessaoResponseDTO obterPesosRubricasSessao(UUID sessaoId, UUID tutorId) {
        Sessao sessao = buscarSessaoAutorizada(sessaoId, tutorId);
        validarSessaoComRubricas(sessao);
        List<SessaoCriterioConfig> configuracoes = obterConfiguracoesDaSessao(
                sessao, sessao.getProblema().getTurma());
        return montarRespostaPesosRubricas(configuracoes);
    }

    @Transactional
    public PesosRubricasSessaoResponseDTO atualizarPesosRubricasSessao(
            UUID sessaoId,
            UUID tutorId,
            AtualizarPesosRubricasSessaoRequestDTO dto) {
        Sessao sessao = buscarSessaoAutorizada(sessaoId, tutorId);
        validarSessaoComRubricas(sessao);
        if (sessao.getStatus() != StatusSessao.EM_ANDAMENTO && sessao.getStatus() != StatusSessao.CONCLUIDA) {
            throw new RegraDeNegocioException("A sessão deve estar em andamento ou concluída.");
        }
        if (!Boolean.TRUE.equals(sessao.getProblema().getTurma().getAtiva())) {
            throw new RegraDeNegocioException("A turma está desativada.");
        }

        List<SessaoCriterioConfig> configuracoes = obterConfiguracoesDaSessao(
                sessao, sessao.getProblema().getTurma());
        Map<UUID, SessaoCriterioConfig> porCriterio = configuracoes.stream()
                .collect(Collectors.toMap(
                        config -> config.getTurmaCriterioConfig().getCriterioModelo().getId(),
                        config -> config));
        validarPesosRubricas(dto, porCriterio);

        Map<UUID, BigDecimal> pesosPorCriterio = dto.criterios().stream()
                .collect(Collectors.toMap(
                        AtualizarPesosRubricasSessaoRequestDTO.ItemPesoRubricaDTO::criterioModeloId,
                        AtualizarPesosRubricasSessaoRequestDTO.ItemPesoRubricaDTO::peso));
        configuracoes.forEach(config -> config.setPeso(
                pesosPorCriterio.get(config.getTurmaCriterioConfig().getCriterioModelo().getId())));
        sessaoCriterioConfigRepository.saveAll(configuracoes);

        Map<UUID, SessaoCriterioConfig> porTurmaCriterio = configuracoes.stream()
                .collect(Collectors.toMap(
                        config -> config.getTurmaCriterioConfig().getId(),
                        config -> config));
        List<ParticipacaoSessao> participacoes = participacaoSessaoRepository.findBySessao_Id(sessaoId);
        for (ParticipacaoSessao participacao : participacoes) {
            List<NotaCriterioSessao> notas =
                    notaCriterioSessaoRepository.findByParticipacaoSessao_Id(participacao.getId());
            if (notas.isEmpty()) {
                continue;
            }
            for (NotaCriterioSessao nota : notas) {
                SessaoCriterioConfig configuracao = porTurmaCriterio.get(nota.getTurmaCriterioConfig().getId());
                if (configuracao == null) {
                    throw new RegraDeNegocioException("A avaliação contém um critério que não pertence à sessão.");
                }
                nota.setPesoCriterioMomento(configuracao.getPeso());
                nota.setValorCalculado(calculoNotaService.calcularNotaCriterio(
                        nota.getTurmaRubricaConfig().getPercentual(), configuracao.getPeso()));
            }
            notaCriterioSessaoRepository.saveAll(notas);
            calculoNotaService.recalcularNotaSessao(participacao);
            calculoNotaService.recalcularNotaProblema(
                    sessao.getProblema().getId(), participacao.getAluno().getId());
        }

        return montarRespostaPesosRubricas(configuracoes);
    }

    private void validarPesosRubricas(
            AtualizarPesosRubricasSessaoRequestDTO dto,
            Map<UUID, SessaoCriterioConfig> configuracoes) {
        if (dto == null || dto.criterios() == null || dto.criterios().size() != configuracoes.size()) {
            throw new RegraDeNegocioException("Informe o peso de cada rubrica configurada para a sessão.");
        }

        Set<UUID> idsRecebidos = new HashSet<>();
        BigDecimal soma = BigDecimal.ZERO;
        for (AtualizarPesosRubricasSessaoRequestDTO.ItemPesoRubricaDTO item : dto.criterios()) {
            if (item == null || item.criterioModeloId() == null || item.peso() == null
                    || !configuracoes.containsKey(item.criterioModeloId())
                    || !idsRecebidos.add(item.criterioModeloId())) {
                throw new RegraDeNegocioException("Informe uma única vez o peso de cada rubrica da sessão.");
            }
            if (item.peso().signum() < 0 || item.peso().compareTo(new BigDecimal("100")) > 0
                    || item.peso().scale() > 2) {
                throw new RegraDeNegocioException("Cada peso deve estar entre 0% e 100%, com até duas casas decimais.");
            }
            soma = soma.add(item.peso());
        }
        if (soma.compareTo(new BigDecimal("100")) != 0) {
            throw new RegraDeNegocioException("A soma dos pesos das rubricas deve ser exatamente 100%.");
        }
    }

    private PesosRubricasSessaoResponseDTO montarRespostaPesosRubricas(
            List<SessaoCriterioConfig> configuracoes) {
        return new PesosRubricasSessaoResponseDTO(configuracoes.stream()
                .sorted(Comparator.comparing(config ->
                        config.getTurmaCriterioConfig().getCriterioModelo().getOrdem()))
                .map(PesosRubricasSessaoResponseDTO.ItemPesoRubricaDTO::daEntidade)
                .toList());
    }

    private void validarSessaoComRubricas(Sessao sessao) {
        if (sessao.getModeloAvaliacao() == ModeloAvaliacao.DIRETA) {
            throw new RegraDeNegocioException("A sessão utiliza avaliação direta e não possui pesos de rubricas.");
        }
    }

    private Sessao buscarSessaoAutorizada(UUID sessaoId, UUID tutorId) {
        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));
        if (!sessao.getProblema().getTurma().getProfessor().getId().equals(tutorId)) {
            throw new AutorizacaoInvalidaException("Tutor não tem permissão nesta turma");
        }
        return sessao;
    }

    @Transactional
    public AvaliacaoAlunoResponseDTO avaliarDiretamente(UUID sessaoId, UUID alunoId, UUID tutorId, BigDecimal nota) {
        ParticipacaoSessao p = buscarParticipacaoAutorizada(sessaoId, alunoId, tutorId);
        Sessao sessao = p.getSessao();
        if (sessao.getModeloAvaliacao() != ModeloAvaliacao.DIRETA)
            throw new RegraDeNegocioException("A sessão não utiliza avaliação direta.");
        if (!Boolean.TRUE.equals(sessao.getProblema().getTurma().getAtiva()) ||
                (sessao.getStatus() != StatusSessao.EM_ANDAMENTO && sessao.getStatus() != StatusSessao.CONCLUIDA) || !p.isPresente())
            throw new RegraDeNegocioException("A sessão deve estar em andamento ou concluída, a turma ativa e o aluno presente.");
        if (nota == null || nota.signum() < 0 || nota.compareTo(BigDecimal.TEN) > 0 || nota.scale() > 2)
            throw new RegraDeNegocioException("Informe uma nota entre 0 e 10, com até duas casas decimais.");
        p.setNotaTutorSessao(nota);
        calculoNotaService.recalcularNotaSessao(p);
        calculoNotaService.recalcularNotaProblema(sessao.getProblema().getId(), alunoId);
        return montarResposta(sessao, p);
    }

    @Transactional(readOnly = true)
    public DecisaoNotasResponseDTO obterDecisaoNotas(UUID sessaoId, UUID alunoId, UUID tutorId) {
        return respostaDecisao(buscarParticipacaoAutorizada(sessaoId, alunoId, tutorId));
    }

    @Transactional
    public DecisaoNotasResponseDTO atualizarDecisaoNotas(UUID sessaoId, UUID alunoId, UUID tutorId,
                                                         DecisaoNotasRequestDTO dto) {
        ParticipacaoSessao p = buscarParticipacaoAutorizada(sessaoId, alunoId, tutorId);
        Sessao sessao = p.getSessao();
        Turma turma = sessao.getProblema().getTurma();
        if (!Boolean.TRUE.equals(turma.getAtiva()) ||
                (sessao.getStatus() != StatusSessao.EM_ANDAMENTO && sessao.getStatus() != StatusSessao.CONCLUIDA)) {
            throw new RegraDeNegocioException("A turma deve estar ativa e a sessão em andamento ou concluída");
        }
        if (!p.isPresente()) throw new RegraDeNegocioException("O aluno não estava presente nesta sessão");
        if ((dto.excluirAutoavaliacao() && !sessao.isHabilitaAutoavaliacao()) ||
                (dto.excluirAvaliacaoPares() && !sessao.isHabilitaAvaliacaoPares())) {
            throw new RegraDeNegocioException("Não é possível excluir uma avaliação desabilitada");
        }
        p.setExcluirAutoavaliacao(dto.excluirAutoavaliacao());
        p.setExcluirAvaliacaoPares(dto.excluirAvaliacaoPares());
        calculoNotaService.recalcularNotaSessao(p);
        calculoNotaService.recalcularNotaProblema(sessao.getProblema().getId(), alunoId);
        return respostaDecisao(p);
    }

    private ParticipacaoSessao buscarParticipacaoAutorizada(UUID sessaoId, UUID alunoId, UUID tutorId) {
        buscarSessaoAutorizada(sessaoId, tutorId);
        return participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId)
                .orElseThrow(() -> new ResourceNotFoundException("Participação do aluno não encontrada nesta sessão"));
    }

    private DecisaoNotasResponseDTO respostaDecisao(ParticipacaoSessao p) {
        UUID sessaoId = p.getSessao().getId();
        UUID alunoId = p.getAluno().getId();
        String justificativaAutoavaliacao = avaliacaoParRepository
                .findBySessao_IdAndAvaliador_IdAndAvaliado_Id(sessaoId, alunoId, alunoId)
                .map(AvaliacaoPar::getJustificativaAluno)
                .orElse(null);

        return new DecisaoNotasResponseDTO(p.getAluno().getId(), Boolean.TRUE.equals(p.getExcluirAutoavaliacao()),
                Boolean.TRUE.equals(p.getExcluirAvaliacaoPares()), calculoNotaService.calcularNotaTutorComPapel(p),
                p.getNotaAutoavaliacao(), p.getNotaAvaliacaoPares(), p.getNotaSessaoFinal(),
                p.getPapel() != null ? p.getPapel().getNome() : null,
                obterBonusPapelMaximo(p.getSessao()), p.getNivelAvaliacaoPapel(), p.getBonusPapel(),
                p.getNotaTutorSessao(), justificativaAutoavaliacao);
    }

    @Transactional
    public AvaliacaoAlunoResponseDTO avaliarAluno(UUID sessaoId, UUID alunoId, UUID tutorId,
                                                  AvaliarAlunoRequestDTO dto) {
        // Busca a Sessão e a Turma vinculada a ela
        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

        if (sessao.getModeloAvaliacao() == ModeloAvaliacao.DIRETA)
            throw new RegraDeNegocioException("A sessão utiliza avaliação direta.");

        Turma turma = sessao.getProblema().getTurma();

        // Valida se o usuário autenticado é o tutor responsável pela turma
        if (!turma.getProfessor().getId().equals(tutorId)) {
            throw new AutorizacaoInvalidaException("Tutor não tem permissão para realizar avaliação nesta turma");
        }

        // A sessão está EM_ANDAMENTO ou CONCLUIDA e a turma está ativa
        boolean sessaoValida = sessao.getStatus() == StatusSessao.EM_ANDAMENTO
                || sessao.getStatus() == StatusSessao.CONCLUIDA;

        if (!sessaoValida) {
            throw new RegraDeNegocioException("A sessão precisa estar em andamento ou concluída para ser avaliada");
        }

        if (!turma.getAtiva()) {
            throw new RegraDeNegocioException("A turma está desativada");
        }

        // Valida se a participação do aluno existe e se esteve presente
        ParticipacaoSessao participacao = participacaoSessaoRepository
                .findBySessao_IdAndAluno_Id(sessaoId, alunoId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Participação do aluno não encontrada nesta sessão. A chamada foi realizada?"));

        if (!participacao.isPresente()) {
            throw new RegraDeNegocioException("O aluno não estava presente nesta sessão e não pode ser avaliado.");
        }

        // Cada sessão usa sua própria cópia dos pesos. Para sessões legadas,
        // criamos a cópia na primeira avaliação a partir da configuração atual.
        List<SessaoCriterioConfig> configuracoesDaSessao = obterConfiguracoesDaSessao(sessao, turma);
        List<TurmaCriterioConfig> criteriosTurma = configuracoesDaSessao.stream()
                .map(SessaoCriterioConfig::getTurmaCriterioConfig)
                .toList();

        if (criteriosTurma.isEmpty()) {
            throw new RegraDeNegocioException("Turma sem modelo estrutural configurado");
        }

        // Valida se os critérios recebidos são exatamente os da turma, sem repetições
        Set<UUID> idsEsperados = criteriosTurma.stream()
                .map(tcc -> tcc.getCriterioModelo().getId())
                .collect(Collectors.toSet());

        Set<UUID> idsRecebidos = dto.itens().stream()
                .map(ItemAvaliacaoRequestDTO::criterioModeloId)
                .collect(Collectors.toSet());

        if (idsRecebidos.size() != dto.itens().size() || !idsRecebidos.equals(idsEsperados)) {
            throw new RegraDeNegocioException(
                    "Os critérios informados devem ser exatamente os configurados para a turma, sem repetições.");
        }

        // Valida se cada nivelOrdem enviado existe naquele critério configurado
        Map<UUID, Set<Integer>> niveisValidosPorCriterio = criteriosTurma.stream()
                .collect(Collectors.toMap(
                        tcc -> tcc.getCriterioModelo().getId(),
                        tcc -> tcc.getRubricas().stream()
                                .map(TurmaRubricaConfig::getNivelOrdem)
                                .collect(Collectors.toSet())
                ));

        for (ItemAvaliacaoRequestDTO item : dto.itens()) {
            Set<Integer> niveisValidos = niveisValidosPorCriterio.get(item.criterioModeloId());

            if (niveisValidos == null || !niveisValidos.contains(item.nivelOrdem())) {
                throw new RegraDeNegocioException(
                        "O nível de rubrica informado não existe para o critério correspondente.");
            }
        }

        // Processa e salva as notas dos critérios
        salvarNotasCriterios(participacao, configuracoesDaSessao, dto.itens());
        salvarAvaliacaoPapel(participacao, dto.nivelAvaliacaoPapel());

        calculoNotaService.recalcularNotaSessao(participacao);
        calculoNotaService.recalcularNotaProblema(sessao.getProblema().getId(), alunoId);

        return montarResposta(sessao, participacao);
    }

    private void salvarAvaliacaoPapel(ParticipacaoSessao participacao, Integer nivelOrdem) {
        Sessao sessao = participacao.getSessao();
        BigDecimal bonusMaximo = obterBonusPapelMaximo(sessao);
        if (sessao.getBonusPapelMaximo() == null) {
            sessao.setBonusPapelMaximo(bonusMaximo);
        }
        if (participacao.getPapel() == null) {
            if (nivelOrdem != null) {
                throw new RegraDeNegocioException("O aluno não possui papel nesta sessão.");
            }
            participacao.setNivelAvaliacaoPapel(null);
            participacao.setBonusPapel(null);
            return;
        }
        participacao.setNivelAvaliacaoPapel(nivelOrdem);
        participacao.setBonusPapel(avaliacaoPapelService.calcularBonus(bonusMaximo, nivelOrdem));
    }

    @Transactional(readOnly = true)
    public AvaliacaoAlunoResponseDTO obterAvaliacaoAluno(UUID sessaoId, UUID alunoId, UUID tutorId) {
        // Busca a Sessão e a Turma vinculada a ela
        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

        Turma turma = sessao.getProblema().getTurma();

        // Valida se o usuário autenticado é o tutor responsável pela turma
        if (!turma.getProfessor().getId().equals(tutorId)) {
            throw new AutorizacaoInvalidaException("Tutor não tem permissão para visualizar a avaliação desta turma");
        }

        // Valida se a participação do aluno existe
        ParticipacaoSessao participacao = participacaoSessaoRepository
                .findBySessao_IdAndAluno_Id(sessaoId, alunoId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Participação do aluno não encontrada nesta sessão. A chamada foi realizada?"));

        return montarResposta(sessao, participacao);
    }

    private void salvarNotasCriterios(
            ParticipacaoSessao participacao,
            List<SessaoCriterioConfig> configuracoesDaSessao,
            List<ItemAvaliacaoRequestDTO> itensDTO
    ) {
        Map<UUID, SessaoCriterioConfig> criterioConfigMap = configuracoesDaSessao.stream()
                .collect(Collectors.toMap(
                        configuracao -> configuracao.getTurmaCriterioConfig().getCriterioModelo().getId(),
                        configuracao -> configuracao));

        for (ItemAvaliacaoRequestDTO item : itensDTO) {
            SessaoCriterioConfig configuracaoDaSessao = criterioConfigMap.get(item.criterioModeloId());
            TurmaCriterioConfig criterioConfig = configuracaoDaSessao.getTurmaCriterioConfig();

            TurmaRubricaConfig rubricaConfig = criterioConfig.getRubricas().stream()
                    .filter(trc -> trc.getNivelOrdem().equals(item.nivelOrdem()))
                    .findFirst()
                    .orElseThrow(() -> new RegraDeNegocioException(
                            "O nível de rubrica informado não existe para o critério correspondente."));

            BigDecimal pesoCriterio = configuracaoDaSessao.getPeso();
            BigDecimal valorCalculado = calculoNotaService.calcularNotaCriterio(
                    rubricaConfig.getPercentual(), pesoCriterio);

            NotaCriterioSessao notaCriterio = notaCriterioSessaoRepository
                    .findByParticipacaoSessao_IdAndTurmaCriterioConfig_Id(participacao.getId(), criterioConfig.getId())
                    .orElseGet(NotaCriterioSessao::new);

            notaCriterio.setParticipacaoSessao(participacao);
            notaCriterio.setTurmaCriterioConfig(criterioConfig);
            notaCriterio.setTurmaRubricaConfig(rubricaConfig);
            notaCriterio.setPesoCriterioMomento(pesoCriterio);
            notaCriterio.setValorCalculado(valorCalculado);

            notaCriterioSessaoRepository.save(notaCriterio);
        }

    }

    private List<SessaoCriterioConfig> obterConfiguracoesDaSessao(Sessao sessao, Turma turma) {
        List<SessaoCriterioConfig> configuracoes = sessaoCriterioConfigRepository.findBySessao_Id(sessao.getId());
        if (!configuracoes.isEmpty()) {
            return configuracoes;
        }

        List<SessaoCriterioConfig> configuracoesLegadas = turmaCriterioConfigRepository
                .findByTurmaId(turma.getId())
                .stream()
                .map(configuracaoDaTurma -> {
                    SessaoCriterioConfig configuracaoDaSessao = new SessaoCriterioConfig();
                    configuracaoDaSessao.setSessao(sessao);
                    configuracaoDaSessao.setTurmaCriterioConfig(configuracaoDaTurma);
                    configuracaoDaSessao.setPeso(configuracaoDaTurma.getPeso());
                    return configuracaoDaSessao;
                })
                .toList();

        return sessaoCriterioConfigRepository.saveAll(configuracoesLegadas);
    }

    private AvaliacaoAlunoResponseDTO montarResposta(Sessao sessao, ParticipacaoSessao participacao) {
        List<NotaCriterioSessao> notas =
                notaCriterioSessaoRepository.findByParticipacaoSessao_Id(participacao.getId());

        List<ItemAvaliacaoResponseDTO> itens = notas.stream()
                .sorted(Comparator.comparing(n -> n.getTurmaCriterioConfig().getCriterioModelo().getOrdem()))
                .map(n -> new ItemAvaliacaoResponseDTO(
                        n.getTurmaCriterioConfig().getCriterioModelo().getId(),
                        n.getTurmaRubricaConfig().getNivelOrdem(),
                        n.getTurmaRubricaConfig().getPercentual(),
                        n.getPesoCriterioMomento(),
                        n.getValorCalculado()
                ))
                .toList();

        Papel papel = participacao.getPapel();
        BigDecimal notaTutor = participacao.getNotaTutorSessao();
        BigDecimal notaComPapel = calculoNotaService.calcularNotaTutorComPapel(participacao);
        BigDecimal notaFinal = participacao.getNotaSessaoFinal();
        BigDecimal bonusPapelMaximo = obterBonusPapelMaximo(sessao);
        RubricaPapelResponseDTO rubricaPapel = papel != null
                ? avaliacaoPapelService.obterRubrica(papel.getNome(), participacao.getNivelAvaliacaoPapel())
                : null;

        return new AvaliacaoAlunoResponseDTO(
                sessao.getId(),
                participacao.getAluno().getId(),
                participacao.isPresente(),
                itens,
                notaTutor,
                papel != null ? papel.getNome() : null,
                papel != null ? papel.getNotaFixa() : null,
                notaComPapel,
                notaFinal,
                bonusPapelMaximo,
                participacao.getNivelAvaliacaoPapel(),
                rubricaPapel != null ? rubricaPapel.percentual() : null,
                rubricaPapel != null ? rubricaPapel.descricao() : null,
                participacao.getBonusPapel(),
                papel != null && bonusPapelMaximo.signum() > 0
                        ? avaliacaoPapelService.obterRubricas(papel.getNome())
                        : List.of()
        );
    }

    private BigDecimal obterBonusPapelMaximo(Sessao sessao) {
        if (sessao.getBonusPapelMaximo() != null) {
            return sessao.getBonusPapelMaximo();
        }
        BigDecimal bonusDaTurma = sessao.getProblema().getTurma().getBonusPapelMaximo();
        return bonusDaTurma != null ? bonusDaTurma : BigDecimal.ONE;
    }

}
