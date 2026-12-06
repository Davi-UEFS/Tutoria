package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.sessao.SessaoAtualizarDTO;
import com.Wonderwall.tutoria.dto.request.sessao.SessaoRequestDTO;
import com.Wonderwall.tutoria.dto.response.sessao.SessaoResponseDTO;
import com.Wonderwall.tutoria.entity.Problema;
import com.Wonderwall.tutoria.entity.Sessao;
import com.Wonderwall.tutoria.entity.SessaoCriterioConfig;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.entity.Turma;
import com.Wonderwall.tutoria.entity.TipoNotificacao;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.SessaoMapper;
import com.Wonderwall.tutoria.repository.*;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
@AllArgsConstructor
public class SessaoService {

    private final SessaoRepository sessaoRepository;
    private final ProblemaRepository problemaRepository;
    private final TurmaRepository turmaRepository;
    private final SessaoMapper sessaoMapper;
    private final ParticipacaoSessaoRepository participacaoSessaoRepository;
    private final CalculoNotaService calculoNotaService;
    private final InscricaoRepository inscricaoRepository;
    private final TurmaCriterioConfigRepository turmaCriterioConfigRepository;
    private final SessaoCriterioConfigRepository sessaoCriterioConfigRepository;
    private final NotificacaoService notificacaoService;

