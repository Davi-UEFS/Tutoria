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


}
