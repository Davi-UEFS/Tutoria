package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.dto.request.auth.EmailDTO;
import com.Wonderwall.tutoria.dto.request.auth.NovaSenhaDTO;
import com.Wonderwall.tutoria.entity.RecuperacaoSenha;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.CodigoRecuperacaoInvalidoException;
import com.Wonderwall.tutoria.repository.RecuperacaoSenhaRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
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
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecuperacaoSenhaServiceTest {

    private static final String EMAIL = "aluno@uefs.br";
    private static final String MSG_INVALIDO = "Código inválido ou expirado.";

    @Mock private EmailService emailService;
    @Mock private UserRepository userRepository;
    @Mock private RecuperacaoSenhaRepository recuperacaoSenhaRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private Usuario usuario;

    @InjectMocks private RecuperacaoSenhaService service;

    // NovaSenhaDTO(String email, Integer codigo, String novaSenha)
    private NovaSenhaDTO dto(int codigo, String novaSenha) {
        return new NovaSenhaDTO(EMAIL, codigo, novaSenha);
    }

    private RecuperacaoSenha prepararRecuperacao(int tentativas, LocalDateTime expiracao) {
        var recuperacao = new RecuperacaoSenha();
        recuperacao.setUsuario(usuario);
        recuperacao.setCodigoHash("hashDoCodigo");
        recuperacao.setTentativas(tentativas);
        recuperacao.setExpiracao(expiracao);

        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(usuario));
        when(recuperacaoSenhaRepository.findByUsuario(usuario)).thenReturn(Optional.of(recuperacao));
        return recuperacao;
    }

    // ---------------------------------------------------------------
    // verificarEmail
    // ---------------------------------------------------------------

    @Test
    @DisplayName("e-mail cadastrado: gera código de 6 dígitos, grava só o hash e envia o código por e-mail")
    void verificarEmail_emailCadastrado_geraSalvaEEnvia() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(usuario));
        when(usuario.getEmail()).thenReturn(EMAIL);
        when(recuperacaoSenhaRepository.findByUsuario(usuario)).thenReturn(Optional.empty());
        when(passwordEncoder.encode(anyString())).thenAnswer(inv -> "hashDoCodigo:" + inv.getArgument(0));

        LocalDateTime antes = LocalDateTime.now();
        service.verificarEmail(new EmailDTO(EMAIL));
        LocalDateTime depois = LocalDateTime.now();

        ArgumentCaptor<String> codigoEnviado = ArgumentCaptor.forClass(String.class);
        verify(emailService).enviarCodigo(eq(EMAIL), codigoEnviado.capture());
        assertThat(codigoEnviado.getValue()).matches("[1-9]\\d{5}");

        ArgumentCaptor<RecuperacaoSenha> salva = ArgumentCaptor.forClass(RecuperacaoSenha.class);
        verify(recuperacaoSenhaRepository).save(salva.capture());

        RecuperacaoSenha r = salva.getValue();
        assertThat(r.getUsuario()).isSameAs(usuario);
        // o que foi salvo é o hash do mesmo código que foi enviado, nunca o código em si
        assertThat(r.getCodigoHash()).isEqualTo("hashDoCodigo:" + codigoEnviado.getValue());
        assertThat(r.getTentativas()).isZero();
        assertThat(r.getExpiracao()).isBetween(antes.plusMinutes(5), depois.plusMinutes(5));
    }

    @Test
    @DisplayName("salva o registro de recuperação antes de enviar o e-mail")
    void verificarEmail_salvaAntesDeEnviar() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(usuario));
        when(usuario.getEmail()).thenReturn(EMAIL);
        when(recuperacaoSenhaRepository.findByUsuario(usuario)).thenReturn(Optional.empty());
        when(passwordEncoder.encode(anyString())).thenReturn("hashDoCodigo");

        service.verificarEmail(new EmailDTO(EMAIL));

        InOrder ordem = inOrder(recuperacaoSenhaRepository, emailService);
        ordem.verify(recuperacaoSenhaRepository).save(any(RecuperacaoSenha.class));
        ordem.verify(emailService).enviarCodigo(eq(EMAIL), anyString());
    }

    @Test
    @DisplayName("já existe recuperação pendente: reaproveita o registro e zera as tentativas")
    void verificarEmail_recuperacaoExistente_reaproveitaEZeraTentativas() {
        var existente = new RecuperacaoSenha();
        existente.setTentativas(4);
        existente.setExpiracao(LocalDateTime.now().minusMinutes(10));

        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(usuario));
        when(usuario.getEmail()).thenReturn(EMAIL);
        when(recuperacaoSenhaRepository.findByUsuario(usuario)).thenReturn(Optional.of(existente));
        when(passwordEncoder.encode(anyString())).thenReturn("novoHashDoCodigo");

        service.verificarEmail(new EmailDTO(EMAIL));

        ArgumentCaptor<RecuperacaoSenha> salva = ArgumentCaptor.forClass(RecuperacaoSenha.class);
        verify(recuperacaoSenhaRepository).save(salva.capture());

        assertThat(salva.getValue()).isSameAs(existente);
        assertThat(existente.getTentativas()).isZero();
        assertThat(existente.getCodigoHash()).isEqualTo("novoHashDoCodigo");
        assertThat(existente.getExpiracao()).isAfter(LocalDateTime.now());
    }

    @Test
    @DisplayName("e-mail não cadastrado: não gera código, não salva e não envia nada (sem lançar exceção)")
    void verificarEmail_emailInexistente_naoFazNada() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.empty());

        service.verificarEmail(new EmailDTO(EMAIL));

        verifyNoInteractions(emailService, recuperacaoSenhaRepository, passwordEncoder);
    }

    // ---------------------------------------------------------------
    // novaSenha
    // ---------------------------------------------------------------

    @Test
    @DisplayName("usuário inexistente: lança exceção genérica")
    void novaSenha_usuarioInexistente_lancaExcecao() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.novaSenha(dto(123456, "senhaNova1")))
                .isInstanceOf(CodigoRecuperacaoInvalidoException.class)
                .hasMessage(MSG_INVALIDO);

        verifyNoInteractions(recuperacaoSenhaRepository, passwordEncoder);
    }

    @Test
    @DisplayName("usuário sem recuperação solicitada: lança exceção genérica")
    void novaSenha_semRecuperacao_lancaExcecao() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(usuario));
        when(recuperacaoSenhaRepository.findByUsuario(usuario)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.novaSenha(dto(123456, "senhaNova1")))
                .isInstanceOf(CodigoRecuperacaoInvalidoException.class)
                .hasMessage(MSG_INVALIDO);

        verifyNoInteractions(passwordEncoder);
        verify(usuario, never()).setSenhaHash(any());
    }

    @Test
    @DisplayName("código expirado: rejeita sem sequer conferir o código e sem trocar a senha")
    void novaSenha_codigoExpirado_lancaExcecao() {
        prepararRecuperacao(0, LocalDateTime.now().minusSeconds(1));

        assertThatThrownBy(() -> service.novaSenha(dto(123456, "senhaNova1")))
                .isInstanceOf(CodigoRecuperacaoInvalidoException.class)
                .hasMessage(MSG_INVALIDO);

        verifyNoInteractions(passwordEncoder);
        verify(usuario, never()).setSenhaHash(any());
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("5 tentativas já usadas: bloqueia mesmo que o código esteja correto")
    void novaSenha_tentativasEsgotadas_bloqueia() {
        prepararRecuperacao(5, LocalDateTime.now().plusMinutes(5));

        assertThatThrownBy(() -> service.novaSenha(dto(123456, "senhaNova1")))
                .isInstanceOf(CodigoRecuperacaoInvalidoException.class)
                .hasMessage(MSG_INVALIDO);

        verifyNoInteractions(passwordEncoder);
        verify(usuario, never()).setSenhaHash(any());
    }

    @Test
    @DisplayName("código errado: incrementa tentativas, persiste e rejeita")
    void novaSenha_codigoErrado_incrementaTentativas() {
        var recuperacao = prepararRecuperacao(2, LocalDateTime.now().plusMinutes(5));
        when(passwordEncoder.matches("654321", "hashDoCodigo")).thenReturn(false);

        assertThatThrownBy(() -> service.novaSenha(dto(654321, "senhaNova1")))
                .isInstanceOf(CodigoRecuperacaoInvalidoException.class)
                .hasMessage(MSG_INVALIDO);

        assertThat(recuperacao.getTentativas()).isEqualTo(3);
        verify(recuperacaoSenhaRepository).save(recuperacao);
        verify(usuario, never()).setSenhaHash(any());
        verify(userRepository, never()).save(any());
        verify(recuperacaoSenhaRepository, never()).delete(any());
    }

    @Test
    @DisplayName("defesa em profundidade: senha curta que passe pelo DTO ainda é rejeitada no service")
    void novaSenha_senhaCurta_rejeita() {
        prepararRecuperacao(0, LocalDateTime.now().plusMinutes(5));
        when(passwordEncoder.matches("123456", "hashDoCodigo")).thenReturn(true);

        assertThatThrownBy(() -> service.novaSenha(dto(123456, "12345")))
                .isInstanceOf(RuntimeException.class)
                .hasMessage("Senha deve conter no minimo 6 caracteres!");

        verify(usuario, never()).setSenhaHash(any());
        verify(userRepository, never()).save(any());
        verify(recuperacaoSenhaRepository, never()).delete(any());
    }

    @Test
    @DisplayName("código correto: troca a senha (com hash), salva o usuário e apaga a recuperação")
    void novaSenha_codigoCorreto_redefineSenha() {
        var recuperacao = prepararRecuperacao(0, LocalDateTime.now().plusMinutes(5));
        when(passwordEncoder.matches("123456", "hashDoCodigo")).thenReturn(true);
        when(passwordEncoder.encode("senhaNova1")).thenReturn("hashDaSenha");

        service.novaSenha(dto(123456, "senhaNova1"));

        // o código é conferido contra o hash do código; a senha nova é que vira senhaHash do usuário
        verify(passwordEncoder).matches("123456", "hashDoCodigo");
        verify(usuario).setSenhaHash("hashDaSenha");
        verify(userRepository).save(usuario);
        // o código é de uso único: o registro precisa ser removido
        verify(recuperacaoSenhaRepository).delete(recuperacao);
    }

    @Test
    @DisplayName("limite: na 5ª tentativa (4 já usadas) o código correto ainda funciona")
    void novaSenha_quintaTentativaCorreta_funciona() {
        var recuperacao = prepararRecuperacao(4, LocalDateTime.now().plusMinutes(5));
        when(passwordEncoder.matches("123456", "hashDoCodigo")).thenReturn(true);
        when(passwordEncoder.encode("senhaNova1")).thenReturn("hashDaSenha");

        service.novaSenha(dto(123456, "senhaNova1"));

        verify(usuario).setSenhaHash("hashDaSenha");
        verify(recuperacaoSenhaRepository).delete(recuperacao);
    }
}