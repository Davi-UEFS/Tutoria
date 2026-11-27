package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.notas.HistoricoDesempenhoTurmaResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.NotasResponseDTO;
import com.Wonderwall.tutoria.entity.Inscricao;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.ProblemaRepository;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class HistoricoDesempenhoService {

    private final TurmaRepository turmaRepository;
    private final InscricaoRepository inscricaoRepository;
    private final ProblemaRepository problemaRepository;
    private final NotaService notaService;
    private final CalculoNotaService calculoNotaService;
    private final ParticipacaoSessaoRepository participacaoSessaoRepository;

    @Transactional(readOnly = true)
    public HistoricoDesempenhoTurmaResponseDTO buscarHistoricoDaTurma(UUID turmaId, UUID tutorId) {
        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Turma não encontrada."));

        if (!turma.getProfessor().getId().equals(tutorId)) {
            throw new AutorizacaoInvalidaException("O usuário não é tutor desta turma.");
        }

        List<Problema> problemas = problemaRepository.findByTurmaId(turmaId);
        List<ParticipacaoSessao> participacoes = participacaoSessaoRepository
                .findBySessao_Problema_Turma_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, StatusSessao.CONCLUIDA);
        Map<UUID, List<ParticipacaoSessao>> porAluno = participacoes.stream()
                .collect(Collectors.groupingBy(p -> p.getAluno().getId()));
        List<HistoricoDesempenhoTurmaResponseDTO.AlunoHistoricoDesempenhoDTO> alunos =
                inscricaoRepository.findByTurma_Id(turmaId).stream()
                        .filter(i -> Boolean.TRUE.equals(i.getAtiva()) || porAluno.containsKey(i.getAluno().getId()))
                        .map(inscricao -> montarHistoricoDoAluno(inscricao, problemas,
                                porAluno.getOrDefault(inscricao.getAluno().getId(), List.of())))
                        .toList();

        return new HistoricoDesempenhoTurmaResponseDTO(
                turmaId,
                calculoNotaService.calcularMediaGeralDaTurma(participacoes),
                alunos
        );
    }

    private HistoricoDesempenhoTurmaResponseDTO.AlunoHistoricoDesempenhoDTO montarHistoricoDoAluno(
            Inscricao inscricao,
            List<Problema> problemas,
            List<ParticipacaoSessao> participacoes
    ) {
        Usuario aluno = inscricao.getAluno();
        NotasResponseDTO notasDaTurma = notaService.montarNotasDaTurma(participacoes);
        Map<UUID, List<ParticipacaoSessao>> porProblema = participacoes.stream()
                .collect(Collectors.groupingBy(p -> p.getSessao().getProblema().getId()));
        List<HistoricoDesempenhoTurmaResponseDTO.NotasPorProblemaDTO> notasPorProblema = problemas.stream()
                .filter(problema -> Boolean.TRUE.equals(inscricao.getAtiva()) || porProblema.containsKey(problema.getId()))
                .map(problema -> new HistoricoDesempenhoTurmaResponseDTO.NotasPorProblemaDTO(
                        problema.getId(),
                        problema.getTitulo(),
                        notaService.montarNotasDoProblema(porProblema.getOrDefault(problema.getId(), List.of()))
                ))
                .toList();

        return new HistoricoDesempenhoTurmaResponseDTO.AlunoHistoricoDesempenhoDTO(
                aluno.getId(),
                aluno.getNome(),
                aluno.getMatricula(),
                Boolean.TRUE.equals(inscricao.getAtiva()),
                notasDaTurma,
                notasPorProblema
        );
    }

}
