package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.sessao.CriarSessaoDTO;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.ProblemaRepository;
import com.Wonderwall.tutoria.repository.SessaoRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@AllArgsConstructor
public class SessaoService {

    private final SessaoRepository sessaoRepository;
    private final ProblemaRepository problemaRepository;

    public void criaSessao(CriarSessaoDTO dto, UUID tutorId){

        Problema problema = problemaRepository.findById(dto.problema())
                .orElseThrow(() -> new ResourceNotFoundException("problema não encontrado"));

        if(!problema.getTurma().getProfessor().getId().equals(tutorId)){
            throw new RegraDeNegocioException("O usuário não é tutor desta turma");
        }

        if(!problema.getTurma().getAtiva()){
            throw new RegraDeNegocioException("Turma desativada");
        }

        if(dto.status().equals(StatusSessao.EM_ANDAMENTO) &&
                sessaoRepository.existsByStatus(StatusSessao.EM_ANDAMENTO)){
            throw new RegraDeNegocioException("Já há uma sessão deste problema em andamento");
        }



    }



}
