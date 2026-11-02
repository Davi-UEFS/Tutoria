package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.avaliacao.AvaliarAlunoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacao.ItemAvaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.AvaliacaoAlunoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacao.ItemAvaliacaoResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.*;
import com.Wonderwall.tutoria.util.CalculadoraNotaUtil;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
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

    @Transactional
    public AvaliacaoAlunoResponseDTO avaliarAluno(UUID sessaoId, UUID alunoId, UUID tutorId,
                                                  AvaliarAlunoRequestDTO dto) {
        // Busca a Sessão e a Turma vinculada a ela
        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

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

        calculoNotaService.recalcularNotaSessao(participacao);
        calculoNotaService.recalcularNotaProblema(sessao.getProblema().getId(), alunoId);

        return montarResposta(sessao, participacao);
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

        // Soma dos produtos (percentual x peso)
        BigDecimal somaExata = BigDecimal.ZERO;

        for (ItemAvaliacaoRequestDTO item : itensDTO) {
            SessaoCriterioConfig configuracaoDaSessao = criterioConfigMap.get(item.criterioModeloId());
            TurmaCriterioConfig criterioConfig = configuracaoDaSessao.getTurmaCriterioConfig();

            TurmaRubricaConfig rubricaConfig = criterioConfig.getRubricas().stream()
                    .filter(trc -> trc.getNivelOrdem().equals(item.nivelOrdem()))
                    .findFirst()
                    .orElseThrow(() -> new RegraDeNegocioException(
                            "O nível de rubrica informado não existe para o critério correspondente."));

            BigDecimal pesoCriterio = configuracaoDaSessao.getPeso();
            BigDecimal produto = rubricaConfig.getPercentual().multiply(pesoCriterio);

            somaExata = somaExata.add(produto);

            // Valor que vai para a coluna do critério
            BigDecimal valorCalculado = produto.divide(new BigDecimal("1000"), 2, RoundingMode.HALF_UP);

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

        // (escala 0 a 10)
        participacao.setNotaTutorSessao(somaExata.divide(new BigDecimal("1000"), 2, RoundingMode.HALF_UP));
        participacaoSessaoRepository.save(participacao);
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
        BigDecimal notaRubricas = participacao.getNotaTutorSessao();
        BigDecimal notaFinal = participacao.getNotaSessaoFinal();

        BigDecimal notaComPapel = CalculadoraNotaUtil.calcularNotaComPapel(
                notaRubricas,
                papel != null ? papel.getNotaFixa() : null,
                papel != null ? papel.getNome() : null
        );

        return new AvaliacaoAlunoResponseDTO(
                sessao.getId(),
                participacao.getAluno().getId(),
                participacao.isPresente(),
                itens,
                notaRubricas,
                papel != null ? papel.getNome() : null,
                papel != null ? papel.getNotaFixa() : null,
                notaComPapel,
                notaFinal
        );
    }

}
