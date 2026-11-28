package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.entity.RecuperacaoSenha;
import com.Wonderwall.tutoria.entity.Usuario;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.repository.RecuperacaoSenhaRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.ListObjectsV2Request;
import software.amazon.awssdk.services.s3.model.ListObjectsV2Response;
import software.amazon.awssdk.services.s3.model.S3Object;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class E2eTestSupportServiceTest {
    private static final String PREFIXO = "e2e/11111111-1111-4111-8111-111111111111/";
    @Mock UserRepository usuarios;
    @Mock RecuperacaoSenhaRepository recuperacoes;
    @Mock S3Client s3;
    @InjectMocks E2eTestSupportService service;

    @BeforeEach
    void configurar() {
        ReflectionTestUtils.setField(service, "bucketName", "bucket-teste");
        ReflectionTestUtils.setField(service, "prefixoFotos", PREFIXO);
    }

    @Test
    void deveExpirarSomenteARecuperacaoDoUsuarioIndicado() {
        var id = UUID.randomUUID();
        var usuario = new Usuario();
        usuario.setId(id);
        var recuperacao = new RecuperacaoSenha();
        recuperacao.setUsuario(usuario);
        recuperacao.setCodigoHash("hash-preservado");
        recuperacao.setExpiracao(LocalDateTime.now().plusMinutes(5));
        recuperacao.setTentativas(2);
        when(usuarios.findById(id)).thenReturn(Optional.of(usuario));
        when(recuperacoes.findByUsuario(usuario)).thenReturn(Optional.of(recuperacao));
        service.expirarRecuperacao(id);
        assertTrue(recuperacao.getExpiracao().isBefore(LocalDateTime.now()));
        assertEquals("hash-preservado", recuperacao.getCodigoHash());
        assertEquals(2, recuperacao.getTentativas());
        verify(recuperacoes).save(recuperacao);
        verifyNoInteractions(s3);
    }

    @Test
    void deveRejeitarUsuarioInexistente() {
        var id = UUID.randomUUID();
        when(usuarios.findById(id)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.expirarRecuperacao(id));
        verifyNoInteractions(recuperacoes, s3);
    }

    @Test
    void deveRejeitarRecuperacaoInexistente() {
        var id = UUID.randomUUID();
        var usuario = new Usuario();
        when(usuarios.findById(id)).thenReturn(Optional.of(usuario));
        when(recuperacoes.findByUsuario(usuario)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.expirarRecuperacao(id));
        verify(recuperacoes, never()).save(any());
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"alunos/", "e2e/", "e2e/sem-execucao/", "../"})
    void naoDeveLimparPrefixoGenericoOuInvalido(String prefixo) {
        ReflectionTestUtils.setField(service, "prefixoFotos", prefixo);
        assertThrows(RegraDeNegocioException.class, service::limparFotosDaExecucao);
        verifyNoInteractions(s3);
    }

    @Test
    void deveLimparSomenteObjetosDaExecucaoIncluindoPaginacao() {
        when(s3.listObjectsV2(any(ListObjectsV2Request.class)))
                .thenReturn(ListObjectsV2Response.builder().isTruncated(true).nextContinuationToken("pagina-2")
                        .contents(S3Object.builder().key(PREFIXO + "foto1.png").build()).build())
                .thenReturn(ListObjectsV2Response.builder().isTruncated(false)
                        .contents(S3Object.builder().key(PREFIXO + "foto2.png").build()).build());
        service.limparFotosDaExecucao();
        var consultas = ArgumentCaptor.forClass(ListObjectsV2Request.class);
        verify(s3, times(2)).listObjectsV2(consultas.capture());
        assertTrue(consultas.getAllValues().stream().allMatch(c -> PREFIXO.equals(c.prefix()) && "bucket-teste".equals(c.bucket())));
        assertEquals("pagina-2", consultas.getAllValues().get(1).continuationToken());
        var exclusoes = ArgumentCaptor.forClass(DeleteObjectRequest.class);
        verify(s3, times(2)).deleteObject(exclusoes.capture());
        assertTrue(exclusoes.getAllValues().stream().allMatch(e -> e.key().startsWith(PREFIXO) && "bucket-teste".equals(e.bucket())));
    }

    @Test
    void naoDeveExcluirObjetoForaDoPrefixoMesmoQueAListagemOInclua() {
        when(s3.listObjectsV2(any(ListObjectsV2Request.class))).thenReturn(ListObjectsV2Response.builder()
                .contents(S3Object.builder().key("alunos/foto-dev.png").build()).build());
        assertThrows(RegraDeNegocioException.class, service::limparFotosDaExecucao);
        verify(s3, never()).deleteObject(any(DeleteObjectRequest.class));
    }
}
