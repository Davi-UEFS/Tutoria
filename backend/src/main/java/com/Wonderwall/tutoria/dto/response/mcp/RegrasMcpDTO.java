package com.Wonderwall.tutoria.dto.response.mcp;

import org.jspecify.annotations.Nullable;

import java.util.List;

public record RegrasMcpDTO(
        String versaoDocumento,
        @Nullable String assunto,
        int pagina,
        int totalPaginas,
        @Nullable Integer proximaPagina,
        String texto,
        List<Assunto> assuntos
) {
    public record Assunto(String codigo, String titulo, int totalPaginas) {}
}
