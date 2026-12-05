package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.response.ProblemaResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.ProblemaMapper;
import com.Wonderwall.tutoria.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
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
    private final SessaoRepository sessaoRepository;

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
        validarTurmaAtiva(turma);

        validarDatas(turmaId, dto.dataInicio(), dto.dataFim(), null);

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
        validarTurmaAtiva(problema.getTurma());

        validarDatas(problema.getTurma().getId(), dto.dataInicio(), dto.dataFim(), problemaId);
        validarSessoesConcluidasNoPeriodo(problemaId, dto.dataInicio(), dto.dataFim());

        problema.setTitulo(dto.titulo());
        problema.setDataInicio(dto.dataInicio());
        problema.setDataFim(dto.dataFim());

        Problema problemaAtualizado = problemaRepository.save(problema);
        return problemaMapper.toResponseDTO(problemaAtualizado);
    }

    @Transactional
    public void inativar(UUID problemaId, UUID usuarioAutenticadoId) {

        Usuario userLogado = userRepository.findById(usuarioAutenticadoId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário logado não encontrado."));

        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado com ID: " + problemaId));

        // verifica autenticacao usando o metodo auxiliar
        validarPermissaoAdminOuDono(problema, userLogado);
        validarTurmaAtiva(problema.getTurma());

        if (Boolean.FALSE.equals(problema.getAtivo())) {
            throw new RegraDeNegocioException("O problema já está inativo.");
        }

        problema.setAtivo(false);
        problemaRepository.save(problema);

        arquivarSessoesDoProblema(problemaId);
    }

    @Transactional
    public void arquivarSessoesDoProblema(UUID problemaId) {

        List<Sessao> sessoes = sessaoRepository.findByProblema_Id(problemaId);

        sessoes.forEach(sessao -> {
            if (!sessao.getStatus().equals(StatusSessao.ARQUIVADA)) {
                sessao.setStatus(StatusSessao.ARQUIVADA);
            }
        });

        sessaoRepository.saveAll(sessoes);
    }

    @Transactional
    public void deletarProblema(UUID problemaId) {
        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("Problema não encontrado com ID: " + problemaId));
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

    private void validarTurmaAtiva(Turma turma) {
        if (Boolean.FALSE.equals(turma.getAtiva())) {
            throw new RegraDeNegocioException("A turma está desativada.");
        }
    }

    private void validarDatas(UUID turmaId, LocalDate inicio, LocalDate fim, UUID problemaIdIgnorado) {
        if (inicio == null || fim == null) {
            return;
        }
        if (fim.isBefore(inicio)) {
            throw new RegraDeNegocioException("A data de fim não pode ser anterior à data de início");
        }

        boolean sobrepoe = problemaIdIgnorado == null
                ? problemaRepository.existeSobreposicao(turmaId, inicio, fim)
                : problemaRepository.existeSobreposicaoExcetoProblema(turmaId, problemaIdIgnorado, inicio, fim);

        if (sobrepoe) {
            throw new RegraDeNegocioException("As datas do problema se sobrepõem às de outro problema da turma");
        }
    }

    private void validarSessoesConcluidasNoPeriodo(UUID problemaId, LocalDate inicio, LocalDate fim) {
        if (inicio == null || fim == null) {
            return;
        }

        boolean existeSessaoForaDoPeriodo = sessaoRepository.existeSessaoConcluidaForaDoPeriodoDoProblema(
                problemaId, StatusSessao.CONCLUIDA, inicio, fim);

        if (existeSessaoForaDoPeriodo) {
            throw new RegraDeNegocioException(
                    "Não é possível alterar o período do problema de forma que exclua uma sessão concluída");
        }
    }

}
