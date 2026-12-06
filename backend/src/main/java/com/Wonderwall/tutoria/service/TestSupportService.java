package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.CriterioModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.ModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.request.RubricaModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.avaliacao.AvaliarAlunoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacao.ItemAvaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.AutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.AvaliacaoParesLoteRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.LiberacaoAvaliacoesRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.NotaColegaRequestDTO;
import com.Wonderwall.tutoria.dto.request.chamada.ItemChamadaRequestDTO;
import com.Wonderwall.tutoria.dto.request.chamada.RegistrarChamadaRequestDTO;
import com.Wonderwall.tutoria.dto.request.sessao.SessaoAtualizarDTO;
import com.Wonderwall.tutoria.dto.request.sessao.SessaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.turma.ConfigurarCriterioTurmaDTO;
import com.Wonderwall.tutoria.dto.request.turma.CriarTurmaDTO;
import com.Wonderwall.tutoria.dto.response.ModeloCadastroResponseDTO;
import com.Wonderwall.tutoria.dto.response.ProblemaResponseDTO;
import com.Wonderwall.tutoria.dto.response.inscricao.InscricaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.sessao.SessaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.test.CenarioTurmaDTO;
import com.Wonderwall.tutoria.dto.response.test.UsuarioTestDTO;
import com.Wonderwall.tutoria.dto.response.turma.TurmaResponseDTO;
import com.Wonderwall.tutoria.entity.Inscricao;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Sessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.entity.TurmaCriterioConfig;
import com.Wonderwall.tutoria.entity.TurmaRubricaConfig;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.InscricaoRepository;
import com.Wonderwall.tutoria.repository.SessaoRepository;
import com.Wonderwall.tutoria.repository.TurmaCriterioConfigRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@Service
@Profile({"dev", "api", "e2e"})
@AllArgsConstructor
public class TestSupportService {

    private static final String SENHA_PADRAO = "12345678";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final TurmaService turmaService;
    private final ModeloService modeloService;
    private final ProblemaService problemaService;
    private final SessaoService sessaoService;
    private final InscricaoService inscricaoService;
    private final ChamadaService chamadaService;
    private final AvaliacaoSessaoService avaliacaoSessaoService;
    private final AvaliacaoParService avaliacaoParService;
    private final SessaoRepository sessaoRepository;
    private final InscricaoRepository inscricaoRepository;
    private final TurmaCriterioConfigRepository turmaCriterioConfigRepository;


    @Transactional
    public UsuarioTestDTO criarUsuario(Role tipo) {
        String sufixo = UUID.randomUUID().toString().substring(0, 8);

        Usuario aluno = new Usuario();
        aluno.setNome(tipo.name() + " " + sufixo);
        aluno.setEmail(tipo.name().toLowerCase() + "-" + sufixo + "@uefs.br");
        aluno.setMatricula(tipo == Role.ADMIN ? null : gerarMatriculaUnica());
        aluno.setSenhaHash(passwordEncoder.encode(SENHA_PADRAO));
        aluno.setTipo(tipo);
        aluno.setAtivo(true);
        // fotoPerfilUrl fica null mesmo.

        Usuario salvo = userRepository.save(aluno);

        String token = tokenService.gerarToken(salvo);

        return new UsuarioTestDTO(
                salvo.getId(), salvo.getNome(), salvo.getMatricula(),
                salvo.getEmail(), SENHA_PADRAO, tipo, token
        );
    }

    public CenarioTurmaDTO criarTurma(UUID professorId){
        return criarTurma(professorId, List.of());
    }

    public CenarioTurmaDTO criarTurma(UUID professorId, List<UUID> alunoIds){
        return criarTurma(professorId, alunoIds, null);
    }

