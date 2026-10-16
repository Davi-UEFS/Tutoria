package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.response.ProblemaResponseDTO;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.ProblemaMapper;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.ProblemaRepository;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProblemaService {
    private final ProblemaRepository problemaRepository;
    private final TurmaRepository turmaRepository;
    private final ProblemaMapper problemaMapper;
    private final InscricaoService inscricaoService;
    private final InscricaoRepository inscricaoRepository;

    private void validarSeETutorDaTurma(Turma turma, UUID usuarioAutenticadoId){
        if(!turma.getProfessor().getId().equals(usuarioAutenticadoId)){
            throw new AutorizacaoInvalidaException("O usuário não é tutor da turma");
        }
    }

    private void validarPertencimentoATurma(Turma turma, UUID usuarioAutenticadoId){
        boolean isTutor = turma.getProfessor().getId().equals(usuarioAutenticadoId);
        boolean isAluno = inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(usuarioAutenticadoId, turma.getId());

        if(!isTutor && !isAluno){
            throw new AutorizacaoInvalidaException("Usuário não pertence à esta turma");
        }
    }
    @Transactional
    public ProblemaResponseDTO cadastrarProblema(UUID turmaId, ProblemaRequestDTO dto, UUID usuarioAutenticadoId){

        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Turma nao encontrada com ID: " + turmaId));

        // Somente tutor pode cadastrar
        validarSeETutorDaTurma(turma, usuarioAutenticadoId);

        Problema problema = problemaMapper.toEntity(dto);

        problema.setTurma(turma);

        Problema problemaSalvo = problemaRepository.save(problema);

        return problemaMapper.toResponseDTO(problemaSalvo);
    }

    @Transactional(readOnly = true)
    public List<ProblemaResponseDTO> listarPorTurma(UUID turmaId, UUID usuarioAutenticadoId) {
        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Turma não encontrada com ID: " + turmaId));

        validarPertencimentoATurma(turma, usuarioAutenticadoId);

        List<Problema> problemas = problemaRepository.findByTurmaId(turmaId);
        return problemaMapper.toResponseDTOList(problemas);
    }

    @Transactional(readOnly = true)
    public ProblemaResponseDTO buscarPorId(UUID problemaId, UUID usuarioAutenticadoId) {
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado com ID: " + problemaId));

        validarPertencimentoATurma(problema.getTurma(), usuarioAutenticadoId);

        return problemaMapper.toResponseDTO(problema);
    }

    @Transactional
    public ProblemaResponseDTO atualizarProblema(UUID problemaId, ProblemaRequestDTO dto, UUID usuarioAutenticadoId) {
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado com ID: " + problemaId));

        validarSeETutorDaTurma(problema.getTurma(), usuarioAutenticadoId); // Só o dono altera

        problema.setTitulo(dto.titulo());
        problema.setDataInicio(dto.dataInicio());
        problema.setDataFim(dto.dataFim());

        Problema problemaAtualizado = problemaRepository.save(problema);
        return problemaMapper.toResponseDTO(problemaAtualizado);
    }

    @Transactional
    public void deletarProblema(UUID problemaId, UUID usuarioAutenticadoId) {
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado com ID: " + problemaId));

        validarSeETutorDaTurma(problema.getTurma(), usuarioAutenticadoId);
        problemaRepository.delete(problema);
    }

}
