package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.response.inscricao.AlunoTurmaDTO;
import com.Wonderwall.tutoria.dto.response.inscricao.InscricaoResponseDTO;
import com.Wonderwall.tutoria.entity.Inscricao;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.ProblemaRepository;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

@Service
@AllArgsConstructor
public class InscricaoService {

    private final InscricaoRepository inscricaoRepository;
    private final ProblemaRepository problemaRepository;
    private final TurmaRepository turmaRepository;
    private final UserRepository userRepository;
    private final FotoService fotoService;


    // Ingressa aluno em uma turma
    // Por enqaunto um aluno pode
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
            throw new AutorizacaoInvalidaException("Usuário não é um aluno");
        }

        Inscricao inscricao;
        Inscricao inscricaoSalva;

        // Busca inscricao já existente nesta turma
        Optional<Inscricao> inscricaoExistente = inscricaoRepository
                .findByAluno_IdAndTurma_Id(alunoId, turma.getId());

        if(inscricaoExistente.isPresent()){ // Verifica se já há inscricação do aluno nessa turma

            inscricao = inscricaoExistente.get();

            if(inscricao.getAtiva()){
                throw new RegraDeNegocioException("Aluno já presente nesta turma");
            } // Veridica se a inscricao está ativa

            if(inscricao.getDataExpulsao() != null){
                throw new RegraDeNegocioException("Aluno foi expulso desta turma");
            }

            inscricao.setAtiva(true);
            inscricao.setDataRemocao(null);
            inscricao.setDataIngresso(LocalDate.now());

            inscricaoSalva = inscricaoRepository.save(inscricao);

        }
        else{

            inscricao = new Inscricao();

            inscricao.setAluno(aluno);
            inscricao.setTurma(turma);
            inscricao.setAtiva(true);

            inscricaoSalva = inscricaoRepository.save(inscricao);

        }

        return paraResponse(inscricaoSalva);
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
            throw new AutorizacaoInvalidaException("O usuário não é tutor da turma");
        }

        if (Boolean.FALSE.equals(turma.getAtiva())) {
            throw new RegraDeNegocioException("Turma desativada");
        }

        Inscricao inscricao =  inscricaoRepository
                .findByAluno_IdAndTurma_Id(alunoId, turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Inscrição não encontrada"));

        if (!inscricao.getAtiva()) {
            throw new RegraDeNegocioException("O aluno não está inscrito nesta turma");
        }

        inscricao.setAtiva(false);
        inscricao.setDataExpulsao(LocalDate.now());
        inscricao.setDataRemocao(null);


        inscricaoRepository.save(inscricao);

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
        inscricao.setDataRemocao(LocalDate.now());


        inscricaoRepository.save(inscricao);
    }

    @Transactional(readOnly = true)
    public Page<InscricaoResponseDTO> listarTurmas(UUID alunoId, boolean somenteAtivas, Pageable pageable) {

        Page<Inscricao> inscricoes;

        // Verificação do usuário
        Usuario aluno = userRepository.findById(alunoId)
                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado"));

        if (aluno.getTipo() != Role.ALUNO) {
            throw new AutorizacaoInvalidaException("Usuário não é um aluno");
        }

        if (somenteAtivas) {
            inscricoes = inscricaoRepository
                    .findByAluno_IdAndAtiva(alunoId, true, pageable);
        }
        else {
            inscricoes = inscricaoRepository
                    .findByAluno_Id(alunoId, pageable);
        }

        return inscricoes.map(this::paraResponse);

    }

    private InscricaoResponseDTO paraResponse(Inscricao inscricao) {
        LocalDate hoje = LocalDate.now();
        String problemaAtual = problemaRepository
                .findFirstByTurmaIdAndAtivoTrueAndDataInicioLessThanEqualAndDataFimGreaterThanEqualOrderByDataInicioDesc(
                        inscricao.getTurma().getId(), hoje, hoje)
                .map(Problema::getTitulo)
                .orElse(null);

        return InscricaoResponseDTO.toDTO(inscricao, problemaAtual);
    }


    @Transactional(readOnly = true)
    public Page <AlunoTurmaDTO> listarAlunosDaTurma(UUID turmaId, UUID usuarioId, Pageable pageable){
        return listarAlunosDaTurma(turmaId, usuarioId, pageable, false);
    }

    @Transactional(readOnly = true)
    public Page<AlunoTurmaDTO> listarAlunosDaTurma(
            UUID turmaId, UUID usuarioId, Pageable pageable, boolean incluirHistorico) {

        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Turma não encontrada com id: " + turmaId
                ));


        boolean isTutor = turma.getProfessor()
                .getId()
                .equals(usuarioId);

        boolean isAluno = inscricaoRepository
                .existsByAluno_IdAndTurma_IdAndAtivaTrue(usuarioId, turmaId);

        if (!isTutor && !isAluno) {
            throw new AutorizacaoInvalidaException(
                    "Usuário não pertence a esta turma"
            );
        }

        if (incluirHistorico && !isTutor) {
            throw new AutorizacaoInvalidaException("Somente o tutor pode consultar os participantes que saíram.");
        }

        Page<Inscricao> inscricoesAlunos;
        if (isAluno) {
            inscricoesAlunos = inscricaoRepository
                    .findByTurma_IdAndAtivaTrueAndAluno_IdNot(
                            turmaId,
                            usuarioId,
                            pageable
                    );
        } else if (incluirHistorico) {
            inscricoesAlunos = inscricaoRepository
                    .findAtivasOuComParticipacaoByTurmaId(
                            turmaId,
                            pageable
                    );
        } else {
            inscricoesAlunos = inscricaoRepository.findByTurma_IdAndAtivaTrue(turmaId, pageable);
        }

        return inscricoesAlunos.map(inscricao -> new AlunoTurmaDTO(
                inscricao.getAluno().getId(),
                inscricao.getAluno().getNome(),
                fotoService.gerarUrlAssinada(inscricao.getAluno().getFotoPerfilUrl(), 3600),
                isTutor ? inscricao.getAluno().getMatricula() : null,
                Boolean.TRUE.equals(inscricao.getAtiva())
        ));
    }


}
