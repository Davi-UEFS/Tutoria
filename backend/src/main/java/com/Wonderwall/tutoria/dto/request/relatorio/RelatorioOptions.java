package com.Wonderwall.tutoria.dto.request.relatorio;

public record RelatorioOptions(
        boolean incluirPresenca,
        boolean incluirDetalhes,
        boolean incluirCargos
) {
}