    @Transactional
    public SessaoResponseDTO criarSessao(SessaoRequestDTO dto, UUID tutorId){

        Problema problema = problemaRepository.findById(dto.problema())
                .orElseThrow(() -> new ResourceNotFoundException("problema não encontrado"));

        Turma turma = problema.getTurma();

        validarSeETutordoProblema(turma, tutorId);

        if(!turma.getAtiva()){
            throw new RegraDeNegocioException("A turma do problema está desativada");
        }

        // Serializa criação e edição concorrentes na mesma turma antes da verificação.
        turmaRepository.findByIdForUpdate(turma.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Turma não encontrada"));

        validarDataNoPeriodoDoProblema(dto.dataPlanejada(), problema);

        if (dto.status() == StatusSessao.EM_ANDAMENTO &&
                !dto.dataPlanejada().equals(LocalDate.now())) {
            throw new RegraDeNegocioException("Uma nova sessão em andamento só pode ser aberta na data atual");
        }

        if (dto.status() == StatusSessao.EM_ANDAMENTO &&
                sessaoRepository.existsByProblema_Turma_IdAndStatus(
                        turma.getId(), StatusSessao.EM_ANDAMENTO)) {

            throw new RegraDeNegocioException(
                    "Já há uma sessão em andamento nesta turma"
            );
        }

        if(dto.status().equals(StatusSessao.ARQUIVADA)){
            throw new RegraDeNegocioException("Sessão não pode ser criada arquivada");
        }
        if (dto.status() == StatusSessao.CONCLUIDA) {
            throw new RegraDeNegocioException("Uma sessão não pode ser criada como concluída");
        }

        if (sessaoRepository.existsByProblema_Turma_IdAndDataPlanejadaAndStatusNot(
                turma.getId(),
                dto.dataPlanejada(),
                StatusSessao.ARQUIVADA
        )) {
            throw new RegraDeNegocioException(
                    "Já existe uma sessão desta turma nesta data"
            );
        }


        Sessao sessao = sessaoMapper.toEntity(dto);

        sessao.setStatus(dto.status());
        sessao.setModeloAvaliacao(dto.modeloAvaliacao() != null ? dto.modeloAvaliacao() : com.Wonderwall.tutoria.entity.ModeloAvaliacao.RUBRICAS);
        sessao.setPesoNotaTutor(turma.getPesoTutor());
        sessao.setPesoAutoavaliacao(turma.getPesoAutovaliacao());
        sessao.setPesoAvaliacaoPares(turma.getPesoAvaliacaoPares());
        sessao.setBonusPapelMaximo(turma.getBonusPapelMaximo() != null
                ? turma.getBonusPapelMaximo()
                : BigDecimal.ONE);

        sessao.setProblema(problema);

        Sessao sessaoSalva = sessaoRepository.save(sessao);

        // Os pesos dos critérios são congelados na criação da sessão. A turma
        // continua sendo apenas o padrão para as próximas sessões.
        List<SessaoCriterioConfig> configuracoesDaSessao = turmaCriterioConfigRepository
                .findByTurmaId(turma.getId())
                .stream()
                .map(configuracaoDaTurma -> {
                    SessaoCriterioConfig configuracaoDaSessao = new SessaoCriterioConfig();
                    configuracaoDaSessao.setSessao(sessaoSalva);
                    configuracaoDaSessao.setTurmaCriterioConfig(configuracaoDaTurma);
                    configuracaoDaSessao.setPeso(configuracaoDaTurma.getPeso());
                    return configuracaoDaSessao;
                })
                .toList();
        sessaoCriterioConfigRepository.saveAll(configuracoesDaSessao);

        notificacaoService.registrarEvento(sessaoSalva, TipoNotificacao.SESSAO_DISPONIVEL);
        if (sessaoSalva.getStatus() == StatusSessao.EM_ANDAMENTO) {
            notificacaoService.registrarEvento(sessaoSalva, TipoNotificacao.AVALIACAO_ABERTA);
        }

        return sessaoMapper.toResponse(sessaoSalva);

    }

    @Transactional(readOnly = true)
    public Page<SessaoResponseDTO> listarSessaoPorTurma(UUID turmaId, UUID usuarioId,
                                                       StatusSessao statusSessao, Pageable pageable) {

        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException("Turma da sessão não encontrada"));

        validarPertencimentoATurma(turma, usuarioId);


        Page<Sessao> pageSessao;

        if (statusSessao != null){

            pageSessao = sessaoRepository.findByProblema_Turma_IdAndStatus(
                    turmaId, statusSessao, pageable);
        }
        else{
            pageSessao = sessaoRepository.findByProblema_Turma_IdAndStatusNot(
                    turmaId, StatusSessao.ARQUIVADA, pageable); // não retorna arquivadas
        }

        return pageSessao.map(sessaoMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<SessaoResponseDTO> listarSessaoPorProblema(UUID problemaId, UUID usuarioId,
                                                       StatusSessao statusSessao, Pageable pageable){

        Problema problema = problemaRepository.findById(problemaId)
                .orElseThrow(() -> new ResourceNotFoundException("problema não encontrado"));

        Turma turma = problema.getTurma();

        validarPertencimentoATurma(turma, usuarioId);

        Page<Sessao> pageSessao;

        if (statusSessao != null){

            pageSessao = sessaoRepository.findByProblema_IdAndStatus(
                    problemaId, statusSessao, pageable);
        }
        else{
            pageSessao = sessaoRepository.findByProblema_IdAndStatusNot(
                    problemaId, StatusSessao.ARQUIVADA, pageable); // não retorna arquivadas
        }

        return pageSessao.map(sessaoMapper::toResponse);

    }

    @Transactional(readOnly = true)
    public Page<SessaoResponseDTO> listarHistoricoSessoesPorTurma(
            UUID turmaId,
            UUID usuarioId,
            LocalDate dataAntesDe,
            Pageable pageable) {

        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Turma da sessão não encontrada"
                ));

        validarPertencimentoATurma(turma, usuarioId);

        Page<Sessao> sessoes = sessaoRepository
                .findByProblema_Turma_IdAndDataPlanejadaBeforeAndStatusIn(
                        turmaId,
                        dataAntesDe,
                        List.of(StatusSessao.PLANEJADA, StatusSessao.CONCLUIDA),
                        pageable
                );

        return sessoes.map(sessaoMapper::toResponse);
    }

    @Transactional
    public void arquivarSessao(UUID sessaoId, UUID tutorId){

        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

        validarSeETutordoProblema(sessao.getProblema().getTurma(), tutorId);

        if (!sessao.getProblema().getTurma().getAtiva()) {
            throw new RegraDeNegocioException(
                    "A turma do problema está desativada"
            );
        }

        if (sessao.getStatus().equals(StatusSessao.ARQUIVADA)) {
            throw new RegraDeNegocioException(
                    "A sessão já está arquivada"
            );
        }

        sessao.setStatus(StatusSessao.ARQUIVADA);

        sessaoRepository.save(sessao);
        recalcularNotasDoProblema(sessaoId, sessao.getProblema().getId());

    }

