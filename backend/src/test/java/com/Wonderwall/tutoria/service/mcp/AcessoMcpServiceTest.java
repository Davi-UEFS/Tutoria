package com.Wonderwall.tutoria.service.mcp;

import com.Wonderwall.tutoria.dto.request.avaliacao.NotaDiretaRequestDTO;
import com.Wonderwall.tutoria.dto.request.chamada.ItemChamadaRequestDTO;
import com.Wonderwall.tutoria.dto.request.mcp.ChamadaMcpRequestDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.AutorizacaoInvalidaException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.UsuarioNaoAutenticadoException;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class AcessoMcpServiceTest {
    private static final ValidatorFactory VALIDATORS = Validation.buildDefaultValidatorFactory();
    private final UUID tutorId = UUID.randomUUID();
    private AcessoMcpService acesso;

    @BeforeEach
    void preparar() {
        SecurityContextHolder.clearContext();
        acesso = new AcessoMcpService(VALIDATORS.getValidator());
    }

    @AfterEach
    void limparContexto() {
        SecurityContextHolder.clearContext();
    }

    @AfterAll
    static void fecharValidator() {
        VALIDATORS.close();
    }

    @Test
    void usaTutorDaRequisicaoSemGuardarIdentidadeEntreChamadas() {
        Usuario tutor = new Usuario();
        tutor.setId(tutorId);
        tutor.setTipo(Role.TUTOR);
        tutor.setAtivo(true);
        autenticar(tutor);
        assertEquals(tutorId, acesso.tutorId());
        UUID outroId = UUID.randomUUID();
        tutor.setId(outroId);
        autenticar(tutor);
        assertEquals(outroId, acesso.tutorId());
        SecurityContextHolder.clearContext();
        assertThrows(UsuarioNaoAutenticadoException.class, acesso::tutorId);
    }

    @Test
    void rejeitaContextoAusenteOuPrincipalIncompativel() {
        assertThrows(UsuarioNaoAutenticadoException.class, acesso::tutorId);
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated("outro principal", null, List.of()));
        assertThrows(UsuarioNaoAutenticadoException.class, acesso::tutorId);
    }

    @Test
    void rejeitaAlunoAdministradorETutorInativo() {
        Usuario usuario = new Usuario();
        usuario.setTipo(Role.ALUNO);
        usuario.setAtivo(true);
        autenticar(usuario);
        assertThrows(AutorizacaoInvalidaException.class, acesso::tutorId);
        usuario.setTipo(Role.ADMIN);
        autenticar(usuario);
        assertThrows(AutorizacaoInvalidaException.class, acesso::tutorId);
        usuario.setTipo(Role.TUTOR);
        usuario.setAtivo(false);
        autenticar(usuario);
        assertThrows(AutorizacaoInvalidaException.class, acesso::tutorId);
    }

    private void autenticar(Usuario usuario) {
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(usuario, null, usuario.getAuthorities()));
    }

    @Test
    void validaLimitesDaNotaMesmoSemController() {
        assertThrows(ConstraintViolationException.class,
                () -> acesso.validar(new NotaDiretaRequestDTO(new BigDecimal("10.01"))));
        assertThrows(ConstraintViolationException.class,
                () -> acesso.validar(new NotaDiretaRequestDTO(new BigDecimal("9.999"))));
        assertThrows(RegraDeNegocioException.class, () -> acesso.validar(null));
    }

    @Test
    void validaItensAninhadosDaChamada() {
        assertThrows(ConstraintViolationException.class,
                () -> acesso.validar(new ChamadaMcpRequestDTO(UUID.randomUUID(), List.of())));
        assertThrows(ConstraintViolationException.class,
                () -> acesso.validar(new ChamadaMcpRequestDTO(UUID.randomUUID(), Arrays.asList((ItemChamadaRequestDTO) null))));
        assertThrows(ConstraintViolationException.class,
                () -> acesso.validar(new ChamadaMcpRequestDTO(UUID.randomUUID(),
                        List.of(new ItemChamadaRequestDTO(null, true, false, null, null)))));
    }

    @Test
    void aplicaPadroesELimitesDePaginacao() {
        var pagina = acesso.pagina(null, null);
        assertEquals(0, pagina.getPageNumber());
        assertEquals(20, pagina.getPageSize());
        assertEquals(100, acesso.pagina(0, 100).getPageSize());
        assertThrows(RegraDeNegocioException.class, () -> acesso.pagina(-1, 20));
        assertThrows(RegraDeNegocioException.class, () -> acesso.pagina(0, 0));
        assertThrows(RegraDeNegocioException.class, () -> acesso.pagina(0, 101));
    }
}
