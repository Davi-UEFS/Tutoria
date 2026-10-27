package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.notas.HistoricoDesempenhoTurmaResponseDTO;
import com.Wonderwall.tutoria.dto.response.notas.NotasResponseDTO;
import com.Wonderwall.tutoria.entity.Inscricao;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.ProblemaRepository;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class HistoricoDesempenhoService {

    private final TurmaRepository turmaRepository;
    private final InscricaoRepository inscricaoRepository;
    private final ProblemaRepository problemaRepository;
    private final NotaService notaService;

    @Transactional(readOnly = true)
    public HistoricoDesempenhoTurmaResponseDTO buscarHistoricoDaTurma(UUID turmaId, UUID tutorId) {
        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Turma não encontrada."));

        if (!turma.getProfessor().getId().equals(tutorId)) {
            throw new AutorizacaoInvalidaException("O usuário não é tutor desta turma.");
        }

        List<Problema> problemas = problemaRepository.findByTurmaId(turmaId);
        List<HistoricoDesempenhoTurmaResponseDTO.AlunoHistoricoDesempenhoDTO> alunos =
                inscricaoRepository.findByTurma_IdAndAtivaTrue(turmaId).stream()
                        .map(Inscricao::getAluno)
                        .map(aluno -> montarHistoricoDoAluno(turmaId, tutorId, aluno.getId(), aluno.getNome(),
                                aluno.getMatricula(), problemas))
                        .toList();

        return new HistoricoDesempenhoTurmaResponseDTO(
                turmaId,
                calcularMediaFinalDaTurma(alunos),
                alunos
        );
    }

    private HistoricoDesempenhoTurmaResponseDTO.AlunoHistoricoDesempenhoDTO montarHistoricoDoAluno(
            UUID turmaId,
            UUID tutorId,
            UUID alunoId,
            String nome,
            String matricula,
            List<Problema> problemas
    ) {
        NotasResponseDTO notasDaTurma = notaService.buscarNotasDaTurmaPorAluno(turmaId, alunoId, tutorId);
        List<HistoricoDesempenhoTurmaResponseDTO.NotasPorProblemaDTO> notasPorProblema = problemas.stream()
                .map(problema -> new HistoricoDesempenhoTurmaResponseDTO.NotasPorProblemaDTO(
                        problema.getId(),
                        problema.getTitulo(),
                        notaService.buscarNotasDoProblemaPorAluno(problema.getId(), alunoId, tutorId)
                ))
                .toList();

        return new HistoricoDesempenhoTurmaResponseDTO.AlunoHistoricoDesempenhoDTO(
                alunoId,
                nome,
                matricula,
                notasDaTurma,
                notasPorProblema
        );
    }

    private BigDecimal calcularMediaFinalDaTurma(
            List<HistoricoDesempenhoTurmaResponseDTO.AlunoHistoricoDesempenhoDTO> alunos
    ) {
        List<BigDecimal> mediasIndividuais = alunos.stream()
                .map(aluno -> aluno.notasDaTurma().resumo().mediaFinal())
                .filter(Objects::nonNull)
                .toList();

        if (mediasIndividuais.isEmpty()) {
            return null;
        }

        return mediasIndividuais.stream()
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(mediasIndividuais.size()), 2, RoundingMode.HALF_UP);
    }
}
