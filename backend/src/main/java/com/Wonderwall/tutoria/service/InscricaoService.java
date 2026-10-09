package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.inscricao.InscricaoDTO;
import com.Wonderwall.tutoria.dto.response.Inscricao.InscricaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.usuario.UsuarioResponseDTO;
import com.Wonderwall.tutoria.entity.Inscricao;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;

@Service
@AllArgsConstructor
class InscricaoService {

    private final InscricaoRepository inscricaoRepository;
    private final TurmaRepository turmaRepository;
    private final UserRepository userRepository;


    // Ingressa aluno em uma turma
    @Transactional
    public InscricaoResponseDTO ingressarEmTurma(String codigoConvite, UUID alunoId){

        // Busca turma pelo codigo
        Turma turma = turmaRepository.findByCodigoConvite(codigoConvite)
                .orElseThrow(() -> new ResourceNotFoundException("Código inválido"));

        if(!turma.getAtiva()){
            throw new RegraDeNegocioException("Turma desativada");
        } // Verifica se turma está ativa

        // Verificação do usuário
        Usuario aluno = userRepository.findById(alunoId)
                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado"));

        if(aluno.getTipo() != Role.ALUNO){
            throw new RegraDeNegocioException("Usuário não é um aluno");
        }

        Inscricao inscricao;

        // Busca inscricao já existente nesta turma
        Optional<Inscricao> inscricaoExistente = inscricaoRepository
                .findByAluno_IdAndTurma_Id(alunoId, turma.getId());

        if(inscricaoExistente.isPresent()){ // Verifica se já há inscricação do aluno nessa turma

            inscricao = inscricaoExistente.get();

            if(inscricao.getAtiva()){
                throw new RegraDeNegocioException("Aluno já presente nesta turma");
            } // Veridica se a inscricao está ativa

            inscricao.setAtiva(true);
            inscricao.setDataRemocao(null);
            inscricao.setDataIngresso(LocalDate.now(ZoneId.of("America/Sao_Paulo")));

            inscricaoRepository.save(inscricao);

        }
        else{

            inscricao = new Inscricao();

            inscricao.setAluno(aluno);
            inscricao.setTurma(turma);
            inscricao.setAtiva(true);

            inscricaoRepository.save(inscricao);

        }

        return new InscricaoResponseDTO(
                inscricao.getAluno().getId(),
                inscricao.getTurma().getId(),
                inscricao.getDataIngresso(),
                inscricao.getAtiva());
    }

    // para remoção de alunos da turma por tutores
    @Transactional
    public void expulsarAluno(UUID alunoId, UUID turmaId, UUID tutorId){

        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Turma não encontrado com id: " + turmaId
                ));

        Usuario tutorTurma = turma.getProfessor();

        if(!tutorTurma.getId().equals(tutorId)){
            throw new RegraDeNegocioException("O usuário não é tutor da turma");
        }

        removerInscricao(alunoId, turmaId);

    }

    // remove a inscrição de um aluno em uma turma
    @Transactional
    public void removerInscricao(UUID alunoId, UUID turmaId){

        Inscricao inscricao =  inscricaoRepository
                .findByAluno_IdAndTurma_Id(alunoId, turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Inscrição não encontrada"));

        if (!inscricao.getAtiva()) {
            throw new RegraDeNegocioException("O aluno não está inscrito nesta turma");
        }

        inscricao.setAtiva(false);
        inscricao.setDataRemocao(LocalDate.now(ZoneId.of("America/Sao_Paulo")));


        inscricaoRepository.save(inscricao);
    }


}
