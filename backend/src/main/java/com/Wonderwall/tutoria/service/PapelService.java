package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.papel.PapelResponseDTO;
import com.Wonderwall.tutoria.repository.PapelRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@AllArgsConstructor
public class PapelService {

    private final PapelRepository papelRepository;

    @Transactional(readOnly = true)
    public List<PapelResponseDTO> listarTodos() {
        return papelRepository.findAll().stream()
                .map(papel -> new PapelResponseDTO(
                        papel.getId(),
                        papel.getNome(),
                        papel.getNotaFixa()
                ))
                .toList();
    }
}
