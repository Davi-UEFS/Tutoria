package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.avaliacaopar.AutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.AvaliacaoParesLoteRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.LiberacaoAvaliacoesRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.NotaColegaRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.RetificacaoAutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AutoavaliacoesSessaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AvaliacaoParResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.MinhasAvaliacoesResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.ProgressoAvaliacaoSessaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.inscricao.AlunoTurmaDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.AvaliacaoParRepository;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import com.Wonderwall.tutoria.repository.SessaoRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Registra, consulta e retifica as avaliações que os alunos fazem em uma
 * sessão.
 *
 * <h2>Conceitos</h2>
 * Todas as avaliações são persistidas como {@link AvaliacaoPar}; o que muda é a
 * relação
 * entre avaliador e avaliado:
 * <ul>
 * <li><b>Autoavaliação</b>: avaliador e avaliado são o mesmo aluno
 * ({@link AvaliacaoPar#isAutoavaliacao()}). Só é criada por
 * {@link #submeterAutoavaliacao} e é a única que o tutor pode retificar.</li>
 * <li><b>Avaliação por pares</b>: nota que um aluno dá a um colega diferente
 * dele.
 * Só é criada por {@link #submeterAvaliacoesPares}.</li>
 * </ul>
 */
@Service
@AllArgsConstructor
public class AvaliacaoParService {

    private final AvaliacaoParRepository avaliacaoParRepository;
    private final ParticipacaoSessaoRepository participacaoSessaoRepository;
    private final SessaoRepository sessaoRepository;
    private final UserRepository userRepository;
    private final CalculoNotaService calculoNotaService;
    private final InscricaoRepository inscricaoRepository;
    private final FotoService fotoService;

    // ====================================================================
    // ALUNO: AUTOAVALIAÇÃO
    // ====================================================================

    /**
     * Cria ou atualiza a autoavaliação do aluno na sessão.
     *
     * <p>
     * Pré-condições: a sessão existe e não está arquivada; está
     * {@code EM_ANDAMENTO};
     * tem a autoavaliação habilitada; o aluno pertence à sessão (ou turma) e está
     * presente;
     * o usuário existe e tem perfil {@code ALUNO}.
     *
     * <p>
     * Se a autoavaliação já existe, só é alterada quando a nota ou a justificativa
     * mudam; nesse caso {@code dataAtualizacao} recebe o horário atual. A
     * {@code dataSubmissao} original é mantida.
     *
     * @param sessaoId ID da sessão
     * @param alunoId  ID do aluno autenticado
     * @param dto      nota e justificativa opcional
     * @return a autoavaliação salva
     */
    @Transactional
    public AvaliacaoParResponseDTO submeterAutoavaliacao(
            UUID sessaoId, UUID alunoId, AutoavaliacaoRequestDTO dto) {

        Sessao sessao = buscarSessaoVisivel(sessaoId);
        exigirEmAndamento(sessao);
        exigirHabilitado(sessao.isHabilitaAutoavaliacao(),
                "Autoavaliação desabilitada nesta sessão");
        exigirHabilitado(sessao.isAutoavaliacaoAberta(),
                "O tutor ainda não liberou a autoavaliação nesta sessão");

        ParticipacaoSessao participacao = buscarParticipacao(sessaoId, alunoId);
        exigirPresente(participacao);

        Usuario aluno = buscarAluno(alunoId);
        exigirInscricaoAtiva(sessao, alunoId);

        AvaliacaoPar existente = avaliacaoParRepository
                .findBySessao_IdAndAvaliador_IdAndAvaliado_Id(sessaoId, alunoId, alunoId)
                .orElse(null);

        AvaliacaoPar avaliacao = montarOuAtualizar(
                existente, sessao, aluno, aluno,
                dto.nota(), dto.justificativa(), LocalDateTime.now());

        AvaliacaoPar salva = avaliacaoParRepository.save(avaliacao);

        recalcularNotaDaParticipacao(sessaoId, alunoId);

        return AvaliacaoParResponseDTO.toDTO(salva);
    }

    /**
     * Consulta a autoavaliação do aluno autenticado em uma sessão específica.
     *
     * @param sessaoId ID da sessão
     * @param alunoId  ID do aluno autenticado
     * @return a autoavaliação do aluno
     * @throws ResourceNotFoundException    sessão não encontrada ou autoavaliação
     *                                      não realizada
     * @throws AutorizacaoInvalidaException aluno não pertence à sessão
     */
    @Transactional(readOnly = true)
    public AvaliacaoParResponseDTO consultarAutoavaliacao(UUID sessaoId, UUID alunoId) {
        Sessao sessao = buscarSessaoVisivel(sessaoId);
        exigirInscricaoAtiva(sessao, alunoId);
        buscarParticipacao(sessaoId, alunoId);

        return avaliacaoParRepository
                .findBySessao_IdAndAvaliador_IdAndAvaliado_Id(sessaoId, alunoId, alunoId)
                .map(AvaliacaoParResponseDTO::toDTO)
                .orElseThrow(() -> new ResourceNotFoundException("Autoavaliação não encontrada para esta sessão"));
    }

    /**
     * Retorna, para a tela do aluno, as avaliações que ele fez na sessão e o que
     * ainda falta.
     *
     * @param sessaoId ID da sessão
     * @param alunoId  ID do aluno autenticado
     * @return autoavaliação, avaliações feitas aos colegas, colegas pendentes e
     *         indicadores
     *         de edição
     */
    @Transactional(readOnly = true)
    public MinhasAvaliacoesResponseDTO consultarMinhasAvaliacoes(UUID sessaoId, UUID alunoId) {

        Sessao sessao = buscarSessaoVisivel(sessaoId);
        exigirInscricaoAtiva(sessao, alunoId);
        ParticipacaoSessao participacao = buscarParticipacao(sessaoId, alunoId);

        exigirPresente(participacao);

        boolean turmaAtiva = Boolean.TRUE.equals(sessao.getProblema().getTurma().getAtiva());
        boolean autoavaliacaoLiberada = turmaAtiva && sessao.isHabilitaAutoavaliacao()
                && sessao.isAutoavaliacaoAberta()
                && sessao.getStatus() == StatusSessao.EM_ANDAMENTO;
        boolean paresLiberada = turmaAtiva && sessao.isHabilitaAvaliacaoPares()
                && sessao.isAvaliacaoParesAberta()
                && sessao.getStatus() == StatusSessao.EM_ANDAMENTO;

        AvaliacaoParResponseDTO autoavaliacao = null;
        List<AvaliacaoParResponseDTO> avaliacoesColegas = new ArrayList<>();

        for (AvaliacaoPar a : avaliacaoParRepository
                .findBySessao_IdAndAvaliador_Id(sessaoId, alunoId)) {
            if (a.isAutoavaliacao()) {
                autoavaliacao = AvaliacaoParResponseDTO.toDTO(a);
            } else {
                avaliacoesColegas.add(AvaliacaoParResponseDTO.toDTO(a));
            }
        }

        List<UUID> colegasPendentes = paresLiberada
                ? avaliacaoParRepository.findColegasPendentes(sessaoId, alunoId)
                : List.of();

        List<AlunoTurmaDTO> colegas = participacaoSessaoRepository.findBySessao_Id(sessaoId).stream()
                .filter(p -> p.isPresente() && !p.getAluno().getId().equals(alunoId))
                .map(p -> new AlunoTurmaDTO(p.getAluno().getId(), p.getAluno().getNome(),
                        fotoService.gerarUrlAssinada(p.getAluno().getFotoPerfilUrl(), 3600), null,
                        inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                                p.getAluno().getId(), sessao.getProblema().getTurma().getId())))
                .sorted(Comparator.comparing(AlunoTurmaDTO::nome, String.CASE_INSENSITIVE_ORDER))
                .toList();

        return new MinhasAvaliacoesResponseDTO(
                autoavaliacaoLiberada,
                paresLiberada,
                autoavaliacaoLiberada,
                paresLiberada,
                autoavaliacao,
                avaliacoesColegas,
                colegasPendentes,
                colegas);
    }

    // ====================================================================
    // ALUNO: AVALIAÇÃO POR PARES
    // ====================================================================

    @Transactional
    public List<AvaliacaoParResponseDTO> submeterAvaliacoesPares(
            UUID sessaoId, UUID avaliadorId, AvaliacaoParesLoteRequestDTO dto) {

        Sessao sessao = buscarSessaoVisivel(sessaoId);
        exigirEmAndamento(sessao);
        exigirHabilitado(sessao.isHabilitaAvaliacaoPares(),
                "Avaliação por pares desabilitada nesta sessão");
        exigirHabilitado(sessao.isAvaliacaoParesAberta(),
                "O tutor ainda não liberou a avaliação por pares nesta sessão");

        Set<UUID> presentes = participacaoSessaoRepository.findAlunoIdsPresentes(sessaoId);

        if (!presentes.contains(avaliadorId)) {
            throw new RegraDeNegocioException("Aluno não esteve presente nesta sessão");
        }

        // Validação do lote
        Set<UUID> avaliadosDoLote = new LinkedHashSet<>();
        for (NotaColegaRequestDTO item : dto.avaliacoes()) {
            UUID avaliadoId = item.avaliadoId();

            if (avaliadoId.equals(avaliadorId)) {
                throw new RegraDeNegocioException(
                        "Para avaliar a si mesmo, use a autoavaliação");
            }
            if (!presentes.contains(avaliadoId)) {
                throw new RegraDeNegocioException(
                        "O colega avaliado não esteve presente nesta sessão");
            }
            if (!avaliadosDoLote.add(avaliadoId)) {
                throw new RegraDeNegocioException("Colega repetido no envio");
            }
        }

        Usuario avaliador = buscarAluno(avaliadorId);
        exigirInscricaoAtiva(sessao, avaliadorId);

        Map<UUID, AvaliacaoPar> existentes = avaliacaoParRepository
                .findBySessao_IdAndAvaliador_Id(sessaoId, avaliadorId)
                .stream()
                .collect(Collectors.toMap(a -> a.getAvaliado().getId(), Function.identity()));

        LocalDateTime agora = LocalDateTime.now();
        List<AvaliacaoPar> avaliacoes = new ArrayList<>();

        for (NotaColegaRequestDTO item : dto.avaliacoes()) {
            Usuario avaliado = userRepository.getReferenceById(item.avaliadoId());

            avaliacoes.add(montarOuAtualizar(
                    existentes.get(item.avaliadoId()), sessao, avaliador, avaliado,
                    item.nota(), item.justificativa(), agora));
        }

        List<AvaliacaoPar> salvas = avaliacaoParRepository.saveAll(avaliacoes);

        for (UUID avaliadoId : avaliadosDoLote) {
            recalcularNotaDaParticipacao(sessaoId, avaliadoId);
        }

        return salvas.stream().map(AvaliacaoParResponseDTO::toDTO).toList();
    }

    // ====================================================================
    // TUTOR
    // ====================================================================

    @Transactional
    public ProgressoAvaliacaoSessaoResponseDTO atualizarLiberacaoAvaliacoes(
            UUID sessaoId, UUID tutorId, LiberacaoAvaliacoesRequestDTO dto) {
        Sessao sessao = buscarSessaoVisivel(sessaoId);
        exigirTutorDaSessao(sessao, tutorId);
        exigirEmAndamento(sessao);

        if (dto.autoavaliacaoAberta() && !sessao.isHabilitaAutoavaliacao()) {
            throw new RegraDeNegocioException("A autoavaliação não está habilitada nesta sessão");
        }
        if (dto.avaliacaoParesAberta() && !sessao.isHabilitaAvaliacaoPares()) {
            throw new RegraDeNegocioException("A avaliação por pares não está habilitada nesta sessão");
        }

        sessao.setAutoavaliacaoAberta(dto.autoavaliacaoAberta());
        sessao.setAvaliacaoParesAberta(dto.avaliacaoParesAberta());
        sessaoRepository.save(sessao);

        return consultarProgressoAvaliacoes(sessaoId, tutorId);
    }

    @Transactional(readOnly = true)
    public ProgressoAvaliacaoSessaoResponseDTO consultarProgressoAvaliacoes(
            UUID sessaoId, UUID tutorId) {
        Sessao sessao = buscarSessaoVisivel(sessaoId);
        exigirTutorDaSessao(sessao, tutorId);

        List<UUID> presentes = participacaoSessaoRepository.findBySessao_Id(sessaoId).stream()
                .filter(ParticipacaoSessao::isPresente)
                .map(participacao -> participacao.getAluno().getId())
                .toList();
        Set<UUID> presentesSet = new HashSet<>(presentes);
        Set<UUID> autoavaliacoes = new HashSet<>();
        Map<UUID, Set<UUID>> paresPorAvaliador = new HashMap<>();

        for (AvaliacaoParRepository.AvaliacaoParIds avaliacao
                : avaliacaoParRepository.findIdsBySessao_Id(sessaoId)) {
            if (avaliacao.getAvaliadorId().equals(avaliacao.getAvaliadoId())) {
                autoavaliacoes.add(avaliacao.getAvaliadorId());
            } else if (presentesSet.contains(avaliacao.getAvaliadorId())
                    && presentesSet.contains(avaliacao.getAvaliadoId())) {
                paresPorAvaliador
                        .computeIfAbsent(avaliacao.getAvaliadorId(), ignored -> new HashSet<>())
                        .add(avaliacao.getAvaliadoId());
            }
        }

        int totalParesEsperados = Math.max(presentes.size() - 1, 0);
        List<ProgressoAvaliacaoSessaoResponseDTO.Aluno> progresso = presentes.stream()
                .map(alunoId -> new ProgressoAvaliacaoSessaoResponseDTO.Aluno(
                        alunoId,
                        autoavaliacoes.contains(alunoId),
                        paresPorAvaliador.getOrDefault(alunoId, Set.of()).size(),
                        totalParesEsperados))
                .toList();

        return new ProgressoAvaliacaoSessaoResponseDTO(
                sessao.isHabilitaAutoavaliacao(),
                sessao.isAutoavaliacaoAberta(),
                sessao.isHabilitaAvaliacaoPares(),
                sessao.isAvaliacaoParesAberta(),
                progresso);
    }

    /**
     * Retorna, para a tela do tutor, as autoavaliações enviadas na sessão e os
     * alunos que
     * ainda não enviaram a sua.
     *
     * @param sessaoId ID da sessão
     * @param tutorId  ID do tutor autenticado
     * @return autoavaliações, pendentes e indicador de retificação
     */
    @Transactional(readOnly = true)
    public AutoavaliacoesSessaoResponseDTO consultarAutoavaliacoesDaSessao(
            UUID sessaoId, UUID tutorId) {

        Sessao sessao = buscarSessaoVisivel(sessaoId);
        exigirTutorDaSessao(sessao, tutorId);

        boolean retificavel = sessao.getStatus() == StatusSessao.CONCLUIDA;

        List<AvaliacaoParResponseDTO> autoavaliacoes = avaliacaoParRepository
                .findAutoavaliacoesDaSessao(sessaoId)
                .stream()
                .map(AvaliacaoParResponseDTO::toDTO)
                .toList();

        List<UUID> alunosSemAutoavaliacao = sessao.isHabilitaAutoavaliacao()
                ? avaliacaoParRepository.findAlunosSemAutoavaliacao(sessaoId)
                : List.of();

        return new AutoavaliacoesSessaoResponseDTO(
                retificavel, autoavaliacoes, alunosSemAutoavaliacao);
    }

    /**
     * Permite ao tutor corrigir a nota de uma autoavaliação, registrando uma
     * justificativa.
     *
     * @param avaliacaoId ID da autoavaliação
     * @param tutorId     ID do tutor autenticado
     * @param dto         nova nota e justificativa do tutor
     * @return a autoavaliação retificada
     */
    @Transactional
    public AvaliacaoParResponseDTO retificarAutoavaliacao(
            UUID avaliacaoId, UUID tutorId, RetificacaoAutoavaliacaoRequestDTO dto) {

        AvaliacaoPar avaliacao = avaliacaoParRepository.findById(avaliacaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Avaliação não encontrada"));

        Sessao sessao = buscarSessaoVisivel(avaliacao.getSessao().getId());
        exigirTutorDaSessao(sessao, tutorId);
        exigirConcluida(sessao);

        avaliacao.retificar(dto.novaNota(), dto.justificativa(), LocalDateTime.now());
        AvaliacaoPar salva = avaliacaoParRepository.save(avaliacao);

        recalcularNotaDaParticipacao(sessao.getId(), avaliacao.getAvaliado().getId());

        calculoNotaService.recalcularNotaProblema(
                sessao.getProblema().getId(), avaliacao.getAvaliado().getId());

        return AvaliacaoParResponseDTO.toDTO(salva);
    }

    // ====================================================================
    // PRIVADOS: validações e busca de entidades
    // ====================================================================

    private Sessao buscarSessaoVisivel(UUID sessaoId) {
        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

        if (sessao.getStatus() == StatusSessao.ARQUIVADA) {
            throw new ResourceNotFoundException("Sessão não encontrada");
        }
        return sessao;
    }

    private void exigirEmAndamento(Sessao sessao) {
        if (sessao.getStatus() != StatusSessao.EM_ANDAMENTO) {
            throw new RegraDeNegocioException("A sessão não está em andamento");
        }
        if (!Boolean.TRUE.equals(sessao.getProblema().getTurma().getAtiva())) {
            throw new RegraDeNegocioException("A turma está desativada.");
        }
    }

    private void exigirConcluida(Sessao sessao) {
        if (sessao.getStatus() != StatusSessao.CONCLUIDA) {
            throw new RegraDeNegocioException(
                    "A retificação só é permitida em sessões concluídas");
        }
    }

    private void exigirHabilitado(boolean habilitado, String mensagem) {
        if (!habilitado) {
            throw new RegraDeNegocioException(mensagem);
        }
    }

    private void exigirTutorDaSessao(Sessao sessao, UUID tutorId) {
        UUID tutorDaTurmaId = sessao.getProblema().getTurma().getProfessor().getId();

        if (!tutorDaTurmaId.equals(tutorId)) {
            throw new AutorizacaoInvalidaException("O usuário não é tutor desta sessão");
        }
    }

    private ParticipacaoSessao buscarParticipacao(UUID sessaoId, UUID alunoId) {
        return participacaoSessaoRepository.findBySessao_IdAndAluno_Id(sessaoId, alunoId)
                .orElseThrow(() -> new RegraDeNegocioException("O aluno não participou da sessão"));
    }

    private void exigirPresente(ParticipacaoSessao participacao) {
        if (!participacao.isPresente()) {
            throw new RegraDeNegocioException("Aluno não esteve presente nesta sessão");
        }
    }

    private void exigirInscricaoAtiva(Sessao sessao, UUID alunoId) {
        if (!inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(
                alunoId, sessao.getProblema().getTurma().getId())) {
            throw new AutorizacaoInvalidaException("O aluno não possui inscrição ativa nesta turma.");
        }
    }

    private Usuario buscarAluno(UUID alunoId) {
        Usuario aluno = userRepository.findById(alunoId)
                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado"));

        if (aluno.getTipo() != Role.ALUNO) {
            throw new AutorizacaoInvalidaException("Usuário não é um aluno");
        }
        return aluno;
    }

    // ====================================================================
    // PRIVADOS: upsert e notas
    // ====================================================================

    private AvaliacaoPar montarOuAtualizar(
            AvaliacaoPar existente, Sessao sessao, Usuario avaliador, Usuario avaliado,
            BigDecimal nota, String justificativa, LocalDateTime agora) {

        if (existente == null) {
            AvaliacaoPar nova = new AvaliacaoPar();
            nova.setSessao(sessao);
            nova.setAvaliador(avaliador);
            nova.setAvaliado(avaliado);
            nova.setNota(nota);
            nova.setJustificativaAluno(justificativa);
            nova.setDataSubmissao(agora);
            return nova;
        }

        boolean mudou = existente.getNota().compareTo(nota) != 0
                || !Objects.equals(existente.getJustificativaAluno(), justificativa);

        if (mudou) {
            existente.setNota(nota);
            existente.setJustificativaAluno(justificativa);
            existente.setDataAtualizacao(agora);
        }
        return existente;
    }

    private void recalcularNotaDaParticipacao(UUID sessaoId, UUID alunoId) {
        calculoNotaService.recalcularNotaSessao(buscarParticipacao(sessaoId, alunoId));
    }
}
