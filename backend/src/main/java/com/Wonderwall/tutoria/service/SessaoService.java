package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.sessao.SessaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.sessao.SessaoResponseDTO;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Sessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.SessaoMapper;
import com.Wonderwall.tutoria.repository.ProblemaRepository;
import com.Wonderwall.tutoria.repository.SessaoRepository;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@AllArgsConstructor
public class SessaoService {

    private final SessaoRepository sessaoRepository;
    private final ProblemaRepository problemaRepository;
    private final TurmaRepository turmaRepository;
    private final SessaoMapper sessaoMapper;

    @Transactional
    public SessaoResponseDTO criaSessao(SessaoRequestDTO dto, UUID tutorId){

        Problema problema = problemaRepository.findById(dto.problema())
                .orElseThrow(() -> new ResourceNotFoundException("problema não encontrado"));

        Turma turma = problema.getTurma();

        if(!turma.getProfessor().getId().equals(tutorId)){
            throw new RegraDeNegocioException("O usuário não é tutor desta turma");
        }

        if(!turma.getAtiva()){
            throw new RegraDeNegocioException("A turma do problema está desativada");
        }

        if(dto.status().equals(StatusSessao.EM_ANDAMENTO) &&
                sessaoRepository.existsByProblemaIdAndStatus(problema.getId(),
                        StatusSessao.EM_ANDAMENTO)){
            throw new RegraDeNegocioException("Já há uma sessão deste problema em andamento");
        }


        Sessao sessao = sessaoMapper.toEntity(dto);

        sessao.setStatus(dto.status());
        sessao.setPesoNotaTutor(turma.getPesoTutor());
        sessao.setPesoAutoavaliacao(turma.getPesoAutovaliacao());
        sessao.setPesoAvaliacaoPares(turma.getPesoAvaliacaoPares());

        sessao.setProblema(problema);

        Sessao sessaoSalva = sessaoRepository.save(sessao);

        return sessaoMapper.toResponse(sessaoSalva);

    }

    public Page<SessaoResponseDTO> listarSessaoByTurma(UUID turmaId, UUID tutorId,
                                                       StatusSessao statusSessao, Pageable pageable) {

        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Turma da sessão não encontrada"));

        if (!turma.getProfessor().getId().equals(tutorId)) {
            throw new RegraDeNegocioException("O usuário não é tutor desta turma");
        }

        Page<Sessao> pageSessao;

        if (statusSessao != null){

            pageSessao = sessaoRepository.findByProblema_Turma_IdAndStatus(
                    turmaId, statusSessao, pageable);
        }
        else{
            pageSessao = sessaoRepository.findByProblema_Turma_Id(
                    turmaId, pageable);
        }

        return pageSessao.map(sessaoMapper::toResponse);
    }


}
