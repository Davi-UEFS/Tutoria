package com.Wonderwall.tutoria.service;

import com.Wonderwall.tutoria.exception.ResourceNotFoundException;
import com.Wonderwall.tutoria.exception.RegraDeNegocioException;
import com.Wonderwall.tutoria.repository.RecuperacaoSenhaRepository;
import com.Wonderwall.tutoria.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.ListObjectsV2Request;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@Profile("e2e")
@RequiredArgsConstructor
public class E2eTestSupportService {

    private final UserRepository userRepository;
    private final RecuperacaoSenhaRepository recuperacaoSenhaRepository;
    private final S3Client s3Client;

    @Value("${cloudflare.r2.bucket-name}")
    private String bucketName;

    @Value("${cloudflare.r2.key-prefix:}")
    private String prefixoFotos;

    @Transactional
    public void expirarRecuperacao(UUID usuarioId) {
        var usuario = userRepository.findById(usuarioId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado"));
        var recuperacao = recuperacaoSenhaRepository.findByUsuario(usuario)
                .orElseThrow(() -> new ResourceNotFoundException("Recuperação não encontrada"));
        recuperacao.setExpiracao(LocalDateTime.now().minusMinutes(1));
        recuperacaoSenhaRepository.save(recuperacao);
    }

    public void limparFotosDaExecucao() {
        if (prefixoFotos == null || !prefixoFotos.matches("e2e/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/")) {
            throw new RegraDeNegocioException("Limpeza permitida somente no prefixo da execução e2e");
        }
        String proximaPagina = null;
        do {
            var pagina = s3Client.listObjectsV2(ListObjectsV2Request.builder()
                    .bucket(bucketName).prefix(prefixoFotos).continuationToken(proximaPagina).build());
            for (var objeto : pagina.contents()) {
                if (!objeto.key().startsWith(prefixoFotos)) {
                    throw new RegraDeNegocioException("Objeto fora do prefixo da execução e2e");
                }
                s3Client.deleteObject(DeleteObjectRequest.builder().bucket(bucketName).key(objeto.key()).build());
            }
            proximaPagina = Boolean.TRUE.equals(pagina.isTruncated()) ? pagina.nextContinuationToken() : null;
        } while (proximaPagina != null);
    }
}
