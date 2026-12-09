package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.notificacao.NotificacaoResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.NotificacaoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class NotificacaoService {

    private final InscricaoRepository inscricaoRepository;
    private final NotificacaoRepository notificacaoRepository;

    @Transactional
    public void registrarEvento(Sessao sessao, TipoNotificacao tipo) {
        Problema problema = sessao.getProblema();
        Turma turma = problema.getTurma();
        String titulo = obterTitulo(tipo);
        String descricao = obterDescricao(tipo, problema.getTitulo());

        List<Notificacao> notificacoes = inscricaoRepository
                .findByTurma_IdAndAtivaTrue(turma.getId())
                .stream()
                .map(inscricao -> {
                    Notificacao notificacao = new Notificacao();
                    notificacao.setDestinatario(inscricao.getAluno());
                    notificacao.setSessao(sessao);
                    notificacao.setTipo(tipo);
                    notificacao.setTitulo(titulo);
                    notificacao.setDescricao(descricao);
                    return notificacao;
                })
                .toList();

        if (!notificacoes.isEmpty()) {
            notificacaoRepository.saveAll(notificacoes);
        }
    }

    @Transactional(readOnly = true)
    public List<NotificacaoResponseDTO> listarDoAluno(UUID alunoId) {
        return notificacaoRepository.findTop50ByDestinatario_IdOrderByCriadaEmDesc(alunoId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public long contarNaoVisualizadas(UUID alunoId) {
        return notificacaoRepository.countByDestinatario_IdAndVisualizadaEmIsNull(alunoId);
    }

    @Transactional
    public void marcarComoVisualizada(UUID notificacaoId, UUID alunoId) {
        Notificacao notificacao = notificacaoRepository
                .findByIdAndDestinatario_Id(notificacaoId, alunoId)
                .orElseThrow(() -> new ResourceNotFoundException("Notificação não encontrada"));

        if (notificacao.getVisualizadaEm() == null) {
            notificacao.setVisualizadaEm(LocalDateTime.now());
            notificacaoRepository.save(notificacao);
        }
    }

    @Transactional
    public void marcarTodasComoVisualizadas(UUID alunoId) {
        notificacaoRepository.marcarNaoVisualizadasComoVisualizadas(alunoId, LocalDateTime.now());
    }

    private NotificacaoResponseDTO toResponse(Notificacao notificacao) {
        Sessao sessao = notificacao.getSessao();
        UUID turmaId = sessao.getProblema().getTurma().getId();
        return new NotificacaoResponseDTO(
                notificacao.getId(),
                notificacao.getTipo(),
                notificacao.getTitulo(),
                notificacao.getDescricao(),
                notificacao.getCriadaEm().atZone(ZoneId.systemDefault()).toOffsetDateTime(),
                notificacao.getVisualizadaEm() != null,
                sessao.getId(),
                turmaId
        );
    }

    private String obterTitulo(TipoNotificacao tipo) {
        return switch (tipo) {
            case SESSAO_DISPONIVEL -> "Nova sessão disponível";
            case AVALIACAO_ABERTA -> "Avaliação aberta";
            case NOTAS_LANCADAS -> "Notas lançadas";
        };
    }

    private String obterDescricao(TipoNotificacao tipo, String problema) {
        return switch (tipo) {
            case SESSAO_DISPONIVEL -> "Uma nova sessão de " + problema + " está disponível.";
            case AVALIACAO_ABERTA -> "As avaliações da sessão de " + problema + " estão abertas.";
            case NOTAS_LANCADAS -> "As notas da sessão de " + problema + " estão disponíveis.";
        };
    }
}
