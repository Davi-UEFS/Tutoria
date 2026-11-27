package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.frequencia.FrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.frequencia.ItemFrequenciaResponseDTO;
import com.Wonderwall.tutoria.dto.response.frequencia.ResumoFrequenciaResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.FrequenciaMapper;
import com.Wonderwall.tutoria.repository.*;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class FrequenciaService {

    private final ParticipacaoSessaoRepository participacaoSessaoRepository;
    private final TurmaRepository turmaRepository;
    private final ProblemaRepository problemaRepository;
    private final SessaoRepository sessaoRepository;
    private final InscricaoRepository inscricaoRepository;
    private final FrequenciaMapper frequenciaMapper;

    // Os métodos no momento não funcionam com paginação

    public ItemFrequenciaResponseDTO buscarFrequenciaDaSessao(UUID sessaoId, UUID alunoId){

        Sessao sessao = sessaoRepository.findById(sessaoId).
                orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

        validarSeEAlunoDaTurma(sessao.getProblema().getTurma(), alunoId);

        if(sessao.getStatus() != StatusSessao.CONCLUIDA){
            throw new RegraDeNegocioException("Esta sessão não está concluída");
        }

        if(sessao.getHorarioChamadaRealizada() == null){
            throw new RegraDeNegocioException("Esta sessão não possui chamada");
        }

        ParticipacaoSessao chamada = participacaoSessaoRepository.
                findBySessao_IdAndAluno_Id(sessaoId, alunoId).
                orElseThrow(() -> new ResourceNotFoundException("Chamada não encontrada"));

        return frequenciaMapper.toResponse(chamada);


    }

    public FrequenciaResponseDTO buscarFrequenciaDoProblema(UUID problemaId, UUID alunoId){

        Problema problema = problemaRepository.findById(problemaId).
                orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado"));

        validarSeEAlunoDaTurma(problema.getTurma(), alunoId);

        List<ParticipacaoSessao> chamadas = participacaoSessaoRepository.
                findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA
                );

        return calcularResumoDaFrequencia(chamadas);
    }

    public FrequenciaResponseDTO buscarFrequenciaDaTurma(UUID turmaId, UUID alunoId){

        Turma turma = turmaRepository.findById(turmaId).
                orElseThrow(() -> new ResourceNotFoundException("Turma não encontrada"));

        validarSeEAlunoDaTurma(turma, alunoId);

        List<ParticipacaoSessao> chamadas = participacaoSessaoRepository.
                findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, alunoId, StatusSessao.CONCLUIDA
                );

        return calcularResumoDaFrequencia(chamadas);
    }

    public FrequenciaResponseDTO buscarFrequenciaGeral(UUID alunoId){

        List<ParticipacaoSessao> chamadas = participacaoSessaoRepository.
                findByAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        alunoId, StatusSessao.CONCLUIDA
                );

        List<Inscricao> inscricoesAtivas = inscricaoRepository.
                findByAluno_IdAndAtivaTrue(alunoId);

        Set<UUID> turmasInscritas = inscricoesAtivas.stream().map(inscricao -> inscricao.getTurma().getId())
                .collect(Collectors.toSet());

        List<ParticipacaoSessao> chamadasValidas = chamadas.stream()
                .filter(chamada -> {
                    UUID turmaId = chamada.getSessao().getProblema().getTurma().getId();

                    return turmasInscritas.contains(turmaId);
                }).toList();

        return calcularResumoDaFrequencia(chamadasValidas);
    }

    public FrequenciaResponseDTO buscarFrequenciaDoProblema(UUID problemaId, UUID alunoId, UUID tutorId) {
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado"));
        validarConsultaDoTutor(problema.getTurma(), alunoId, tutorId);
        return calcularResumoDaFrequencia(participacaoSessaoRepository
                .findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        problemaId, alunoId, StatusSessao.CONCLUIDA));
    }

    public FrequenciaResponseDTO buscarFrequenciaDaTurma(UUID turmaId, UUID alunoId, UUID tutorId) {
        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Turma não encontrada"));
        validarConsultaDoTutor(turma, alunoId, tutorId);
        return calcularResumoDaFrequencia(participacaoSessaoRepository
                .findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
                        turmaId, alunoId, StatusSessao.CONCLUIDA));
    }

    private void validarConsultaDoTutor(Turma turma, UUID alunoId, UUID tutorId) {
        if (!turma.getProfessor().getId().equals(tutorId)
                || !inscricaoRepository.existsByAluno_IdAndTurma_Id(alunoId, turma.getId())) {
            throw new AutorizacaoInvalidaException("O usuário não pode consultar a frequência deste aluno.");
        }
    }

    private FrequenciaResponseDTO calcularResumoDaFrequencia(List<ParticipacaoSessao> chamadas){

        int totalSessoes = chamadas.size();
        int presencas = 0;
        int faltas = 0;
        int faltasJustificadas = 0;

        for(ParticipacaoSessao chamada : chamadas){

            if(chamada.isPresente()) {
                presencas++;
            }
            else {
                faltas++;

                if(chamada.isFaltaJustificada()){faltasJustificadas++;}
            }
        }

        double percentualFrequencia = totalSessoes > 0
                ? Math.round(((double) presencas/totalSessoes)*1000.0)/10.0
                : 0.0;

        List<ItemFrequenciaResponseDTO> historico = chamadas.stream()
                .sorted(Comparator.comparing(
                        (ParticipacaoSessao chamada) ->
                                chamada.getSessao().getDataPlanejada()
                ).reversed())
                .map(frequenciaMapper::toResponse)
                .toList();

        ResumoFrequenciaResponseDTO resumo = new ResumoFrequenciaResponseDTO(
                totalSessoes,
                presencas,
                faltas,
                faltasJustificadas,
                percentualFrequencia
        );

        return new FrequenciaResponseDTO(
                resumo,
                historico
        );

    }


    // Conseiderando aluno que saiu não pode acessar frequencias
    private void validarSeEAlunoDaTurma(Turma turma, UUID usuarioAutenticadoId){

        // Talvez colocar Ativa True
        boolean isAluno = inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(usuarioAutenticadoId, turma.getId());

        if(!isAluno){
            throw new AutorizacaoInvalidaException("O aluno não pertence à esta turma");
        }
    }


}
