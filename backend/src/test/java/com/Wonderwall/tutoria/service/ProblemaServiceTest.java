package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.ProblemaRequestDTO;
import com.Wonderwall.tutoria.dto.response.ProblemaResponseDTO;
import com.Wonderwall.tutoria.entity.*;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.ProblemaMapper;
import com.Wonderwall.tutoria.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProblemaServiceTest {

    // O TurmaService ainda não existe: o ProblemaService usa só o TurmaRepository,
    // então mockamos o repository e criamos a Turma direto.
    //
    // O ProblemaService também recebe um InscricaoService, mas nunca o usa (campo morto).
    // Ele não é mockado aqui: o @InjectMocks passa null para esse parâmetro do construtor.
    @Mock ProblemaRepository problemaRepository;
    @Mock TurmaRepository turmaRepository;
    @Mock InscricaoRepository inscricaoRepository;
    @Mock
    UserRepository userRepository;
    @Mock ProblemaMapper problemaMapper;
    @Mock private SessaoRepository sessaoRepository;

    @InjectMocks
    ProblemaService problemaService;

    private static final LocalDate INICIO = LocalDate.of(2026, 3, 2);
    private static final LocalDate FIM = LocalDate.of(2026, 3, 13);

    private UUID turmaId;
    private UUID problemaId;
    private UUID tutorId;
    private UUID alunoId;
    private UUID outroTutorId;
    private Turma turma;

    @BeforeEach
    void setup() {
        turmaId = UUID.randomUUID();
        problemaId = UUID.randomUUID();
        tutorId = UUID.randomUUID();
        alunoId = UUID.randomUUID();
        outroTutorId = UUID.randomUUID();
        turma = criaTurma(turmaId, criaUsuario(tutorId));
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////////////////// helpers //////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    private void logadoComo(UUID id, Role tipo) {
        var usuario = criaUsuario(id);
        usuario.setTipo(tipo);
        when(userRepository.findById(id)).thenReturn(Optional.of(usuario));
    }

    private void logadoComo(UUID id) {
        logadoComo(id, null);
    }

    private ProblemaRequestDTO problemaRequest(String titulo, LocalDate inicio, LocalDate fim) {
        return new ProblemaRequestDTO(titulo, inicio, fim);
    }

    private Usuario criaUsuario(UUID id) {
        Usuario u = new Usuario();
        u.setId(id);
        return u;
    }

    private Turma criaTurma(UUID id, Usuario professor) {
        Turma t = new Turma();
        t.setId(id);
        t.setNome("Turma de Teste");
        t.setProfessor(professor);
        return t;
    }

    private Problema criaProblema(UUID id, Turma turma, String titulo,
                                  LocalDate inicio, LocalDate fim) {
        Problema p = new Problema();
        p.setId(id);
        p.setTurma(turma);
        p.setTitulo(titulo);
        p.setDataInicio(inicio);
        p.setDataFim(fim);
        return p;
    }

    // Aluno com inscrição ATIVA na turma. Um aluno que
    // saiu ou foi expulso não pode continuar vendo os problemas.
    private void alunoComInscricaoAtiva() {
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId))
                .thenReturn(true);
    }

    // LENIENT necessário aqui. Nas operações de escrita só o tutor tem permissão, então o
    // service NÃO consulta inscrições e o stub fica sem uso: causa UnnecessaryStubbingException.
    private void alunoComInscricaoAtivaSemExigirUso() {
        lenient().when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId))
                .thenReturn(true);
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////////// cadastrarProblema() //////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void tutorDaTurmaDeveCadastrarProblemaVinculadoATurma() {
        var dto = problemaRequest("Problema 1", INICIO, FIM);
        var daEntidade = new Problema();   // o que o mapper devolve
        var salvo = new Problema();        // o que o banco devolve ao salvar
        var responseDTO = mock(ProblemaResponseDTO.class);

        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        when(problemaMapper.toEntity(dto)).thenReturn(daEntidade);
        when(problemaRepository.save(daEntidade)).thenReturn(salvo);
        // Se o service mapeasse a entidade antes de salvar, em vez da salva, este stub não casaria
        when(problemaMapper.toResponseDTO(salvo)).thenReturn(responseDTO);

        var result = problemaService.cadastrarProblema(turmaId, dto, tutorId);

        assertSame(responseDTO, result);
        // O vínculo com a turma é feito pelo service, não pelo mapper
        assertSame(turma, daEntidade.getTurma());
        verify(problemaRepository).save(daEntidade);
    }

    @Test
    void naoDeveCadastrarQuandoTurmaNaoExiste() {
        var dto = problemaRequest("Problema 1", INICIO, FIM);
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> problemaService.cadastrarProblema(turmaId, dto, tutorId));

        // Confere o id na mensagem sem prender o teste a acento ou pontuação
        assertTrue(exception.getMessage().contains(turmaId.toString()));
        verifyNoInteractions(problemaMapper, problemaRepository, inscricaoRepository);
    }

    @Test
    void naoDeveCadastrarProblemaEmTurmaDesativada() {
        turma.setAtiva(false);
        var dto = problemaRequest("Problema 1", INICIO, FIM);
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));

        var exception = assertThrows(RegraDeNegocioException.class,
                () -> problemaService.cadastrarProblema(turmaId, dto, tutorId));

        assertEquals("A turma está desativada.", exception.getMessage());
        verifyNoInteractions(problemaMapper, problemaRepository);
    }

    // Ser aluno inscrito na turma NÃO dá direito a cadastrar: só o tutor
    @Test
    void naoDeveCadastrarQuandoUsuarioEAlunoDaTurma() {
        var dto = problemaRequest("Problema 1", INICIO, FIM);
        alunoComInscricaoAtivaSemExigirUso();
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));

        assertThrows(AutorizacaoInvalidaException.class,
                () -> problemaService.cadastrarProblema(turmaId, dto, alunoId));

        verifyNoInteractions(problemaMapper, problemaRepository, inscricaoRepository);
    }

    // Tutor de OUTRA turma: tem o papel certo, mas não é dono desta turma
    @Test
    void naoDeveCadastrarQuandoUsuarioEOutroTutor() {
        var dto = problemaRequest("Problema 1", INICIO, FIM);
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));

        assertThrows(AutorizacaoInvalidaException.class,
                () -> problemaService.cadastrarProblema(turmaId, dto, outroTutorId));

        verifyNoInteractions(problemaMapper, problemaRepository, inscricaoRepository);
    }

    ////////////////////////////////////////////////////////////////////////////
    //////////////////////////// listarPorTurma() //////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void tutorDaTurmaDeveListarProblemas() {
        List<Problema> problemas = List.of(new Problema(), new Problema());
        List<ProblemaResponseDTO> dtos =
                List.of(mock(ProblemaResponseDTO.class), mock(ProblemaResponseDTO.class));

        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        when(problemaRepository.findByTurmaIdAndAtivoTrue(turmaId)).thenReturn(problemas);
        when(problemaMapper.toResponseDTOList(problemas)).thenReturn(dtos);

        var result = problemaService.listarPorTurma(turmaId, tutorId);

        assertSame(dtos, result);
    }

    @Test
    void alunoComInscricaoAtivaDeveListarProblemas() {
        List<Problema> problemas = List.of(new Problema());
        List<ProblemaResponseDTO> dtos = List.of(mock(ProblemaResponseDTO.class));

        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        alunoComInscricaoAtiva();
        when(problemaRepository.findByTurmaIdAndAtivoTrue(turmaId)).thenReturn(problemas);
        when(problemaMapper.toResponseDTOList(problemas)).thenReturn(dtos);

        var result = problemaService.listarPorTurma(turmaId, alunoId);

        assertSame(dtos, result);
    }

    // Turma existente, mas sem problemas, NÃO é erro: devolve lista vazia (e não 404)
    @Test
    void deveRetornarListaVaziaQuandoTurmaNaoTemProblemas() {
        List<Problema> vazia = List.of();

        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        when(problemaRepository.findByTurmaIdAndAtivoTrue(turmaId)).thenReturn(vazia);
        when(problemaMapper.toResponseDTOList(vazia)).thenReturn(List.of());

        var result = problemaService.listarPorTurma(turmaId, tutorId);

        assertTrue(result.isEmpty());
    }

    @Test
    void naoDeveListarQuandoTurmaNaoExiste() {
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> problemaService.listarPorTurma(turmaId, tutorId));

        assertTrue(exception.getMessage().contains(turmaId.toString()));
        verifyNoInteractions(problemaRepository, problemaMapper, inscricaoRepository);
    }

    // Aluno que saiu ou foi expulso.
    @Test
    void naoDeveListarQuandoAlunoNaoTemInscricaoAtiva() {
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId))
                .thenReturn(false);

        assertThrows(AutorizacaoInvalidaException.class,
                () -> problemaService.listarPorTurma(turmaId, alunoId));

        // A checagem vem antes de qualquer leitura de problemas
        verify(problemaRepository, never()).findByTurmaIdAndAtivoTrue(any());
        verifyNoInteractions(problemaMapper);
    }

    // Tutor de outra turma ou aluno sem inscrição: não pertence a esta turma
    @Test
    void naoDeveListarQuandoUsuarioNaoPertenceATurma() {
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(outroTutorId, turmaId))
                .thenReturn(false);

        assertThrows(AutorizacaoInvalidaException.class,
                () -> problemaService.listarPorTurma(turmaId, outroTutorId));

        verify(problemaRepository, never()).findByTurmaIdAndAtivoTrue(any());
        verifyNoInteractions(problemaMapper);
    }

    ////////////////////////////////////////////////////////////////////////////
    //////////////////////////// buscarPorId() /////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void tutorDaTurmaDeveBuscarProblemaPorId() {
        var problema = criaProblema(problemaId, turma, "Problema 1", INICIO, FIM);
        var responseDTO = mock(ProblemaResponseDTO.class);

        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        when(problemaMapper.toResponseDTO(problema)).thenReturn(responseDTO);

        var result = problemaService.buscarPorId(problemaId, tutorId);

        assertSame(responseDTO, result);
    }

    @Test
    void alunoComInscricaoAtivaDeveBuscarProblemaPorId() {
        var problema = criaProblema(problemaId, turma, "Problema 1", INICIO, FIM);
        var responseDTO = mock(ProblemaResponseDTO.class);

        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        alunoComInscricaoAtiva();
        when(problemaMapper.toResponseDTO(problema)).thenReturn(responseDTO);

        var result = problemaService.buscarPorId(problemaId, alunoId);

        assertSame(responseDTO, result);
    }

    @Test
    void naoDeveBuscarQuandoProblemaNaoExiste() {
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> problemaService.buscarPorId(problemaId, tutorId));

        assertTrue(exception.getMessage().contains(problemaId.toString()));
        verifyNoInteractions(problemaMapper, inscricaoRepository);
    }

    @Test
    void naoDeveBuscarQuandoAlunoNaoTemInscricaoAtiva() {
        var problema = criaProblema(problemaId, turma, "Problema 1", INICIO, FIM);

        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(alunoId, turmaId))
                .thenReturn(false);

        assertThrows(AutorizacaoInvalidaException.class,
                () -> problemaService.buscarPorId(problemaId, alunoId));

        verifyNoInteractions(problemaMapper);
    }

    // O problema pertence a OUTRA turma: tutor dela não tem acesso a este
    @Test
    void naoDeveBuscarQuandoUsuarioNaoPertenceATurmaDoProblema() {
        var problema = criaProblema(problemaId, turma, "Problema 1", INICIO, FIM);

        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        when(inscricaoRepository.existsByAluno_IdAndTurma_IdAndAtivaTrue(outroTutorId, turmaId))
                .thenReturn(false);

        assertThrows(AutorizacaoInvalidaException.class,
                () -> problemaService.buscarPorId(problemaId, outroTutorId));

        verifyNoInteractions(problemaMapper);
    }

    ////////////////////////////////////////////////////////////////////////////
    ////////////////////////// atualizarProblema() /////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void tutorDaTurmaDeveAtualizarTituloEDatasSemTrocarDeTurma() {
        var problema = criaProblema(problemaId, turma, "Título antigo",
                INICIO.minusDays(30), FIM.minusDays(30));
        var dto = problemaRequest("Título novo", INICIO, FIM);
        var responseDTO = mock(ProblemaResponseDTO.class);

        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        when(problemaRepository.save(problema)).thenReturn(problema);
        when(problemaMapper.toResponseDTO(problema)).thenReturn(responseDTO);

        var result = problemaService.atualizarProblema(problemaId, dto, tutorId);

        assertSame(responseDTO, result);
        assertEquals("Título novo", problema.getTitulo());
        assertEquals(INICIO, problema.getDataInicio());
        assertEquals(FIM, problema.getDataFim());
        // A turma e o id não mudam na atualização
        assertSame(turma, problema.getTurma());
        assertEquals(problemaId, problema.getId());
        // Atualiza a entidade existente: não cria outra pelo mapper nem consulta turma
        verify(problemaMapper, never()).toEntity(any());
        verifyNoInteractions(turmaRepository);
    }

    @Test
    void naoDeveAtualizarQuandoProblemaNaoExiste() {
        var dto = problemaRequest("Título novo", INICIO, FIM);
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> problemaService.atualizarProblema(problemaId, dto, tutorId));

        assertTrue(exception.getMessage().contains(problemaId.toString()));
        verify(problemaRepository, never()).save(any());
        verifyNoInteractions(problemaMapper);
    }

    @Test
    void naoDeveAtualizarProblemaEmTurmaDesativada() {
        turma.setAtiva(false);
        var problema = criaProblema(problemaId, turma, "Título antigo", INICIO, FIM);
        var dto = problemaRequest("Título novo", INICIO, FIM);
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));

        var exception = assertThrows(RegraDeNegocioException.class,
                () -> problemaService.atualizarProblema(problemaId, dto, tutorId));

        assertEquals("A turma está desativada.", exception.getMessage());
        verify(problemaRepository, never()).save(any());
    }

    // Aluno inscrito lê, mas não altera: só o tutor da turma
    @Test
    void naoDeveAtualizarQuandoUsuarioEAlunoDaTurma() {
        var problema = criaProblema(problemaId, turma, "Título antigo", INICIO, FIM);
        var dto = problemaRequest("Título novo", INICIO.plusDays(1), FIM.plusDays(1));
        alunoComInscricaoAtivaSemExigirUso();
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));

        assertThrows(AutorizacaoInvalidaException.class,
                () -> problemaService.atualizarProblema(problemaId, dto, alunoId));

        // Nada foi alterado nem salvo
        assertEquals("Título antigo", problema.getTitulo());
        assertEquals(INICIO, problema.getDataInicio());
        assertEquals(FIM, problema.getDataFim());
        verify(problemaRepository, never()).save(any());
        verifyNoInteractions(problemaMapper, inscricaoRepository);
    }

    @Test
    void naoDeveAtualizarQuandoUsuarioEOutroTutor() {
        var problema = criaProblema(problemaId, turma, "Título antigo", INICIO, FIM);
        var dto = problemaRequest("Título novo", INICIO.plusDays(1), FIM.plusDays(1));
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));

        assertThrows(AutorizacaoInvalidaException.class,
                () -> problemaService.atualizarProblema(problemaId, dto, outroTutorId));

        assertEquals("Título antigo", problema.getTitulo());
        verify(problemaRepository, never()).save(any());
        verifyNoInteractions(problemaMapper, inscricaoRepository);
    }

    @Test
    void naoDeveAtualizarQuandoNovoPeriodoExcluiSessaoConcluida() {
        var problema = criaProblema(problemaId, turma, "Problema 1", INICIO, FIM);
        var dto = problemaRequest("Problema 1", INICIO, FIM.minusDays(1));

        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        when(sessaoRepository.existeSessaoConcluidaForaDoPeriodoDoProblema(
                problemaId, StatusSessao.CONCLUIDA, dto.dataInicio(), dto.dataFim()))
                .thenReturn(true);

        var exception = assertThrows(RegraDeNegocioException.class,
                () -> problemaService.atualizarProblema(problemaId, dto, tutorId));

        assertTrue(exception.getMessage().contains("sessão concluída"));
        assertEquals(INICIO, problema.getDataInicio());
        assertEquals(FIM, problema.getDataFim());
        verify(problemaRepository, never()).save(any());
    }

    @Test
    void deveAtualizarQuandoNovoPeriodoMantemSessoesConcluidas() {
        var problema = criaProblema(problemaId, turma, "Problema 1", INICIO, FIM);
        var dto = problemaRequest("Problema atualizado", INICIO.minusDays(1), FIM.plusDays(1));
        var responseDTO = mock(ProblemaResponseDTO.class);

        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        when(problemaRepository.save(problema)).thenReturn(problema);
        when(problemaMapper.toResponseDTO(problema)).thenReturn(responseDTO);

        assertSame(responseDTO, problemaService.atualizarProblema(problemaId, dto, tutorId));
        assertEquals(dto.dataInicio(), problema.getDataInicio());
        assertEquals(dto.dataFim(), problema.getDataFim());
        verify(sessaoRepository).existeSessaoConcluidaForaDoPeriodoDoProblema(
                problemaId, StatusSessao.CONCLUIDA, dto.dataInicio(), dto.dataFim());
    }

    ////////////////////////////////////////////////////////////////////////////
    /////////////////////////////// inativar() /////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void tutorDaTurmaDeveInativarProblema() {
        var problema = criaProblema(problemaId, turma, "Problema 1", INICIO, FIM);
        logadoComo(tutorId);
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));

        when(sessaoRepository.findByProblema_Id(problemaId))
                .thenReturn(Collections.emptyList());

        problemaService.inativar(problemaId, tutorId);

        assertFalse(problema.getAtivo());
        verify(problemaRepository).save(problema);
    }

    // Admin pode inativar problema de qualquer turma, mesmo sem ser o dono
    @Test
    void adminDeveInativarProblemaDeQualquerTurma() {
        var adminId = UUID.randomUUID();
        var problema = criaProblema(problemaId, turma, "Problema 1", INICIO, FIM);
        logadoComo(adminId, Role.ADMIN);
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));

        when(sessaoRepository.findByProblema_Id(problemaId))
                .thenReturn(Collections.emptyList());

        problemaService.inativar(problemaId, adminId);

        assertFalse(problema.getAtivo());
        verify(problemaRepository).save(problema);
    }

    @Test
    void naoDeveInativarQuandoUsuarioLogadoNaoExiste() {
        when(userRepository.findById(tutorId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> problemaService.inativar(problemaId, tutorId));

        verifyNoInteractions(problemaRepository);
    }

    @Test
    void naoDeveInativarQuandoProblemaNaoExiste() {
        logadoComo(tutorId);
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class,
                () -> problemaService.inativar(problemaId, tutorId));

        assertTrue(exception.getMessage().contains(problemaId.toString()));
        verify(problemaRepository, never()).save(any());
    }

    @Test
    void naoDeveInativarQuandoProblemaJaEstaInativo() {
        var problema = criaProblema(problemaId, turma, "Problema 1", INICIO, FIM);
        problema.setAtivo(false);
        logadoComo(tutorId);
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));

        assertThrows(RegraDeNegocioException.class,
                () -> problemaService.inativar(problemaId, tutorId));

        verify(problemaRepository, never()).save(any());
    }

    @Test
    void naoDeveInativarProblemaEmTurmaDesativada() {
        turma.setAtiva(false);
        var problema = criaProblema(problemaId, turma, "Problema 1", INICIO, FIM);
        logadoComo(tutorId);
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));

        var exception = assertThrows(RegraDeNegocioException.class,
                () -> problemaService.inativar(problemaId, tutorId));

        assertEquals("A turma está desativada.", exception.getMessage());
        verify(problemaRepository, never()).save(any());
        verifyNoInteractions(sessaoRepository);
    }

    // Aluno inscrito lê, mas não inativa
    @Test
    void naoDeveInativarQuandoUsuarioEAlunoDaTurma() {
        var problema = criaProblema(problemaId, turma, "Problema 1", INICIO, FIM);
        logadoComo(alunoId);
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));

        assertThrows(AutorizacaoInvalidaException.class,
                () -> problemaService.inativar(problemaId, alunoId));

        assertTrue(problema.getAtivo());
        verify(problemaRepository, never()).save(any());
        verifyNoInteractions(inscricaoRepository);
    }

    @Test
    void naoDeveInativarQuandoUsuarioEOutroTutor() {
        var problema = criaProblema(problemaId, turma, "Problema 1", INICIO, FIM);
        logadoComo(outroTutorId);
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));

        assertThrows(AutorizacaoInvalidaException.class,
                () -> problemaService.inativar(problemaId, outroTutorId));

        assertTrue(problema.getAtivo());
        verify(problemaRepository, never()).save(any());
        verifyNoInteractions(inscricaoRepository);
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////////// datas sobrepostas ////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void naoDeveCadastrarQuandoDatasSobrepoemOutroProblemaDaTurma() {
        var dto = problemaRequest("Problema 2", INICIO, FIM);
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        when(problemaRepository.existeSobreposicao(turmaId, INICIO, FIM)).thenReturn(true);

        assertThrows(RegraDeNegocioException.class,
                () -> problemaService.cadastrarProblema(turmaId, dto, tutorId));

        verify(problemaRepository, never()).save(any());
        verifyNoInteractions(problemaMapper);
    }

    @Test
    void naoDeveCadastrarQuandoDataFimEAnteriorAoInicio() {
        var dto = problemaRequest("Problema 2", FIM, INICIO);
        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));

        assertThrows(RegraDeNegocioException.class,
                () -> problemaService.cadastrarProblema(turmaId, dto, tutorId));

        verify(problemaRepository, never()).existeSobreposicao(any(), any(), any());
        verify(problemaRepository, never()).save(any());
    }

    @Test
    void deveCadastrarSemChecarSobreposicaoQuandoNaoHaDatas() {
        var dto = problemaRequest("Problema 2", null, null);
        var daEntidade = new Problema();
        var salvo = new Problema();
        var responseDTO = mock(ProblemaResponseDTO.class);

        when(turmaRepository.findById(turmaId)).thenReturn(Optional.of(turma));
        when(problemaMapper.toEntity(dto)).thenReturn(daEntidade);
        when(problemaRepository.save(daEntidade)).thenReturn(salvo);
        when(problemaMapper.toResponseDTO(salvo)).thenReturn(responseDTO);

        assertSame(responseDTO, problemaService.cadastrarProblema(turmaId, dto, tutorId));

        verify(problemaRepository, never()).existeSobreposicao(any(), any(), any());
    }

    @Test
    void naoDeveAtualizarQuandoDatasSobrepoemOutroProblemaDaTurma() {
        var problema = criaProblema(problemaId, turma, "Título antigo", INICIO, FIM);
        var dto = problemaRequest("Título novo", INICIO.plusDays(5), FIM.plusDays(5));
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        when(problemaRepository.existeSobreposicaoExcetoProblema(
                turmaId, problemaId, INICIO.plusDays(5), FIM.plusDays(5))).thenReturn(true);

        assertThrows(RegraDeNegocioException.class,
                () -> problemaService.atualizarProblema(problemaId, dto, tutorId));

        // Nada foi alterado nem salvo
        assertEquals("Título antigo", problema.getTitulo());
        assertEquals(INICIO, problema.getDataInicio());
        assertEquals(FIM, problema.getDataFim());
        verify(problemaRepository, never()).save(any());
    }

    // Reenviar as mesmas datas do próprio problema não é conflito consigo mesmo
    @Test
    void deveAtualizarQuandoSoOPropioProblemaOcupaOPeriodo() {
        var problema = criaProblema(problemaId, turma, "Título antigo", INICIO, FIM);
        var dto = problemaRequest("Título novo", INICIO, FIM);
        var responseDTO = mock(ProblemaResponseDTO.class);

        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));
        when(problemaRepository.save(problema)).thenReturn(problema);
        when(problemaMapper.toResponseDTO(problema)).thenReturn(responseDTO);

        assertSame(responseDTO, problemaService.atualizarProblema(problemaId, dto, tutorId));

        // Na edição usa a consulta que ignora o próprio id
        verify(problemaRepository, never()).existeSobreposicao(any(), any(), any());
        verify(problemaRepository).existeSobreposicaoExcetoProblema(turmaId, problemaId, INICIO, FIM);
    }

    @Test
    void deveArquivarTodasAsSessoesDoProblema() {
        Sessao aberta = new Sessao();
        aberta.setStatus(StatusSessao.EM_ANDAMENTO);
        Sessao arquivada = new Sessao();
        arquivada.setStatus(StatusSessao.ARQUIVADA);
        when(sessaoRepository.findByProblema_Id(problemaId)).thenReturn(List.of(aberta, arquivada));

        problemaService.arquivarSessoesDoProblema(problemaId);

        assertEquals(StatusSessao.ARQUIVADA, aberta.getStatus());
        assertEquals(StatusSessao.ARQUIVADA, arquivada.getStatus());
        verify(sessaoRepository).saveAll(List.of(aberta, arquivada));
    }

    @Test
    void deveArquivarProblemaMesmoSemSessoes() {
        when(sessaoRepository.findByProblema_Id(problemaId)).thenReturn(List.of());

        problemaService.arquivarSessoesDoProblema(problemaId);

        verify(sessaoRepository).saveAll(List.of());
    }

    @Test
    void deveExcluirProblemaExistente() {
        Problema problema = criaProblema(problemaId, turma, "Problema", INICIO, FIM);
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.of(problema));

        problemaService.deletarProblema(problemaId);

        verify(problemaRepository).delete(problema);
    }

    @Test
    void naoDeveExcluirProblemaInexistente() {
        when(problemaRepository.findById(problemaId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> problemaService.deletarProblema(problemaId));
        verify(problemaRepository, never()).delete(any());
    }
}
