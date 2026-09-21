package com.Wonderwall.tutoria;


import com.Wonderwall.tutoria.dto.request.AlunoRequestDTO;
import com.Wonderwall.tutoria.dto.request.AtualizacaoAlunoDTO;
import com.Wonderwall.tutoria.dto.response.AlunoResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.mapper.UsuarioMapper;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.AlunoService;
import com.Wonderwall.tutoria.service.FotoService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class AlunoServiceTest {

    // Mocka (simula) as dependencias. Por si só não fazem nada.
    // Precisam do when para simular as dependências.
    @Mock UserRepository userRepository;
    @Mock UsuarioMapper usuarioMapper;
    @Mock PasswordEncoder passwordEncoder;
    @Mock FotoService fotoService;

    // Injeta os mocks anteriores. É equivalente a um 'new AlunoService(userRepository, usuarioMapper...)'
    @InjectMocks AlunoService alunoService;


    ////////////////////////////////////////////////////////////////////////////
    //////////////////////////// cadastrarAluno() //////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveCadastrarAlunoComSenhaCriptografadaERoleAlunoEFotoURL(){

        var dto = new AlunoRequestDTO("Davi", "davi@email.com","password","24111999", "tutoria-imagens/user1");
        var foto = new MockMultipartFile("foto", "f.png", "image/png", new byte[]{1});
        var entity = new Usuario();
        var saved = new Usuario();
        var responseDTO = mock(AlunoResponseDTO.class);

        // Simula o metodo toEntity. O entity pode ser apenas um usuario vazio
        when(usuarioMapper.toEntity(dto)).thenReturn(entity);
        // Simula o metodo encode. Obviamente o retorno seria um hash e não texto puro.
        when(passwordEncoder.encode("password")).thenReturn("hash-cryptdb");
        // Simula o metodo save. Apenas retorna um usuario vazio tambem.
        when(userRepository.save(any(Usuario.class))).thenReturn(saved);
        // Simula a conversao de volta para DTO.
        when(usuarioMapper.toResponse(saved, fotoService)).thenReturn(responseDTO);
        // Simula o upload da foto com a URL retornada
        when(fotoService.uploadFoto(foto)).thenReturn("link/foto");

        var result = alunoService.cadastroAluno(dto, foto);

        // ArgumentCaptor irá capturar o argumento passado para o metodo save() de userRepository
        var captor  = ArgumentCaptor.forClass(Usuario.class);
        verify(userRepository).save(captor.capture());

        // Verifica se o service fez setTipo() corretamente
        assertEquals(Role.ALUNO, captor.getValue().getTipo());
        // Verifica se gerou a URL corretamente
        assertEquals("link/foto", captor.getValue().getFotoPerfilUrl());
        // Verifica se chamou o encode do PasswordEnconder injetado e a senha mudou
        assertEquals("hash-cryptdb", captor.getValue().getSenhaHash());
        assertNotEquals("password", captor.getValue().getSenhaHash());
        // Verifica se o service usa corretamente o mapper e entrega o DTO que ele gerou.
        // Aqui a instância é a mesma por que mockei com when().
        // Num ambiente real, cada toResponse cria um DTO diferente.
        assertSame(responseDTO, result);

    }

    // Esse teste é necessário para garantir que o upload não foi feito quando uma regra de negócio falhar
    @Test
    void naoDeveFazerUploadQuandoEmailJaExiste() {
        var dto = new AlunoRequestDTO("Davi", "teste@email.com", "senha123", "24111999", null);
        when(userRepository.existsByEmail("teste@email.com")).thenReturn(true);

        assertThrows(RegraDeNegocioException.class, () -> alunoService.cadastroAluno(dto, mock(MultipartFile.class)));

        verifyNoInteractions(fotoService, usuarioMapper, passwordEncoder); // sem upload do fotoService
        verify(userRepository, never()).save(any());
    }

    @Test
    void naoDeveFazerUploadQuandoMatriculaJaExiste() {
        var dto = new AlunoRequestDTO("Davi", "ana@x.com", "senha123", "24111999", null);
        when(userRepository.existsByMatricula("24111999")).thenReturn(true);

        assertThrows(RegraDeNegocioException.class, () -> alunoService.cadastroAluno(dto, mock(MultipartFile.class)));

        verifyNoInteractions(fotoService);
    }

    @Test
    void naoDeveSalvarQuandoUploadDaFotoFalha() {
        var dto = new AlunoRequestDTO("Davi", "teste@email.com", "senha123", "24111999", null);
        var foto = new MockMultipartFile("foto", "f.png", "image/png", new byte[]{1});
        when(fotoService.uploadFoto(foto)).thenThrow(new RegraDeNegocioException("Formato inválido"));

        assertThrows(RegraDeNegocioException.class, () -> alunoService.cadastroAluno(dto, foto));

        verify(userRepository, never()).save(any());
    }

    @Test
    void deveLancarExcecaoQuandoEmailExistente(){
        var dto = new AlunoRequestDTO("Antonio", "davi@email.com","password2","24111888", "tutoria-imagens/user2");
        var foto = new MockMultipartFile("foto", "f.png", "image/png", new byte[]{1});
        when(userRepository.existsByEmail("davi@email.com")).thenReturn(true);

        var exception  = assertThrows(RegraDeNegocioException.class, ()-> alunoService.cadastroAluno(dto, foto));

        // Mensagem HARDCODED no momento
        assertEquals("E-mail já cadastrado", exception.getMessage());
        // Verifica se o metodo save() foi chamado n vezes, neste caso, nunca (0).
        verify(userRepository, never()).save(any());
        // Verifica se os mocks chamaram algum metodo que não foram verificados com verify().
        verifyNoMoreInteractions(usuarioMapper, passwordEncoder);
    }

    @Test
    void deveLancarExceptionQuandoMatriculaExistente(){
        var dto = new AlunoRequestDTO("Antonio", "davi@email.com","password2","24111888", "tutoria-imagens/user2");
        var foto = new MockMultipartFile("foto", "f.png", "image/png", new byte[]{1});
        when(userRepository.existsByMatricula("24111888")).thenReturn(true);

        var exception = assertThrows(RegraDeNegocioException.class, () -> alunoService.cadastroAluno(dto, foto));

        assertEquals("Matrícula já cadastrada", exception.getMessage());
        verify(userRepository, never()).save(any());
        verifyNoMoreInteractions(usuarioMapper, passwordEncoder);

    }

    ////////////////////////////////////////////////////////////////////////////
    ////////////////////////// buscarMeuPerfil() ///////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveBuscarMeuPerfilQuandoExiste(){

        var email = "test@email.com";
        var usuario = new Usuario();
        var responseDTO = mock(AlunoResponseDTO.class);

        when(userRepository.findByEmail(email)).thenReturn(usuario);
        when(usuarioMapper.toResponse(usuario, fotoService)).thenReturn(responseDTO);

        var result = alunoService.buscarMeuPerfil(email);

        assertSame(responseDTO, result);
        verify(userRepository).findByEmail(email);

    }

    @Test
    void deveLancarExceptionQuandoPerfilNaoExiste(){
        var email = "test@email.com";

        when(userRepository.findByEmail(email)).thenReturn(null);
        var exception = assertThrows(RuntimeException.class, ()->alunoService.buscarMeuPerfil(email));

        // Mensagem HARDCODED no momento
        assertEquals("Usuário não encontrado", exception.getMessage());
        verifyNoInteractions(usuarioMapper);

    }

    ////////////////////////////////////////////////////////////////////////////
    //////////////////////////// listarAlunos() ////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveBuscarPorNomeAtivosEInativos(){

        // Mockando as paginas. Aqui não importa explicar muito por que elas não precisam funcionar.
        Pageable pageable = Pageable.unpaged();
        Page<Usuario> page = new PageImpl<>(List.of(new Usuario()));

        // Mock do método de buscar por nome e todos.
        when(
                userRepository.findByNomeContainingIgnoreCaseAndTipo(
                        "Davi", Role.ALUNO, pageable
                )
        ).thenReturn(page);


        alunoService.listarAlunos("Davi", true, pageable);

        // Verifica se chamou o método correto do repositório
        verify(userRepository).findByNomeContainingIgnoreCaseAndTipo("Davi", Role.ALUNO, pageable);
        // Verifica se não buscou por tipo. Esperado: não.
        verify(userRepository, never()).findByTipo(any(), any());

    }

    @Test
    void deveBuscarPorNomeApenasAtivos(){

        // Mockando as paginas. Aqui não importa explicar muito por que elas não precisam funcionar.
        Pageable pageable = Pageable.unpaged();
        Page<Usuario> page = new PageImpl<>(List.of(new Usuario()));

        // Mock do método de buscar por nome e somente ativos.
        when(
            userRepository.findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(
            "Davi", Role.ALUNO, pageable
                )
        ).thenReturn(page);


        alunoService.listarAlunos("Davi", false, pageable);

        // Verifica se chamou o método correto do repositório
        verify(userRepository).findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue("Davi", Role.ALUNO, pageable);
        // Verifica se não buscou por tipo. Esperado: não.
        verify(userRepository, never()).findByTipo(any(), any());

    }

    @Test
    void deveBuscarPorTipoAtivosEInativos(){

        // Mockando as paginas. Aqui não importa explicar muito por que elas não precisam funcionar.
        Pageable pageable = Pageable.unpaged();
        Page<Usuario> page = new PageImpl<>(List.of(new Usuario()));

        // Mock do método de buscar por nome e somente ativos.
        when(
                userRepository.findByTipo(
                        Role.ALUNO, pageable
                )
        ).thenReturn(page);


        alunoService.listarAlunos("", true, pageable);

        // Verifica se chamou o método correto do repositório
        verify(userRepository).findByTipo(Role.ALUNO, pageable);
        // Verifica se não buscou por nome. Esperado: não.
        verify(userRepository, never()).findByNomeContainingIgnoreCaseAndTipo(anyString(), any(), any());

    }

    @Test
    void deveBuscarPorTipoApenasAtivos(){

        // Mockando as paginas. Aqui não importa explicar muito por que elas não precisam funcionar.
        Pageable pageable = Pageable.unpaged();
        Page<Usuario> page = new PageImpl<>(List.of(new Usuario()));

        // Mock do método de buscar por nome e somente ativos.
        when(
                userRepository.findByTipoAndAtivoTrue(
                        Role.ALUNO, pageable
                )
        ).thenReturn(page);


        alunoService.listarAlunos("", false, pageable);

        // Verifica se chamou o método correto do repositório
        verify(userRepository).findByTipoAndAtivoTrue(Role.ALUNO, pageable);
        // Verifica se não buscou por nome. Esperado: não.
        verify(userRepository, never()).findByNomeContainingIgnoreCaseAndTipoAndAtivoTrue(anyString(), any(), any());

    }

    ////////////////////////////////////////////////////////////////////////////
    //////////////////////////// buscarPorId() /////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////


    @Test
    void deveBuscarPorIDAtivoEInativo(){

        Usuario usuario = new Usuario();
        var responseDTO = mock(AlunoResponseDTO.class);

        when(userRepository.findById(1L)).thenReturn(Optional.of(usuario));
        when(usuarioMapper.toResponse(usuario, fotoService)).thenReturn(responseDTO);

        var result = alunoService.buscarPorId(1L, true);

        assertSame(responseDTO, result);

        verify(userRepository).findById(1L);

    }

    @Test
    void deveBuscarPorIDApenasAtivo(){

        Usuario usuario = new Usuario();
        var responseDTO = mock(AlunoResponseDTO.class);

        when(userRepository.findByIdAndAtivoTrue(1L)).thenReturn(Optional.of(usuario));
        when(usuarioMapper.toResponse(usuario, fotoService)).thenReturn(responseDTO);

        var result = alunoService.buscarPorId(1L, false);

        assertSame(responseDTO, result);

        verify(userRepository).findByIdAndAtivoTrue(1L);

    }

    @Test
    void deveLancarExceptionQuandoIDNaoEncontrado(){
        Long id = 1L;

        when(userRepository.findById(id)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class, ()-> alunoService.buscarPorId(id, true));

        // Mensagem HARDCODED no momento.
        assertEquals("Aluno não encontrado com o ID: " + id, exception.getMessage());
        verify(userRepository).findById(id);
        verifyNoInteractions(usuarioMapper);


    }

    ////////////////////////////////////////////////////////////////////////////
    /////////////////////////////// deleteAluno() //////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveDesativarAlunoQuandoDeletar(){

        Usuario aluno = new Usuario();
        Usuario saved = new Usuario();
        var id = 1L;
        when(userRepository.findById(id)).thenReturn(Optional.of(aluno));
        when(userRepository.save(aluno)).thenReturn(saved);

        var captor = ArgumentCaptor.forClass(Usuario.class);
        alunoService.deleteAluno(id);

        verify(userRepository).save(captor.capture());
        assertFalse(captor.getValue().isAtivo());

    }

    ////////////////////////////////////////////////////////////////////////////
    /////////////////////////// deleteAlunoPorEmail() //////////////////////////
    ////////////////////////////////////////////////////////////////////////////
    @Test
    void deveDesativarAlunoQuandoDeletarPorEmail(){

        Usuario aluno = new Usuario();
        Usuario saved = new Usuario();
        var email = "test@email.com";
        when(userRepository.findByEmail(email)).thenReturn(aluno);
        when(userRepository.save(aluno)).thenReturn(saved);

        var captor = ArgumentCaptor.forClass(Usuario.class);
        alunoService.deleteAlunoPorEmail(email);

        verify(userRepository).save(captor.capture());
        assertFalse(captor.getValue().isAtivo());

    }

    @Test
    void deveLancarExceptionQuandoEmailNaoEncontrado(){

        var email = "test@email.com";
        when(userRepository.findByEmail(email)).thenReturn(null);

        var exception = assertThrows(ResourceNotFoundException.class,
                ()->alunoService.deleteAlunoPorEmail(email));

        verify(userRepository, never()).save(any(Usuario.class));
        assertEquals("Usuário não encontrado com o email: " + email,
                    exception.getMessage()
        );

    }

    ////////////////////////////////////////////////////////////////////////////
    //////////////////////////// hardDeleteAluno() /////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveDeletarAlunoQuandoHardDeletar(){
        Usuario aluno = new Usuario();

        when(userRepository.findById(1L)).thenReturn(Optional.of(aluno));

        // Não precisamos mockar com when por que userRepository.delete() é void
        alunoService.hardDeleteAluno(1L);

        verify(userRepository).delete(aluno);
    }

    @Test
    void deveLancarExceptionQuandoHardDeletarIDInexistente(){

        var id = 1L;

        when(userRepository.findById(id)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class, ()->alunoService.hardDeleteAluno(id));

        assertEquals("Aluno não encontrado com o ID: " + id, exception.getMessage());
        // delete não deve ser chamado em caso de exceção
        verify(userRepository, never()).delete(any());

    }

    ////////////////////////////////////////////////////////////////////////////
    //////////////////////////// atualizarAluno() //////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveLancarExcecaoQuandoAtualizarIDInexistente(){

        var id = 1L;
        var updateDTO = mock(AtualizacaoAlunoDTO.class);

        when(userRepository.findByIdAndAtivoTrue(id)).thenReturn(Optional.empty());

        var exception = assertThrows(ResourceNotFoundException.class, ()-> alunoService.atualizarAluno(id, updateDTO));

        // Mensagem HARDCODED no momento
        assertEquals("Aluno não encontrado ou inativo", exception.getMessage());
        // save não deve ser chamado em caso de exceção
        verify(userRepository, never()).save(any());

    }

    @Test
    void deveAlterarSomenteNome(){

        Usuario aluno = new Usuario();
        aluno.setNome("Nome antigo");
        aluno.setEmail("mesmo@email.com");
        aluno.setMatricula("24111999");

        Long id = 1L;

        var updateDTO = new AtualizacaoAlunoDTO(
                "Nome novo",
                null,
                null,
                null,
                null
        );

        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(id)).thenReturn(Optional.of(aluno));
        when(userRepository.save(any(Usuario.class))).thenReturn(aluno);
        when(usuarioMapper.toResponse(any(Usuario.class), any(FotoService.class))).thenReturn(mock(AlunoResponseDTO.class));

        alunoService.atualizarAluno(id, updateDTO);

        verify(userRepository).save(captor.capture());

        Usuario saved = captor.getValue();

        assertEquals("Nome novo", saved.getNome());
        assertEquals("mesmo@email.com", saved.getEmail());
        assertEquals("24111999", saved.getMatricula());

    }

    @Test
    void deveAlterarEmail() {

        Usuario aluno = new Usuario();
        aluno.setNome("Davi");
        aluno.setEmail("antigo@email.com");
        aluno.setMatricula("24111999");

        Long id = 1L;

        var updateDTO = new AtualizacaoAlunoDTO(
                null,
                "novo@email.com",
                null,
                null,
                null
        );

        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(id))
                .thenReturn(Optional.of(aluno));

        when(userRepository.existsByEmail("novo@email.com"))
                .thenReturn(false);

        when(userRepository.save(any(Usuario.class)))
                .thenReturn(aluno);

        when(usuarioMapper.toResponse(any(Usuario.class), any(FotoService.class)))
                .thenReturn(mock(AlunoResponseDTO.class));

        alunoService.atualizarAluno(id, updateDTO);

        verify(userRepository).existsByEmail("novo@email.com");
        verify(userRepository).save(captor.capture());

        assertEquals("novo@email.com", captor.getValue().getEmail());
    }

    @Test
    void deveLancarExceptionQuandoAlterarEmailDuplicado() {

        Usuario aluno = new Usuario();
        aluno.setNome("Davi");
        aluno.setEmail("antigo@email.com");
        aluno.setMatricula("24111999");

        Long id = 1L;

        var updateDTO = new AtualizacaoAlunoDTO(
                null,
                "existente@email.com",
                null,
                null,
                null
        );

        when(userRepository.findByIdAndAtivoTrue(id))
                .thenReturn(Optional.of(aluno));

        when(userRepository.existsByEmail("existente@email.com"))
                .thenReturn(true);

        var exception = assertThrows(
                RegraDeNegocioException.class,
                () -> alunoService.atualizarAluno(id, updateDTO)
        );

        // Mensagem HARDCODED no momento
        assertEquals(
                "O e-mail informado já está em uso por outra conta",
                exception.getMessage()
        );

        verify(userRepository).existsByEmail("existente@email.com");
        verify(userRepository, never()).save(any());
    }

    @Test
    // Para o caso de ter digitado o email errado/em caps.
    // Essa situação pula o condicional no Service. É isso que esse teste verifica.
    void devePermitirManterMesmoEmail() {

        Usuario aluno = new Usuario();
        aluno.setNome("Davi");
        aluno.setEmail("Davi@Email.com");
        aluno.setMatricula("24111999");

        Long id = 1L;

        var updateDTO = new AtualizacaoAlunoDTO(
                null,
                "davi@email.com",
                null,
                null,
                null
        );

        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(id))
                .thenReturn(Optional.of(aluno));

        when(userRepository.save(any(Usuario.class)))
                .thenReturn(aluno);

        when(usuarioMapper.toResponse(any(Usuario.class), any(FotoService.class)))
                .thenReturn(mock(AlunoResponseDTO.class));

        alunoService.atualizarAluno(id, updateDTO);

        verify(userRepository, never()).existsByEmail(any());
        verify(userRepository).save(captor.capture());

        assertEquals("davi@email.com", captor.getValue().getEmail());
    }

    @Test
    void deveAlterarMatricula() {

        Usuario aluno = new Usuario();
        aluno.setNome("Davi");
        aluno.setEmail("davi@email.com");
        aluno.setMatricula("24111999");

        Long id = 1L;

        var updateDTO = new AtualizacaoAlunoDTO(
                null,
                null,
                null,
                null,
                "12345678"
        );

        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(id))
                .thenReturn(Optional.of(aluno));

        when(userRepository.existsByMatricula("12345678"))
                .thenReturn(false);

        when(userRepository.save(any(Usuario.class)))
                .thenReturn(aluno);

        when(usuarioMapper.toResponse(any(Usuario.class), any(FotoService.class)))
                .thenReturn(mock(AlunoResponseDTO.class));

        alunoService.atualizarAluno(id, updateDTO);

        verify(userRepository).existsByMatricula("12345678");
        verify(userRepository).save(captor.capture());

        assertEquals("12345678", captor.getValue().getMatricula());
    }

    @Test
    void deveLancarExceptionQuandoAlterarMatriculaDuplicada() {

        Usuario aluno = new Usuario();
        aluno.setNome("Davi");
        aluno.setEmail("davi@email.com");
        aluno.setMatricula("24111999");

        Long id = 1L;

        var updateDTO = new AtualizacaoAlunoDTO(
                null,
                null,
                null,
                null,
                "12345678"
        );

        when(userRepository.findByIdAndAtivoTrue(id))
                .thenReturn(Optional.of(aluno));

        when(userRepository.existsByMatricula("12345678"))
                .thenReturn(true);

        var exception = assertThrows(
                RegraDeNegocioException.class,
                () -> alunoService.atualizarAluno(id, updateDTO)
        );

        assertEquals(
                "A matrícula informada já está em uso por outra conta",
                exception.getMessage()
        );

        verify(userRepository).existsByMatricula("12345678");
        verify(userRepository, never()).save(any());
    }

    @Test
    void deveAlterarFotoPerfil() {

        Usuario aluno = new Usuario();
        aluno.setNome("Davi");
        aluno.setEmail("davi@email.com");
        aluno.setMatricula("24111999");
        aluno.setFotoPerfilUrl("foto-antiga.jpg");

        Long id = 1L;

        var updateDTO = new AtualizacaoAlunoDTO(
                null,
                null,
                null,
                "foto-nova.jpg",
                null
        );

        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(id))
                .thenReturn(Optional.of(aluno));

        when(userRepository.save(any(Usuario.class)))
                .thenReturn(aluno);

        when(usuarioMapper.toResponse(any(Usuario.class), any(FotoService.class)))
                .thenReturn(mock(AlunoResponseDTO.class));

        alunoService.atualizarAluno(id, updateDTO);

        verify(userRepository).save(captor.capture());

        assertEquals(
                "foto-nova.jpg",
                captor.getValue().getFotoPerfilUrl()
        );
    }

    @Test
    void deveAlterarSenhaCriptografada() {

        Usuario aluno = new Usuario();
        aluno.setNome("Davi");
        aluno.setEmail("davi@email.com");
        aluno.setMatricula("24111999");
        aluno.setSenhaHash("hash-antigo");

        Long id = 1L;

        var updateDTO = new AtualizacaoAlunoDTO(
                null,
                null,
                "novaSenha",
                null,
                null
        );

        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(id))
                .thenReturn(Optional.of(aluno));

        when(passwordEncoder.encode("novaSenha"))
                .thenReturn("hash-novo");

        when(userRepository.save(any(Usuario.class)))
                .thenReturn(aluno);

        when(usuarioMapper.toResponse(any(Usuario.class), any(FotoService.class)))
                .thenReturn(mock(AlunoResponseDTO.class));

        alunoService.atualizarAluno(id, updateDTO);

        verify(passwordEncoder).encode("novaSenha");
        verify(userRepository).save(captor.capture());

        assertEquals("hash-novo", captor.getValue().getSenhaHash());
        assertNotEquals("novaSenha", captor.getValue().getSenhaHash());
    }

    @Test
    void naoDeveAlterarCamposNulosOuVazios() {

        Usuario aluno = new Usuario();
        aluno.setNome("Davi");
        aluno.setEmail("davi@email.com");
        aluno.setMatricula("24111999");
        aluno.setFotoPerfilUrl("foto.jpg");
        aluno.setSenhaHash("hash-antigo");

        Long id = 1L;

        var updateDTO = new AtualizacaoAlunoDTO(
                "",
                "   ",
                null,
                "",
                "   "
        );

        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(id))
                .thenReturn(Optional.of(aluno));

        when(userRepository.save(any(Usuario.class)))
                .thenReturn(aluno);

        when(usuarioMapper.toResponse(any(Usuario.class), any(FotoService.class)))
                .thenReturn(mock(AlunoResponseDTO.class));

        alunoService.atualizarAluno(id, updateDTO);

        verify(passwordEncoder, never()).encode(any());
        verify(userRepository, never()).existsByEmail(any());
        verify(userRepository, never()).existsByMatricula(any());

        verify(userRepository).save(captor.capture());

        Usuario alunoSalvo = captor.getValue();

        assertEquals("Davi", alunoSalvo.getNome());
        assertEquals("davi@email.com", alunoSalvo.getEmail());
        assertEquals("24111999", alunoSalvo.getMatricula());
        assertEquals("foto.jpg", alunoSalvo.getFotoPerfilUrl());
        assertEquals("hash-antigo", alunoSalvo.getSenhaHash());
    }

    @Test
    void deveAtualizarTodosOsDados() {

        Usuario aluno = new Usuario();
        aluno.setNome("Davi");
        aluno.setEmail("antigo@email.com");
        aluno.setMatricula("24111999");
        aluno.setFotoPerfilUrl("foto-antiga.jpg");
        aluno.setSenhaHash("hash-antigo");

        Long id = 1L;

        var updateDTO = new AtualizacaoAlunoDTO(
                "Novo Nome",
                "novo@email.com",
                "novaSenha",
                "foto-nova.jpg",
                "12345678"
        );

        var captor = ArgumentCaptor.forClass(Usuario.class);

        when(userRepository.findByIdAndAtivoTrue(id))
                .thenReturn(Optional.of(aluno));

        when(userRepository.existsByEmail("novo@email.com"))
                .thenReturn(false);

        when(userRepository.existsByMatricula("12345678"))
                .thenReturn(false);

        when(passwordEncoder.encode("novaSenha"))
                .thenReturn("novo-hash");

        when(userRepository.save(any(Usuario.class)))
                .thenReturn(aluno);

        when(usuarioMapper.toResponse(any(Usuario.class), any(FotoService.class)))
                .thenReturn(mock(AlunoResponseDTO.class));

        alunoService.atualizarAluno(id, updateDTO);

        verify(userRepository).existsByEmail("novo@email.com");
        verify(userRepository).existsByMatricula("12345678");
        verify(passwordEncoder).encode("novaSenha");

        verify(userRepository).save(captor.capture());

        Usuario alunoSalvo = captor.getValue();

        assertEquals("Novo Nome", alunoSalvo.getNome());
        assertEquals("novo@email.com", alunoSalvo.getEmail());
        assertEquals("12345678", alunoSalvo.getMatricula());
        assertEquals("foto-nova.jpg", alunoSalvo.getFotoPerfilUrl());
        assertEquals("novo-hash", alunoSalvo.getSenhaHash());
    }

}
