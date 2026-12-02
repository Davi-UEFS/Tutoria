package com.Wonderwall.tutoria.dto.response.mcp;

import org.springframework.data.domain.Page;

import java.util.List;

public record PaginaMcpDTO<T>(List<T> itens, int pagina, int tamanho, long totalItens, int totalPaginas) {
    public static <T> PaginaMcpDTO<T> de(Page<T> pagina) {
        return new PaginaMcpDTO<>(pagina.getContent(), pagina.getNumber(), pagina.getSize(),
                pagina.getTotalElements(), pagina.getTotalPages());
    }
}
