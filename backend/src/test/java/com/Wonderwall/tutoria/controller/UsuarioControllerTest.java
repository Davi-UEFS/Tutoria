
package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.AtualizacaoUsuarioDTO;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.AuthService;
import com.Wonderwall.tutoria.service.TokenService;
import com.Wonderwall.tutoria.service.UsuarioService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Testa só a camada web do UsuarioController. O UsuarioService é mock.
// Sem filtros de segurança (a autenticação está com outro time): para as rotas /me,
// colocamos um usuário "logado" direto no SecurityContextHolder.
@WebMvcTest(UsuarioController.class)
@AutoConfigureMockMvc(addFilters = false)
class UsuarioControllerTest {

    private static final String BASE = "/api/usuarios";
    private static final String EMAIL = "davi@email.com";
    private static final UUID TEST_ID =
            UUID.fromString("00000000-0000-0000-0000-000000000001");

    @Autowired MockMvc mockMvc;

    @MockitoBean UsuarioService usuarioService;
    @MockitoBean AuthService authService;

    // Precisa mockar essas dependencias por que o Bean do Security Filter sobe, mesmo no teste.
    @MockitoBean TokenService tokenService;
    @MockitoBean UserRepository userRepository;

    private Usuario usuarioAutenticado;

    @BeforeEach
    void autenticar() {
        usuarioAutenticado = new Usuario();
        usuarioAutenticado.setId(TEST_ID);
        usuarioAutenticado.setEmail(EMAIL);
        usuarioAutenticado.setAtivo(true);

        // Agora coloca o usuario completo, pois o getUsuarioAutenticado
        // espera um Usuario pra puxar o ID. Antes puxava
        // com base no email, que nao e mais usado.
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        usuarioAutenticado,
                        null,
                        List.of()
                )
        );
    }

    @AfterEach
    void limparContexto() {
        SecurityContextHolder.clearContext();
    }

    private MockMultipartFile fotoValida() {
        return new MockMultipartFile(
                "foto",
                "nova.png",
                "image/png",
                new byte[]{1}
        );
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////////////// GET /{id} ////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveBuscarPorIdSemIncluirInativosPorPadrao() throws Exception {
        mockMvc.perform(get(BASE + "/" + TEST_ID))
                .andExpect(status().isOk());

        verify(usuarioService).buscarUsuario(TEST_ID, false);
    }

    @Test
    void deveBuscarPorIdIncluindoInativosQuandoPedido() throws Exception {
        mockMvc.perform(
                        get(BASE + "/" + TEST_ID)
                                .param("incluirInativos", "true")
                )
                .andExpect(status().isOk());

        verify(usuarioService).buscarUsuario(TEST_ID, true);
    }

    // Depende de um @RestControllerAdvice mapeando ResourceNotFoundException para 404.
    @Test
    void deveRetornar404QuandoUsuarioNaoEncontrado() throws Exception {
        when(usuarioService.buscarUsuario(TEST_ID, false))
                .thenThrow(
                        new ResourceNotFoundException(
                                "Usuario não encontrado ou inativo"
                        )
                );

        mockMvc.perform(get(BASE + "/" + TEST_ID))
                .andExpect(status().isNotFound());
    }

    ////////////////////////////////////////////////////////////////////////////
    ////////////////////////////// GET /me /////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    // Usa /me. Deve verificar assercoes pelo ID
    @Test
    void deveBuscarMeuPerfilPorUsuarioAutenticado() throws Exception {
        mockMvc.perform(get(BASE + "/me"))
                .andExpect(status().isOk());

        verify(usuarioService).buscarUsuario(TEST_ID, false);
    }

    ////////////////////////////////////////////////////////////////////////////
    /////////////////////////////// GET / //////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveListarComPadroesQuandoSemParametros() throws Exception {
        when(usuarioService.listarUsuario(
                any(),
                any(),
                anyBoolean(),
                any(Pageable.class)
        )).thenReturn(
                new PageImpl<>(
                        List.of(),
                        PageRequest.of(0, 20),
                        0
                )
        );

        mockMvc.perform(get(BASE))
                .andExpect(status().isOk());

        var pageableCaptor = ArgumentCaptor.forClass(Pageable.class);

        verify(usuarioService).listarUsuario(
                isNull(),
                isNull(),
                eq(false),
                pageableCaptor.capture()
        );

        // @PageableDefault(sort = "nome", direction = ASC)
        var ordem = pageableCaptor.getValue()
                .getSort()
                .getOrderFor("nome");

        assertNotNull(ordem);
        assertEquals(Sort.Direction.ASC, ordem.getDirection());
    }

    @Test
    void deveRepassarFiltrosDeNomeEInativos() throws Exception {
        when(usuarioService.listarUsuario(
                any(),
                any(),
                anyBoolean(),
                any(Pageable.class)
        )).thenReturn(
                new PageImpl<>(
                        List.of(),
                        PageRequest.of(0, 20),
                        0
                )
        );

        mockMvc.perform(
                        get(BASE)
                                .param("nome", "Davi")
                                .param("incluirInativos", "true")
                )
                .andExpect(status().isOk());

        verify(usuarioService).listarUsuario(
                eq("Davi"),
                isNull(),
                eq(true),
                any(Pageable.class)
        );
    }

    ////////////////////////////////////////////////////////////////////////////
    //////////////////////////////// PUT ///////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    // Usa /me. Deve verificar assercoes pelo ID
    @Test
    void deveAtualizarMeuPerfilComFoto() throws Exception {
        mockMvc.perform(
                        multipart(HttpMethod.PUT, BASE + "/me")
                                .file(fotoValida())
                                .param("nome", "Novo Nome")
                                .param("email", "novo@email.com")
                )
                .andExpect(status().isOk());

        var dtoCaptor =
                ArgumentCaptor.forClass(AtualizacaoUsuarioDTO.class);

        var fotoCaptor =
                ArgumentCaptor.forClass(MultipartFile.class);

        verify(usuarioService).atualizarUsuario(
                eq(TEST_ID),
                dtoCaptor.capture(),
                fotoCaptor.capture()
        );

        assertEquals(
                "Novo Nome",
                dtoCaptor.getValue().nome()
        );

        assertEquals(
                "novo@email.com",
                dtoCaptor.getValue().email()
        );

        assertEquals(
                "nova.png",
                fotoCaptor.getValue().getOriginalFilename()
        );
    }

    // Usa /me. Deve verificar assercoes pelo ID
    @Test
    void deveAtualizarMeuPerfilSemFoto() throws Exception {
        mockMvc.perform(
                        multipart(HttpMethod.PUT, BASE + "/me")
                                .param("nome", "Novo Nome")
                )
                .andExpect(status().isOk());

        verify(usuarioService).atualizarUsuario(
                eq(TEST_ID),
                any(AtualizacaoUsuarioDTO.class),
                isNull()
        );
    }

    // TODO segurança: quando a autenticação existir,
    // este endpoint deve ser só de ADMIN.
    @Test
    void deveAtualizarUsuarioPorId() throws Exception {
        mockMvc.perform(
                        multipart(HttpMethod.PUT, BASE + "/" + TEST_ID)
                                .file(fotoValida())
                                .param("nome", "Novo Nome")
                )
                .andExpect(status().isOk());

        var dtoCaptor =
                ArgumentCaptor.forClass(AtualizacaoUsuarioDTO.class);

        verify(usuarioService).atualizarUsuario(
                eq(TEST_ID),
                dtoCaptor.capture(),
                any(MultipartFile.class)
        );

        assertEquals(
                "Novo Nome",
                dtoCaptor.getValue().nome()
        );
    }

    ////////////////////////////////////////////////////////////////////////////
    ////////////////////////////// DELETE //////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    // Usa /me. Deve verificar assercoes pelo ID
    @Test
    void deveDesativarMinhaConta() throws Exception {
        mockMvc.perform(delete(BASE + "/me"))
                .andExpect(status().isNoContent());

        verify(usuarioService).deleteUsuario(TEST_ID);
    }

    @Test
    void deveDesativarUsuarioPorId() throws Exception {
        mockMvc.perform(delete(BASE + "/" + TEST_ID))
                .andExpect(status().isNoContent());

        verify(usuarioService).deleteUsuario(TEST_ID);

        verify(
                usuarioService,
                never()
        ).hardDeleteUsuario(any());
    }

    // TODO segurança: quando a autenticação existir,
    // este endpoint deve ser só de ADMIN.
    @Test
    void deveDeletarPermanentementePorId() throws Exception {
        mockMvc.perform(
                        delete(BASE + "/hard-delete/" + TEST_ID)
                )
                .andExpect(status().isNoContent());

        verify(usuarioService).hardDeleteUsuario(TEST_ID);

        verify(
                usuarioService,
                never()
        ).deleteUsuario(any(UUID.class));
    }
}
