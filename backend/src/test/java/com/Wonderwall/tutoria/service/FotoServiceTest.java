package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.ArgumentMatchers;
import org.mockito.Captor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

import java.io.IOException;
import java.net.URI;
import java.time.Duration;
import java.util.function.Consumer;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FotoServiceTest {

    private static final String BUCKET = "bucket-teste";
    private static final long UM_MB = 1024 * 1024;

    // Os clientes do R2 são mockados: nenhum teste toca a rede.
    @Mock S3Client s3Client;
    @Mock S3Presigner s3Presigner;

    @InjectMocks
    FotoService fotoService;

    @Captor ArgumentCaptor<Consumer<DeleteObjectRequest.Builder>> deleteCaptor;

    // bucketName vem de @Value (não do construtor), então setamos por reflexão.
    @BeforeEach
    void configurarBucket() {
        ReflectionTestUtils.setField(fotoService, "bucketName", BUCKET);
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////////////// uploadFoto() /////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @Test
    void deveRespeitarOPrefixoConfiguradoParaIsolarUploadsE2e() {
        String prefixo = "e2e/11111111-1111-4111-8111-111111111111/";
        ReflectionTestUtils.setField(fotoService, "keyPrefix", prefixo);
        var arquivo = new MockMultipartFile("foto", "teste.png", "image/png", new byte[]{1, 2, 3});
        String chave = fotoService.uploadFoto(arquivo);
        assertTrue(chave.startsWith(prefixo));
        var captor = ArgumentCaptor.forClass(PutObjectRequest.class);
        verify(s3Client).putObject(captor.capture(), any(RequestBody.class));
        assertEquals(chave, captor.getValue().key());
        assertEquals(BUCKET, captor.getValue().bucket());
    }

    @Test
    void naoDeveFazerUploadQuandoArquivoNulo() {
        var exception = assertThrows(RegraDeNegocioException.class, () -> fotoService.uploadFoto(null));

        assertEquals("A foto de perfil é obrigatória.", exception.getMessage());
        verifyNoInteractions(s3Client);
    }

    @Test
    void naoDeveFazerUploadQuandoArquivoVazio() {
        var vazio = new MockMultipartFile("foto", "f.png", "image/png", new byte[0]);

        var exception = assertThrows(RegraDeNegocioException.class, () -> fotoService.uploadFoto(vazio));

        assertEquals("A foto de perfil é obrigatória.", exception.getMessage());
        verifyNoInteractions(s3Client);
    }

    @Test
    void naoDeveFazerUploadQuandoArquivoMaiorQue1MB() {
        var grande = new MockMultipartFile("foto", "f.png", "image/png", new byte[(int) UM_MB + 1]);

        var exception = assertThrows(RegraDeNegocioException.class, () -> fotoService.uploadFoto(grande));

        assertEquals("A foto de perfil deve ter no máximo 1MB.", exception.getMessage());
        verifyNoInteractions(s3Client);
    }

    // Limite exato: 1MB é aceito, só passa disso é rejeitado
    @Test
    void deveAceitarArquivoDeExatamente1MB() {
        var limite = new MockMultipartFile("foto", "f.png", "image/png", new byte[(int) UM_MB]);

        assertDoesNotThrow(() -> fotoService.uploadFoto(limite));

        verify(s3Client).putObject(any(PutObjectRequest.class), any(RequestBody.class));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"image/gif", "application/pdf", "text/plain"})
    void naoDeveFazerUploadQuandoFormatoInvalido(String contentType) {
        var arquivo = new MockMultipartFile("foto", "f.gif", contentType, new byte[]{1});

        var exception = assertThrows(RegraDeNegocioException.class, () -> fotoService.uploadFoto(arquivo));

        assertEquals("Formato de arquivo inválido. Apenas imagens (JPG, PNG, WEBP) são permitidas.",
                exception.getMessage());
        verifyNoInteractions(s3Client);
    }

    @ParameterizedTest
    @ValueSource(strings = {"image/jpeg", "image/png", "image/webp"})
    void deveFazerUploadDeFormatosPermitidos(String contentType) {
        var arquivo = new MockMultipartFile("foto", "perfil.img", contentType, new byte[]{1, 2, 3});

        var chave = fotoService.uploadFoto(arquivo);

        var captor = ArgumentCaptor.forClass(PutObjectRequest.class);
        verify(s3Client).putObject(captor.capture(), any(RequestBody.class));

        var requisicao = captor.getValue();
        assertEquals(BUCKET, requisicao.bucket());
        assertEquals(contentType, requisicao.contentType());
        // A chave devolvida é a mesma enviada ao R2 (é ela que vai para o banco)
        assertEquals(chave, requisicao.key());
        assertTrue(chave.startsWith("alunos/"));
        assertTrue(chave.endsWith("-perfil.img"));
    }

    @Test
    void deveGerarChavesDiferentesParaMesmoNomeDeArquivo() {
        var arquivo = new MockMultipartFile("foto", "perfil.png", "image/png", new byte[]{1});

        var chave1 = fotoService.uploadFoto(arquivo);
        var chave2 = fotoService.uploadFoto(arquivo);

        assertNotEquals(chave1, chave2);
        verify(s3Client, times(2)).putObject(any(PutObjectRequest.class), any(RequestBody.class));
    }

    @Test
    void deveLancarExceptionQuandoLeituraDoArquivoFalha() throws IOException {
        var arquivo = mock(MultipartFile.class);
        when(arquivo.isEmpty()).thenReturn(false);
        when(arquivo.getSize()).thenReturn(10L);
        when(arquivo.getContentType()).thenReturn("image/png");
        when(arquivo.getOriginalFilename()).thenReturn("f.png");
        when(arquivo.getBytes()).thenThrow(new IOException("falha de leitura"));

        var exception = assertThrows(RegraDeNegocioException.class, () -> fotoService.uploadFoto(arquivo));

        assertEquals("Erro ao realizar o upload da foto para o Cloudflare R2.", exception.getMessage());
        verify(s3Client, never()).putObject(any(PutObjectRequest.class), any(RequestBody.class));
    }

    ////////////////////////////////////////////////////////////////////////////
    ///////////////////////////// gerarUrlAssinada() ///////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void deveRetornarNuloQuandoChaveNulaOuVazia(String chave) {
        assertNull(fotoService.gerarUrlAssinada(chave, 3600));

        verifyNoInteractions(s3Presigner);
    }

    @Test
    void deveGerarUrlAssinadaComChaveEDuracaoCorretas() throws Exception {
        var presigned = mock(PresignedGetObjectRequest.class);
        when(presigned.url()).thenReturn(URI.create("https://r2.exemplo.com/foto?assinatura=abc").toURL());
        when(s3Presigner.presignGetObject(any(GetObjectPresignRequest.class))).thenReturn(presigned);

        var url = fotoService.gerarUrlAssinada("alunos/abc-foto.png", 3600);

        assertEquals("https://r2.exemplo.com/foto?assinatura=abc", url);

        var captor = ArgumentCaptor.forClass(GetObjectPresignRequest.class);
        verify(s3Presigner).presignGetObject(captor.capture());
        assertEquals(Duration.ofSeconds(3600), captor.getValue().signatureDuration());
        assertEquals(BUCKET, captor.getValue().getObjectRequest().bucket());
        assertEquals("alunos/abc-foto.png", captor.getValue().getObjectRequest().key());
    }

    ////////////////////////////////////////////////////////////////////////////
    ////////////////////////////// deletarFoto() ///////////////////////////////
    ////////////////////////////////////////////////////////////////////////////

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void naoDeveDeletarQuandoChaveNulaOuVazia(String chave) {
        fotoService.deletarFoto(chave);

        verifyNoInteractions(s3Client);
    }

    @Test
    void deveDeletarFotoDoBucketComAChaveCorreta() {
        fotoService.deletarFoto("alunos/abc-foto.png");

        verify(s3Client).deleteObject(deleteCaptor.capture());

        // O service passa uma lambda (Consumer do builder): aplicamos num builder real para inspecionar.
        var builder = DeleteObjectRequest.builder();
        deleteCaptor.getValue().accept(builder);
        var requisicao = builder.build();

        assertEquals(BUCKET, requisicao.bucket());
        assertEquals("alunos/abc-foto.png", requisicao.key());
    }

    @Test
    void deveLancarExceptionQuandoDeleteNoR2Falha() {
        when(s3Client.deleteObject(ArgumentMatchers.<Consumer<DeleteObjectRequest.Builder>>any()))
                .thenThrow(new RuntimeException("falha no R2"));

        var exception = assertThrows(RegraDeNegocioException.class,
                () -> fotoService.deletarFoto("alunos/abc-foto.png"));

        assertEquals("Erro ao deletar a foto do Cloudflare R2.", exception.getMessage());
    }
}
