package com.Wonderwall.tutoria.controller;

import com.Wonderwall.tutoria.dto.request.avaliacaopar.AutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.request.avaliacaopar.RetificacaoAutoavaliacaoRequestDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AutoavaliacoesSessaoResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.AvaliacaoParResponseDTO;
import com.Wonderwall.tutoria.dto.response.avaliacaopar.MinhasAvaliacoesResponseDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.StatusAvaliacao;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.service.AvaliacaoParService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AutoavaliacaoControllerTest {

    @Mock
    private AvaliacaoParService avaliacaoParService;

    @InjectMocks
    private AutoavaliacaoController autoavaliacaoController;

    private Usuario usuarioAutenticado;
    private final UUID sessaoId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        usuarioAutenticado = new Usuario();
        usuarioAutenticado.setId(UUID.randomUUID());
        usuarioAutenticado.setNome("Aluno Teste");
        usuarioAutenticado.setEmail("aluno@uefs.br");
        usuarioAutenticado.setTipo(Role.ALUNO);

        UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(usuarioAutenticado, null, usuarioAutenticado.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("Deve submeter autoavaliação e retornar HTTP 201 Created")
    void deveSubmeterAutoavaliacaoRetornandoCreated() {
        AutoavaliacaoRequestDTO dto = new AutoavaliacaoRequestDTO(new BigDecimal("9.50"), "Ótima participação");
        AvaliacaoParResponseDTO mockResponse = new AvaliacaoParResponseDTO(
                UUID.randomUUID(), sessaoId, usuarioAutenticado.getId(), usuarioAutenticado.getId(),
                new BigDecimal("9.50"), null, new BigDecimal("9.50"), "Ótima participação", null,
                LocalDateTime.now(), null, null, true, StatusAvaliacao.SUBMETIDA
        );

        when(avaliacaoParService.submeterAutoavaliacao(sessaoId, usuarioAutenticado.getId(), dto))
                .thenReturn(mockResponse);

        ResponseEntity<AvaliacaoParResponseDTO> response =
                autoavaliacaoController.submeterAutoavaliacao(sessaoId, dto);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().nota()).isEqualByComparingTo("9.50");
        assertThat(response.getBody().autoavaliacao()).isTrue();
        verify(avaliacaoParService).submeterAutoavaliacao(sessaoId, usuarioAutenticado.getId(), dto);
    }

    @Test
    @DisplayName("Deve consultar a própria autoavaliação e retornar HTTP 200 OK")
    void deveConsultarMinhaAutoavaliacaoRetornandoOk() {
        AvaliacaoParResponseDTO mockResponse = new AvaliacaoParResponseDTO(
                UUID.randomUUID(), sessaoId, usuarioAutenticado.getId(), usuarioAutenticado.getId(),
                new BigDecimal("8.00"), null, new BigDecimal("8.00"), "Participação regular", null,
                LocalDateTime.now(), null, null, true, StatusAvaliacao.SUBMETIDA
        );

        when(avaliacaoParService.consultarAutoavaliacao(sessaoId, usuarioAutenticado.getId()))
                .thenReturn(mockResponse);

        ResponseEntity<AvaliacaoParResponseDTO> response =
                autoavaliacaoController.consultarMinhaAutoavaliacao(sessaoId);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().nota()).isEqualByComparingTo("8.00");
        verify(avaliacaoParService).consultarAutoavaliacao(sessaoId, usuarioAutenticado.getId());
    }

    @Test
    @DisplayName("Deve consultar autoavaliações da sessão para o tutor e retornar HTTP 200 OK")
    void deveConsultarAutoavaliacoesDaSessaoParaTutor() {
        usuarioAutenticado.setTipo(Role.TUTOR);
        AutoavaliacoesSessaoResponseDTO mockResponse = new AutoavaliacoesSessaoResponseDTO(
                false, List.of(), List.of(UUID.randomUUID())
        );

        when(avaliacaoParService.consultarAutoavaliacoesDaSessao(sessaoId, usuarioAutenticado.getId()))
                .thenReturn(mockResponse);

        ResponseEntity<AutoavaliacoesSessaoResponseDTO> response =
                autoavaliacaoController.consultarAutoavaliacoesDaSessao(sessaoId);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().IdsAlunosSemAutoavaliacao()).hasSize(1);
        verify(avaliacaoParService).consultarAutoavaliacoesDaSessao(sessaoId, usuarioAutenticado.getId());
    }

    @Test
    @DisplayName("Deve retificar autoavaliação e retornar HTTP 200 OK")
    void deveRetificarAutoavaliacaoRetornandoOk() {
        usuarioAutenticado.setTipo(Role.TUTOR);
        UUID avaliacaoId = UUID.randomUUID();
        RetificacaoAutoavaliacaoRequestDTO dto = new RetificacaoAutoavaliacaoRequestDTO(
                new BigDecimal("6.00"), "Justificativa do tutor");
        AvaliacaoParResponseDTO mockResponse = new AvaliacaoParResponseDTO(
                avaliacaoId, sessaoId, UUID.randomUUID(), UUID.randomUUID(),
                new BigDecimal("9.00"), new BigDecimal("6.00"), new BigDecimal("6.00"),
                "Autoavaliação inicial", "Justificativa do tutor",
                LocalDateTime.now(), null, LocalDateTime.now(), true, StatusAvaliacao.RETIFICADA
        );

        when(avaliacaoParService.retificarAutoavaliacao(avaliacaoId, usuarioAutenticado.getId(), dto))
                .thenReturn(mockResponse);

        ResponseEntity<AvaliacaoParResponseDTO> response =
                autoavaliacaoController.retificarAutoavaliacao(sessaoId, avaliacaoId, dto);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().notaRetificada()).isEqualByComparingTo("6.00");
        assertThat(response.getBody().status()).isEqualTo(StatusAvaliacao.RETIFICADA);
        verify(avaliacaoParService).retificarAutoavaliacao(avaliacaoId, usuarioAutenticado.getId(), dto);
    }

    @Test
    @DisplayName("Deve consultar visão consolidada das avaliações do aluno e retornar HTTP 200 OK")
    void deveConsultarMinhasAvaliacoesRetornandoOk() {
        MinhasAvaliacoesResponseDTO mockResponse = new MinhasAvaliacoesResponseDTO(
                true, true, null, List.of(), List.of()
        );

        when(avaliacaoParService.consultarMinhasAvaliacoes(sessaoId, usuarioAutenticado.getId()))
                .thenReturn(mockResponse);

        ResponseEntity<MinhasAvaliacoesResponseDTO> response =
                autoavaliacaoController.consultarMinhasAvaliacoes(sessaoId);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().autoavaliacaoEditavel()).isTrue();
        verify(avaliacaoParService).consultarMinhasAvaliacoes(sessaoId, usuarioAutenticado.getId());
    }
}
