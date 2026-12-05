package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.turma.AtualizarTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.ConfigurarCriterioTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.ConfigurarRubricaTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.CriarTurmaDTO;
import com.Wonderwall.tutoria.dto.response.turma.CriterioTurmaConfiguradoResponseDTO;
import com.Wonderwall.tutoria.dto.response.turma.TurmaResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.repository.*;
import com.Wonderwall.tutoria.util.CodigoGenerator;
import com.Wonderwall.tutoria.util.LinkAcessoBuilder;
import com.Wonderwall.tutoria.util.SecurityUtil;
import jakarta.persistence.EntityNotFoundException;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class TurmaService {
    private final TurmaRepository turmaRepository;
    private final TurmaCriterioConfigRepository turmaCriterioConfigRepository;
    private final ModeloEstruturalRepository modeloEstruturalRepository;
    private final UserRepository usuarioRepository;
    private final LinkAcessoBuilder linkAcessoBuilder;
    private final InscricaoRepository inscricaoRepository;

    // Mantém a API HTTP existente e também permite que o MCP informe o tutor
    // autenticado explicitamente, sem depender do contexto de segurança HTTP.
    public TurmaResponseDTO criar(CriarTurmaDTO dto) {
        return criar(dto, SecurityUtil.getIdUsuarioAutenticado());
    }

    public void aplicarModeloEstruturalEmTurma(UUID turmaId, UUID modeloEstruturalId) {
        aplicarModeloEstruturalEmTurma(turmaId, modeloEstruturalId, SecurityUtil.getIdUsuarioAutenticado());
    }

    public Page<TurmaResponseDTO> listarTodas(boolean incluirInativas, Pageable pageable) {
        return listarTodas(SecurityUtil.getIdUsuarioAutenticado(), incluirInativas, pageable);
    }

    public TurmaResponseDTO buscarPorId(UUID id) {
        return buscarPorId(id, SecurityUtil.getIdUsuarioAutenticado());
    }

    public List<CriterioTurmaConfiguradoResponseDTO> buscarConfiguracaoAvaliacao(UUID turmaId) {
        return buscarConfiguracaoAvaliacao(turmaId, SecurityUtil.getIdUsuarioAutenticado());
    }

    public Page<TurmaResponseDTO> listarMinhasTurmas(boolean incluirInativas, Pageable pageable) {
        return listarMinhasTurmas(SecurityUtil.getIdUsuarioAutenticado(), incluirInativas, pageable);
    }

    public TurmaResponseDTO atualizar(UUID id, AtualizarTurmaDTO dto) {
        return atualizar(id, dto, SecurityUtil.getIdUsuarioAutenticado());
    }

    public void inativar(UUID id) {
        inativar(id, SecurityUtil.getIdUsuarioAutenticado());
    }


    @Transactional
    public TurmaResponseDTO criar(CriarTurmaDTO dto, UUID idUsuarioLogado) {

        Usuario usuarioAutenticado = usuarioRepository.findById(idUsuarioLogado)
                .orElseThrow(() -> new EntityNotFoundException("Usuário autenticado não encontrado."));

        Usuario professorAtribuido;

        // 2. Regra de autorização
        if (Role.ADMIN.equals(usuarioAutenticado.getTipo())) {
            // ADMIN pode criar para qualquer professor informado no DTO
            if (dto.professorId() == null) {
                throw new RegraDeNegocioException("Administradores devem informar o ID do professor.");
            }
            professorAtribuido = usuarioRepository.findById(dto.professorId())
                    .orElseThrow(() -> new EntityNotFoundException("Professor informado não encontrado."));

            if (!Role.TUTOR.equals(professorAtribuido.getTipo())) {
                throw new RegraDeNegocioException("O usuário informado não possui o perfil de professor.");
            }
        } else if (Role.TUTOR.equals(usuarioAutenticado.getTipo())) {
            // PROFESSOR só pode criar turmas para si mesmo
            professorAtribuido = usuarioAutenticado;
        } else {
            throw new AccessDeniedException("Alunos e outros perfis não têm permissão para criar turmas.");
        }

        // 3. Validação dos pesos (usando BigDecimal/tolerância)
        validarSomaPesos(dto.pesoTutor(), dto.pesoAutovaliacao(), dto.pesoAvaliacaoPares());

        // Validação das datas do período
        if (dto.dataFimPeriodo().isBefore(dto.dataInicioPeriodo())) {
            throw new RegraDeNegocioException("A data final do período não pode ser anterior à data de início.");
        }

        ModeloEstrutural modeloEstrutural = null;
        if (dto.modeloEstruturalId() != null) {
            modeloEstrutural = modeloEstruturalRepository.findById(dto.modeloEstruturalId())
                    .orElseThrow(() -> new EntityNotFoundException("Modelo Estrutural informado não existe."));
            validarPesosDosCriterios(modeloEstrutural, dto.criteriosConfigurados());
        }

        String codigo;
        do {
            codigo = CodigoGenerator.gerarCodigoAlfanumerico(6);
        } while (turmaRepository.existsByCodigoConvite(codigo)); // Se existir, gera um novo

        Turma turma = new Turma();
        turma.setNome(dto.nome());
        turma.setNomeDisciplina(dto.nomeDisciplina());
        turma.setProfessor(professorAtribuido);
        turma.setDataInicioPeriodo(dto.dataInicioPeriodo());
        turma.setDataFimPeriodo(dto.dataFimPeriodo());
        turma.setCargaHoraria(dto.cargaHoraria());
        turma.setPesoTutor(dto.pesoTutor());
        turma.setPesoAutovaliacao(dto.pesoAutovaliacao());
        turma.setPesoAvaliacaoPares(dto.pesoAvaliacaoPares());
        turma.setBonusPapelMaximo(dto.bonusPapelMaximo() != null ? dto.bonusPapelMaximo() : BigDecimal.ONE);
        turma.setAutoavaliacao(dto.autoavaliacao());
        turma.setAvaliacaoPares(dto.avaliacaoPares());
        turma.setAtiva(true);
        turma.setBloqueada(false);
        turma.setCriacao(LocalDateTime.now());
        turma.setCodigoConvite(codigo);

        Turma salva = turmaRepository.save(turma);

        // 6. NOVO: Se o frontend enviou um Modelo Estrutural, vincula e clona os
        // critérios/rubricas
        if (modeloEstrutural != null) {
            vincularModeloEstrutural(salva, modeloEstrutural, dto.criteriosConfigurados());
        }

        return paraDTO(salva, usuarioAutenticado);
    }

    // Método para aplicar o modelo estrutural em uma turma
    @Transactional
    public void aplicarModeloEstruturalEmTurma(UUID turmaId, UUID modeloEstruturalId, UUID idUsuarioLogado) {
        Usuario usuarioLogado = usuarioRepository.findById(idUsuarioLogado)
                .orElseThrow(() -> new EntityNotFoundException("Usuário logado não encontrado."));

        // Verifica se a turma existe
        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada."));

        // Valida a permissão usando o metodo auxiliar
        validarPermissaoAdminOuDono(turma, usuarioLogado);

        if (Boolean.TRUE.equals(turma.getBloqueada())) {
            throw new RegraDeNegocioException("A configuração da turma está bloqueada.");
        }

        ModeloEstrutural modelo = modeloEstruturalRepository.findById(modeloEstruturalId)
                .orElseThrow(() -> new EntityNotFoundException("Modelo Estrutural não encontrado."));

        // Limpa configurações anteriores da turma, se houver
        turmaCriterioConfigRepository.deleteByTurmaId(turmaId);
        vincularModeloEstrutural(turma, modelo, List.of());
    }

    // Listagem de turmas
    @Transactional(readOnly = true)
    public Page<TurmaResponseDTO> listarTodas(UUID idUsuarioLogado, boolean incluirInativas, Pageable pageable) {
        Usuario usuarioLogado = usuarioRepository.findById(idUsuarioLogado)
                .orElseThrow(() -> new EntityNotFoundException("Usuário logado não encontrado."));

        if (incluirInativas) {
            return turmaRepository.findAllForList(pageable)
                    .map(turma -> paraDTO(turma, Role.ADMIN.equals(usuarioLogado.getTipo())
                            || turma.getProfessorId().equals(usuarioLogado.getId())));
        } else {
            return turmaRepository.findActiveForList(pageable)
                    .map(turma -> paraDTO(turma, Role.ADMIN.equals(usuarioLogado.getTipo())
                            || turma.getProfessorId().equals(usuarioLogado.getId())));
        }
    }

    // Busca de turma por ID
    @Transactional(readOnly = true)
    public TurmaResponseDTO buscarPorId(UUID id, UUID idUsuarioLogado) {
        Usuario usuarioLogado = usuarioRepository.findById(idUsuarioLogado)
                .orElseThrow(() -> new EntityNotFoundException("Usuário logado não encontrado."));

        // Verifica se o usuário logado é ADMIN ou o professor dono da turma
        if (Role.TUTOR.equals(usuarioLogado.getTipo())) {
            Turma turma = turmaRepository.findById(id)
                    .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada."));
            if (!turma.getProfessor().getId().equals(idUsuarioLogado)) {
                throw new AutorizacaoInvalidaException("Turma não encontrada.");
            }
        }
        if (Role.ALUNO.equals(usuarioLogado.getTipo())) {
        Turma turma = turmaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada."));

        boolean inscrito = inscricaoRepository
                .existsByAluno_IdAndTurma_IdAndAtivaTrue(idUsuarioLogado, turma.getId());

        if (!inscrito) {
            throw new AutorizacaoInvalidaException("Turma não encontrada.");
        }
        }

        Turma turma = turmaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada."));

        return paraDTO(turma, usuarioLogado);
    }

    @Transactional(readOnly = true)
    public List<CriterioTurmaConfiguradoResponseDTO> buscarConfiguracaoAvaliacao(UUID turmaId, UUID idUsuarioLogado) {
        Usuario usuarioLogado = usuarioRepository.findById(idUsuarioLogado)
                .orElseThrow(() -> new EntityNotFoundException("Usuário logado não encontrado."));
        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada."));

        validarPermissaoAdminOuDono(turma, usuarioLogado);

        return turmaCriterioConfigRepository.findByTurmaId(turmaId).stream()
                .sorted(java.util.Comparator.comparing(config -> config.getCriterioModelo().getOrdem()))
                .map(CriterioTurmaConfiguradoResponseDTO::daEntidade)
                .toList();
    }

    // Listagem das turmas do professor logado
    @Transactional(readOnly = true)
    public Page<TurmaResponseDTO> listarMinhasTurmas(UUID idProfessorLogado, boolean incluirInativas, Pageable pageable) {

        if (incluirInativas) {
            return turmaRepository.findByProfessorForList(idProfessorLogado, pageable)
                    .map(turma -> paraDTO(turma, true));
        } else {
            return turmaRepository.findActiveByProfessorForList(idProfessorLogado, pageable)
                    .map(turma -> paraDTO(turma, true));
        }
    }

    @Transactional
    public TurmaResponseDTO atualizar(UUID id, AtualizarTurmaDTO dto, UUID idProfessorLogado) {

        // encontrar turma
        Turma turma = turmaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada."));

        // verifica usuario logado
        Usuario usuarioLogado = usuarioRepository.findById(idProfessorLogado)
                .orElseThrow(() -> new EntityNotFoundException("Usuário logado não encontrado."));

        // verifica autenticacao usando o metodo auxiliar
        validarPermissaoAdminOuDono(turma, usuarioLogado);

        // Validação das datas do período
        if (dto.dataFimPeriodo().isBefore(dto.dataInicioPeriodo())) {
            throw new RegraDeNegocioException("A data final do período não pode ser anterior à data de início.");
        }

        // valida pesos
        validarSomaPesos(dto.pesoTutor(), dto.pesoAutovaliacao(), dto.pesoAvaliacaoPares());

        // atualiza campos
        turma.setNome(dto.nome());
        turma.setDataInicioPeriodo(dto.dataInicioPeriodo());
        turma.setDataFimPeriodo(dto.dataFimPeriodo());
        turma.setCargaHoraria(dto.cargaHoraria());
        turma.setPesoTutor(dto.pesoTutor());
        turma.setPesoAutovaliacao(dto.pesoAutovaliacao());
        turma.setPesoAvaliacaoPares(dto.pesoAvaliacaoPares());
        turma.setBonusPapelMaximo(dto.bonusPapelMaximo() != null ? dto.bonusPapelMaximo() : BigDecimal.ONE);
        turma.setAutoavaliacao(dto.autoavaliacao());
        turma.setAvaliacaoPares(dto.avaliacaoPares());
        turma.setAtiva(dto.ativa());

        // Trava do modelo
        if (dto.criteriosConfigurados() != null) {

            UUID modeloAtualId = buscarModeloIdDaTurma(turma.getId());
            boolean isNovoModeloSelecionado = dto.modeloId() != null && !dto.modeloId().equals(modeloAtualId);

            if (isNovoModeloSelecionado) {

                if(turma.getBloqueada()) throw new RegraDeNegocioException(
                        "A configuração da turma está bloqueada."
                );

                // 1. Busca o novo modelo
                ModeloEstrutural novoModelo = modeloEstruturalRepository.findById(dto.modeloId())
                        .orElseThrow(() -> new EntityNotFoundException("Modelo Estrutural informado não existe."));

                // 2. Valida a integridade dos pesos para o novo modelo
                validarPesosDosCriterios(novoModelo, dto.criteriosConfigurados());

                // 3. Remove a configuração antiga
                turmaCriterioConfigRepository.deleteByTurmaId(turma.getId());
                turmaCriterioConfigRepository.flush(); // Garante o delete no BD antes do insert

                // 4. Vincula o novo modelo clonando a estrutura
                vincularModeloEstrutural(turma, novoModelo, dto.criteriosConfigurados());
            } else {
                // 5. Modelo não mudou ou veio null.
                atualizarConfiguracaoDosCriterios(turma, dto.criteriosConfigurados());
            }
        }

        Turma atualizada = turmaRepository.save(turma);
        return paraDTO(atualizada, usuarioLogado);
    }

    // Inativacao de turma (soft delete)
    @Transactional
    public void inativar(UUID id, UUID idLogado) {

        Usuario logado = usuarioRepository.findById(idLogado)
                .orElseThrow(() -> new EntityNotFoundException("Usuário logado não encontrado."));

        Turma turma = turmaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada."));

        // verifica autenticacao usando o metodo auxiliar
        validarPermissaoAdminOuDono(turma, logado);

        if (Boolean.FALSE.equals(turma.getAtiva())) {
            throw new RegraDeNegocioException("A turma já está inativa.");
        }

        turma.setAtiva(false);
        turmaRepository.save(turma);
    }


    // Exclusao definitiva de turma (hard delete)
    @Transactional
    public void deletar(UUID id) {
        Turma turma = turmaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada."));

        // A turma precisa estar inativa antes da exclusão definitiva
        if (Boolean.TRUE.equals(turma.getAtiva())) {
            throw new RegraDeNegocioException("Inative a turma antes de excluí-la definitivamente.");
        }

        // Remove primeiro os critérios/rubricas configurados (as rubricas saem em cascata)
        turmaCriterioConfigRepository.deleteByTurmaId(id);

        // Remove as inscrições
        inscricaoRepository.deleteByTurma_Id(id);

        turmaRepository.delete(turma);
    }

    // Metodos privados

    private TurmaResponseDTO paraDTO(Turma turma, Usuario usuario) {
        boolean exibirCodigo = Role.ADMIN.equals(usuario.getTipo())
                || turma.getProfessor().getId().equals(usuario.getId());

        // Busca qual modelo originou as configurações desta turma
        UUID modeloId = buscarModeloIdDaTurma(turma.getId());

        return TurmaResponseDTO.daEntidade(turma, linkAcessoBuilder.montar(turma.getCodigoConvite()), exibirCodigo, modeloId);
    }

    private TurmaResponseDTO paraDTO(TurmaListProjection turma, boolean exibirCodigo) {
        return new TurmaResponseDTO(
                turma.getId(), turma.getNome(), turma.getNomeDisciplina(),
                turma.getProfessorId(), turma.getProfessorNome(),
                turma.getDataInicioPeriodo(), turma.getDataFimPeriodo(),
                turma.getCargaHoraria(), exibirCodigo ? turma.getCodigoConvite() : null,
                turma.getAtiva(), turma.getBloqueada(), turma.getAutoavaliacao(),
                turma.getAvaliacaoPares(), turma.getPesoTutor(), turma.getPesoAutovaliacao(),
                turma.getPesoAvaliacaoPares(), BigDecimal.ONE, turma.getCriacao(),
                exibirCodigo ? linkAcessoBuilder.montar(turma.getCodigoConvite()) : null,
                null // Passa null na listagem para não sobrecarregar o banco (o front não precisa disso na lista)
        );
    }

    private UUID buscarModeloIdDaTurma(UUID turmaId) {
        List<TurmaCriterioConfig> criterios = turmaCriterioConfigRepository.findByTurmaId(turmaId);
        if (!criterios.isEmpty() && criterios.get(0).getCriterioModelo() != null
                && criterios.get(0).getCriterioModelo().getModeloEstrutural() != null) {
            return criterios.get(0).getCriterioModelo().getModeloEstrutural().getId();
        }
        return null;
    }

    private void validarSomaPesos(Double pesoTutor, Double pesoAuto, Double pesoPares) {
        BigDecimal bTutor = BigDecimal.valueOf(pesoTutor != null ? pesoTutor : 0.0);
        BigDecimal bAuto = BigDecimal.valueOf(pesoAuto != null ? pesoAuto : 0.0);
        BigDecimal bPares = BigDecimal.valueOf(pesoPares != null ? pesoPares : 0.0);

        BigDecimal soma = bTutor.add(bAuto).add(bPares);

        // Compara se a soma é igual a 100.00 com margem para 2 casas decimais
        if (soma.compareTo(new BigDecimal("100.00")) != 0) {
            throw new RegraDeNegocioException(
                    "A soma dos pesos (Tutor, Autoavaliação e Pares) deve ser exatamente 100%. Soma atual: " + soma);
        }
    }

    // Método auxiliar interno para clonar a estrutura
    private void vincularModeloEstrutural(
            Turma turma,
            ModeloEstrutural modelo,
            List<ConfigurarCriterioTurmaDTO> criteriosConfigurados
    ) {
        Map<UUID, ConfigurarCriterioTurmaDTO> configuracoes = criteriosConfigurados.stream()
                .collect(Collectors.toMap(ConfigurarCriterioTurmaDTO::criterioModeloId, config -> config));

        for (CriterioModelo cm : modelo.getCriterios()) {
            if (!cm.isAtivo())
                continue;

            TurmaCriterioConfig tcc = new TurmaCriterioConfig();
            tcc.setTurma(turma);
            tcc.setCriterioModelo(cm);
            ConfigurarCriterioTurmaDTO configuracao = configuracoes.get(cm.getId());
            tcc.setPeso(configuracao != null ? configuracao.peso() : cm.getPesoPadrao());
            tcc.setEhBonus(false);

            for (RubricaModelo rm : cm.getRubricas()) {
                TurmaRubricaConfig trc = new TurmaRubricaConfig();
                trc.setRubricaModelo(rm);
                trc.setNivelOrdem(rm.getNivelOrdem());
                trc.setDescricaoCustomizada(descricaoDaRubrica(configuracao, rm));
                trc.setPercentual(rm.getPercentual());

                tcc.adicionarRubrica(trc);
            }

            turmaCriterioConfigRepository.save(tcc);
        }
    }

    private void validarPesosDosCriterios(
            ModeloEstrutural modelo,
            List<ConfigurarCriterioTurmaDTO> criteriosConfigurados
    ) {
        if (criteriosConfigurados == null || criteriosConfigurados.isEmpty()) {
            throw new RegraDeNegocioException("Informe os pesos de todos os critérios do modelo selecionado.");
        }

        Set<UUID> idsEsperados = modelo.getCriterios().stream()
                .filter(CriterioModelo::isAtivo)
                .map(CriterioModelo::getId)
                .collect(Collectors.toSet());
        Set<UUID> idsRecebidos = criteriosConfigurados.stream()
                .map(ConfigurarCriterioTurmaDTO::criterioModeloId)
                .collect(Collectors.toSet());

        if (idsRecebidos.size() != criteriosConfigurados.size() || !idsRecebidos.equals(idsEsperados)) {
            throw new RegraDeNegocioException("Informe exatamente uma vez o peso de cada critério do modelo.");
        }

        BigDecimal somaPesos = criteriosConfigurados.stream()
                .map(ConfigurarCriterioTurmaDTO::peso)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (somaPesos.compareTo(BigDecimal.ZERO) != 0
                && somaPesos.compareTo(new BigDecimal("100.00")) != 0) {
            throw new RegraDeNegocioException("A soma dos pesos dos critérios deve ser 0% ou exatamente 100%.");
        }
    }

    private void atualizarConfiguracaoDosCriterios(
            Turma turma,
            List<ConfigurarCriterioTurmaDTO> criteriosConfigurados
    ) {
        List<TurmaCriterioConfig> configuracoesAtuais = turmaCriterioConfigRepository.findByTurmaId(turma.getId());
        validarConfiguracaoDosCriteriosDaTurma(configuracoesAtuais, criteriosConfigurados);

        Map<UUID, ConfigurarCriterioTurmaDTO> configuracoesRecebidas = criteriosConfigurados.stream()
                .collect(Collectors.toMap(ConfigurarCriterioTurmaDTO::criterioModeloId, config -> config));

        for (TurmaCriterioConfig configuracaoAtual : configuracoesAtuais) {
            ConfigurarCriterioTurmaDTO configuracaoRecebida = configuracoesRecebidas.get(
                    configuracaoAtual.getCriterioModelo().getId());
            configuracaoAtual.setPeso(configuracaoRecebida.peso());
            atualizarRubricasDaTurma(configuracaoAtual, configuracaoRecebida.rubricas());
        }

        turmaCriterioConfigRepository.saveAll(configuracoesAtuais);
    }

    private void validarConfiguracaoDosCriteriosDaTurma(
            List<TurmaCriterioConfig> configuracoesAtuais,
            List<ConfigurarCriterioTurmaDTO> criteriosConfigurados
    ) {
        if (configuracoesAtuais.isEmpty()) {
            throw new RegraDeNegocioException("A turma não possui um modelo estrutural configurado.");
        }

        Set<UUID> idsEsperados = configuracoesAtuais.stream()
                .map(configuracao -> configuracao.getCriterioModelo().getId())
                .collect(Collectors.toSet());
        Set<UUID> idsRecebidos = criteriosConfigurados.stream()
                .map(ConfigurarCriterioTurmaDTO::criterioModeloId)
                .collect(Collectors.toSet());

        if (idsRecebidos.size() != criteriosConfigurados.size() || !idsRecebidos.equals(idsEsperados)) {
            throw new RegraDeNegocioException("Informe exatamente uma vez cada critério configurado da turma.");
        }

        BigDecimal somaPesos = criteriosConfigurados.stream()
                .map(ConfigurarCriterioTurmaDTO::peso)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (somaPesos.compareTo(BigDecimal.ZERO) != 0
                && somaPesos.compareTo(new BigDecimal("100.00")) != 0) {
            throw new RegraDeNegocioException("A soma dos pesos dos critérios deve ser 0% ou exatamente 100%.");
        }
    }

    private void atualizarRubricasDaTurma(
            TurmaCriterioConfig configuracaoAtual,
            List<ConfigurarRubricaTurmaDTO> rubricasRecebidas
    ) {
        if (rubricasRecebidas == null) {
            return;
        }

        Map<Integer, TurmaRubricaConfig> rubricasAtuais = configuracaoAtual.getRubricas().stream()
                .collect(Collectors.toMap(TurmaRubricaConfig::getNivelOrdem, rubrica -> rubrica));
        Set<Integer> niveisRecebidos = rubricasRecebidas.stream()
                .map(ConfigurarRubricaTurmaDTO::nivelOrdem)
                .collect(Collectors.toSet());

        if (niveisRecebidos.size() != rubricasRecebidas.size()
                || !niveisRecebidos.equals(rubricasAtuais.keySet())) {
            throw new RegraDeNegocioException("Informe exatamente uma vez cada nível da rubrica do critério.");
        }

        for (ConfigurarRubricaTurmaDTO rubricaRecebida : rubricasRecebidas) {
            TurmaRubricaConfig rubricaAtual = rubricasAtuais.get(rubricaRecebida.nivelOrdem());
            if (!rubricaAtual.getRubricaModelo().getId().equals(rubricaRecebida.rubricaModeloId())) {
                throw new RegraDeNegocioException("A rubrica informada não pertence ao critério da turma.");
            }
            rubricaAtual.setDescricaoCustomizada(rubricaRecebida.descricaoCustomizada());
        }
    }

    private String descricaoDaRubrica(ConfigurarCriterioTurmaDTO configuracao, RubricaModelo rubricaModelo) {
        if (configuracao == null || configuracao.rubricas() == null) {
            return rubricaModelo.getDescricaoPadrao();
        }
        return configuracao.rubricas().stream()
                .filter(rubrica -> rubrica.nivelOrdem().equals(rubricaModelo.getNivelOrdem()))
                .findFirst()
                .map(ConfigurarRubricaTurmaDTO::descricaoCustomizada)
                .orElse(rubricaModelo.getDescricaoPadrao());
    }

    private void validarPermissaoAdminOuDono(Turma turma, Usuario usuarioLogado) {
        boolean isAdmin = Role.ADMIN.equals(usuarioLogado.getTipo());
        boolean isDonoDaTurma = turma.getProfessor().getId().equals(usuarioLogado.getId());

        if (!isAdmin && !isDonoDaTurma) {
            throw new AutorizacaoInvalidaException("Apenas o professor dono da turma ou um Admin podem realizar esta ação.");
        }
    }
}
