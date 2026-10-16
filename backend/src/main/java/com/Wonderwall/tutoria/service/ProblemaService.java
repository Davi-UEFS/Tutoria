package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.response.ProblemaResponseDTO;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.ProblemaMapper;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.ProblemaRepository;
import com.Wonderwall.tutoria.repository.TurmaRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.persistence.EntityNotFoundException;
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
    private final InscricaoRepository inscricaoRepository;
    private final UserRepository userRepository;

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

        List<Problema> problemas = problemaRepository.findByTurmaIdAndAtivoTrue(turmaId);
        return problemaMapper.toResponseDTOList(problemas);
    }

    @Transactional(readOnly = true)
    public ProblemaResponseDTO buscarPorId(UUID problemaId, UUID usuarioAutenticadoId) {
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado com ID: " + problemaId));

        if (!problema.getAtivo()) {
            throw new ResourceNotFoundException("Problema não encontrado com ID: " + problemaId);
        }

        validarPertencimentoATurma(problema.getTurma(), usuarioAutenticadoId);

        return problemaMapper.toResponseDTO(problema);
    }

    @Transactional
    public ProblemaResponseDTO atualizarProblema(UUID problemaId, ProblemaRequestDTO dto, UUID usuarioAutenticadoId) {
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado com ID: " + problemaId));

        if (!problema.getAtivo()) {
            throw new ResourceNotFoundException("Problema não encontrado com ID: " + problemaId);
        }

        validarSeETutorDaTurma(problema.getTurma(), usuarioAutenticadoId); // Só o dono altera

        problema.setTitulo(dto.titulo());
        problema.setDataInicio(dto.dataInicio());
        problema.setDataFim(dto.dataFim());

        Problema problemaAtualizado = problemaRepository.save(problema);
        return problemaMapper.toResponseDTO(problemaAtualizado);
    }

    @Transactional
    public void inativar(UUID id) {
        UUID idLogado = SecurityUtil.getIdUsuarioAutenticado();

        Usuario logado = userRepository.findById(idLogado)
                .orElseThrow(() -> new EntityNotFoundException("Usuário logado não encontrado."));

        Problema problema = problemaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada."));

        // verifica autenticacao usando o metodo auxiliar
        validarPermissaoAdminOuDono(problema, logado);

        if (Boolean.FALSE.equals(problema.getAtivo())) {
            throw new RegraDeNegocioException("O problema já está inativo.");
        }

        problema.setAtivo(false);
        problemaRepository.save(problema);
    }

    @Transactional
    public void deletarProblema(UUID problemaId, UUID usuarioAutenticadoId) {
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado com ID: " + problemaId));

        validarSeETutorDaTurma(problema.getTurma(), usuarioAutenticadoId);
        problemaRepository.delete(problema);
    }

    //mét0do  auxiliar
    private void validarPermissaoAdminOuDono(Problema problema, Usuario usuarioLogado) {
        boolean isAdmin = Role.ADMIN.equals(usuarioLogado.getTipo());
        boolean isDonoDaTurma = problema.getTurma().getProfessor().getId().equals(usuarioLogado.getId());

        if (!isAdmin && !isDonoDaTurma) {
            throw new AutorizacaoInvalidaException("Apenas o professor dono da turma ou um Admin podem realizar esta ação.");
        }
    }

}
