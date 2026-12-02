package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.usuario.ConfirmacaoEmailDTO;
import com.Wonderwall.tutoria.entity.ConfirmacaoEmail;
import com.Wonderwall.tutoria.entity.Role;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.CodigoConfirmacaoInvalidoException;
import com.Wonderwall.tutoria.repository.ConfirmacaoEmailRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EmailConfirmacaoServiceTest {

    private static final String EMAIL = "aluno@uefs.br";

    @Mock private ConfirmacaoEmailRepository confirmacaoEmailRepository;
    @Mock private UserRepository userRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private EmailService emailService;

    @InjectMocks private EmailConfirmacaoService service;

    @Test
    void enviarCodigoArmazenaHashComValidadeEEnviaCodigoDeSeisDigitos() {
        var aluno = mock(Usuario.class);
        when(aluno.getEmail()).thenReturn(EMAIL);
        when(confirmacaoEmailRepository.findByUsuario(aluno)).thenReturn(Optional.empty());
        when(passwordEncoder.encode(anyString())).thenAnswer(invocation -> "hash:" + invocation.getArgument(0));

        LocalDateTime antes = LocalDateTime.now();
        service.enviarCodigo(aluno);
        LocalDateTime depois = LocalDateTime.now();

        var codigoEnviado = ArgumentCaptor.forClass(String.class);
        verify(emailService).enviarCodigoConfirmacao(eq(EMAIL), codigoEnviado.capture());
        assertThat(codigoEnviado.getValue()).matches("[1-9]\\d{5}");

        var confirmacaoSalva = ArgumentCaptor.forClass(ConfirmacaoEmail.class);
        verify(confirmacaoEmailRepository).save(confirmacaoSalva.capture());
        assertThat(confirmacaoSalva.getValue().getUsuario()).isSameAs(aluno);
        assertThat(confirmacaoSalva.getValue().getCodigoHash()).isEqualTo("hash:" + codigoEnviado.getValue());
        assertThat(confirmacaoSalva.getValue().getExpiracao())
                .isBetween(antes.plusMinutes(5), depois.plusMinutes(5));
        assertThat(confirmacaoSalva.getValue().getTentativas()).isZero();
    }

    @Test
    void confirmarEmailAtivaAlunoEInvalidaCodigoDeUsoUnico() {
        var aluno = alunoInativo();
        var confirmacao = confirmacao(LocalDateTime.now().plusMinutes(5), 0);
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(aluno));
        when(confirmacaoEmailRepository.findByUsuario(aluno)).thenReturn(Optional.of(confirmacao));
        when(passwordEncoder.matches("123456", "codigo-hash")).thenReturn(true);

        service.confirmar(new ConfirmacaoEmailDTO(EMAIL, 123456));

        verify(aluno).setAtivo(true);
        verify(userRepository).save(aluno);
        verify(confirmacaoEmailRepository).delete(confirmacao);
    }

    @Test
    void confirmarEmailCodigoErradoIncrementaTentativasERejeita() {
        var aluno = alunoInativo();
        var confirmacao = confirmacao(LocalDateTime.now().plusMinutes(5), 2);
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(aluno));
        when(confirmacaoEmailRepository.findByUsuario(aluno)).thenReturn(Optional.of(confirmacao));
        when(passwordEncoder.matches("654321", "codigo-hash")).thenReturn(false);

        assertThatThrownBy(() -> service.confirmar(new ConfirmacaoEmailDTO(EMAIL, 654321)))
                .isInstanceOf(CodigoConfirmacaoInvalidoException.class)
                .hasMessage("Código de confirmação inválido ou expirado.");

        assertThat(confirmacao.getTentativas()).isEqualTo(3);
        verify(confirmacaoEmailRepository).save(confirmacao);
        verify(userRepository, never()).save(any());
    }

    @Test
    void confirmarEmailExpiradoRejeitaSemValidarCodigo() {
        var aluno = alunoInativo();
        var confirmacao = confirmacao(LocalDateTime.now().minusSeconds(1), 0);
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(aluno));
        when(confirmacaoEmailRepository.findByUsuario(aluno)).thenReturn(Optional.of(confirmacao));

        assertThatThrownBy(() -> service.confirmar(new ConfirmacaoEmailDTO(EMAIL, 123456)))
                .isInstanceOf(CodigoConfirmacaoInvalidoException.class);

        verifyNoInteractions(passwordEncoder);
        verify(userRepository, never()).save(any());
    }

    @Test
    void confirmarEmailBloqueiaDepoisDeCincoTentativas() {
        var aluno = alunoInativo();
        var confirmacao = confirmacao(LocalDateTime.now().plusMinutes(5), 5);
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(aluno));
        when(confirmacaoEmailRepository.findByUsuario(aluno)).thenReturn(Optional.of(confirmacao));

        assertThatThrownBy(() -> service.confirmar(new ConfirmacaoEmailDTO(EMAIL, 123456)))
                .isInstanceOf(CodigoConfirmacaoInvalidoException.class);

        verifyNoInteractions(passwordEncoder);
        verify(userRepository, never()).save(any());
    }

    private Usuario alunoInativo() {
        var aluno = mock(Usuario.class);
        when(aluno.getTipo()).thenReturn(Role.ALUNO);
        when(aluno.isAtivo()).thenReturn(false);
        return aluno;
    }

    private ConfirmacaoEmail confirmacao(LocalDateTime expiracao, int tentativas) {
        var confirmacao = new ConfirmacaoEmail();
        confirmacao.setCodigoHash("codigo-hash");
        confirmacao.setExpiracao(expiracao);
        confirmacao.setTentativas(tentativas);
        return confirmacao;
    }
}
