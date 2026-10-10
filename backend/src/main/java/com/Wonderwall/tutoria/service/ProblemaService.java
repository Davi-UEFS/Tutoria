package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.response.ProblemaResponseDTO;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.ProblemaMapper;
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

    @Transactional
    public ProblemaResponseDTO cadastrarProblema(UUID turmaId, ProblemaRequestDTO dto){

        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Turma nao encontrada com ID: " + turmaId));

        Problema problema = problemaMapper.toEntity(dto);

        problema.setTurma(turma);

        Problema problemaSalvo = problemaRepository.save(problema);

        return problemaMapper.toResponseDTO(problemaSalvo);
    }

    public List<ProblemaResponseDTO> listarPorTurma(UUID turmaId) {
        // Primeiro, garantimos que a turma existe
        if (!turmaRepository.existsById(turmaId)) {
            throw new ResourceNotFoundException("Turma não encontrada com ID: " + turmaId);
        }

        List<Problema> problemas = problemaRepository.findByTurmaId(turmaId);
        return problemaMapper.toResponseDTOList(problemas);
    }

    public ProblemaResponseDTO buscarPorId(UUID problemaId) {
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado com ID: " + problemaId));

        return problemaMapper.toResponseDTO(problema);
    }

    @Transactional
    public ProblemaResponseDTO atualizarProblema(UUID problemaId, ProblemaRequestDTO dto) {
        // Busca o problema existente no banco
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado com ID: " + problemaId));

        // Atualiza os dados da entidade com os dados que vieram do DTO record
        problema.setTitulo(dto.titulo());
        problema.setDataInicio(dto.dataInicio());
        problema.setDataFim(dto.dataFim());

        // Salva a entidade atualizada
        Problema problemaAtualizado = problemaRepository.save(problema);
        return problemaMapper.toResponseDTO(problemaAtualizado);
    }

    @Transactional
    public void deletarProblema(UUID problemaId) {
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado com ID: " + problemaId));

        problemaRepository.delete(problema);
    }

}
