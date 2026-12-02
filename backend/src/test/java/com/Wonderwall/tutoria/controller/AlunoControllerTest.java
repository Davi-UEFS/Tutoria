package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.usuario.AlunoRequestDTO;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.repository.UserRepository;
import com.Wonderwall.tutoria.service.AlunoService;
import com.Wonderwall.tutoria.service.EmailConfirmacaoService;
import com.Wonderwall.tutoria.service.TokenService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Testa só a camada web: rota, binding do multipart, validação (@Valid) e status HTTP.
// O AlunoService é mock; as regras de negócio já são cobertas no AlunoServiceTest.
//
// addFilters = false: desliga os filtros do Spring Security neste teste, pois a autenticação
// ainda está com outro time. Quando ela chegar, os testes de 401/403 vão numa classe separada.
@WebMvcTest(AlunoController.class)
@AutoConfigureMockMvc(addFilters = false)
class AlunoControllerTest {

    private static final String URL = "/api/usuarios/alunos";

    @Autowired MockMvc mockMvc;
    @MockitoBean AlunoService alunoService;
    @MockitoBean EmailConfirmacaoService emailConfirmacaoService;

    // Precisa mockar essas dependencias por que o Bean do Security Filter sobe, mesmo no teste.
    @MockitoBean TokenService tokenService;
    @MockitoBean UserRepository userRepository;

    private MockMultipartFile fotoValida() {
        return new MockMultipartFile("foto", "f.png", "image/png", new byte[]{1});
    }

    @Test
    void deveCadastrarAlunoERetornar201() throws Exception {
        // .file() precisa vir antes dos .param()
        mockMvc.perform(multipart(URL)
                        .file(fotoValida())
                        .param("nome", "Davi")
                        .param("email", "davi@email.com")
                        .param("senha", "senha123")
                        .param("matricula", "24111999"))
                .andExpect(status().isCreated());

        // Confere se o binding montou o DTO e repassou a foto ao service
        var dtoCaptor = ArgumentCaptor.forClass(AlunoRequestDTO.class);
        var fotoCaptor = ArgumentCaptor.forClass(MultipartFile.class);
        verify(alunoService).cadastroAluno(dtoCaptor.capture(), fotoCaptor.capture());

        assertEquals("Davi", dtoCaptor.getValue().nome());
        assertEquals("davi@email.com", dtoCaptor.getValue().email());
        assertEquals("senha123", dtoCaptor.getValue().senha());
        assertEquals("24111999", dtoCaptor.getValue().matricula());
        assertEquals("f.png", fotoCaptor.getValue().getOriginalFilename());
    }


    @Test
    void naoDeveCadastrarSemFoto() throws Exception {
        mockMvc.perform(multipart(URL)
                        .param("nome", "Davi")
                        .param("email", "davi@email.com")
                        .param("senha", "senha123")
                        .param("matricula", "24111999"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(alunoService);
    }

    // ATENÇÃO: assume que o AlunoRequestDTO tem @NotBlank/@Email, como o TutorCadastroDTO.
    // Se este teste falhar (retornando 201), o DTO está sem validação: é um achado, não um erro do teste.
    @Test
    void naoDeveCadastrarComDadosInvalidos() throws Exception {
        mockMvc.perform(multipart(URL)
                        .file(fotoValida())
                        .param("nome", "")
                        .param("email", "isso-nao-e-email")
                        .param("senha", "senha123")
                        .param("matricula", ""))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(alunoService);
    }

    @Test
    void naoDeveCadastrarComEmailFormatoInvalido() throws Exception {
        mockMvc.perform(multipart(URL)
                        .file(fotoValida())
                        .param("nome", "Davi")
                        .param("email", "isso-nao-e-email")
                        .param("senha", "senha123")
                        .param("matricula", "24111999"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(alunoService);
    }

    // O endpoint só aceita multipart/form-data (consumes)
    @Test
    void deveRejeitarRequisicaoJsonComo415() throws Exception {
        mockMvc.perform(post(URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Davi\"}"))
                .andExpect(status().isUnsupportedMediaType());

        verifyNoInteractions(alunoService);
    }

    // Só verifica que a exceção de negócio vira erro 4xx. Depende do @RestControllerAdvice:
    // se souber o status exato (400, 409, 422...), troque por ele.
    @Test
    void deveRetornarErro4xxQuandoRegraDeNegocioFalha() throws Exception {
        when(alunoService.cadastroAluno(any(), any()))
                .thenThrow(new RegraDeNegocioException("E-mail já cadastrado"));

        mockMvc.perform(multipart(URL)
                        .file(fotoValida())
                        .param("nome", "Davi")
                        .param("email", "davi@email.com")
                        .param("senha", "senha123")
                        .param("matricula", "24111999"))
                .andExpect(status().is4xxClientError());
    }

    @Test
    void deveListarAlunosComPadroesQuandoSemParametros() throws Exception {

        when(alunoService.listarAlunos(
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

        mockMvc.perform(get(URL))
                .andExpect(status().isOk());

        var pageableCaptor =
                ArgumentCaptor.forClass(Pageable.class);

        verify(alunoService).listarAlunos(
                isNull(),
                eq(false),
                pageableCaptor.capture()
        );

        // @PageableDefault(sort = "nome", direction = ASC)
        var ordem = pageableCaptor.getValue()
                .getSort()
                .getOrderFor("nome");

        assertNotNull(ordem);
        assertEquals(
                Sort.Direction.ASC,
                ordem.getDirection()
        );
    }

    @Test
    void deveRepassarFiltroDeNomeEInativos() throws Exception {

        when(alunoService.listarAlunos(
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
                        get(URL)
                                .param("nome", "Davi")
                                .param("incluirInativos", "true")
                )
                .andExpect(status().isOk());

        verify(alunoService).listarAlunos(
                eq("Davi"),
                eq(true),
                any(Pageable.class)
        );
    }
}