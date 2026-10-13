package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.turma.AtualizarTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.ConfigurarCriterioTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.CriarTurmaDTO;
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


    @Transactional
    public TurmaResponseDTO criar(CriarTurmaDTO dto) {
        // 1. Obter usuário autenticado a partir do Spring Security
        UUID idUsuarioLogado = SecurityUtil.getIdUsuarioAutenticado();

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

        return paraDTO(salva);
    }

    // Método para aplicar o modelo estrutural em uma turma
    @Transactional
    public void aplicarModeloEstruturalEmTurma(UUID turmaId, UUID modeloEstruturalId) {
        // verifica se o usuario logado é ADMIN ou o professor dono da turma
        UUID idUsuarioLogado = SecurityUtil.getIdUsuarioAutenticado();
        Usuario usuarioLogado = usuarioRepository.findById(idUsuarioLogado)
                .orElseThrow(() -> new EntityNotFoundException("Usuário logado não encontrado."));

        if (!Role.ADMIN.equals(usuarioLogado.getTipo()) && !usuarioLogado.getTipo().equals(Role.TUTOR)) {
            throw new AutorizacaoInvalidaException("Acesso negado.");
        }

        // Se for professor, verifica se ele é o dono da turma
        if (Role.TUTOR.equals(usuarioLogado.getTipo())) {
            Turma turma = turmaRepository.findById(turmaId)
                    .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada."));
            if (!turma.getProfessor().getId().equals(idUsuarioLogado)) {
                throw new AutorizacaoInvalidaException("Acesso negado.");
            }
        }

        // Verifica se a turma existe e não está bloqueada
        Turma turma = turmaRepository.findById(turmaId)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada."));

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
    public Page<TurmaResponseDTO> listarTodas(boolean incluirInativas, Pageable pageable) {
        Page<Turma> turmas;

        if (incluirInativas) {
            turmas = turmaRepository.findAll(pageable);
        } else {
            turmas = turmaRepository.findByAtivaTrue(pageable);
        }

        return turmas.map(this::paraDTO);
    }

    // Busca de turma por ID
    @Transactional(readOnly = true)
    public TurmaResponseDTO buscarPorId(UUID id) {
        // Verifica se o usuário logado tem permissão para acessar a turma
        UUID idUsuarioLogado = SecurityUtil.getIdUsuarioAutenticado();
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

        return paraDTO(turma);
    }

    // Listagem das turmas do professor logado
    @Transactional(readOnly = true)
    public Page<TurmaResponseDTO> listarMinhasTurmas(boolean incluirInativas, Pageable pageable) {
        UUID idProfessorLogado = SecurityUtil.getIdUsuarioAutenticado();

        Page<Turma> turmas;
        if (incluirInativas) {
            turmas = turmaRepository.findByProfessorId(idProfessorLogado, pageable);
        } else {
            turmas = turmaRepository.findByProfessorIdAndAtivaTrue(idProfessorLogado, pageable);
        }

        return turmas.map(this::paraDTO);
    }

    @Transactional
    public TurmaResponseDTO atualizar(UUID id, AtualizarTurmaDTO dto){
        UUID idProfessorLogado = SecurityUtil.getIdUsuarioAutenticado();

        // encontrar turma
        Turma turma = turmaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada."));

        // verifica usuario logado
        Usuario usuarioLogado = usuarioRepository.findById(idProfessorLogado)
                .orElseThrow(() -> new EntityNotFoundException("Usuário logado não encontrado."));

        // verifica autenticacao
        boolean isAdmin = Role.ADMIN.equals(usuarioLogado.getTipo());
        boolean isDonoDaTurma = turma.getProfessor().getId().equals(idProfessorLogado);

        if (!isAdmin && !isDonoDaTurma) {
            throw new AutorizacaoInvalidaException("Apenas o professor dono da turma ou um Admin podem modificá-la.");
        }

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
        turma.setAutoavaliacao(dto.autoavaliacao());
        turma.setAvaliacaoPares(dto.avaliacaoPares());
        turma.setAtiva(dto.ativa());

        Turma atualizada = turmaRepository.save(turma);
        return paraDTO(atualizada);
    }

    // Inativacao de turma (soft delete)
    @Transactional
    public void inativar(UUID id) {
        UUID idLogado = SecurityUtil.getIdUsuarioAutenticado();

        Usuario logado = usuarioRepository.findById(idLogado)
                .orElseThrow(() -> new EntityNotFoundException("Usuário logado não encontrado."));

        Turma turma = turmaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada."));

        boolean admin = Role.ADMIN.equals(logado.getTipo());
        boolean dono = turma.getProfessor().getId().equals(idLogado);
        if (!admin && !dono) {
            throw new AutorizacaoInvalidaException("Acesso negado.");
        }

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

    private TurmaResponseDTO paraDTO(Turma turma) {
        UUID idLogado = SecurityUtil.getIdUsuarioAutenticado();
        Usuario usuario = usuarioRepository.findById(idLogado).orElse(null);

        // só vê o código quem for ADMIN ou o DONO da turma
        boolean exibirCodigo = false;
        if (usuario != null) {
            boolean isAdmin = Role.ADMIN.equals(usuario.getTipo());
            boolean isDono = turma.getProfessor().getId().equals(idLogado);
            exibirCodigo = isAdmin || isDono;
        }

        return TurmaResponseDTO.daEntidade(turma, linkAcessoBuilder.montar(turma.getCodigoConvite()), exibirCodigo);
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
        Map<UUID, BigDecimal> pesosConfigurados = criteriosConfigurados.stream()
                .collect(Collectors.toMap(
                        ConfigurarCriterioTurmaDTO::criterioModeloId,
                        ConfigurarCriterioTurmaDTO::peso
                ));

        for (CriterioModelo cm : modelo.getCriterios()) {
            if (!cm.isAtivo())
                continue;

            TurmaCriterioConfig tcc = new TurmaCriterioConfig();
            tcc.setTurma(turma);
            tcc.setCriterioModelo(cm);
            tcc.setPeso(pesosConfigurados.getOrDefault(cm.getId(), cm.getPesoPadrao()));
            tcc.setEhBonus(false);

            for (RubricaModelo rm : cm.getRubricas()) {
                TurmaRubricaConfig trc = new TurmaRubricaConfig();
                trc.setRubricaModelo(rm);
                trc.setNivelOrdem(rm.getNivelOrdem());
                trc.setDescricaoCustomizada(rm.getDescricaoPadrao());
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
        if (somaPesos.compareTo(new BigDecimal("100.00")) != 0) {
            throw new RegraDeNegocioException("A soma dos pesos dos critérios deve ser exatamente 100%.");
        }
    }
}