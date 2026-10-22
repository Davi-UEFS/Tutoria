package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.CriterioModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.ModeloCadastroDTO;
import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.request.RubricaModeloCadastroDTO;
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
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@Service
@Profile({"dev", "e2e"})
@AllArgsConstructor
public class TestSupportService {

    private static final String SENHA_PADRAO = "12345678";
    private static final ZoneId ZONA_SAO_PAULO =
            ZoneId.of("America/Sao_Paulo");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final TurmaService turmaService;
    private final ModeloService modeloService;
    private final ProblemaService problemaService;
    private final SessaoService sessaoService;
    private final InscricaoService inscricaoService;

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
                salvo.getId(), salvo.getNome(), salvo.getEmail(),
                salvo.getMatricula(), SENHA_PADRAO, tipo, token
        );
    }

    public CenarioTurmaDTO criarTurma(UUID professorId){

        String sufixo = UUID.randomUUID().toString().substring(0, 8);
        LocalDate hoje = LocalDate.now(ZONA_SAO_PAULO);

        ModeloCadastroResponseDTO modelo = criarModeloTeste(sufixo);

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
                Boolean.TRUE, Boolean.TRUE                 // modeloEstruturalId, criteriosConfigurados
        ));

        ProblemaResponseDTO problema1 = problemaService.cadastrarProblema(
                turma.id(),
                new ProblemaRequestDTO(
                        "Problema 1",
                        hoje.minusDays(15),
                        hoje.plusDays(15)
                ),
                professorId);


        SessaoResponseDTO sessao1 = sessaoService.criarSessao(
                new SessaoRequestDTO(
                        problema1.id(),
                        hoje.plusDays(2),
                        StatusSessao.PLANEJADA,
                        turma.autoavaliacao(),
                        turma.avaliacaoPares()
                ),
                professorId);

        SessaoResponseDTO sessao2 = sessaoService.criarSessao(
                new SessaoRequestDTO(
                        problema1.id(),
                        hoje.plusDays(3),
                        StatusSessao.PLANEJADA,
                        turma.autoavaliacao(),
                        turma.avaliacaoPares()
                ),
                professorId);

        ProblemaResponseDTO problema2 = problemaService.cadastrarProblema(
                turma.id(),
                new ProblemaRequestDTO(
                        "Problema 2",
                        hoje.minusDays(15),
                        hoje.plusDays(15)
                ),
                professorId);

        SessaoResponseDTO sessao3 = sessaoService.criarSessao(
                new SessaoRequestDTO(
                        problema2.id(),
                        hoje.plusDays(4),
                        StatusSessao.PLANEJADA,
                        turma.autoavaliacao(),
                        turma.avaliacaoPares()
                ),
                professorId);

        SessaoResponseDTO sessao4 = sessaoService.criarSessao(
                new SessaoRequestDTO(
                        problema2.id(),
                        hoje.plusDays(5),
                        StatusSessao.PLANEJADA,
                        turma.autoavaliacao(),
                        turma.avaliacaoPares()
                ),
                professorId);

        return new CenarioTurmaDTO(
                turma.id(),
                turma.nome(),
                turma.codigoConvite()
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

    private String gerarMatriculaUnica() {
        String matricula;
        do {
            matricula = String.valueOf(
                    ThreadLocalRandom.current().nextLong(10_000_000L, 99_999_999L));
        } while (userRepository.existsByMatricula(matricula));
        return matricula;
    }

}