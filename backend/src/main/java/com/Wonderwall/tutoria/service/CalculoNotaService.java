package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.avaliacao.NotasProblemaResponseDTO;
import com.Wonderwall.tutoria.entity.NotaFinalProblema;
import com.Wonderwall.tutoria.entity.Papel;
import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.repository.NotaFinalProblemaRepository;
import com.Wonderwall.tutoria.repository.ParticipacaoSessaoRepository;
import com.Wonderwall.tutoria.util.CalculadoraNotaUtil;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;

@Service
@AllArgsConstructor
public class CalculoNotaService {

    private final ParticipacaoSessaoRepository participacaoSessaoRepository;
    private final NotaFinalProblemaRepository notaFinalProblemaRepository;

    @Transactional
    public void recalcularNotaSessao(ParticipacaoSessao participacao) {
        // Falta justificada: notaSessaoFinal = null (fora da média)
        if (participacao.isFaltaJustificada()) {
            participacao.setNotaSessaoFinal(null);
            participacaoSessaoRepository.save(participacao);
            return;
        }

        // Ausente não justificado: notaSessaoFinal = 0.00
        if (!participacao.isPresente()) {
            participacao.setNotaSessaoFinal(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            participacaoSessaoRepository.save(participacao);
            return;
        }

        // Presente sem avaliação do tutor (notaTutorSessao nula): notaSessaoFinal = null (pendente)
        BigDecimal notaRubricas = participacao.getNotaTutorSessao();
        if (notaRubricas == null) {
            participacao.setNotaSessaoFinal(null);
            participacaoSessaoRepository.save(participacao);
            return;
        }

        // Presente e avaliado: calcula com papel (Passo 1)
        Papel papel = participacao.getPapel();
        BigDecimal notaComPapel = CalculadoraNotaUtil.calcularNotaComPapel(
                notaRubricas,
                papel != null ? papel.getNotaFixa() : null,
                papel != null ? papel.getNome() : null
        );

        // enquanto autoavaliação e pares não existem, a nota da sessão é a do tutor com papel
        participacao.setNotaSessaoFinal(notaComPapel.setScale(2, RoundingMode.HALF_UP));
        participacaoSessaoRepository.save(participacao);
    }

    @Transactional
    public void recalcularNotaProblema(UUID problemaId, UUID alunoId) {
        // Pega as participações do aluno nas sessões CONCLUIDA do problema que tenham nota não nula
        List<ParticipacaoSessao> participacoesValidas = participacaoSessaoRepository
                .findBySessao_Problema_IdAndAluno_Id(problemaId, alunoId).stream()
                .filter(p -> p.getSessao().getStatus() == StatusSessao.CONCLUIDA)
                .filter(p -> p.getNotaSessaoFinal() != null)
                .toList();

        // Se não houver nenhuma, remova a nota do problema existente ou não crie
        if (participacoesValidas.isEmpty()) {
            notaFinalProblemaRepository.findByProblema_IdAndAluno_Id(problemaId, alunoId)
                    .ifPresent(notaFinalProblemaRepository::delete);
            return;
        }

        // Faz a média e arredonda uma vez só, em 2 casas e HALF_UP
        BigDecimal somaNotas = BigDecimal.ZERO;
        for (ParticipacaoSessao p : participacoesValidas) {
            somaNotas = somaNotas.add(p.getNotaSessaoFinal());
        }

        BigDecimal mediaFinal = somaNotas.divide(
                BigDecimal.valueOf(participacoesValidas.size()),
                2,
                RoundingMode.HALF_UP
        );

        // Atualiza ou cria a NotaFinalProblema, com dataRegistro
        NotaFinalProblema notaFinalProblema = notaFinalProblemaRepository
                .findByProblema_IdAndAluno_Id(problemaId, alunoId)
                .orElseGet(NotaFinalProblema::new);

        if (notaFinalProblema.getId() == null) {
            ParticipacaoSessao referencia = participacoesValidas.getFirst();
            notaFinalProblema.setProblema(referencia.getSessao().getProblema());
            notaFinalProblema.setAluno(referencia.getAluno());
        }

        notaFinalProblema.setNotaFinal(mediaFinal);

        // Salvamento no repositório
        notaFinalProblemaRepository.save(notaFinalProblema);
    }

    @Transactional(readOnly = true)
    public NotasProblemaResponseDTO obterNotasDoProblema(UUID problemaId, UUID alunoId) {
        // 1. Busca a nota final consolidada do problema (se existir)
        NotaFinalProblema notaFinalProblema = notaFinalProblemaRepository
                .findByProblema_IdAndAluno_Id(problemaId, alunoId)
                .orElse(null);

        // 2. Busca todas as participações/sessões desse aluno para o problema
        List<ParticipacaoSessao> participacoes = participacaoSessaoRepository
                .findBySessao_Problema_IdAndAluno_Id(problemaId, alunoId);

        // 3. Mapeia as sessões para o DTO interno
        List<NotasProblemaResponseDTO.SessaoNotaDTO> sessoesDto = participacoes.stream()
                .map(p -> new NotasProblemaResponseDTO.SessaoNotaDTO(
                        p.getSessao().getId(),
                        p.getSessao().getStatus().name(),
                        p.getNotaSessaoFinal()
                ))
                .toList();

        // 4. Retorna o DTO consolidado
        return new NotasProblemaResponseDTO(
                problemaId,
                alunoId,
                notaFinalProblema != null ? notaFinalProblema.getNotaFinal() : null,
                notaFinalProblema != null ? notaFinalProblema.getComentarioFeedback() : null,
                notaFinalProblema != null ? notaFinalProblema.getDataRegistro() : null,
                sessoesDto
        );
    }
}