    @Transactional(readOnly = true)
    public SessaoResponseDTO buscarSessao(UUID sessaoId, UUID usuarioId){

        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

        validarPertencimentoATurma(sessao.getProblema().getTurma(), usuarioId);

        return sessaoMapper.toResponse(sessao);
    }

    @Transactional
    public SessaoResponseDTO atualizarSessao(SessaoAtualizarDTO dto, UUID tutorId){

        if(dto.status().equals(StatusSessao.ARQUIVADA)){
            throw new RegraDeNegocioException("Uma sessão não pode ser editada para Arquivada");
        }

        Sessao sessao = sessaoRepository.findById(dto.sessao())
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

        validarSeETutordoProblema(sessao.getProblema().getTurma(), tutorId);

        if (sessao.getStatus().equals(StatusSessao.CONCLUIDA) &&
        dto.status().equals(StatusSessao.CONCLUIDA)){

            throw new RegraDeNegocioException("Uma sessão já concluída deve ser alterada para planejada ou em andamento");

        }

        if(sessao.getStatus().equals(StatusSessao.ARQUIVADA)){
            throw new RegraDeNegocioException("Uma sessão arquivada não pode ser alterada");
        }

        if (dto.status() == StatusSessao.CONCLUIDA) {
            validarAvaliacoesDePapel(sessao);
            validarNotasDosPresentes(sessao);
        }

        Problema problema = problemaRepository.findById(dto.problema())
                .orElseThrow(() -> new ResourceNotFoundException("Problema da atualização não encontrado"));

        validarSeETutordoProblema(problema.getTurma(), tutorId);

        if (!sessao.getProblema().getTurma().getId()
                .equals(problema.getTurma().getId())) {
            throw new RegraDeNegocioException(
                    "A sessão não pode ser movida para um problema de outra turma"
            );
        }

        validarDataNoPeriodoDoProblema(dto.dataPlanejada(), problema);

        if (dto.status() == StatusSessao.EM_ANDAMENTO
                && !dto.dataPlanejada().equals(LocalDate.now())) {
            throw new RegraDeNegocioException("Uma sessão em andamento só pode ser aberta na data atual");
        }

        if (dto.status().equals(StatusSessao.EM_ANDAMENTO)
                && sessaoRepository.existsByProblema_Turma_IdAndStatusAndIdNot(
                problema.getTurma().getId(), StatusSessao.EM_ANDAMENTO, sessao.getId())) {

            throw new RegraDeNegocioException(
                    "Já há outra sessão em andamento nesta turma"
            );
        }

        turmaRepository.findByIdForUpdate(problema.getTurma().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Turma não encontrada"));

        if (sessaoRepository.existsByProblema_Turma_IdAndDataPlanejadaAndStatusNotAndIdNot(
                problema.getTurma().getId(),
                dto.dataPlanejada(),
                StatusSessao.ARQUIVADA,
                sessao.getId()
        )) {
            throw new RegraDeNegocioException(
                    "Já existe outra sessão desta turma nesta data"
            );
        }

        if(!problema.getTurma().getAtiva()){
            throw new RegraDeNegocioException("A turma do problema está desativada");
        }

        UUID problemaAnteriorId = sessao.getProblema().getId();
        StatusSessao statusAnterior = sessao.getStatus();

        if (dto.modeloAvaliacao() != null && dto.modeloAvaliacao() != sessao.getModeloAvaliacao()) {
            if (sessao.getStatus() != StatusSessao.PLANEJADA) {
                throw new RegraDeNegocioException("O modelo de avaliação não pode ser alterado após a abertura da sessão.");
            }
            sessao.setModeloAvaliacao(dto.modeloAvaliacao());
        }

        sessao.setStatus(dto.status());
        sessao.setDataPlanejada(dto.dataPlanejada());
        sessao.setHabilitaAutoavaliacao(dto.autoavaliacao());
        sessao.setHabilitaAvaliacaoPares(dto.avaliacaoPares());
        if (dto.status() != StatusSessao.EM_ANDAMENTO || !dto.autoavaliacao()) {
            sessao.setAutoavaliacaoAberta(false);
        }
        if (dto.status() != StatusSessao.EM_ANDAMENTO || !dto.avaliacaoPares()) {
            sessao.setAvaliacaoParesAberta(false);
        }
        sessao.setProblema(problema);


        Sessao sessaoSalva = sessaoRepository.save(sessao);

        participacaoSessaoRepository.findBySessao_Id(sessao.getId())
                .forEach(calculoNotaService::recalcularNotaSessao);

        // Recarrega as notas do problema anterior (caso a sessão tenha mudado de problema)
        recalcularNotasDoProblema(sessao.getId(), problemaAnteriorId);

        // Recarrega as notas do problema novo
        recalcularNotasDoProblema(sessao.getId(), problema.getId());

        if (statusAnterior != StatusSessao.EM_ANDAMENTO
                && sessaoSalva.getStatus() == StatusSessao.EM_ANDAMENTO) {
            notificacaoService.registrarEvento(sessaoSalva, TipoNotificacao.AVALIACAO_ABERTA);
        }
        if (statusAnterior != StatusSessao.CONCLUIDA
                && sessaoSalva.getStatus() == StatusSessao.CONCLUIDA
                && sessaoSalva.getHorarioChamadaRealizada() != null) {
            notificacaoService.registrarEvento(sessaoSalva, TipoNotificacao.NOTAS_LANCADAS);
        }

        return sessaoMapper.toResponse(sessaoSalva);

    }

    // Util

    private void validarSeETutordoProblema(Turma turma, UUID tutorId){

        if(!turma.getProfessor().getId().equals(tutorId)){
            throw new AutorizacaoInvalidaException("O usuário não é tutor desta turma");
        }
    }

    private void validarPertencimentoATurma(Turma turma, UUID usuarioAutenticadoId){
        boolean isTutor = turma.getProfessor().getId().equals(usuarioAutenticadoId);

        // Talvez colocar Ativa True
        boolean isAluno = inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(usuarioAutenticadoId, turma.getId());

        if(!isTutor && !isAluno){
            throw new AutorizacaoInvalidaException("O usuário não pertence à esta turma");
        }
    }

    private void recalcularNotasDoProblema(UUID sessaoId, UUID problemaId) {
        participacaoSessaoRepository.findBySessao_Id(sessaoId)
                .forEach(p -> calculoNotaService.recalcularNotaProblema(problemaId, p.getAluno().getId()));
    }

    private void validarDataNoPeriodoDoProblema(LocalDate data, Problema problema) {
        if (data.isBefore(problema.getDataInicio()) || data.isAfter(problema.getDataFim())) {
            throw new RegraDeNegocioException("A data planejada deve estar dentro do período do problema");
        }
    }

    private void validarAvaliacoesDePapel(Sessao sessao) {
        if (sessao.getModeloAvaliacao() == com.Wonderwall.tutoria.entity.ModeloAvaliacao.DIRETA) return;
        BigDecimal bonusMaximo = sessao.getBonusPapelMaximo();
        if (bonusMaximo == null) {
            bonusMaximo = sessao.getProblema().getTurma().getBonusPapelMaximo();
        }
        if (bonusMaximo == null) {
            bonusMaximo = BigDecimal.ONE;
        }
        if (bonusMaximo.signum() <= 0) {
            return;
        }

        boolean avaliacaoPendente = participacaoSessaoRepository.findBySessao_Id(sessao.getId()).stream()
                .anyMatch(participacao -> participacao.isPresente()
                        && participacao.getPapel() != null
                        && (participacao.getNivelAvaliacaoPapel() == null
                        || participacao.getBonusPapel() == null));

        if (avaliacaoPendente) {
            throw new RegraDeNegocioException(
                    "Não é possível concluir a sessão enquanto houver aluno com papel sem avaliação do desempenho.");
        }
    }

    private void validarNotasDosPresentes(Sessao sessao) {
        boolean notaPendente = participacaoSessaoRepository.findBySessao_Id(sessao.getId()).stream()
                .anyMatch(participacao -> participacao.isPresente() && participacao.getNotaTutorSessao() == null);
        if (notaPendente) {
            throw new RegraDeNegocioException("Não é possível concluir a sessão enquanto houver aluno presente sem nota do tutor.");
        }
    }
}
