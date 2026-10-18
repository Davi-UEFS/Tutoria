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
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class AvaliacaoSessaoService {

    private final SessaoRepository sessaoRepository;
    private final ParticipacaoSessaoRepository participacaoSessaoRepository;
    private final TurmaCriterioConfigRepository turmaCriterioConfigRepository;
    private final NotaCriterioSessaoRepository notaCriterioSessaoRepository;
    private final TurmaRepository turmaRepository;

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

        // Valida se a turma tem critérios configurados
        List<TurmaCriterioConfig> criteriosTurma = turmaCriterioConfigRepository.findByTurmaId(turma.getId());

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
        salvarNotasCriterios(participacao, criteriosTurma, dto.itens());

        // Bloqueia a turma se ainda não estiver bloqueada
        if (Boolean.FALSE.equals(turma.getBloqueada())) {
            turma.setBloqueada(true);
            turmaRepository.save(turma);
        }

        // Busca as notas salvas para montar a resposta, na ordem dos critérios
        List<NotaCriterioSessao> notasSalvas =
                notaCriterioSessaoRepository.findByParticipacaoSessao_Id(participacao.getId());

        List<ItemAvaliacaoResponseDTO> itensResposta = notasSalvas.stream()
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

        return new AvaliacaoAlunoResponseDTO(
                sessao.getId(),
                participacao.getAluno().getId(),
                participacao.isPresente(),
                itensResposta,
                notaRubricas,
                papel != null ? papel.getNome() : null,
                papel != null ? papel.getNotaFixa() : null,
                calcularNotaComPapel(notaRubricas, papel)
        );
    }

    public AvaliacaoAlunoResponseDTO obterAvaliacaoAluno(UUID sessaoId, UUID alunoId, UUID tutorId) {
        // Busca a Sessão e a Turma vinculada a ela
        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

        Turma turma = sessao.getProblema().getTurma();

        // Valida se o usuário autenticado é o tutor responsável pela turma
        if (!turma.getProfessor().getId().equals(tutorId)) {
            throw new AutorizacaoInvalidaException("Tutor não tem permissão para realizar avaliação nesta turma");
        }

        // Valida se a participação do aluno existe e se esteve presente
        ParticipacaoSessao participacao = participacaoSessaoRepository
                .findBySessao_IdAndAluno_Id(sessaoId, alunoId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Participação do aluno não encontrada nesta sessão. A chamada foi realizada?"));

        if (!participacao.isPresente()) {
            throw new RegraDeNegocioException("O aluno não estava presente nesta sessão e não pode ser avaliado.");
        }

        // Busca se já existem notas salvas para esta participação
        List<NotaCriterioSessao> notasSalvas = notaCriterioSessaoRepository
                .findByParticipacaoSessao_Id(participacao.getId());

        // Mapeia os itens (se houver notas salvas, preenche; se não, retorna lista vazia)
        List<ItemAvaliacaoResponseDTO> itensResposta = notasSalvas.stream()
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

        // Se ainda não foi avaliado, notaRubricas será nulo.
        BigDecimal notaComPapel = (notaRubricas != null) ? calcularNotaComPapel(notaRubricas, papel) : null;

        return new AvaliacaoAlunoResponseDTO(
                sessao.getId(),
                participacao.getAluno().getId(),
                participacao.isPresente(),
                itensResposta,
                notaRubricas,
                papel != null ? papel.getNome() : null,
                papel != null ? papel.getNotaFixa() : null,
                notaComPapel
        );

    }

    private void salvarNotasCriterios(
            ParticipacaoSessao participacao,
            List<TurmaCriterioConfig> criteriosTurma,
            List<ItemAvaliacaoRequestDTO> itensDTO
    ) {
        Map<UUID, TurmaCriterioConfig> criterioConfigMap = criteriosTurma.stream()
                .collect(Collectors.toMap(tcc -> tcc.getCriterioModelo().getId(), tcc -> tcc));

        // Soma dos produtos (percentual x peso)
        BigDecimal somaExata = BigDecimal.ZERO;

        for (ItemAvaliacaoRequestDTO item : itensDTO) {
            TurmaCriterioConfig criterioConfig = criterioConfigMap.get(item.criterioModeloId());

            TurmaRubricaConfig rubricaConfig = criterioConfig.getRubricas().stream()
                    .filter(trc -> trc.getNivelOrdem().equals(item.nivelOrdem()))
                    .findFirst()
                    .orElseThrow(() -> new RegraDeNegocioException(
                            "O nível de rubrica informado não existe para o critério correspondente."));

            BigDecimal pesoCriterio = criterioConfig.getPeso();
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

    private BigDecimal calcularNotaComPapel(BigDecimal notaRubricas, Papel papel) {
        if (papel == null) {
            return notaRubricas;
        }
        if (papel.getNotaFixa() == null) {
            throw new RegraDeNegocioException("O papel '" + papel.getNome() + "' não tem nota fixa configurada.");
        }

        BigDecimal notaFixa = papel.getNotaFixa();
        BigDecimal pesoDasRubricas = BigDecimal.TEN.subtract(notaFixa);

        // nota = F + R x (10 - F) / 10
        return notaFixa.add(
                notaRubricas.multiply(pesoDasRubricas).divide(BigDecimal.TEN, 2, RoundingMode.HALF_UP));
    }
}