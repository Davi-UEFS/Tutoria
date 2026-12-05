package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.chamada.RegistrarChamadaRequestDTO;
import com.Wonderwall.tutoria.dto.request.chamada.ItemChamadaRequestDTO;
import com.Wonderwall.tutoria.dto.response.chamada.ChamadaResponseDTO;
import com.Wonderwall.tutoria.dto.response.chamada.ItemChamadaResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.*;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.*;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class ChamadaService {

    private final SessaoRepository sessaoRepository;
    private final UserRepository userRepository;
    private final InscricaoRepository inscricaoRepository;
    private final PapelRepository papelRepository;
    private final ParticipacaoSessaoRepository participacaoRepository;
    private final FotoService fotoService;
    private final CalculoNotaService calculoNotaService;

    @Transactional
    public void realizarChamada(UUID sessaoId, UUID tutorId, RegistrarChamadaRequestDTO requestDTO) {

        // 1. Busca a Sessão e a Turma vinculada a ela
        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

        Turma turma = sessao.getProblema().getTurma();

        // 2. Valida se o usuário autenticado é o tutor responsável pela turma
        if (!turma.getProfessor().getId().equals(tutorId)) {
            throw new AutorizacaoInvalidaException("Tutor não tem permissão para realizar chamada nesta turma");
        }

        if (Boolean.FALSE.equals(turma.getAtiva())) {
            throw new RegraDeNegocioException("A turma está desativada.");
        }

        // 3. Validação em memória para impedir papéis duplicados na mesma sessão (ex: 2
        // Coordenadores)
        Set<UUID> papeisAtribuidos = new HashSet<>();
        for (var item : requestDTO.participacoes()) {
            if (item.papelId() != null) {
                if (!papeisAtribuidos.add(item.papelId())) {
                    throw new RegraDeNegocioException(
                            "Não é permitido atribuir o mesmo papel para múltiplos alunos na sessão");
                }
            }
        }

        // 4. Itera sobre cada aluno enviado na lista de chamada
        for (var item : requestDTO.participacoes()) {

            // Valida se o aluno está matriculado e ativo nesta turma
            boolean alunoMatriculado = inscricaoRepository
                    .existsByAluno_IdAndTurma_IdAndAtivaTrue(item.alunoId(), turma.getId());

            if (!alunoMatriculado) {
                throw new RegraDeNegocioException(
                        "Aluno com ID " + item.alunoId() + " não está matriculado nesta turma");
            }

            // Trata o papel (NULL se não informado)
            Papel papel = null;
            if (item.papelId() != null) {
                if (!item.presente()) {
                    throw new RegraDeNegocioException("Não é permitido atribuir papel para um aluno ausente");
                }
                papel = papelRepository.findById(item.papelId())
                        .orElseThrow(
                                () -> new ResourceNotFoundException("Papel não encontrado com ID: " + item.papelId()));
            }

            // Busca participação existente ou cria uma nova (Upsert)
            ParticipacaoSessao participacao = participacaoRepository
                    .findBySessao_IdAndAluno_Id(sessao.getId(), item.alunoId())
                    .orElseGet(() -> {
                        ParticipacaoSessao nova = new ParticipacaoSessao();
                        nova.setSessao(sessao);
                        nova.setAluno(userRepository.findById(item.alunoId())
                                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado")));
                        return nova;
                    });

            // Valida se o aluno já possui nota e estão tentando marcá-lo como ausente
            if (participacao.getNotaTutorSessao() != null && !item.presente()) {
                throw new RegraDeNegocioException("Não é permitido marcar como ausente um aluno que já" +
                        " possui nota de avaliação");
            }

            participacao.setPresente(item.presente());
            participacao.setFaltaJustificada(!item.presente() && item.faltaJustificada());
            participacao.setPapel(papel);
            participacao.setObservacaoIndividual(item.observacaoIndividual());

            participacaoRepository.save(participacao);
            calculoNotaService.recalcularNotaSessao(participacao);
        }

        // 5. Atualiza o horário em que a chamada foi consolidada na sessão
        sessao.setHorarioChamadaRealizada(LocalDateTime.now(ZoneOffset.UTC));
        sessaoRepository.save(sessao);
        requestDTO.participacoes().stream()
                .map(ItemChamadaRequestDTO::alunoId)
                .distinct()
                .forEach(alunoId -> calculoNotaService.recalcularNotaProblema(sessao.getProblema().getId(), alunoId));
    }

    @Transactional(readOnly = true)
    public ChamadaResponseDTO obterChamada(UUID sessaoId, UUID tutorId) {
        // 1. Busca a Sessão
        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada com ID: " + sessaoId));

        Turma turma = sessao.getProblema().getTurma();

        // 2. Valida se o tutor autenticado é o responsável pela turma
        if (!turma.getProfessor().getId().equals(tutorId)) {
            throw new AutorizacaoInvalidaException("Tutor não tem permissão para visualizar a chamada desta turma");
        }

        List<Inscricao> inscricoes = inscricaoRepository.findByTurma_Id(turma.getId());

        // 4. Busca as participações já salvas desta sessão
        Map<UUID, ParticipacaoSessao> participacaoPorAluno = participacaoRepository
                .findBySessao_Id(sessaoId)
                .stream()
                .collect(Collectors.toMap(p -> p.getAluno().getId(), p -> p));

        // 5. Monta a lista de alunos com status de presença e papéis
        boolean encerrada = sessao.getStatus() == StatusSessao.CONCLUIDA
                || sessao.getStatus() == StatusSessao.ARQUIVADA;
        List<ItemChamadaResponseDTO> itens = inscricoes.stream()
                .filter(i -> participacaoPorAluno.containsKey(i.getAluno().getId())
                        || (!encerrada && Boolean.TRUE.equals(i.getAtiva())))
                .map(inscricao -> {
                    Usuario aluno = inscricao.getAluno();
                    ParticipacaoSessao participacao = participacaoPorAluno.get(aluno.getId());

                    boolean presente = participacao != null && participacao.isPresente();
                    UUID papelId = (participacao != null && participacao.getPapel() != null)
                            ? participacao.getPapel().getId()
                            : null;
                    String papelNome = (participacao != null && participacao.getPapel() != null)
                            ? participacao.getPapel().getNome()
                            : null;
                    String observacao = (participacao != null)
                            ? participacao.getObservacaoIndividual()
                            : null;
                    String feedbackIndividual = (participacao != null)
                            ? participacao.getFeedbackIndividual()
                            : null;

                    return new ItemChamadaResponseDTO(
                            aluno.getId(),
                            participacao != null ? participacao.getId() : null,
                            aluno.getNome(),
                            aluno.getMatricula(),
                            fotoService.gerarUrlAssinada(aluno.getFotoPerfilUrl(), 3600),
                            presente,
                            participacao != null && participacao.isFaltaJustificada(),
                            papelId,
                            papelNome,
                            observacao,
                            feedbackIndividual,
                            Boolean.TRUE.equals(inscricao.getAtiva())
                    );
                })
                .sorted(Comparator.comparing(ItemChamadaResponseDTO::nome, String.CASE_INSENSITIVE_ORDER))
                .toList();

        return new ChamadaResponseDTO(
                sessao.getId(),
                turma.getId(),
                turma.getNome(),
                sessao.getDataPlanejada(),
                sessao.getHorarioChamadaRealizada() == null
                        ? null
                        : sessao.getHorarioChamadaRealizada()
                                .atOffset(ZoneOffset.UTC),
                itens);
    }
}