    public CenarioTurmaDTO criarTurma(UUID professorId, List<UUID> alunoIds, UUID modeloId){

        String sufixo = UUID.randomUUID().toString().substring(0, 8);
        LocalDate hoje = LocalDate.now();

        ModeloCadastroResponseDTO modelo = modeloId == null ? criarModeloTeste(sufixo) : modeloService.buscarModeloPorId(modeloId);

        List<ConfigurarCriterioTurmaDTO> configurados = modelo.criterios().stream()
                .map(c -> new ConfigurarCriterioTurmaDTO(
                        c.id(),                 // id do CriterioModelo salvo
                        c.pesoPadrao(),
                        false,
                        null))                  // sem sobrescrever rubricas
                .toList();

        TurmaResponseDTO turma = turmaService.criar(new CriarTurmaDTO(
                "Turma Teste " + sufixo,
                "EXA616",
                hoje.minusDays(15),
                hoje.plusDays(15),
                60,
                professorId,
                modelo.id(), configurados, 50.0,
                25.0, 25.0,
                BigDecimal.ONE,
                Boolean.TRUE, Boolean.TRUE                 // modeloEstruturalId, criteriosConfigurados
        ), professorId);

        ProblemaResponseDTO problema1 = problemaService.cadastrarProblema(
                turma.id(),
                new ProblemaRequestDTO(
                        "Problema 1",
                        hoje.minusDays(15),
                        hoje.plusDays(1)
                ),
                professorId);


        SessaoResponseDTO sessao1 = sessaoService.criarSessao(
                new SessaoRequestDTO(
                        problema1.id(),
                        hoje,
                        StatusSessao.PLANEJADA,
                        turma.autoavaliacao(),
                        turma.avaliacaoPares()
                ),
                professorId);

        SessaoResponseDTO sessao2 = sessaoService.criarSessao(
                new SessaoRequestDTO(
                        problema1.id(),
                        hoje.plusDays(1),
                        StatusSessao.PLANEJADA,
                        turma.autoavaliacao(),
                        turma.avaliacaoPares()
                ),
                professorId);

        ProblemaResponseDTO problema2 = problemaService.cadastrarProblema(
                turma.id(),
                new ProblemaRequestDTO(
                        "Problema 2",
                        hoje.plusDays(2),
                        hoje.plusDays(15)
                ),
                professorId);

        SessaoResponseDTO sessao3 = sessaoService.criarSessao(
                new SessaoRequestDTO(
                        problema2.id(),
                        hoje.plusDays(2),
                        StatusSessao.PLANEJADA,
                        turma.autoavaliacao(),
                        turma.avaliacaoPares()
                ),
                professorId);

        SessaoResponseDTO sessao4 = sessaoService.criarSessao(
                new SessaoRequestDTO(
                        problema2.id(),
                        hoje.plusDays(3),
                        StatusSessao.PLANEJADA,
                        turma.autoavaliacao(),
                        turma.avaliacaoPares()
                ),
                professorId);

        for (UUID alunoId : alunoIds == null ? List.<UUID>of() : alunoIds) {
            inscricaoService.ingressarEmTurma(turma.codigoConvite(), alunoId);
        }

        return new CenarioTurmaDTO(
                turma.id(),
                turma.nome(),
                turma.codigoConvite(),
                modelo.id(),
                List.of(problema1.id(), problema2.id()),
                List.of(sessao1.id(), sessao2.id(), sessao3.id(), sessao4.id())
        );
    }

    public List<InscricaoResponseDTO> popularTurma(String codigoConvite){

        List<InscricaoResponseDTO> alunosInseridos = new ArrayList<>();

        for(int i=0; i < 10; i++){
                UsuarioTestDTO aluno = criarUsuario(Role.ALUNO);

                alunosInseridos.add(inscricaoService.ingressarEmTurma(codigoConvite, aluno.id()));

        }

        return alunosInseridos;

    }

