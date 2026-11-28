package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import java.io.IOException;
import java.time.Duration;
import java.util.UUID;

@Service
public class FotoService {

    private static final long TAMANHO_MAXIMO_BYTES = 1 * 1024 * 1024; // 1MB

    private final S3Client s3Client;
    private final S3Presigner s3Presigner;

    @Value("${cloudflare.r2.bucket-name}")
    private String bucketName;

    @Value("${cloudflare.r2.key-prefix:alunos/}")
    private String keyPrefix = "alunos/";

    public FotoService(S3Client s3Client, S3Presigner s3Presigner) {
        this.s3Client = s3Client;
        this.s3Presigner = s3Presigner;
    }

    public String uploadFoto(MultipartFile arquivo) {
        if (arquivo == null || arquivo.isEmpty()) {
            throw new RegraDeNegocioException("A foto de perfil é obrigatória.");
        }

        if (arquivo.getSize() > TAMANHO_MAXIMO_BYTES) {
            throw new RegraDeNegocioException("A foto de perfil deve ter no máximo 1MB.");
        }

        String contentType = arquivo.getContentType();
        if (contentType == null || (!contentType.equals("image/jpeg") && !contentType.equals("image/png") && !contentType.equals("image/webp"))) {
            throw new RegraDeNegocioException("Formato de arquivo inválido. Apenas imagens (JPG, PNG, WEBP) são permitidas.");
        }

        // Gera um nome unico de arquivo para evitar colisoes no bucket
        String chaveArquivo = keyPrefix + UUID.randomUUID() + "-" + arquivo.getOriginalFilename();

        try {
            PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(chaveArquivo)
                    .contentType(contentType)
                    .build();

            s3Client.putObject(putObjectRequest, RequestBody.fromBytes(arquivo.getBytes()));

            // Salva a chave unica do arquivo no banco (ex: "alunos/uuid-foto.jpg")
            return chaveArquivo;
        } catch (IOException e) {
            throw new RegraDeNegocioException("Erro ao realizar o upload da foto para o Cloudflare R2.");
        }
    }

    public String gerarUrlAssinada(String chaveArquivo, int duracaoEmSegundos) {
        if (chaveArquivo == null || chaveArquivo.isBlank()) {
            return null;
        }

        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(bucketName)
                .key(chaveArquivo)
                .build();

        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(Duration.ofSeconds(duracaoEmSegundos))
                .getObjectRequest(getObjectRequest)
                .build();

        return s3Presigner.presignGetObject(presignRequest).url().toString();
    }

    public void deletarFoto(String chaveArquivoR2) {
        if (chaveArquivoR2 == null || chaveArquivoR2.isBlank()) {
            return; // Nada a deletar
        }

        try {
            s3Client.deleteObject(builder -> builder.bucket(bucketName).key(chaveArquivoR2));
        } catch (Exception e) {
            throw new RegraDeNegocioException("Erro ao deletar a foto do Cloudflare R2.");
        }
    }
}
