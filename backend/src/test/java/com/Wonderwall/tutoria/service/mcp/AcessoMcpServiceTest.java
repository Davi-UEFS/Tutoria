package com.Wonderwall.tutoria.service.mcp;

import com.Wonderwall.tutoria.dto.request.avaliacao.NotaDiretaRequestDTO;
import com.Wonderwall.tutoria.dto.request.chamada.ItemChamadaRequestDTO;
import com.Wonderwall.tutoria.dto.request.mcp.ChamadaMcpRequestDTO;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.repository.UserRepository;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AcessoMcpServiceTest {
    private static final ValidatorFactory VALIDATORS = Validation.buildDefaultValidatorFactory();
    @Mock private UserRepository usuarioRepository;
    private final UUID tutorId = UUID.randomUUID();
    private AcessoMcpService acesso;

    @BeforeEach
    void preparar() {
        acesso = new AcessoMcpService(tutorId, usuarioRepository, VALIDATORS.getValidator());
    }

    @AfterAll
    static void fecharValidator() {
        VALIDATORS.close();
    }

    @Test
    void usaTutorFixoSemContextoDeAutenticacao() {
        Usuario tutor = new Usuario();
        tutor.setId(tutorId);
        tutor.setTipo(Role.TUTOR);
        tutor.setAtivo(true);
        when(usuarioRepository.findById(tutorId)).thenReturn(Optional.of(tutor));
        assertEquals(tutorId, acesso.tutorId());
    }

    @Test
    void rejeitaUsuarioInexistenteInativoOuQueNaoSejaTutor() {
        when(usuarioRepository.findById(tutorId)).thenReturn(Optional.empty());
        assertThrows(RegraDeNegocioException.class, acesso::tutorId);
        Usuario usuario = new Usuario();
        usuario.setTipo(Role.ALUNO);
        usuario.setAtivo(true);
        when(usuarioRepository.findById(tutorId)).thenReturn(Optional.of(usuario));
        assertThrows(RegraDeNegocioException.class, acesso::tutorId);
        usuario.setTipo(Role.TUTOR);
        usuario.setAtivo(false);
        assertThrows(RegraDeNegocioException.class, acesso::tutorId);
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