    @Transactional
    public SessaoResponseDTO abrirSessaoHistorica(UUID sessaoId, UUID tutorId) {
        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));
        if (!sessao.getProblema().getTurma().getProfessor().getId().equals(tutorId)) {
            throw new RegraDeNegocioException("Tutor não autorizado para a sessão");
        }
        sessao.setStatus(StatusSessao.EM_ANDAMENTO);
        return sessaoService.buscarSessao(sessaoId, tutorId);
    }

    @Transactional
    public SessaoResponseDTO avaliarSessao(UUID turmaId, UUID sessaoId, UUID tutorId) {
        Sessao sessao = sessaoRepository.findById(sessaoId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada"));

        if (!sessao.getProblema().getTurma().getId().equals(turmaId)) {
            throw new RegraDeNegocioException("A sessão não pertence à turma informada");
        }

        // Este endpoint existe apenas nos perfis de teste para montar histórico.
        // As rotas públicas continuam impedindo abrir sessão fora da data atual.
        sessao.setStatus(StatusSessao.EM_ANDAMENTO);
        sessaoRepository.save(sessao);

        List<Inscricao> inscritos = inscricaoRepository.findByTurma_IdAndAtivaTrue(turmaId);
        if (inscritos.isEmpty()) {
            throw new RegraDeNegocioException("A turma não possui alunos inscritos");
        }

        List<UUID> alunoIds = inscritos.stream()
                .map(i -> i.getAluno().getId())
                .toList();

        List<ItemChamadaRequestDTO> participacoes = alunoIds.stream()
                .map(id -> new ItemChamadaRequestDTO(id, true, false, null, null))
                .toList();

        chamadaService.realizarChamada(
                sessaoId,
                tutorId,
                new RegistrarChamadaRequestDTO(sessaoId, null, null, participacoes));

        avaliacaoParService.atualizarLiberacaoAvaliacoes(
                sessaoId,
                tutorId,
                new LiberacaoAvaliacoesRequestDTO(
                        sessao.isHabilitaAutoavaliacao(),
                        sessao.isHabilitaAvaliacaoPares()));

        List<TurmaCriterioConfig> criterios = turmaCriterioConfigRepository.findByTurmaId(turmaId);
        if (criterios.isEmpty()) {
            throw new RegraDeNegocioException("Turma sem critérios configurados");
        }

        for (UUID alunoId : alunoIds) {
            avaliacaoSessaoService.avaliarAluno(
                    sessaoId,
                    alunoId,
                    tutorId,
                    new AvaliarAlunoRequestDTO(montarItensAvaliacao(criterios), null));
        }

        int quantidadeSemSubmissao = Math.min(2, alunoIds.size());

        if (sessao.isHabilitaAutoavaliacao()) {
            for (int i = 0; i < alunoIds.size() - quantidadeSemSubmissao; i++) {
                avaliacaoParService.submeterAutoavaliacao(
                        sessaoId,
                        alunoIds.get(i),
                        new AutoavaliacaoRequestDTO(notaAleatoria(), justificativaOpcional()));
            }
        }

        if (sessao.isHabilitaAvaliacaoPares()) {
            for (int i = 0; i < alunoIds.size() - quantidadeSemSubmissao; i++) {
                UUID avaliadorId = alunoIds.get(i);
                List<NotaColegaRequestDTO> notasColegas = new ArrayList<>();
                for (int j = 0; j < alunoIds.size() - quantidadeSemSubmissao; j++) {
                    UUID avaliadoId = alunoIds.get(j);
                    if (avaliadoId.equals(avaliadorId)) {
                        continue;
                    }
                    notasColegas.add(new NotaColegaRequestDTO(
                            avaliadoId, notaAleatoria(), justificativaOpcional()));
                }
                if (!notasColegas.isEmpty()) {
                    avaliacaoParService.submeterAvaliacoesPares(
                            sessaoId,
                            avaliadorId,
                            new AvaliacaoParesLoteRequestDTO(notasColegas));
                }
            }
        }

        return sessaoService.atualizarSessao(new SessaoAtualizarDTO(
                sessao.getId(),
                sessao.getProblema().getId(),
                sessao.getDataPlanejada(),
                StatusSessao.CONCLUIDA,
                sessao.isHabilitaAutoavaliacao(),
                sessao.isHabilitaAvaliacaoPares(),
                sessao.getObservacaoGeral()
        ), tutorId);
    }

    private ModeloCadastroResponseDTO criarModeloTeste(String sufixo) {
        RubricaModeloCadastroDTO rubrica = new RubricaModeloCadastroDTO(
                "Não atende", "Atende parcialmente", "Atende",
                "Atende bem", "Atende plenamente");

        List<CriterioModeloCadastroDTO> criterios = List.of(
                new CriterioModeloCadastroDTO(null, "Participação", new BigDecimal("40.00"),
                        "Participação nas discussões", rubrica),
                new CriterioModeloCadastroDTO(null, "Colaboração", new BigDecimal("30.00"),
                        "Colaboração com o grupo", rubrica),
                new CriterioModeloCadastroDTO(null, "Entrega", new BigDecimal("30.00"),
                        "Qualidade das entregas", rubrica)
        );

        return modeloService.cadastrarModelo(new ModeloCadastroDTO(
                "Modelo Teste " + sufixo,
                "TST-" + sufixo.toUpperCase(),
                criterios));
    }

    private List<ItemAvaliacaoRequestDTO> montarItensAvaliacao(List<TurmaCriterioConfig> criterios) {
        ThreadLocalRandom random = ThreadLocalRandom.current();
        List<ItemAvaliacaoRequestDTO> itens = new ArrayList<>();
        for (TurmaCriterioConfig criterio : criterios) {
            List<TurmaRubricaConfig> rubricas = criterio.getRubricas();
            if (rubricas == null || rubricas.isEmpty()) {
                throw new RegraDeNegocioException(
                        "Critério sem rubricas configuradas: " + criterio.getCriterioModelo().getId());
            }
            TurmaRubricaConfig rubrica = rubricas.get(random.nextInt(rubricas.size()));
            itens.add(new ItemAvaliacaoRequestDTO(
                    criterio.getCriterioModelo().getId(),
                    rubrica.getNivelOrdem()));
        }
        return itens;
    }

    private BigDecimal notaAleatoria() {
        double valor = ThreadLocalRandom.current().nextDouble(0.0, 10.0);
        return BigDecimal.valueOf(valor).setScale(2, RoundingMode.HALF_UP);
    }

    private String justificativaOpcional() {
        return ThreadLocalRandom.current().nextBoolean() ? "Justificativa de teste" : null;
    }

    private String gerarMatriculaUnica() {
        String matricula;
        do {
            matricula = String.valueOf(
                    ThreadLocalRandom.current().nextLong(10_000_000L, 99_999_999L));
        } while (userRepository.existsByMatricula(matricula));
        return matricula;
    }

}
